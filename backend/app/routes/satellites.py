import oracledb

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.oracle import get_oracle_connection

from app.schemas.satellite import (
    SatelliteCreate,
    SatelliteUpdate
)

from app.utils.oracle_helpers import fetch_all, fetch_one


router = APIRouter(
    prefix="/satellites",
    tags=["Satellite Management"]
)


# ==========================================
# HELPER
# ==========================================

def get_satellite_or_404(connection, satellite_id):

    satellite = fetch_one(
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
        WHERE SatelliteID = :satellite_id
        """,
        {"satellite_id": satellite_id}
    )

    if not satellite:
        raise HTTPException(
            status_code=404,
            detail="Satellite not found."
        )

    return satellite


# ==========================================
# GET ALL SATELLITES
# ==========================================

@router.get("/")
def get_satellites(
    search: str | None = None,
    satellite_type: str | None = None,
    orbit_type: str | None = None,
    mission_id: int | None = Query(default=None, gt=0),
    customer_id: int | None = Query(default=None, gt=0),
    min_weight: float | None = Query(default=None, gt=0),
    max_weight: float | None = Query(default=None, gt=0),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    if (
        min_weight is not None
        and max_weight is not None
        and min_weight > max_weight
    ):
        raise HTTPException(
            status_code=400,
            detail="Minimum weight cannot exceed maximum weight."
        )

    query = """
        SELECT
            SatelliteID,
            Satellite_Name,
            Satellite_Type,
            Weight_kg,
            Orbit_Type,
            MissionID,
            CustomerID
        FROM SATELLITE
        WHERE 1 = 1
    """

    params = {}

    if search:
        query += " AND LOWER(Satellite_Name) LIKE :search"
        params["search"] = f"%{search.lower()}%"

    if satellite_type:
        query += " AND LOWER(Satellite_Type) = :satellite_type"
        params["satellite_type"] = satellite_type.lower()

    if orbit_type:
        query += " AND LOWER(Orbit_Type) = :orbit_type"
        params["orbit_type"] = orbit_type.lower()

    if mission_id is not None:
        query += " AND MissionID = :mission_id"
        params["mission_id"] = mission_id

    if customer_id is not None:
        query += " AND CustomerID = :customer_id"
        params["customer_id"] = customer_id

    if min_weight is not None:
        query += " AND Weight_kg >= :min_weight"
        params["min_weight"] = min_weight

    if max_weight is not None:
        query += " AND Weight_kg <= :max_weight"
        params["max_weight"] = max_weight

    query += """
        ORDER BY SatelliteID
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    params.update({"skip": skip, "limit": limit})

    return fetch_all(connection, query, params)


# ==========================================
# GET SATELLITE BY ID
# ==========================================

@router.get("/{satellite_id}")
def get_satellite(
    satellite_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_satellite_or_404(
        connection,
        satellite_id
    )


# ==========================================
# CREATE SATELLITE
# ==========================================

@router.post("/", status_code=201)
def create_satellite(
    satellite: SatelliteCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO SATELLITE (
                SatelliteID,
                Satellite_Name,
                Satellite_Type,
                Weight_kg,
                Orbit_Type,
                MissionID,
                CustomerID
            )
            VALUES (
                :satellite_id,
                :satellite_name,
                :satellite_type,
                :weight,
                :orbit_type,
                :mission_id,
                :customer_id
            )
            """,
            {
                "satellite_id": satellite.SatelliteID,
                "satellite_name": satellite.Satellite_Name,
                "satellite_type": satellite.Satellite_Type,
                "weight": satellite.Weight_kg,
                "orbit_type": satellite.Orbit_Type,
                "mission_id": satellite.MissionID,
                "customer_id": satellite.CustomerID
            }
        )

        connection.commit()

        return get_satellite_or_404(
            connection,
            satellite.SatelliteID
        )

    except oracledb.IntegrityError as error:

        connection.rollback()

        message = str(error)

        if "ORA-00001" in message:
            raise HTTPException(409, "Satellite ID already exists.")

        if "ORA-02291" in message:
            raise HTTPException(
                400,
                "MissionID or CustomerID does not exist."
            )

        if "ORA-02290" in message:
            raise HTTPException(
                400,
                "Satellite violates a database constraint."
            )

        raise HTTPException(400, "Database integrity error.")

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


# ==========================================
# UPDATE SATELLITE
# ==========================================

@router.put("/{satellite_id}")
def update_satellite(
    satellite_id: int,
    satellite: SatelliteUpdate,
    connection=Depends(get_oracle_connection)
):

    get_satellite_or_404(
        connection,
        satellite_id
    )

    data = satellite.model_dump(exclude_unset=True)

    data = {
        key: value
        for key, value in data.items()
        if value is not None
    }

    if not data:
        raise HTTPException(
            status_code=400,
            detail="No valid update data provided."
        )

    assignments = ", ".join(
        f"{column} = :{column}"
        for column in data
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            f"""
            UPDATE SATELLITE
            SET {assignments}
            WHERE SatelliteID = :satellite_id
            """,
            {
                **data,
                "satellite_id": satellite_id
            }
        )

        connection.commit()

        return get_satellite_or_404(
            connection,
            satellite_id
        )

    except oracledb.IntegrityError as error:

        connection.rollback()

        message = str(error)

        if "ORA-02291" in message:
            raise HTTPException(
                400,
                "MissionID or CustomerID does not exist."
            )

        if "ORA-02290" in message:
            raise HTTPException(
                400,
                "Satellite violates a database constraint."
            )

        raise HTTPException(400, "Database integrity error.")

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


# ==========================================
# DELETE SATELLITE
# ==========================================

@router.delete("/{satellite_id}")
def delete_satellite(
    satellite_id: int,
    connection=Depends(get_oracle_connection)
):

    get_satellite_or_404(
        connection,
        satellite_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            DELETE FROM SATELLITE
            WHERE SatelliteID = :satellite_id
            """,
            {"satellite_id": satellite_id}
        )

        connection.commit()

        return {
            "message": "Satellite deleted successfully.",
            "SatelliteID": satellite_id
        }

    except oracledb.IntegrityError:

        connection.rollback()

        raise HTTPException(
            status_code=409,
            detail="Satellite cannot be deleted because another record references it."
        )

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()