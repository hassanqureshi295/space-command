import oracledb

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from app.database.oracle import get_oracle_connection

from app.schemas.astronaut_nationality import (
    NationalityCreate,
    NationalityUpdate,
    NationalityResponse,
)


router = APIRouter(
    prefix="/astronauts/{astronaut_id}/nationalities",
    tags=["Astronaut Nationalities"]
)


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def get_nationalities_or_404(connection, astronaut_id: int):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT AstronautID, Nationality
            FROM ASTRONAUT_NATIONALITY
            WHERE AstronautID = :astronaut_id
            ORDER BY Nationality
            """,
            {
                "astronaut_id": astronaut_id
            }
        )

        rows = cursor.fetchall()

        return [
            {
                "AstronautID": row[0],
                "Nationality": row[1]
            }
            for row in rows
        ]

    finally:
        cursor.close()


def check_astronaut_exists(connection, astronaut_id: int):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT AstronautID
            FROM ASTRONAUT
            WHERE AstronautID = :astronaut_id
            """,
            {
                "astronaut_id": astronaut_id
            }
        )

        if cursor.fetchone() is None:
            raise HTTPException(
                status_code=404,
                detail="Astronaut not found."
            )

    finally:
        cursor.close()


def check_nationality_exists(
    connection,
    astronaut_id: int,
    nationality: str
):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT AstronautID
            FROM ASTRONAUT_NATIONALITY
            WHERE AstronautID = :astronaut_id
            AND Nationality = :nationality
            """,
            {
                "astronaut_id": astronaut_id,
                "nationality": nationality
            }
        )

        if cursor.fetchone() is None:
            raise HTTPException(
                status_code=404,
                detail="Nationality record not found."
            )

    finally:
        cursor.close()


def handle_oracle_error(error):

    error_message = str(error)

    if "ORA-00001" in error_message:
        raise HTTPException(
            status_code=409,
            detail="This nationality already exists for the astronaut."
        )

    if "ORA-02291" in error_message:
        raise HTTPException(
            status_code=404,
            detail="Astronaut does not exist."
        )

    if "ORA-02292" in error_message:
        raise HTTPException(
            status_code=409,
            detail="This record is referenced by another database record."
        )

    raise HTTPException(
        status_code=500,
        detail="A nationality database operation failed."
    )


# ==========================================
# GET ALL NATIONALITIES OF AN ASTRONAUT
# ==========================================

@router.get(
    "/",
    response_model=list[NationalityResponse]
)
def get_astronaut_nationalities(
    astronaut_id: int,
    connection=Depends(get_oracle_connection)
):

    check_astronaut_exists(
        connection,
        astronaut_id
    )

    return get_nationalities_or_404(
        connection,
        astronaut_id
    )


# ==========================================
# ADD NATIONALITY
# ==========================================

@router.post(
    "/",
    response_model=NationalityResponse,
    status_code=201
)
def add_astronaut_nationality(
    astronaut_id: int,
    nationality: NationalityCreate,
    connection=Depends(get_oracle_connection)
):

    check_astronaut_exists(
        connection,
        astronaut_id
    )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO ASTRONAUT_NATIONALITY (
                AstronautID,
                Nationality
            )
            VALUES (
                :astronaut_id,
                :nationality
            )
            """,
            {
                "astronaut_id": astronaut_id,
                "nationality": nationality.Nationality.strip()
            }
        )

        connection.commit()

        return {
            "AstronautID": astronaut_id,
            "Nationality": nationality.Nationality.strip()
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()


# ==========================================
# UPDATE NATIONALITY
# ==========================================

@router.put(
    "/{nationality}",
    response_model=NationalityResponse
)
def update_astronaut_nationality(
    astronaut_id: int,
    nationality: str,
    updated_data: NationalityUpdate,
    connection=Depends(get_oracle_connection)
):

    check_astronaut_exists(
        connection,
        astronaut_id
    )

    check_nationality_exists(
        connection,
        astronaut_id,
        nationality
    )

    new_nationality = updated_data.New_Nationality.strip()

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            UPDATE ASTRONAUT_NATIONALITY
            SET Nationality = :new_nationality
            WHERE AstronautID = :astronaut_id
            AND Nationality = :old_nationality
            """,
            {
                "new_nationality": new_nationality,
                "astronaut_id": astronaut_id,
                "old_nationality": nationality
            }
        )

        connection.commit()

        return {
            "AstronautID": astronaut_id,
            "Nationality": new_nationality
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()


# ==========================================
# DELETE NATIONALITY
# ==========================================

@router.delete("/{nationality}")
def delete_astronaut_nationality(
    astronaut_id: int,
    nationality: str,
    connection=Depends(get_oracle_connection)
):

    check_astronaut_exists(
        connection,
        astronaut_id
    )

    check_nationality_exists(
        connection,
        astronaut_id,
        nationality
    )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            DELETE FROM ASTRONAUT_NATIONALITY
            WHERE AstronautID = :astronaut_id
            AND Nationality = :nationality
            """,
            {
                "astronaut_id": astronaut_id,
                "nationality": nationality
            }
        )

        connection.commit()

        return {
            "message": "Nationality deleted successfully.",
            "AstronautID": astronaut_id,
            "Nationality": nationality
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()