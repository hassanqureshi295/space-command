from typing import Optional

from app.utils.oracle_helpers import rows_to_dicts

import oracledb
from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.oracle import get_oracle_connection
from app.schemas.astronaut import (
    AstronautCreate,
    AstronautUpdate,
    AstronautResponse,
)


router = APIRouter(
    prefix="/astronauts",
    tags=["Astronauts"]
)


# ==========================================
# HELPER FUNCTIONS
# ==========================================

# def rows_to_dicts(cursor, rows):
#     columns = [column[0] for column in cursor.description]

#     return [
#         dict(zip(columns, row))
#         for row in rows
#     ]


def get_astronaut_or_404(connection, astronaut_id: int):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT
                AstronautID,
                First_Name,
                Last_Name,
                Date_of_Birth,
                Rank,
                AgencyID
            FROM ASTRONAUT
            WHERE AstronautID = :astronaut_id
            """,
            {"astronaut_id": astronaut_id}
        )

        row = cursor.fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Astronaut not found."
            )

        return rows_to_dicts(cursor, [row])[0]

    finally:
        cursor.close()


def handle_oracle_error(error):

    error_message = str(error)

    if "ORA-00001" in error_message:
        raise HTTPException(
            status_code=409,
            detail="An astronaut with this ID already exists."
        )

    if "ORA-02291" in error_message:
        raise HTTPException(
            status_code=400,
            detail="The specified space agency does not exist."
        )

    if "ORA-02292" in error_message:
        raise HTTPException(
            status_code=409,
            detail="This astronaut cannot be deleted because related records exist."
        )

    if "ORA-02290" in error_message:
        raise HTTPException(
            status_code=400,
            detail="The supplied data violates a database constraint."
        )

    raise HTTPException(
        status_code=500,
        detail="An astronaut database operation failed."
    )


# ==========================================
# GET ALL ASTRONAUTS
# ==========================================

@router.get("/", response_model=list[AstronautResponse])
def get_astronauts(
    search: Optional[str] = Query(default=None),
    agency_id: Optional[int] = Query(default=None, gt=0),
    rank: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT
            AstronautID,
            First_Name,
            Last_Name,
            Date_of_Birth,
            Rank,
            AgencyID
        FROM ASTRONAUT
        WHERE 1 = 1
    """

    params = {}

    if search:
        query += """
            AND (
                LOWER(First_Name) LIKE LOWER(:search)
                OR LOWER(Last_Name) LIKE LOWER(:search)
            )
        """

        params["search"] = f"%{search.strip()}%"

    if agency_id is not None:
        query += """
            AND AgencyID = :agency_id
        """

        params["agency_id"] = agency_id

    if rank:
        query += """
            AND LOWER(Rank) = LOWER(:rank)
        """

        params["rank"] = rank.strip()

    query += """
        ORDER BY AstronautID
        OFFSET :skip ROWS
        FETCH NEXT :limit ROWS ONLY
    """

    params["skip"] = skip
    params["limit"] = limit

    cursor = connection.cursor()

    try:
        cursor.execute(query, params)

        rows = cursor.fetchall()

        return rows_to_dicts(cursor, rows)

    except oracledb.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve astronauts."
        )

    finally:
        cursor.close()


# ==========================================
# GET ASTRONAUT BY ID
# ==========================================

@router.get("/{astronaut_id}", response_model=AstronautResponse)
def get_astronaut(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_astronaut_or_404(
        connection,
        astronaut_id
    )


# ==========================================
# CREATE ASTRONAUT
# ==========================================

@router.post(
    "/",
    response_model=AstronautResponse,
    status_code=201
)
def create_astronaut(
    astronaut: AstronautCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO ASTRONAUT (
                AstronautID,
                First_Name,
                Last_Name,
                Date_of_Birth,
                Rank,
                AgencyID
            )
            VALUES (
                :astronaut_id,
                :first_name,
                :last_name,
                :date_of_birth,
                :rank,
                :agency_id
            )
            """,
            {
                "astronaut_id": astronaut.AstronautID,
                "first_name": astronaut.First_Name,
                "last_name": astronaut.Last_Name,
                "date_of_birth": astronaut.Date_of_Birth,
                "rank": astronaut.Rank,
                "agency_id": astronaut.AgencyID,
            }
        )

        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_astronaut_or_404(
        connection,
        astronaut.AstronautID
    )


# ==========================================
# UPDATE ASTRONAUT
# ==========================================

@router.put(
    "/{astronaut_id}",
    response_model=AstronautResponse
)
def update_astronaut(
    astronaut_id: int,
    astronaut: AstronautUpdate,
    connection=Depends(get_oracle_connection)
):

    update_data = astronaut.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update."
        )

    get_astronaut_or_404(
        connection,
        astronaut_id
    )

    allowed_fields = {
        "First_Name",
        "Last_Name",
        "Date_of_Birth",
        "Rank",
        "AgencyID",
    }

    update_data = {
        key: value
        for key, value in update_data.items()
        if key in allowed_fields
    }

    assignments = ", ".join(
        f"{column} = :{column}"
        for column in update_data
    )

    update_data["astronaut_id"] = astronaut_id

    query = f"""
        UPDATE ASTRONAUT
        SET {assignments}
        WHERE AstronautID = :astronaut_id
    """

    cursor = connection.cursor()

    try:
        cursor.execute(query, update_data)

        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_astronaut_or_404(
        connection,
        astronaut_id
    )


# ==========================================
# DELETE ASTRONAUT
# ==========================================

@router.delete("/{astronaut_id}")
def delete_astronaut(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    get_astronaut_or_404(
        connection,
        astronaut_id
    )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            DELETE FROM ASTRONAUT
            WHERE AstronautID = :astronaut_id
            """,
            {"astronaut_id": astronaut_id}
        )

        connection.commit()

        return {
            "message": "Astronaut deleted successfully.",
            "AstronautID": astronaut_id
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()