import oracledb

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query
)

from app.database.oracle import get_oracle_connection

from app.schemas.mission_assignment import (
    MissionAssignmentCreate,
    MissionAssignmentUpdate
)

from app.utils.oracle_helpers import fetch_all, fetch_one


router = APIRouter(
    prefix="/mission-assignments",
    tags=["Mission Assignment Management"]
)


# --------------------------------------------------
# HELPER: GET ASSIGNMENT
# --------------------------------------------------

def get_assignment_or_404(
    connection,
    astronaut_id: int,
    mission_id: int
):

    query = """
        SELECT
            AstronautID,
            MissionID,
            Role,
            Assigned_Date
        FROM MISSION_ASSIGNMENT
        WHERE AstronautID = :astronaut_id
          AND MissionID = :mission_id
    """

    assignment = fetch_one(
        connection,
        query,
        {
            "astronaut_id": astronaut_id,
            "mission_id": mission_id
        }
    )

    if not assignment:
        raise HTTPException(
            status_code=404,
            detail="Mission assignment not found."
        )

    return assignment


# --------------------------------------------------
# GET ALL ASSIGNMENTS
# --------------------------------------------------

@router.get("/")
def get_assignments(
    astronaut_id: int | None = Query(default=None, gt=0),
    mission_id: int | None = Query(default=None, gt=0),
    role: str | None = Query(default=None, min_length=1),
    start_date: str | None = None,
    end_date: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT
            AstronautID,
            MissionID,
            Role,
            Assigned_Date
        FROM MISSION_ASSIGNMENT
        WHERE 1 = 1
    """

    params = {}

    if astronaut_id is not None:
        query += " AND AstronautID = :astronaut_id"
        params["astronaut_id"] = astronaut_id

    if mission_id is not None:
        query += " AND MissionID = :mission_id"
        params["mission_id"] = mission_id

    if role:
        query += " AND LOWER(Role) LIKE :role"
        params["role"] = f"%{role.lower()}%"

    if start_date:
        query += " AND Assigned_Date >= TO_DATE(:start_date, 'YYYY-MM-DD')"
        params["start_date"] = start_date

    if end_date:
        query += """
            AND Assigned_Date < TO_DATE(:end_date, 'YYYY-MM-DD') + 1
        """
        params["end_date"] = end_date

    query += """
        ORDER BY Assigned_Date DESC, AstronautID, MissionID
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    params["skip"] = skip
    params["limit"] = limit

    return fetch_all(
        connection,
        query,
        params
    )


# --------------------------------------------------
# GET ASSIGNMENT BY COMPOSITE KEY
# --------------------------------------------------

@router.get("/{astronaut_id}/{mission_id}")
def get_assignment(
    astronaut_id: int,
    mission_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_assignment_or_404(
        connection,
        astronaut_id,
        mission_id
    )


# --------------------------------------------------
# CREATE ASSIGNMENT
# --------------------------------------------------

@router.post("/", status_code=201)
def create_assignment(
    assignment: MissionAssignmentCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO MISSION_ASSIGNMENT (
                AstronautID,
                MissionID,
                Role,
                Assigned_Date
            )
            VALUES (
                :astronaut_id,
                :mission_id,
                :role,
                :assigned_date
            )
            """,
            {
                "astronaut_id": assignment.AstronautID,
                "mission_id": assignment.MissionID,
                "role": assignment.Role,
                "assigned_date": assignment.Assigned_Date
            }
        )

        connection.commit()

        return get_assignment_or_404(
            connection,
            assignment.AstronautID,
            assignment.MissionID
        )

    except oracledb.IntegrityError as error:

        connection.rollback()

        error_message = str(error)

        if "ORA-00001" in error_message:
            raise HTTPException(
                status_code=409,
                detail="This astronaut is already assigned to this mission."
            )

        if "ORA-02291" in error_message:
            raise HTTPException(
                status_code=400,
                detail="Invalid AstronautID or MissionID. The referenced record does not exist."
            )

        raise HTTPException(
            status_code=400,
            detail="Database integrity error while creating assignment."
        )

    except Exception:

        connection.rollback()
        raise

    finally:
        cursor.close()


# --------------------------------------------------
# UPDATE ASSIGNMENT
# --------------------------------------------------

@router.put("/{astronaut_id}/{mission_id}")
def update_assignment(
    astronaut_id: int,
    mission_id: int,
    assignment: MissionAssignmentUpdate,
    connection=Depends(get_oracle_connection)
):

    get_assignment_or_404(
        connection,
        astronaut_id,
        mission_id
    )

    update_data = assignment.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No update data provided."
        )

    update_data = {
        key: value
        for key, value in update_data.items()
        if value is not None
    }

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="At least one valid update value is required."
        )

    assignments = ", ".join(
        f"{column} = :{column}"
        for column in update_data
    )

    query = f"""
        UPDATE MISSION_ASSIGNMENT
        SET {assignments}
        WHERE AstronautID = :astronaut_id
          AND MissionID = :mission_id
    """

    params = {
        **update_data,
        "astronaut_id": astronaut_id,
        "mission_id": mission_id
    }

    cursor = connection.cursor()

    try:

        cursor.execute(query, params)

        connection.commit()

        return get_assignment_or_404(
            connection,
            astronaut_id,
            mission_id
        )

    except oracledb.IntegrityError:

        connection.rollback()

        raise HTTPException(
            status_code=400,
            detail="Assignment update violates a database constraint."
        )

    except Exception:

        connection.rollback()
        raise

    finally:
        cursor.close()


# --------------------------------------------------
# DELETE ASSIGNMENT
# --------------------------------------------------

@router.delete("/{astronaut_id}/{mission_id}")
def delete_assignment(
    astronaut_id: int,
    mission_id: int,
    connection=Depends(get_oracle_connection)
):

    get_assignment_or_404(
        connection,
        astronaut_id,
        mission_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            DELETE FROM MISSION_ASSIGNMENT
            WHERE AstronautID = :astronaut_id
              AND MissionID = :mission_id
            """,
            {
                "astronaut_id": astronaut_id,
                "mission_id": mission_id
            }
        )

        connection.commit()

        return {
            "message": "Mission assignment deleted successfully.",
            "AstronautID": astronaut_id,
            "MissionID": mission_id
        }

    except oracledb.IntegrityError:

        connection.rollback()

        raise HTTPException(
            status_code=409,
            detail="This assignment cannot be deleted because another database record references it."
        )

    except Exception:

        connection.rollback()
        raise

    finally:
        cursor.close()