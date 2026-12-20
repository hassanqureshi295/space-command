from fastapi import APIRouter, Depends, HTTPException
import oracledb
from app.utils.oracle_helpers import rows_to_dicts

from app.database.oracle import get_oracle_connection
from app.schemas.mission import (
    MissionCreate,
    MissionUpdate,
    MissionResponse,
)

router = APIRouter(
    prefix="/api/missions",
    tags=["Missions"],
)


# def format_mission(row, cursor):
#     """Convert an Oracle query row into a dictionary."""
#     columns = [column[0] for column in cursor.description]
#     return dict(zip(columns, row))

def format_mission(row, cursor):
    """Convert an Oracle query row into an API-compatible dictionary."""
    return rows_to_dicts(cursor, [row])[0]


@router.get("/", response_model=list[MissionResponse])
def get_missions(connection=Depends(get_oracle_connection)):

    cursor = connection.cursor()

    try:
        cursor.execute("""
            SELECT
                MissionID,
                Mission_Name,
                Objective,
                Mission_Type,
                Start_Date,
                Status,
                AgencyID
            FROM MISSION
            ORDER BY MissionID
        """)

        rows = cursor.fetchall()

        return [
            format_mission(row, cursor)
            for row in rows
        ]

    finally:
        cursor.close()


@router.get("/{mission_id}", response_model=MissionResponse)
def get_mission(
    mission_id: int,
    connection=Depends(get_oracle_connection),
):

    cursor = connection.cursor()

    try:
        cursor.execute("""
            SELECT
                MissionID,
                Mission_Name,
                Objective,
                Mission_Type,
                Start_Date,
                Status,
                AgencyID
            FROM MISSION
            WHERE MissionID = :mission_id
        """, {"mission_id": mission_id})

        row = cursor.fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Mission not found.",
            )

        return format_mission(row, cursor)

    finally:
        cursor.close()


@router.post("/", response_model=MissionResponse, status_code=201)
def create_mission(
    mission: MissionCreate,
    connection=Depends(get_oracle_connection),
):

    cursor = connection.cursor()

    try:
        cursor.execute("""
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
                :MissionID,
                :Mission_Name,
                :Objective,
                :Mission_Type,
                :Start_Date,
                :Status,
                :AgencyID
            )
        """, mission.model_dump())

        connection.commit()

        cursor.execute("""
            SELECT
                MissionID,
                Mission_Name,
                Objective,
                Mission_Type,
                Start_Date,
                Status,
                AgencyID
            FROM MISSION
            WHERE MissionID = :mission_id
        """, {"mission_id": mission.MissionID})

        row = cursor.fetchone()

        return format_mission(row, cursor)

    except oracledb.IntegrityError:
        connection.rollback()

        raise HTTPException(
            status_code=409,
            detail="Mission could not be created. Check that the MissionID is unique and AgencyID references an existing agency.",
        )

    finally:
        cursor.close()


@router.put("/{mission_id}", response_model=MissionResponse)
def update_mission(
    mission_id: int,
    mission: MissionUpdate,
    connection=Depends(get_oracle_connection),
):

    cursor = connection.cursor()

    try:
        cursor.execute("""
            UPDATE MISSION
            SET
                Mission_Name = :Mission_Name,
                Objective = :Objective,
                Mission_Type = :Mission_Type,
                Start_Date = :Start_Date,
                Status = :Status,
                AgencyID = :AgencyID
            WHERE MissionID = :MissionID
        """, {
            **mission.model_dump(),
            "MissionID": mission_id,
        })

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Mission not found.",
            )

        connection.commit()

        cursor.execute("""
            SELECT
                MissionID,
                Mission_Name,
                Objective,
                Mission_Type,
                Start_Date,
                Status,
                AgencyID
            FROM MISSION
            WHERE MissionID = :mission_id
        """, {"mission_id": mission_id})

        row = cursor.fetchone()

        return format_mission(row, cursor)

    except oracledb.IntegrityError:
        connection.rollback()

        raise HTTPException(
            status_code=409,
            detail="Update failed. Check that AgencyID references an existing agency.",
        )

    finally:
        cursor.close()


@router.delete("/{mission_id}")
def delete_mission(
    mission_id: int,
    connection=Depends(get_oracle_connection),
):

    cursor = connection.cursor()

    try:
        cursor.execute("""
            DELETE FROM MISSION
            WHERE MissionID = :mission_id
        """, {"mission_id": mission_id})

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Mission not found.",
            )

        connection.commit()

        return {
            "message": "Mission deleted successfully.",
            "MissionID": mission_id,
        }

    except oracledb.IntegrityError:
        connection.rollback()

        raise HTTPException(
            status_code=409,
            detail="Cannot delete this mission because other records depend on it.",
        )

    finally:
        cursor.close()