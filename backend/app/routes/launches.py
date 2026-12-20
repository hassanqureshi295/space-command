from datetime import date

import oracledb
from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.oracle import get_oracle_connection
from app.schemas.launch import LaunchCreate, LaunchUpdate
from app.utils.oracle_helpers import fetch_all, fetch_one


router = APIRouter(
    prefix="/launches",
    tags=["Launch Management"]
)


# --------------------------------------------------
# HELPER: GET LAUNCH
# --------------------------------------------------

def get_launch_or_404(connection, mission_id: int, launch_no: int):

    query = """
        SELECT
            L.MissionID,
            L.Launch_No,
            L.Launch_Date,
            L.Launch_Time,
            L.Result,
            L.RocketID,
            L.SiteID,
            SL.Orbit_Achieved,
            FL.Failure_Cause,
            DL.Delay_Reason,
            DL.Rescheduled_Date
        FROM LAUNCH L
        LEFT JOIN SUCCESSFUL_LAUNCH SL
            ON L.MissionID = SL.MissionID
            AND L.Launch_No = SL.Launch_No
        LEFT JOIN FAILED_LAUNCH FL
            ON L.MissionID = FL.MissionID
            AND L.Launch_No = FL.Launch_No
        LEFT JOIN DELAYED_LAUNCH DL
            ON L.MissionID = DL.MissionID
            AND L.Launch_No = DL.Launch_No
        WHERE L.MissionID = :mission_id
          AND L.Launch_No = :launch_no
    """

    launch = fetch_one(
        connection,
        query,
        {
            "mission_id": mission_id,
            "launch_no": launch_no
        }
    )

    if not launch:
        raise HTTPException(
            status_code=404,
            detail="Launch not found."
        )

    return launch


# --------------------------------------------------
# HELPER: VALIDATE SUBTYPE DETAILS
# --------------------------------------------------

def validate_subtype_data(data):

    if data.Result == "Success":

        if not data.Orbit_Achieved:
            raise HTTPException(
                status_code=400,
                detail="Orbit_Achieved is required for a successful launch."
            )

    elif data.Result == "Failure":

        if not data.Failure_Cause:
            raise HTTPException(
                status_code=400,
                detail="Failure_Cause is required for a failed launch."
            )

    elif data.Result == "Delayed":

        if not data.Delay_Reason:
            raise HTTPException(
                status_code=400,
                detail="Delay_Reason is required for a delayed launch."
            )

        if not data.Rescheduled_Date:
            raise HTTPException(
                status_code=400,
                detail="Rescheduled_Date is required for a delayed launch."
            )


# --------------------------------------------------
# HELPER: INSERT SUBTYPE
# --------------------------------------------------

def insert_launch_subtype(connection, data):

    cursor = connection.cursor()

    try:

        if data.Result == "Success":

            cursor.execute(
                """
                INSERT INTO SUCCESSFUL_LAUNCH (
                    MissionID,
                    Launch_No,
                    Orbit_Achieved
                )
                VALUES (
                    :mission_id,
                    :launch_no,
                    :orbit_achieved
                )
                """,
                {
                    "mission_id": data.MissionID,
                    "launch_no": data.Launch_No,
                    "orbit_achieved": data.Orbit_Achieved
                }
            )

        elif data.Result == "Failure":

            cursor.execute(
                """
                INSERT INTO FAILED_LAUNCH (
                    MissionID,
                    Launch_No,
                    Failure_Cause
                )
                VALUES (
                    :mission_id,
                    :launch_no,
                    :failure_cause
                )
                """,
                {
                    "mission_id": data.MissionID,
                    "launch_no": data.Launch_No,
                    "failure_cause": data.Failure_Cause
                }
            )

        elif data.Result == "Delayed":

            cursor.execute(
                """
                INSERT INTO DELAYED_LAUNCH (
                    MissionID,
                    Launch_No,
                    Delay_Reason,
                    Rescheduled_Date
                )
                VALUES (
                    :mission_id,
                    :launch_no,
                    :delay_reason,
                    :rescheduled_date
                )
                """,
                {
                    "mission_id": data.MissionID,
                    "launch_no": data.Launch_No,
                    "delay_reason": data.Delay_Reason,
                    "rescheduled_date": data.Rescheduled_Date
                }
            )

    finally:
        cursor.close()


# --------------------------------------------------
# GET ALL LAUNCHES
# --------------------------------------------------

@router.get("/")
def get_launches(
    mission_id: int | None = Query(default=None, gt=0),
    rocket_id: int | None = Query(default=None, gt=0),
    site_id: int | None = Query(default=None, gt=0),
    result: str | None = Query(
        default=None,
        pattern="^(Success|Failure|Delayed)$"
    ),
    start_date: date | None = None,
    end_date: date | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="start_date cannot be later than end_date."
        )

    query = """
        SELECT
            L.MissionID,
            L.Launch_No,
            L.Launch_Date,
            L.Launch_Time,
            L.Result,
            L.RocketID,
            L.SiteID,
            SL.Orbit_Achieved,
            FL.Failure_Cause,
            DL.Delay_Reason,
            DL.Rescheduled_Date
        FROM LAUNCH L
        LEFT JOIN SUCCESSFUL_LAUNCH SL
            ON L.MissionID = SL.MissionID
            AND L.Launch_No = SL.Launch_No
        LEFT JOIN FAILED_LAUNCH FL
            ON L.MissionID = FL.MissionID
            AND L.Launch_No = FL.Launch_No
        LEFT JOIN DELAYED_LAUNCH DL
            ON L.MissionID = DL.MissionID
            AND L.Launch_No = DL.Launch_No
        WHERE 1 = 1
    """

    params = {}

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
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    params["skip"] = skip
    params["limit"] = limit

    return fetch_all(connection, query, params)


# --------------------------------------------------
# GET SINGLE LAUNCH
# --------------------------------------------------

@router.get("/{mission_id}/{launch_no}")
def get_launch(
    mission_id: int,
    launch_no: int,
    connection=Depends(get_oracle_connection)
):

    return get_launch_or_404(
        connection,
        mission_id,
        launch_no
    )


# --------------------------------------------------
# CREATE LAUNCH
# --------------------------------------------------

@router.post("/", status_code=201)
def create_launch(
    launch: LaunchCreate,
    connection=Depends(get_oracle_connection)
):

    validate_subtype_data(launch)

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
                "launch_no": launch.Launch_No,
                "launch_date": launch.Launch_Date,
                "launch_time": launch.Launch_Time,
                "result": launch.Result,
                "rocket_id": launch.RocketID,
                "site_id": launch.SiteID
            }
        )

        insert_launch_subtype(connection, launch)

        connection.commit()

        return get_launch_or_404(
            connection,
            launch.MissionID,
            launch.Launch_No
        )

    except oracledb.IntegrityError as error:

        connection.rollback()

        error_message = str(error)

        if "ORA-00001" in error_message:
            raise HTTPException(
                status_code=409,
                detail="A launch with this MissionID and Launch_No already exists."
            )

        if "ORA-02291" in error_message:
            raise HTTPException(
                status_code=400,
                detail="Invalid MissionID, RocketID, or SiteID. The referenced record does not exist."
            )

        if "ORA-02290" in error_message:
            raise HTTPException(
                status_code=400,
                detail="Launch data violates a database constraint."
            )

        raise HTTPException(
            status_code=400,
            detail="Database integrity error while creating launch."
        )

    except Exception:

        connection.rollback()
        raise

    finally:
        cursor.close()


# --------------------------------------------------
# UPDATE LAUNCH
# --------------------------------------------------

@router.put("/{mission_id}/{launch_no}")
def update_launch(
    mission_id: int,
    launch_no: int,
    launch: LaunchUpdate,
    connection=Depends(get_oracle_connection)
):

    existing = get_launch_or_404(
        connection,
        mission_id,
        launch_no
    )

    update_data = launch.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No update data provided."
        )

    # Result cannot be changed because it determines
    # which subtype table contains this launch.
    allowed_fields = {
        "Launch_Date",
        "Launch_Time",
        "RocketID",
        "SiteID"
    }

    main_updates = {
        key: value
        for key, value in update_data.items()
        if key in allowed_fields and value is not None
    }

    cursor = connection.cursor()

    try:

        if main_updates:

            assignments = ", ".join(
                f"{column} = :{column}"
                for column in main_updates
            )

            query = f"""
                UPDATE LAUNCH
                SET {assignments}
                WHERE MissionID = :mission_id
                  AND Launch_No = :launch_no
            """

            params = {
                **main_updates,
                "mission_id": mission_id,
                "launch_no": launch_no
            }

            cursor.execute(query, params)

        subtype_updates = {
            key: value
            for key, value in update_data.items()
            if key not in allowed_fields
        }

        current_result = existing["Result"]

        if current_result == "Success":

            if "Orbit_Achieved" in subtype_updates:

                if not subtype_updates["Orbit_Achieved"]:
                    raise HTTPException(
                        status_code=400,
                        detail="Orbit_Achieved cannot be empty."
                    )

                cursor.execute(
                    """
                    UPDATE SUCCESSFUL_LAUNCH
                    SET Orbit_Achieved = :orbit
                    WHERE MissionID = :mission_id
                      AND Launch_No = :launch_no
                    """,
                    {
                        "orbit": subtype_updates["Orbit_Achieved"],
                        "mission_id": mission_id,
                        "launch_no": launch_no
                    }
                )

        elif current_result == "Failure":

            if "Failure_Cause" in subtype_updates:

                if not subtype_updates["Failure_Cause"]:
                    raise HTTPException(
                        status_code=400,
                        detail="Failure_Cause cannot be empty."
                    )

                cursor.execute(
                    """
                    UPDATE FAILED_LAUNCH
                    SET Failure_Cause = :failure_cause
                    WHERE MissionID = :mission_id
                      AND Launch_No = :launch_no
                    """,
                    {
                        "failure_cause": subtype_updates["Failure_Cause"],
                        "mission_id": mission_id,
                        "launch_no": launch_no
                    }
                )

        elif current_result == "Delayed":

            if "Delay_Reason" in subtype_updates:

                if not subtype_updates["Delay_Reason"]:
                    raise HTTPException(
                        status_code=400,
                        detail="Delay_Reason cannot be empty."
                    )

                cursor.execute(
                    """
                    UPDATE DELAYED_LAUNCH
                    SET Delay_Reason = :delay_reason
                    WHERE MissionID = :mission_id
                      AND Launch_No = :launch_no
                    """,
                    {
                        "delay_reason": subtype_updates["Delay_Reason"],
                        "mission_id": mission_id,
                        "launch_no": launch_no
                    }
                )

            if "Rescheduled_Date" in subtype_updates:

                if subtype_updates["Rescheduled_Date"] is None:
                    raise HTTPException(
                        status_code=400,
                        detail="Rescheduled_Date cannot be empty."
                    )

                cursor.execute(
                    """
                    UPDATE DELAYED_LAUNCH
                    SET Rescheduled_Date = :rescheduled_date
                    WHERE MissionID = :mission_id
                      AND Launch_No = :launch_no
                    """,
                    {
                        "rescheduled_date": subtype_updates["Rescheduled_Date"],
                        "mission_id": mission_id,
                        "launch_no": launch_no
                    }
                )

        connection.commit()

        return get_launch_or_404(
            connection,
            mission_id,
            launch_no
        )

    except oracledb.IntegrityError:

        connection.rollback()

        raise HTTPException(
            status_code=400,
            detail="Update violates a database constraint. Check RocketID and SiteID."
        )

    except Exception:

        connection.rollback()
        raise

    finally:
        cursor.close()


# --------------------------------------------------
# DELETE LAUNCH
# --------------------------------------------------

@router.delete("/{mission_id}/{launch_no}")
def delete_launch(
    mission_id: int,
    launch_no: int,
    connection=Depends(get_oracle_connection)
):

    get_launch_or_404(
        connection,
        mission_id,
        launch_no
    )

    cursor = connection.cursor()

    try:

        # Delete subtype first because it references LAUNCH.
        cursor.execute(
            """
            DELETE FROM SUCCESSFUL_LAUNCH
            WHERE MissionID = :mission_id
              AND Launch_No = :launch_no
            """,
            {
                "mission_id": mission_id,
                "launch_no": launch_no
            }
        )

        cursor.execute(
            """
            DELETE FROM FAILED_LAUNCH
            WHERE MissionID = :mission_id
              AND Launch_No = :launch_no
            """,
            {
                "mission_id": mission_id,
                "launch_no": launch_no
            }
        )

        cursor.execute(
            """
            DELETE FROM DELAYED_LAUNCH
            WHERE MissionID = :mission_id
              AND Launch_No = :launch_no
            """,
            {
                "mission_id": mission_id,
                "launch_no": launch_no
            }
        )

        cursor.execute(
            """
            DELETE FROM LAUNCH
            WHERE MissionID = :mission_id
              AND Launch_No = :launch_no
            """,
            {
                "mission_id": mission_id,
                "launch_no": launch_no
            }
        )

        connection.commit()

        return {
            "message": "Launch deleted successfully.",
            "MissionID": mission_id,
            "Launch_No": launch_no
        }

    except oracledb.IntegrityError:

        connection.rollback()

        raise HTTPException(
            status_code=409,
            detail="This launch cannot be deleted because another database record references it."
        )

    except Exception:

        connection.rollback()
        raise

    finally:
        cursor.close()