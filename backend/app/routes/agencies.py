from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from app.utils.oracle_helpers import fetch_one, rows_to_dicts

import oracledb

from app.database.oracle import get_oracle_connection
from app.schemas.agency import (
    AgencyCreate,
    AgencyUpdate,
    AgencyResponse,
)


router = APIRouter(
    prefix="/api/agencies",
    tags=["Space Agencies"]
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


def get_agency_or_404(connection, agency_id: int):
    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT
                AgencyID,
                Agency_Name,
                Country,
                Founded_Year
            FROM SPACE_AGENCY
            WHERE AgencyID = :agency_id
            """,
            {"agency_id": agency_id}
        )

        row = cursor.fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Space agency not found."
            )

        return rows_to_dicts(cursor, [row])[0]

    finally:
        cursor.close()


def get_agency_dependencies(connection, agency_id: int):
    """Count the records that still reference this agency."""

    missions = fetch_one(
        connection,
        "SELECT COUNT(*) AS TOTAL FROM MISSION WHERE AgencyID = :agency_id",
        {"agency_id": agency_id},
    )

    astronauts = fetch_one(
        connection,
        "SELECT COUNT(*) AS TOTAL FROM ASTRONAUT WHERE AgencyID = :agency_id",
        {"agency_id": agency_id},
    )

    return {
        "mission": missions["Total"] if missions else 0,
        "astronaut": astronauts["Total"] if astronauts else 0,
    }


def describe_dependencies(dependencies: dict) -> str:
    parts = [
        f"{count} {name}{'' if count == 1 else 's'}"
        for name, count in dependencies.items()
        if count
    ]

    return " and ".join(parts)


def handle_oracle_error(error):
    error_message = str(error)

    if "ORA-00001" in error_message:
        raise HTTPException(
            status_code=409,
            detail="An agency with this ID already exists."
        )

    if "ORA-02291" in error_message:
        raise HTTPException(
            status_code=400,
            detail="A referenced database record does not exist."
        )

    if "ORA-02292" in error_message:
        raise HTTPException(
            status_code=409,
            detail="This agency cannot be deleted because other records depend on it."
        )

    if "ORA-02290" in error_message:
        raise HTTPException(
            status_code=400,
            detail="The supplied data violates a database constraint."
        )

    raise HTTPException(
        status_code=500,
        detail="A database operation failed."
    )


# ==========================================
# GET ALL AGENCIES
# ==========================================

@router.get("/", response_model=list[AgencyResponse])
def get_agencies(
    search: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=1000, ge=1, le=1000),
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT
            AgencyID,
            Agency_Name,
            Country,
            Founded_Year
        FROM SPACE_AGENCY
        WHERE 1 = 1
    """

    params = {}

    if search:
        query += """
            AND LOWER(Agency_Name) LIKE LOWER(:search)
        """
        params["search"] = f"%{search.strip()}%"

    if country:
        query += """
            AND LOWER(Country) = LOWER(:country)
        """
        params["country"] = country.strip()

    query += """
        ORDER BY AgencyID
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
            detail="Unable to retrieve space agencies."
        )

    finally:
        cursor.close()


# ==========================================
# GET AGENCY BY ID
# ==========================================

@router.get("/{agency_id}", response_model=AgencyResponse)
def get_agency(
    agency_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_agency_or_404(
        connection,
        agency_id
    )


# ==========================================
# CREATE AGENCY
# ==========================================

@router.post(
    "/",
    response_model=AgencyResponse,
    status_code=201
)
def create_agency(
    agency: AgencyCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO SPACE_AGENCY (
                AgencyID,
                Agency_Name,
                Country,
                Founded_Year
            )
            VALUES (
                :agency_id,
                :agency_name,
                :country,
                :founded_year
            )
            """,
            {
                "agency_id": agency.AgencyID,
                "agency_name": agency.Agency_Name,
                "country": agency.Country,
                "founded_year": agency.Founded_Year,
            }
        )

        connection.commit()

        return get_agency_or_404(
            connection,
            agency.AgencyID
        )

    except HTTPException:
        connection.rollback()
        raise

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()


# ==========================================
# UPDATE AGENCY
# ==========================================

@router.put(
    "/{agency_id}",
    response_model=AgencyResponse
)
def update_agency(
    agency_id: int,
    agency: AgencyUpdate,
    connection=Depends(get_oracle_connection)
):

    update_data = agency.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update."
        )

    get_agency_or_404(
        connection,
        agency_id
    )

    allowed_fields = {
        "Agency_Name",
        "Country",
        "Founded_Year"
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

    update_data["agency_id"] = agency_id

    query = f"""
        UPDATE SPACE_AGENCY
        SET {assignments}
        WHERE AgencyID = :agency_id
    """

    cursor = connection.cursor()

    try:
        cursor.execute(query, update_data)

        connection.commit()

        return get_agency_or_404(
            connection,
            agency_id
        )

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()


# ==========================================
# DELETE AGENCY
# ==========================================

@router.delete("/{agency_id}")
def delete_agency(
    agency_id: int,
    connection=Depends(get_oracle_connection)
):

    agency = get_agency_or_404(
        connection,
        agency_id
    )

    dependencies = get_agency_dependencies(
        connection,
        agency_id
    )

    if any(dependencies.values()):
        raise HTTPException(
            status_code=409,
            detail=(
                f"{agency['Agency_Name']} is still linked to "
                f"{describe_dependencies(dependencies)}. "
                "Reassign or delete them first."
            )
        )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            DELETE FROM SPACE_AGENCY
            WHERE AgencyID = :agency_id
            """,
            {"agency_id": agency_id}
        )

        connection.commit()

        return {
            "message": "Space agency deleted successfully.",
            "AgencyID": agency_id
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()