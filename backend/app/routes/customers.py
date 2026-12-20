import oracledb

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.oracle import get_oracle_connection

from app.schemas.customer import (
    PrivateCompanyCreate,
    PrivateCompanyUpdate,
    UniversityCreate,
    UniversityUpdate,
    SatelliteCustomerCreate,
    SatelliteCustomerUpdate
)

from app.utils.oracle_helpers import fetch_all, fetch_one


router = APIRouter(
    prefix="/customers",
    tags=["Customer Management"]
)


# ==========================================
# SHARED HELPERS
# ==========================================

def get_record_or_404(connection, table, id_column, record_id):

    allowed = {
        ("PRIVATE_COMPANY", "CompanyID"),
        ("UNIVERSITY", "UniversityID"),
        ("SATELLITE_CUSTOMER", "CustomerID")
    }

    if (table, id_column) not in allowed:
        raise ValueError("Invalid table configuration.")

    query = f"""
        SELECT *
        FROM {table}
        WHERE {id_column} = :record_id
    """

    record = fetch_one(
        connection,
        query,
        {"record_id": record_id}
    )

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Record not found."
        )

    return record


def handle_integrity_error(error):

    message = str(error)

    if "ORA-00001" in message:
        raise HTTPException(
            status_code=409,
            detail="A record with this ID already exists."
        )

    if "ORA-02291" in message:
        raise HTTPException(
            status_code=400,
            detail="Referenced company or university does not exist."
        )

    if "ORA-02292" in message:
        raise HTTPException(
            status_code=409,
            detail="This record is referenced by another database record."
        )

    if "ORA-02290" in message:
        raise HTTPException(
            status_code=400,
            detail="Record violates a database constraint."
        )

    raise HTTPException(
        status_code=400,
        detail="Database integrity error."
    )


# ==========================================
# PRIVATE COMPANY
# ==========================================

@router.get("/companies")
def get_companies(
    search: str | None = None,
    country: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT CompanyID, Company_Name, Country
        FROM PRIVATE_COMPANY
        WHERE 1 = 1
    """

    params = {}

    if search:
        query += " AND LOWER(Company_Name) LIKE :search"
        params["search"] = f"%{search.lower()}%"

    if country:
        query += " AND LOWER(Country) = :country"
        params["country"] = country.lower()

    query += """
        ORDER BY CompanyID
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    params.update({"skip": skip, "limit": limit})

    return fetch_all(connection, query, params)


@router.get("/companies/{company_id}")
def get_company(
    company_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_record_or_404(
        connection,
        "PRIVATE_COMPANY",
        "CompanyID",
        company_id
    )


@router.post("/companies", status_code=201)
def create_company(
    company: PrivateCompanyCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO PRIVATE_COMPANY (
                CompanyID, Company_Name, Country
            )
            VALUES (
                :company_id, :company_name, :country
            )
            """,
            {
                "company_id": company.CompanyID,
                "company_name": company.Company_Name,
                "country": company.Country
            }
        )

        connection.commit()

        return get_record_or_404(
            connection,
            "PRIVATE_COMPANY",
            "CompanyID",
            company.CompanyID
        )

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.put("/companies/{company_id}")
def update_company(
    company_id: int,
    company: PrivateCompanyUpdate,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection, "PRIVATE_COMPANY", "CompanyID", company_id
    )

    data = company.model_dump(exclude_unset=True)

    data = {key: value for key, value in data.items() if value is not None}

    if not data:
        raise HTTPException(400, "No valid update data provided.")

    assignments = ", ".join(
        f"{key} = :{key}" for key in data
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            f"""
            UPDATE PRIVATE_COMPANY
            SET {assignments}
            WHERE CompanyID = :company_id
            """,
            {**data, "company_id": company_id}
        )

        connection.commit()

        return get_record_or_404(
            connection, "PRIVATE_COMPANY", "CompanyID", company_id
        )

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.delete("/companies/{company_id}")
def delete_company(
    company_id: int,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection, "PRIVATE_COMPANY", "CompanyID", company_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            "DELETE FROM PRIVATE_COMPANY WHERE CompanyID = :id",
            {"id": company_id}
        )

        connection.commit()

        return {"message": "Private company deleted successfully."}

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


# ==========================================
# UNIVERSITY
# ==========================================

@router.get("/universities")
def get_universities(
    search: str | None = None,
    country: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT UniversityID, University_Name, Country
        FROM UNIVERSITY
        WHERE 1 = 1
    """

    params = {}

    if search:
        query += " AND LOWER(University_Name) LIKE :search"
        params["search"] = f"%{search.lower()}%"

    if country:
        query += " AND LOWER(Country) = :country"
        params["country"] = country.lower()

    query += """
        ORDER BY UniversityID
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    params.update({"skip": skip, "limit": limit})

    return fetch_all(connection, query, params)


@router.get("/universities/{university_id}")
def get_university(
    university_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_record_or_404(
        connection, "UNIVERSITY", "UniversityID", university_id
    )


@router.post("/universities", status_code=201)
def create_university(
    university: UniversityCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO UNIVERSITY (
                UniversityID, University_Name, Country
            )
            VALUES (
                :university_id, :university_name, :country
            )
            """,
            {
                "university_id": university.UniversityID,
                "university_name": university.University_Name,
                "country": university.Country
            }
        )

        connection.commit()

        return get_record_or_404(
            connection, "UNIVERSITY", "UniversityID", university.UniversityID
        )

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.put("/universities/{university_id}")
def update_university(
    university_id: int,
    university: UniversityUpdate,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection, "UNIVERSITY", "UniversityID", university_id
    )

    data = university.model_dump(exclude_unset=True)

    data = {key: value for key, value in data.items() if value is not None}

    if not data:
        raise HTTPException(400, "No valid update data provided.")

    assignments = ", ".join(
        f"{key} = :{key}" for key in data
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            f"""
            UPDATE UNIVERSITY
            SET {assignments}
            WHERE UniversityID = :university_id
            """,
            {**data, "university_id": university_id}
        )

        connection.commit()

        return get_record_or_404(
            connection, "UNIVERSITY", "UniversityID", university_id
        )

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.delete("/universities/{university_id}")
def delete_university(
    university_id: int,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection, "UNIVERSITY", "UniversityID", university_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            "DELETE FROM UNIVERSITY WHERE UniversityID = :id",
            {"id": university_id}
        )

        connection.commit()

        return {"message": "University deleted successfully."}

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


# ==========================================
# SATELLITE CUSTOMER
# ==========================================

@router.get("/satellite-customers")
def get_customers(
    company_id: int | None = Query(default=None, gt=0),
    university_id: int | None = Query(default=None, gt=0),
    search: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT
            CustomerID,
            Contact_Email,
            CompanyID,
            UniversityID
        FROM SATELLITE_CUSTOMER
        WHERE 1 = 1
    """

    params = {}

    if company_id is not None:
        query += " AND CompanyID = :company_id"
        params["company_id"] = company_id

    if university_id is not None:
        query += " AND UniversityID = :university_id"
        params["university_id"] = university_id

    if search:
        query += " AND LOWER(Contact_Email) LIKE :search"
        params["search"] = f"%{search.lower()}%"

    query += """
        ORDER BY CustomerID
        OFFSET :skip ROWS FETCH NEXT :limit ROWS ONLY
    """

    params.update({"skip": skip, "limit": limit})

    return fetch_all(connection, query, params)


@router.get("/satellite-customers/{customer_id}")
def get_customer(
    customer_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_record_or_404(
        connection, "SATELLITE_CUSTOMER", "CustomerID", customer_id
    )


@router.post("/satellite-customers", status_code=201)
def create_customer(
    customer: SatelliteCustomerCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO SATELLITE_CUSTOMER (
                CustomerID,
                Contact_Email,
                CompanyID,
                UniversityID
            )
            VALUES (
                :customer_id,
                :email,
                :company_id,
                :university_id
            )
            """,
            {
                "customer_id": customer.CustomerID,
                "email": str(customer.Contact_Email),
                "company_id": customer.CompanyID,
                "university_id": customer.UniversityID
            }
        )

        connection.commit()

        return get_record_or_404(
            connection, "SATELLITE_CUSTOMER", "CustomerID", customer.CustomerID
        )

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.put("/satellite-customers/{customer_id}")
def update_customer(
    customer_id: int,
    customer: SatelliteCustomerUpdate,
    connection=Depends(get_oracle_connection)
):

    existing = get_record_or_404(
        connection, "SATELLITE_CUSTOMER", "CustomerID", customer_id
    )

    data = customer.model_dump(exclude_unset=True)

    if not data:
        raise HTTPException(400, "No update data provided.")

    updated = {
        "Contact_Email": data.get(
            "Contact_Email",
            existing["CONTACT_EMAIL"]
        ),
        "CompanyID": data.get(
            "CompanyID",
            existing["COMPANYID"]
        ),
        "UniversityID": data.get(
            "UniversityID",
            existing["UNIVERSITYID"]
        )
    }

    if (updated["CompanyID"] is None) == (updated["UniversityID"] is None):
        raise HTTPException(
            status_code=400,
            detail="A customer must belong to exactly one company or university."
        )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            UPDATE SATELLITE_CUSTOMER
            SET
                Contact_Email = :email,
                CompanyID = :company_id,
                UniversityID = :university_id
            WHERE CustomerID = :customer_id
            """,
            {
                "email": str(updated["Contact_Email"]),
                "company_id": updated["CompanyID"],
                "university_id": updated["UniversityID"],
                "customer_id": customer_id
            }
        )

        connection.commit()

        return get_record_or_404(
            connection, "SATELLITE_CUSTOMER", "CustomerID", customer_id
        )

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()


@router.delete("/satellite-customers/{customer_id}")
def delete_customer(
    customer_id: int,
    connection=Depends(get_oracle_connection)
):

    get_record_or_404(
        connection, "SATELLITE_CUSTOMER", "CustomerID", customer_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            "DELETE FROM SATELLITE_CUSTOMER WHERE CustomerID = :id",
            {"id": customer_id}
        )

        connection.commit()

        return {"message": "Satellite customer deleted successfully."}

    except oracledb.IntegrityError as error:
        connection.rollback()
        handle_integrity_error(error)

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()