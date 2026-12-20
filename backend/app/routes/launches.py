from datetime import date, datetime
from typing import Optional

import oracledb
from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.oracle import get_oracle_connection
from app.schemas.launch import (
    LaunchCreate,
    LaunchResponse,
    LaunchUpdate,
)
from app.utils.oracle_helpers import fetch_all, fetch_one


router = APIRouter(
    prefix="/api/launches",
    tags=["Launch Management"],
)


# ==========================================
# SHARED SQL
# ==========================================

LAUNCH_SELECT = """
    SELECT
        L.MissionID,
        L.Launch_No,
        L.Launch_Date,
        L.Launch_Time,
        L.Result,
        L.RocketID,
        L.SiteID,
        M.Mission_Name,
        R.Rocket_Name,
        S.Site_Name,
        SL.Orbit_Achieved,
        FL.Failure_Cause,
        DL.Delay_Reason,
        DL.Rescheduled_Date
    FROM LAUNCH L
    JOIN MISSION M
        ON M.MissionID = L.MissionID
    JOIN ROCKET R
        ON R.RocketID = L.RocketID
    JOIN LAUNCH_SITE S
        ON S.SiteID = L.SiteID
    LEFT JOIN SUCCESSFUL_LAUNCH SL
        ON SL.MissionID = L.MissionID
        AND SL.Launch_No = L.Launch_No
    LEFT JOIN FAILED_LAUNCH FL
        ON FL.MissionID = L.MissionID
        AND FL.Launch_No = L.Launch_No
    LEFT JOIN DELAYED_LAUNCH DL
        ON DL.MissionID = L.MissionID
        AND DL.Launch_No = L.Launch_No
"""

# Result -> (subtype table, subtype columns).
# Fixed internally, never supplied by users.
SUBTYPES = {
    "Success": ("SUCCESSFUL_LAUNCH", ["Orbit_Achieved"]),
    "Failure": ("FAILED_LAUNCH", ["Failure_Cause"]),
    "Delayed": ("DELAYED_LAUNCH", ["Delay_Reason", "Rescheduled_Date"]),
}


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def to_iso(value):
    """Convert Oracle DATE values to 'YYYY-MM-DD' strings."""

    if isinstance(value, datetime):
        return value.date().isoformat()

    if isinstance(value, date):
        return value.isoformat()

    return value


def serialize(row: dict) -> dict:
    return {key: to_iso(value) for key, value in row.items()}


def get_launch_or_404(connection, mission_id: int, launch_no: int) -> dict:
    launch = fetch_one(
        connection,
        LAUNCH_SELECT
        + " WHERE L.MissionID = :mission_id AND L.Launch_No = :launch_no",
        {"mission_id": mission_id, "launch_no": launch_no},
    )

    if launch is None:
        raise HTTPException(
            status_code=404,
            detail="Launch not found.",
        )

    return serialize(launch)


def ensure_exists(connection, table: str, column: str, value: int, label: str):
    # Table and column names are fixed internally.
    row = fetch_one(
        connection,
        f"SELECT {column} FROM {table} WHERE {column} = :value",
        {"value": value},
    )

    if row is None:
        raise HTTPException(
            status_code=400,
            detail=f"The selected {label} does not exist.",
        )


def ensure_references_exist(connection, mission_id, rocket_id, site_id):
    if mission_id is not None:
        ensure_exists(connection, "MISSION", "MissionID", mission_id, "mission")

    if rocket_id is not None:
        ensure_exists(connection, "ROCKET", "RocketID", rocket_id, "rocket")

    if site_id is not None:
        ensure_exists(connection, "LAUNCH_SITE", "SiteID", site_id, "launch site")


def get_next_launch_no(connection, mission_id: int) -> int:
    cursor = connection.cursor()

    try:
        cursor.execute(
            "SELECT NVL(MAX(Launch_No), 0) + 1 FROM LAUNCH "
            "WHERE MissionID = :mission_id",
            {"mission_id": mission_id},
        )

        return int(cursor.fetchone()[0])

    finally:
        cursor.close()


def validate_subtype(result: str, details: dict, launch_date):
    """Make sure the details required by the Result are present."""

    if result == "Success" and not details.get("Orbit_Achieved"):
        raise HTTPException(
            status_code=400,
            detail="Orbit_Achieved is required for a successful launch.",
        )

    if result == "Failure" and not details.get("Failure_Cause"):
        raise HTTPException(
            status_code=400,
            detail="Failure_Cause is required for a failed launch.",
        )

    if result == "Delayed":
        if not details.get("Delay_Reason"):
            raise HTTPException(
                status_code=400,
                detail="Delay_Reason is required for a delayed launch.",
            )

        rescheduled = details.get("Rescheduled_Date")

        if not rescheduled:
            raise HTTPException(
                status_code=400,
                detail="Rescheduled_Date is required for a delayed launch.",
            )

        if launch_date and rescheduled < launch_date:
            raise HTTPException(
                status_code=400,
                detail="Rescheduled_Date cannot be before the launch date.",
            )


def insert_subtype(cursor, result: str, mission_id: int, launch_no: int, details: dict):
    table, columns = SUBTYPES[result]

    column_list = ", ".join(["MissionID", "Launch_No", *columns])
    bind_list = ", ".join([":mission_id", ":launch_no", *[f":{c}" for c in columns]])

    params = {"mission_id": mission_id, "launch_no": launch_no}

    for column in columns:
        params[column] = details.get(column)

    cursor.execute(
        f"INSERT INTO {table} ({column_list}) VALUES ({bind_list})",
        params,
    )


def delete_subtype(cursor, result: str, mission_id: int, launch_no: int):
    table, _ = SUBTYPES[result]

    cursor.execute(
        f"DELETE FROM {table} "
        "WHERE MissionID = :mission_id AND Launch_No = :launch_no",
        {"mission_id": mission_id, "launch_no": launch_no},
    )


def handle_oracle_error(error):
    message = str(error)

    if "ORA-00001" in message:
        raise HTTPException(
            status_code=409,
            detail="A launch with this mission and launch number already exists.",
        )

    if "ORA-02291" in message:
        raise HTTPException(
            status_code=400,
            detail="The mission, rocket, or launch site does not exist.",
        )

    if "ORA-02292" in message:
        raise HTTPException(
            status_code=409,
            detail="This launch cannot be changed because other records depend on it.",
        )

    if "ORA-02290" in message:
        raise HTTPException(
            status_code=400,
            detail="The supplied data violates a database constraint.",
        )

    raise HTTPException(
        status_code=500,
        detail="A launch database operation failed.",
    )


# ==========================================
# LOOKUP OPTIONS (rockets + launch sites for the form)
# ==========================================

@router.get("/options")
def get_launch_options(connection=Depends(get_oracle_connection)):

    try:
        rockets = fetch_all(
            connection,
            "SELECT RocketID, Rocket_Name, Status "
            "FROM ROCKET ORDER BY Rocket_Name",
        )

        sites = fetch_all(
            connection,
            "SELECT SiteID, Site_Name, Country "
            "FROM LAUNCH_SITE ORDER BY Site_Name",
        )

    except oracledb.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve rockets and launch sites.",
        )

    return {"rockets": rockets, "sites": sites}


# ==========================================
# GET ALL LAUNCHES
# ==========================================

@router.get("/", response_model=list[LaunchResponse])
def get_launches(
    search: Optional[str] = Query(default=None),
    mission_id: Optional[int] = Query(default=None, gt=0),
    rocket_id: Optional[int] = Query(default=None, gt=0),
    site_id: Optional[int] = Query(default=None, gt=0),
    result: Optional[str] = Query(
        default=None,
        pattern="^(Success|Failure|Delayed)$",
    ),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=1000, ge=1, le=1000),
    connection=Depends(get_oracle_connection),
):

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="start_date cannot be later than end_date.",
        )

    query = LAUNCH_SELECT + " WHERE 1 = 1"
    params = {}

    if search and search.strip():
        query += """
            AND (
                LOWER(M.Mission_Name) LIKE LOWER(:search)
                OR LOWER(R.Rocket_Name) LIKE LOWER(:search)
                OR LOWER(S.Site_Name) LIKE LOWER(:search)
            )
        """
        params["search"] = f"%{search.strip()}%"

    if mission_id is not None:
        query += " AND L.MissionID = :mission_id"
        params["mission_id"] = mission_id

    if rocket_id is not None:
        query += " AND L.RocketID = :rocket_id"
        params["rocket_id"] = rocket_id

    if site_id is not None:
        query += " AND L.SiteID = :site_id"
        params["site_id"] = site_id

    if result:
        query += " AND L.Result = :result"
        params["result"] = result

    if start_date:
        query += " AND L.Launch_Date >= :start_date"
        params["start_date"] = start_date

    if end_date:
        query += " AND L.Launch_Date < :end_date + 1"
        params["end_date"] = end_date

    query += """
        ORDER BY L.Launch_Date DESC, L.MissionID, L.Launch_No
        OFFSET :skip ROWS
        FETCH NEXT :limit ROWS ONLY
    """

    params["skip"] = skip
    params["limit"] = limit

    try:
        rows = fetch_all(connection, query, params)

        return [serialize(row) for row in rows]

    except oracledb.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve launches.",
        )


# ==========================================
# GET SINGLE LAUNCH
# ==========================================

@router.get("/{mission_id}/{launch_no}", response_model=LaunchResponse)
def get_launch(
    mission_id: int,
    launch_no: int,
    connection=Depends(get_oracle_connection),
):

    return get_launch_or_404(connection, mission_id, launch_no)


# ==========================================
# CREATE LAUNCH
# ==========================================

@router.post("/", response_model=LaunchResponse, status_code=201)
def create_launch(
    launch: LaunchCreate,
    connection=Depends(get_oracle_connection),
):

    details = {
        "Orbit_Achieved": launch.Orbit_Achieved,
        "Failure_Cause": launch.Failure_Cause,
        "Delay_Reason": launch.Delay_Reason,
        "Rescheduled_Date": launch.Rescheduled_Date,
    }

    validate_subtype(launch.Result, details, launch.Launch_Date)

    ensure_references_exist(
        connection,
        launch.MissionID,
        launch.RocketID,
        launch.SiteID,
    )

    launch_no = launch.Launch_No or get_next_launch_no(
        connection, launch.MissionID
    )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO LAUNCH (
                MissionID,
                Launch_No,
                Launch_Date,
                Launch_Time,
                Result,
                RocketID,
                SiteID
            )
            VALUES (
                :mission_id,
                :launch_no,
                :launch_date,
                :launch_time,
                :result,
                :rocket_id,
                :site_id
            )
            """,
            {
                "mission_id": launch.MissionID,
                "launch_no": launch_no,
                "launch_date": launch.Launch_Date,
                "launch_time": launch.Launch_Time,
                "result": launch.Result,
                "rocket_id": launch.RocketID,
                "site_id": launch.SiteID,
            },
        )

        insert_subtype(
            cursor, launch.Result, launch.MissionID, launch_no, details
        )

        # One commit: the launch and its subtype row succeed together.
        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_launch_or_404(connection, launch.MissionID, launch_no)


# ==========================================
# UPDATE LAUNCH
# ==========================================

@router.put("/{mission_id}/{launch_no}", response_model=LaunchResponse)
def update_launch(
    mission_id: int,
    launch_no: int,
    launch: LaunchUpdate,
    connection=Depends(get_oracle_connection),
):

    existing = get_launch_or_404(connection, mission_id, launch_no)

    provided = launch.model_dump(exclude_unset=True)

    if not provided:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update.",
        )

    old_result = existing["Result"]
    new_result = provided.get("Result") or old_result
    result_changed = new_result != old_result

    new_date = provided.get("Launch_Date") or date.fromisoformat(
        existing["Launch_Date"]
    )
    new_time = provided.get("Launch_Time") or existing["Launch_Time"]
    new_rocket = provided.get("RocketID") or existing["RocketID"]
    new_site = provided.get("SiteID") or existing["SiteID"]

    ensure_references_exist(connection, None, new_rocket, new_site)

    # Subtype details: take what was sent. When the Result is unchanged,
    # fall back to the stored values; when it changed, the old subtype
    # details no longer apply and the new ones must be supplied.
    _, columns = SUBTYPES[new_result]
    details = {}

    for column in columns:
        if column in provided:
            details[column] = provided[column]
        elif not result_changed:
            stored = existing.get(column)

            if column == "Rescheduled_Date" and stored:
                stored = date.fromisoformat(stored)

            details[column] = stored
        else:
            details[column] = None

    validate_subtype(new_result, details, new_date)

    cursor = connection.cursor()

    try:
        params = {"mission_id": mission_id, "launch_no": launch_no}

        if result_changed:
            # Order matters because of the composite foreign key
            # (MissionID, Launch_No, Result): remove the old subtype row,
            # change the Result, then add the new subtype row.
            delete_subtype(cursor, old_result, mission_id, launch_no)

        cursor.execute(
            """
            UPDATE LAUNCH
            SET
                Launch_Date = :launch_date,
                Launch_Time = :launch_time,
                Result = :result,
                RocketID = :rocket_id,
                SiteID = :site_id
            WHERE MissionID = :mission_id
              AND Launch_No = :launch_no
            """,
            {
                **params,
                "launch_date": new_date,
                "launch_time": new_time,
                "result": new_result,
                "rocket_id": new_rocket,
                "site_id": new_site,
            },
        )

        if result_changed:
            insert_subtype(cursor, new_result, mission_id, launch_no, details)

        else:
            table, columns = SUBTYPES[new_result]

            assignments = ", ".join(f"{c} = :{c}" for c in columns)

            cursor.execute(
                f"UPDATE {table} SET {assignments} "
                "WHERE MissionID = :mission_id AND Launch_No = :launch_no",
                {**params, **{c: details[c] for c in columns}},
            )

        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_launch_or_404(connection, mission_id, launch_no)


# ==========================================
# DELETE LAUNCH
# ==========================================

@router.delete("/{mission_id}/{launch_no}")
def delete_launch(
    mission_id: int,
    launch_no: int,
    connection=Depends(get_oracle_connection),
):

    existing = get_launch_or_404(connection, mission_id, launch_no)

    cursor = connection.cursor()

    try:
        # The subtype row references LAUNCH, so it goes first.
        delete_subtype(cursor, existing["Result"], mission_id, launch_no)

        cursor.execute(
            "DELETE FROM LAUNCH "
            "WHERE MissionID = :mission_id AND Launch_No = :launch_no",
            {"mission_id": mission_id, "launch_no": launch_no},
        )

        connection.commit()

        return {
            "message": "Launch deleted successfully.",
            "MissionID": mission_id,
            "Launch_No": launch_no,
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()