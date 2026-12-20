import oracledb
from app.utils.oracle_helpers import rows_to_dicts

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from app.database.oracle import get_oracle_connection

from app.schemas.rocket import (
    RocketCreate,
    RocketUpdate,
    RocketResponse,
)


router = APIRouter(
    prefix="/rockets",
    tags=["Rockets"]
)


# ==========================================
# HELPER FUNCTIONS
# ==========================================

# def rows_to_dicts(cursor, rows):

#     columns = [
#         column[0]
#         for column in cursor.description
#     ]

#     return [
#         dict(zip(columns, row))
#         for row in rows
#     ]


def get_rocket_or_404(connection, rocket_id: int):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT
                RocketID,
                Rocket_Name,
                Manufacturer,
                Payload_Capacity,
                Status
            FROM ROCKET
            WHERE RocketID = :rocket_id
            """,
            {
                "rocket_id": rocket_id
            }
        )

        row = cursor.fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Rocket not found."
            )

        return rows_to_dicts(cursor, [row])[0]

    finally:
        cursor.close()


def handle_oracle_error(error):

    error_message = str(error)

    if "ORA-00001" in error_message:
        raise HTTPException(
            status_code=409,
            detail="A rocket with this ID already exists."
        )

    if "ORA-02291" in error_message:
        raise HTTPException(
            status_code=400,
            detail="A referenced database record does not exist."
        )

    if "ORA-02292" in error_message:
        raise HTTPException(
            status_code=409,
            detail="This rocket cannot be deleted because related records depend on it."
        )

    if "ORA-02290" in error_message:
        raise HTTPException(
            status_code=400,
            detail="Rocket data violates a database constraint."
        )

    raise HTTPException(
        status_code=500,
        detail="A rocket database operation failed."
    )


# ==========================================
# GET ALL ROCKETS
# ==========================================

@router.get(
    "/",
    response_model=list[RocketResponse]
)
def get_rockets(

    search: str | None = Query(default=None),

    manufacturer: str | None = Query(default=None),

    status: str | None = Query(default=None),

    min_capacity: float | None = Query(
        default=None,
        gt=0
    ),

    max_capacity: float | None = Query(
        default=None,
        gt=0
    ),

    skip: int = Query(
        default=0,
        ge=0
    ),

    limit: int = Query(
        default=10,
        ge=1,
        le=100
    ),

    connection=Depends(get_oracle_connection)

):

    if (
        min_capacity is not None
        and max_capacity is not None
        and min_capacity > max_capacity
    ):
        raise HTTPException(
            status_code=400,
            detail="Minimum capacity cannot exceed maximum capacity."
        )

    if status is not None and status not in {"Active", "Retired"}:
        raise HTTPException(
            status_code=400,
            detail="Status must be Active or Retired."
        )

    query = """
        SELECT
            RocketID,
            Rocket_Name,
            Manufacturer,
            Payload_Capacity,
            Status
        FROM ROCKET
        WHERE 1 = 1
    """

    params = {}

    if search:
        query += """
            AND (
                LOWER(Rocket_Name) LIKE LOWER(:search)
                OR LOWER(Manufacturer) LIKE LOWER(:search)
            )
        """

        params["search"] = f"%{search.strip()}%"

    if manufacturer:
        query += """
            AND LOWER(Manufacturer) = LOWER(:manufacturer)
        """

        params["manufacturer"] = manufacturer.strip()

    if status:
        query += """
            AND Status = :status
        """

        params["status"] = status

    if min_capacity is not None:
        query += """
            AND Payload_Capacity >= :min_capacity
        """

        params["min_capacity"] = min_capacity

    if max_capacity is not None:
        query += """
            AND Payload_Capacity <= :max_capacity
        """

        params["max_capacity"] = max_capacity

    query += """
        ORDER BY RocketID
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
            detail="Unable to retrieve rockets."
        )

    finally:
        cursor.close()


# ==========================================
# GET ROCKET BY ID
# ==========================================

@router.get(
    "/{rocket_id}",
    response_model=RocketResponse
)
def get_rocket(
    rocket_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_rocket_or_404(
        connection,
        rocket_id
    )


# ==========================================
# CREATE ROCKET
# ==========================================

@router.post(
    "/",
    response_model=RocketResponse,
    status_code=201
)
def create_rocket(
    rocket: RocketCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO ROCKET (
                RocketID,
                Rocket_Name,
                Manufacturer,
                Payload_Capacity,
                Status
            )
            VALUES (
                :rocket_id,
                :rocket_name,
                :manufacturer,
                :payload_capacity,
                :status
            )
            """,
            {
                "rocket_id": rocket.RocketID,
                "rocket_name": rocket.Rocket_Name,
                "manufacturer": rocket.Manufacturer,
                "payload_capacity": rocket.Payload_Capacity,
                "status": rocket.Status,
            }
        )

        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_rocket_or_404(
        connection,
        rocket.RocketID
    )


# ==========================================
# UPDATE ROCKET
# ==========================================

@router.put(
    "/{rocket_id}",
    response_model=RocketResponse
)
def update_rocket(
    rocket_id: int,
    rocket: RocketUpdate,
    connection=Depends(get_oracle_connection)
):

    update_data = rocket.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update."
        )

    get_rocket_or_404(
        connection,
        rocket_id
    )

    allowed_fields = {
        "Rocket_Name",
        "Manufacturer",
        "Payload_Capacity",
        "Status",
    }

    assignments = ", ".join(
        f"{column} = :{column}"
        for column in update_data
        if column in allowed_fields
    )

    update_data["rocket_id"] = rocket_id

    query = f"""
        UPDATE ROCKET
        SET {assignments}
        WHERE RocketID = :rocket_id
    """

    cursor = connection.cursor()

    try:
        cursor.execute(
            query,
            update_data
        )

        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_rocket_or_404(
        connection,
        rocket_id
    )


# ==========================================
# DELETE ROCKET
# ==========================================

@router.delete("/{rocket_id}")
def delete_rocket(
    rocket_id: int,
    connection=Depends(get_oracle_connection)
):

    get_rocket_or_404(
        connection,
        rocket_id
    )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            DELETE FROM ROCKET
            WHERE RocketID = :rocket_id
            """,
            {
                "rocket_id": rocket_id
            }
        )

        connection.commit()

        return {
            "message": "Rocket deleted successfully.",
            "RocketID": rocket_id
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()