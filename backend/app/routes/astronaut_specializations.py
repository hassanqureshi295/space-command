import oracledb

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.oracle import get_oracle_connection

from app.schemas.astronaut_specialization import (
    PilotAstronautCreate,
    PilotAstronautUpdate,
    MissionSpecialistCreate,
    MissionSpecialistUpdate,
    PilotSpecialistCreate,
    PilotSpecialistUpdate,
)

from app.utils.oracle_helpers import fetch_all, fetch_one


router = APIRouter(
    prefix="/astronaut-specializations",
    tags=["Astronaut Specialization Management"]
)


# ==================================================
# SHARED DATABASE HELPER
# ==================================================

def get_record_or_404(
    connection,
    table: str,
    astronaut_id: int
):

    allowed_tables = {
        "PILOT_ASTRONAUT",
        "MISSION_SPECIALIST",
        "PILOT_SPECIALIST"
    }

    if table not in allowed_tables:
        raise ValueError("Invalid specialization table.")

    query = f"""
        SELECT *
        FROM {table}
        WHERE AstronautID = :astronaut_id
    """

    record = fetch_one(
        connection,
        query,
        {"astronaut_id": astronaut_id}
    )

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Astronaut specialization not found."
        )

    return record


# ==================================================
# SHARED ERROR HANDLER
# ==================================================

def handle_integrity_error(error):

    message = str(error)

    if "ORA-00001" in message:
        raise HTTPException(
            status_code=409,
            detail="This astronaut already has this specialization."
        )

    if "ORA-02291" in message:
        raise HTTPException(
            status_code=400,
            detail=(
                "Referenced astronaut or required specialization "
                "does not exist."
            )
        )

    if "ORA-02292" in message:
        raise HTTPException(
            status_code=409,
            detail=(
                "This specialization cannot be deleted because "
                "another record depends on it."
            )
        )

    raise HTTPException(
        status_code=400,
        detail="Database integrity error."
    )


# ==================================================
# 1. PILOT ASTRONAUT
# ==================================================

@router.get("/pilots")
def get_pilots(
    min_flight_hours: int | None = Query(default=None, ge=0),
    max_flight_hours: int | None = Query(default=None, ge=0),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    if (
        min_flight_hours is not None
        and max_flight_hours is not None
        and min_flight_hours > max_flight_hours
    ):
        raise HTTPException(
            status_code=400,
            detail="Minimum flight hours cannot exceed maximum flight hours."
        )

    query = """
        SELECT
            AstronautID,
            Flight_Hours
        FROM PILOT_ASTRONAUT
        WHERE 1 = 1
    """

    params = {}

    if min_flight_hours is not None:
        query += " AND Flight_Hours >= :min_hours"
        params["min_hours"] = min_flight_hours

    if max_flight_hours is not None:
        query += " AND Flight_Hours <= :max_hours"
        params["max_hours"] = max_flight_hours

    query += """
        ORDER BY Flight_Hours DESC
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    params.update({"skip": skip, "limit": limit})

    return fetch_all(connection, query, params)


@router.get("/pilots/{astronaut_id}")
def get_pilot(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_record_or_404(
        connection,
        "PILOT_ASTRONAUT",
        astronaut_id
    )


@router.post("/pilots", status_code=201)
def create_pilot(
    pilot: PilotAstronautCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO PILOT_ASTRONAUT (
                AstronautID,
                Flight_Hours
            )
            VALUES (
                :astronaut_id,
                :flight_hours
            )
            """,
            {
                "astronaut_id": pilot.AstronautID,
                "flight_hours": pilot.Flight_Hours
            }
        )

        connection.commit()

        return get_record_or_404(
            connection,
            "PILOT_ASTRONAUT",
            pilot.AstronautID
        )

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.put("/pilots/{astronaut_id}")
def update_pilot(
    astronaut_id: int,
    pilot: PilotAstronautUpdate,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection,
        "PILOT_ASTRONAUT",
        astronaut_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            UPDATE PILOT_ASTRONAUT
            SET Flight_Hours = :flight_hours
            WHERE AstronautID = :astronaut_id
            """,
            {
                "flight_hours": pilot.Flight_Hours,
                "astronaut_id": astronaut_id
            }
        )

        connection.commit()

        return get_record_or_404(
            connection,
            "PILOT_ASTRONAUT",
            astronaut_id
        )

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.delete("/pilots/{astronaut_id}")
def delete_pilot(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection,
        "PILOT_ASTRONAUT",
        astronaut_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            DELETE FROM PILOT_ASTRONAUT
            WHERE AstronautID = :astronaut_id
            """,
            {"astronaut_id": astronaut_id}
        )

        connection.commit()

        return {
            "message": "Pilot specialization deleted successfully.",
            "AstronautID": astronaut_id
        }

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


# ==================================================
# 2. MISSION SPECIALIST
# ==================================================

@router.get("/specialists")
def get_specialists(
    science_field: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT
            AstronautID,
            Science_Field
        FROM MISSION_SPECIALIST
        WHERE 1 = 1
    """

    params = {}

    if science_field:
        query += """
            AND LOWER(Science_Field) LIKE :science_field
        """

        params["science_field"] = f"%{science_field.lower()}%"

    query += """
        ORDER BY AstronautID
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    params.update({"skip": skip, "limit": limit})

    return fetch_all(connection, query, params)


@router.get("/specialists/{astronaut_id}")
def get_specialist(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_record_or_404(
        connection,
        "MISSION_SPECIALIST",
        astronaut_id
    )


@router.post("/specialists", status_code=201)
def create_specialist(
    specialist: MissionSpecialistCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO MISSION_SPECIALIST (
                AstronautID,
                Science_Field
            )
            VALUES (
                :astronaut_id,
                :science_field
            )
            """,
            {
                "astronaut_id": specialist.AstronautID,
                "science_field": specialist.Science_Field
            }
        )

        connection.commit()

        return get_record_or_404(
            connection,
            "MISSION_SPECIALIST",
            specialist.AstronautID
        )

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.put("/specialists/{astronaut_id}")
def update_specialist(
    astronaut_id: int,
    specialist: MissionSpecialistUpdate,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection,
        "MISSION_SPECIALIST",
        astronaut_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            UPDATE MISSION_SPECIALIST
            SET Science_Field = :science_field
            WHERE AstronautID = :astronaut_id
            """,
            {
                "science_field": specialist.Science_Field,
                "astronaut_id": astronaut_id
            }
        )

        connection.commit()

        return get_record_or_404(
            connection,
            "MISSION_SPECIALIST",
            astronaut_id
        )

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.delete("/specialists/{astronaut_id}")
def delete_specialist(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection,
        "MISSION_SPECIALIST",
        astronaut_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            DELETE FROM MISSION_SPECIALIST
            WHERE AstronautID = :astronaut_id
            """,
            {"astronaut_id": astronaut_id}
        )

        connection.commit()

        return {
            "message": "Mission specialist deleted successfully.",
            "AstronautID": astronaut_id
        }

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


# ==================================================
# 3. PILOT SPECIALIST
# ==================================================

@router.get("/pilot-specialists")
def get_pilot_specialists(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT
            AstronautID,
            Dual_Cert_Date
        FROM PILOT_SPECIALIST
        ORDER BY Dual_Cert_Date DESC
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    return fetch_all(
        connection,
        query,
        {"skip": skip, "limit": limit}
    )


@router.get("/pilot-specialists/{astronaut_id}")
def get_pilot_specialist(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_record_or_404(
        connection,
        "PILOT_SPECIALIST",
        astronaut_id
    )


@router.post("/pilot-specialists", status_code=201)
def create_pilot_specialist(
    specialist: PilotSpecialistCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO PILOT_SPECIALIST (
                AstronautID,
                Dual_Cert_Date
            )
            VALUES (
                :astronaut_id,
                :dual_cert_date
            )
            """,
            {
                "astronaut_id": specialist.AstronautID,
                "dual_cert_date": specialist.Dual_Cert_Date
            }
        )

        connection.commit()

        return get_record_or_404(
            connection,
            "PILOT_SPECIALIST",
            specialist.AstronautID
        )

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.put("/pilot-specialists/{astronaut_id}")
def update_pilot_specialist(
    astronaut_id: int,
    specialist: PilotSpecialistUpdate,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection,
        "PILOT_SPECIALIST",
        astronaut_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            UPDATE PILOT_SPECIALIST
            SET Dual_Cert_Date = :dual_cert_date
            WHERE AstronautID = :astronaut_id
            """,
            {
                "dual_cert_date": specialist.Dual_Cert_Date,
                "astronaut_id": astronaut_id
            }
        )

        connection.commit()

        return get_record_or_404(
            connection,
            "PILOT_SPECIALIST",
            astronaut_id
        )

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.delete("/pilot-specialists/{astronaut_id}")
def delete_pilot_specialist(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection,
        "PILOT_SPECIALIST",
        astronaut_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            DELETE FROM PILOT_SPECIALIST
            WHERE AstronautID = :astronaut_id
            """,
            {"astronaut_id": astronaut_id}
        )

        connection.commit()

        return {
            "message": "Pilot specialist deleted successfully.",
            "AstronautID": astronaut_id
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()