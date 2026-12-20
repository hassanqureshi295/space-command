from datetime import date, datetime
from typing import Optional

import oracledb
from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.oracle import get_oracle_connection
from app.schemas.mission import (
    MissionCreate,
    MissionResponse,
    MissionUpdate,
)
from app.utils.oracle_helpers import fetch_all, fetch_one


router = APIRouter(
    prefix="/api/missions",
    tags=["Missions"],
)


# ==========================================
# SHARED SQL
# ==========================================

MISSION_SELECT = """
    SELECT
        M.MissionID,
        M.Mission_Name,
        M.Objective,
        M.Mission_Type,
        M.Start_Date,
        M.Status,
        M.AgencyID,
        A.Agency_Name
    FROM MISSION M
    JOIN SPACE_AGENCY A
        ON A.AgencyID = M.AgencyID
"""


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
    """Make a row JSON friendly (dates become ISO strings)."""

    return {key: to_iso(value) for key, value in row.items()}


def get_mission_or_404(connection, mission_id: int) -> dict:
    mission = fetch_one(
        connection,
        MISSION_SELECT + " WHERE M.MissionID = :mission_id",
        {"mission_id": mission_id},
    )

    if mission is None:
        raise HTTPException(
            status_code=404,
            detail="Mission not found.",
        )

    return serialize(mission)


def ensure_agency_exists(connection, agency_id: int):
    agency = fetch_one(
        connection,
        "SELECT AgencyID FROM SPACE_AGENCY WHERE AgencyID = :agency_id",
        {"agency_id": agency_id},
    )

    if agency is None:
        raise HTTPException(
            status_code=400,
            detail="The selected agency does not exist.",
        )


def get_next_mission_id(connection) -> int:
    cursor = connection.cursor()

    try:
        cursor.execute(
            "SELECT NVL(MAX(MissionID), 0) + 1 FROM MISSION"
        )

        return int(cursor.fetchone()[0])

    finally:
        cursor.close()


def count_rows(connection, table: str, mission_id: int) -> int:
    # Table names are fixed internally, never supplied by users.
    result = fetch_one(
        connection,
        f"SELECT COUNT(*) AS TOTAL FROM {table} "
        "WHERE MissionID = :mission_id",
        {"mission_id": mission_id},
    )

    return int(result["Total"]) if result else 0


def get_mission_dependencies(connection, mission_id: int) -> dict:
    """Count the records that still reference this mission."""

    return {
        "launch": count_rows(connection, "LAUNCH", mission_id),
        "satellite": count_rows(connection, "SATELLITE", mission_id),
        "crew assignment": count_rows(
            connection, "MISSION_ASSIGNMENT", mission_id
        ),
    }


def pluralize(count: int, noun: str) -> str:
    if count == 1:
        return f"{count} {noun}"

    suffix = "es" if noun.endswith("ch") else "s"

    return f"{count} {noun}{suffix}"


def describe_dependencies(dependencies: dict) -> str:
    return ", ".join(
        pluralize(count, name)
        for name, count in dependencies.items()
        if count
    )


def handle_oracle_error(error):
    message = str(error)

    if "ORA-00001" in message:
        raise HTTPException(
            status_code=409,
            detail="A mission with this ID already exists.",
        )

    if "ORA-02291" in message:
        raise HTTPException(
            status_code=400,
            detail="A referenced database record does not exist.",
        )

    if "ORA-02292" in message:
        raise HTTPException(
            status_code=409,
            detail=(
                "This mission cannot be deleted because "
                "other records depend on it."
            ),
        )

    if "ORA-02290" in message:
        raise HTTPException(
            status_code=400,
            detail="The supplied data violates a database constraint.",
        )

    raise HTTPException(
        status_code=500,
        detail="A database operation failed.",
    )


# ==========================================
# GET ALL MISSIONS
# ==========================================

@router.get("/", response_model=list[MissionResponse])
def get_missions(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    mission_type: Optional[str] = Query(default=None),
    agency_id: Optional[int] = Query(default=None, gt=0),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=1000, ge=1, le=1000),
    connection=Depends(get_oracle_connection),
):

    query = MISSION_SELECT + " WHERE 1 = 1"
    params = {}

    if search and search.strip():
        query += """
            AND (
                LOWER(M.Mission_Name) LIKE LOWER(:search)
                OR LOWER(M.Objective) LIKE LOWER(:search)
                OR LOWER(M.Mission_Type) LIKE LOWER(:search)
                OR LOWER(A.Agency_Name) LIKE LOWER(:search)
            )
        """
        params["search"] = f"%{search.strip()}%"

    if status:
        query += " AND M.Status = :status"
        params["status"] = status

    if mission_type:
        query += " AND LOWER(M.Mission_Type) = LOWER(:mission_type)"
        params["mission_type"] = mission_type.strip()

    if agency_id is not None:
        query += " AND M.AgencyID = :agency_id"
        params["agency_id"] = agency_id

    query += """
        ORDER BY M.MissionID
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
            detail="Unable to retrieve missions.",
        )


# ==========================================
# GET MISSION DETAILS (mission + launches + crew + satellites)
# ==========================================

@router.get("/{mission_id}/details")
def get_mission_details(
    mission_id: int,
    connection=Depends(get_oracle_connection),
):

    mission = get_mission_or_404(connection, mission_id)

    try:
        launches = fetch_all(
            connection,
            """
            SELECT
                L.MissionID,
                L.Launch_No,
                L.Launch_Date,
                L.Launch_Time,
                L.Result,
                L.RocketID,
                R.Rocket_Name,
                L.SiteID,
                S.Site_Name
            FROM LAUNCH L
            JOIN ROCKET R
                ON R.RocketID = L.RocketID
            JOIN LAUNCH_SITE S
                ON S.SiteID = L.SiteID
            WHERE L.MissionID = :mission_id
            ORDER BY L.Launch_No
            """,
            {"mission_id": mission_id},
        )

        crew = fetch_all(
            connection,
            """
            SELECT
                MA.AstronautID,
                MA.MissionID,
                MA.Role,
                MA.Assigned_Date,
                AST.First_Name,
                AST.Last_Name
            FROM MISSION_ASSIGNMENT MA
            JOIN ASTRONAUT AST
                ON AST.AstronautID = MA.AstronautID
            WHERE MA.MissionID = :mission_id
            ORDER BY MA.Assigned_Date, AST.Last_Name, AST.First_Name
            """,
            {"mission_id": mission_id},
        )

        satellites = fetch_all(
            connection,
            """
            SELECT
                SatelliteID,
                Satellite_Name,
                Satellite_Type,
                Weight_kg,
                Orbit_Type,
                MissionID,
                CustomerID
            FROM SATELLITE
            WHERE MissionID = :mission_id
            ORDER BY SatelliteID
            """,
            {"mission_id": mission_id},
        )

    except oracledb.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve mission details.",
        )

    satellite_rows = []

    for row in satellites:
        row = serialize(row)

        # The shared helper writes this column as Weight_Kg; the
        # frontend (and the database) use Weight_kg.
        row["Weight_kg"] = row.pop("Weight_Kg", None)

        satellite_rows.append(row)

    return {
        "mission": mission,
        "launches": [serialize(row) for row in launches],
        "crew": [serialize(row) for row in crew],
        "satellites": satellite_rows,
    }


# ==========================================
# GET MISSION BY ID
# ==========================================

@router.get("/{mission_id}", response_model=MissionResponse)
def get_mission(
    mission_id: int,
    connection=Depends(get_oracle_connection),
):

    return get_mission_or_404(connection, mission_id)


# ==========================================
# CREATE MISSION
# ==========================================

@router.post(
    "/",
    response_model=MissionResponse,
    status_code=201,
)
def create_mission(
    mission: MissionCreate,
    connection=Depends(get_oracle_connection),
):

    ensure_agency_exists(connection, mission.AgencyID)

    mission_id = mission.MissionID or get_next_mission_id(connection)

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO MISSION (
                MissionID,
                Mission_Name,
                Objective,
                Mission_Type,
                Start_Date,
                Status,
                AgencyID
            )
            VALUES (
                :mission_id,
                :mission_name,
                :objective,
                :mission_type,
                :start_date,
                :status,
                :agency_id
            )
            """,
            {
                "mission_id": mission_id,
                "mission_name": mission.Mission_Name,
                "objective": mission.Objective,
                "mission_type": mission.Mission_Type,
                "start_date": mission.Start_Date,
                "status": mission.Status,
                "agency_id": mission.AgencyID,
            },
        )

        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_mission_or_404(connection, mission_id)


# ==========================================
# UPDATE MISSION
# ==========================================

@router.put("/{mission_id}", response_model=MissionResponse)
def update_mission(
    mission_id: int,
    mission: MissionUpdate,
    connection=Depends(get_oracle_connection),
):

    get_mission_or_404(connection, mission_id)

    ensure_agency_exists(connection, mission.AgencyID)

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            UPDATE MISSION
            SET
                Mission_Name = :mission_name,
                Objective = :objective,
                Mission_Type = :mission_type,
                Start_Date = :start_date,
                Status = :status,
                AgencyID = :agency_id
            WHERE MissionID = :mission_id
            """,
            {
                "mission_name": mission.Mission_Name,
                "objective": mission.Objective,
                "mission_type": mission.Mission_Type,
                "start_date": mission.Start_Date,
                "status": mission.Status,
                "agency_id": mission.AgencyID,
                "mission_id": mission_id,
            },
        )

        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_mission_or_404(connection, mission_id)


# ==========================================
# DELETE MISSION
# ==========================================

@router.delete("/{mission_id}")
def delete_mission(
    mission_id: int,
    connection=Depends(get_oracle_connection),
):

    mission = get_mission_or_404(connection, mission_id)

    dependencies = get_mission_dependencies(connection, mission_id)

    if any(dependencies.values()):
        raise HTTPException(
            status_code=409,
            detail=(
                f"{mission['Mission_Name']} is still linked to "
                f"{describe_dependencies(dependencies)}. "
                "Remove them first."
            ),
        )

    cursor = connection.cursor()

    try:
        cursor.execute(
            "DELETE FROM MISSION WHERE MissionID = :mission_id",
            {"mission_id": mission_id},
        )

        connection.commit()

        return {
            "message": "Mission deleted successfully.",
            "MissionID": mission_id,
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()