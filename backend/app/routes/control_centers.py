import oracledb

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from app.database.oracle import get_oracle_connection

from app.schemas.control_center import (
    ControlCenterCreate,
    ControlCenterUpdate,
    ControlCenterResponse,
    ContactCreate,
    ContactUpdate,
    ContactResponse,
)


router = APIRouter(
    prefix="/control-centers",
    tags=["Control Centers"]
)


# ==========================================
# GENERAL HELPER FUNCTIONS
# ==========================================

def rows_to_dicts(cursor, rows):
    columns = [
        column[0]
        for column in cursor.description
    ]

    return [
        dict(zip(columns, row))
        for row in rows
    ]


def handle_oracle_error(error):
    error_message = str(error)

    if "ORA-00001" in error_message:
        raise HTTPException(
            status_code=409,
            detail="This record already exists."
        )

    if "ORA-02291" in error_message:
        raise HTTPException(
            status_code=404,
            detail="The referenced control center does not exist."
        )

    if "ORA-02292" in error_message:
        raise HTTPException(
            status_code=409,
            detail="This record cannot be deleted because related records exist."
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
# CONTROL CENTER HELPERS
# ==========================================

def get_center_or_404(connection, center_id: int):
    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT
                CenterID,
                Center_Name,
                Staff_Count
            FROM CONTROL_CENTER
            WHERE CenterID = :center_id
            """,
            {
                "center_id": center_id
            }
        )

        row = cursor.fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Control center not found."
            )

        return rows_to_dicts(cursor, [row])[0]

    finally:
        cursor.close()


def check_contact_exists(
    connection,
    center_id: int,
    contact_no: str
):
    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT CenterID
            FROM CONTROL_CENTER_CONTACT
            WHERE CenterID = :center_id
            AND Contact_No = :contact_no
            """,
            {
                "center_id": center_id,
                "contact_no": contact_no
            }
        )

        if cursor.fetchone() is None:
            raise HTTPException(
                status_code=404,
                detail="Contact number not found."
            )

    finally:
        cursor.close()


# ==========================================
# GET ALL CONTROL CENTERS
# ==========================================

@router.get(
    "/",
    response_model=list[ControlCenterResponse]
)
def get_control_centers(
    search: str | None = Query(default=None),
    min_staff: int | None = Query(default=None, ge=0),
    max_staff: int | None = Query(default=None, ge=0),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    connection=Depends(get_oracle_connection)
):

    if (
        min_staff is not None
        and max_staff is not None
        and min_staff > max_staff
    ):
        raise HTTPException(
            status_code=400,
            detail="Minimum staff cannot exceed maximum staff."
        )

    query = """
        SELECT
            CenterID,
            Center_Name,
            Staff_Count
        FROM CONTROL_CENTER
        WHERE 1 = 1
    """

    params = {}

    if search:
        query += """
            AND LOWER(Center_Name) LIKE LOWER(:search)
        """

        params["search"] = f"%{search.strip()}%"

    if min_staff is not None:
        query += """
            AND Staff_Count >= :min_staff
        """

        params["min_staff"] = min_staff

    if max_staff is not None:
        query += """
            AND Staff_Count <= :max_staff
        """

        params["max_staff"] = max_staff

    query += """
        ORDER BY CenterID
        OFFSET :skip ROWS
        FETCH NEXT :limit ROWS ONLY
    """

    params["skip"] = skip
    params["limit"] = limit

    cursor = connection.cursor()

    try:
        cursor.execute(query, params)

        return rows_to_dicts(
            cursor,
            cursor.fetchall()
        )

    except oracledb.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve control centers."
        )

    finally:
        cursor.close()


# ==========================================
# GET CONTROL CENTER BY ID
# ==========================================

@router.get(
    "/{center_id}",
    response_model=ControlCenterResponse
)
def get_control_center(
    center_id: int,
    connection=Depends(get_oracle_connection)
):
    return get_center_or_404(
        connection,
        center_id
    )


# ==========================================
# CREATE CONTROL CENTER
# ==========================================

@router.post(
    "/",
    response_model=ControlCenterResponse,
    status_code=201
)
def create_control_center(
    center: ControlCenterCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO CONTROL_CENTER (
                CenterID,
                Center_Name,
                Staff_Count
            )
            VALUES (
                :center_id,
                :center_name,
                :staff_count
            )
            """,
            {
                "center_id": center.CenterID,
                "center_name": center.Center_Name,
                "staff_count": center.Staff_Count
            }
        )

        connection.commit()

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_center_or_404(
        connection,
        center.CenterID
    )


# ==========================================
# UPDATE CONTROL CENTER
# ==========================================

@router.put(
    "/{center_id}",
    response_model=ControlCenterResponse
)
def update_control_center(
    center_id: int,
    center: ControlCenterUpdate,
    connection=Depends(get_oracle_connection)
):

    update_data = center.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update."
        )

    get_center_or_404(
        connection,
        center_id
    )

    assignments = ", ".join(
        f"{column} = :{column}"
        for column in update_data
    )

    update_data["center_id"] = center_id

    query = f"""
        UPDATE CONTROL_CENTER
        SET {assignments}
        WHERE CenterID = :center_id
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

    return get_center_or_404(
        connection,
        center_id
    )


# ==========================================
# DELETE CONTROL CENTER
# ==========================================

@router.delete("/{center_id}")
def delete_control_center(
    center_id: int,
    connection=Depends(get_oracle_connection)
):

    get_center_or_404(
        connection,
        center_id
    )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            DELETE FROM CONTROL_CENTER
            WHERE CenterID = :center_id
            """,
            {
                "center_id": center_id
            }
        )

        connection.commit()

        return {
            "message": "Control center deleted successfully.",
            "CenterID": center_id
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()


# ==========================================
# GET ALL CONTACT NUMBERS
# ==========================================

@router.get(
    "/{center_id}/contacts",
    response_model=list[ContactResponse]
)
def get_center_contacts(
    center_id: int,
    connection=Depends(get_oracle_connection)
):

    get_center_or_404(
        connection,
        center_id
    )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT
                CenterID,
                Contact_No
            FROM CONTROL_CENTER_CONTACT
            WHERE CenterID = :center_id
            ORDER BY Contact_No
            """,
            {
                "center_id": center_id
            }
        )

        return rows_to_dicts(
            cursor,
            cursor.fetchall()
        )

    except oracledb.Error:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve contact numbers."
        )

    finally:
        cursor.close()


# ==========================================
# ADD CONTACT NUMBER
# ==========================================

@router.post(
    "/{center_id}/contacts",
    response_model=ContactResponse,
    status_code=201
)
def add_center_contact(
    center_id: int,
    contact: ContactCreate,
    connection=Depends(get_oracle_connection)
):

    get_center_or_404(
        connection,
        center_id
    )

    contact_no = contact.Contact_No.strip()

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO CONTROL_CENTER_CONTACT (
                CenterID,
                Contact_No
            )
            VALUES (
                :center_id,
                :contact_no
            )
            """,
            {
                "center_id": center_id,
                "contact_no": contact_no
            }
        )

        connection.commit()

        return {
            "CenterID": center_id,
            "Contact_No": contact_no
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()


# ==========================================
# UPDATE CONTACT NUMBER
# ==========================================

@router.put(
    "/{center_id}/contacts/{contact_no}",
    response_model=ContactResponse
)
def update_center_contact(
    center_id: int,
    contact_no: str,
    updated_contact: ContactUpdate,
    connection=Depends(get_oracle_connection)
):

    get_center_or_404(
        connection,
        center_id
    )

    check_contact_exists(
        connection,
        center_id,
        contact_no
    )

    new_contact_no = updated_contact.New_Contact_No.strip()

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            UPDATE CONTROL_CENTER_CONTACT
            SET Contact_No = :new_contact_no
            WHERE CenterID = :center_id
            AND Contact_No = :old_contact_no
            """,
            {
                "new_contact_no": new_contact_no,
                "center_id": center_id,
                "old_contact_no": contact_no
            }
        )

        connection.commit()

        return {
            "CenterID": center_id,
            "Contact_No": new_contact_no
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()


# ==========================================
# DELETE CONTACT NUMBER
# ==========================================

@router.delete(
    "/{center_id}/contacts/{contact_no}"
)
def delete_center_contact(
    center_id: int,
    contact_no: str,
    connection=Depends(get_oracle_connection)
):

    get_center_or_404(
        connection,
        center_id
    )

    check_contact_exists(
        connection,
        center_id,
        contact_no
    )

    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            DELETE FROM CONTROL_CENTER_CONTACT
            WHERE CenterID = :center_id
            AND Contact_No = :contact_no
            """,
            {
                "center_id": center_id,
                "contact_no": contact_no
            }
        )

        connection.commit()

        return {
            "message": "Contact number deleted successfully.",
            "CenterID": center_id,
            "Contact_No": contact_no
        }

    except oracledb.Error as error:
        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()