import oracledb

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from app.database.oracle import get_oracle_connection

from app.schemas.launch_site import (
    LaunchSiteCreate,
    LaunchSiteUpdate,
    LaunchSiteResponse,
)


router = APIRouter(
    prefix="/launch-sites",
    tags=["Launch Sites"]
)


# ==========================================
# HELPER FUNCTIONS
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


def get_launch_site_or_404(connection, site_id: int):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            SELECT
                SiteID,
                Site_Name,
                Location,
                Country,
                CenterID
            FROM LAUNCH_SITE
            WHERE SiteID = :site_id
            """,
            {
                "site_id": site_id
            }
        )

        row = cursor.fetchone()

        if row is None:

            raise HTTPException(
                status_code=404,
                detail="Launch site not found."
            )

        return rows_to_dicts(
            cursor,
            [row]
        )[0]

    finally:
        cursor.close()


def handle_oracle_error(error):

    error_message = str(error)

    if "ORA-00001" in error_message:

        raise HTTPException(
            status_code=409,
            detail="This launch site ID or control center assignment already exists."
        )

    if "ORA-02291" in error_message:

        raise HTTPException(
            status_code=400,
            detail="The specified control center does not exist."
        )

    if "ORA-02292" in error_message:

        raise HTTPException(
            status_code=409,
            detail="This launch site cannot be deleted because launches depend on it."
        )

    if "ORA-02290" in error_message:

        raise HTTPException(
            status_code=400,
            detail="The supplied data violates a database constraint."
        )

    raise HTTPException(
        status_code=500,
        detail="A launch site database operation failed."
    )


# ==========================================
# GET ALL LAUNCH SITES
# ==========================================

@router.get(
    "/",
    response_model=list[LaunchSiteResponse]
)
def get_launch_sites(

    search: str | None = Query(default=None),

    country: str | None = Query(default=None),

    center_id: int | None = Query(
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

    query = """
        SELECT
            SiteID,
            Site_Name,
            Location,
            Country,
            CenterID
        FROM LAUNCH_SITE
        WHERE 1 = 1
    """

    params = {}

    if search:

        query += """
            AND (
                LOWER(Site_Name) LIKE LOWER(:search)
                OR LOWER(Location) LIKE LOWER(:search)
                OR LOWER(Country) LIKE LOWER(:search)
            )
        """

        params["search"] = f"%{search.strip()}%"

    if country:

        query += """
            AND LOWER(Country) = LOWER(:country)
        """

        params["country"] = country.strip()

    if center_id is not None:

        query += """
            AND CenterID = :center_id
        """

        params["center_id"] = center_id

    query += """
        ORDER BY SiteID
        OFFSET :skip ROWS
        FETCH NEXT :limit ROWS ONLY
    """

    params["skip"] = skip
    params["limit"] = limit

    cursor = connection.cursor()

    try:

        cursor.execute(
            query,
            params
        )

        rows = cursor.fetchall()

        return rows_to_dicts(
            cursor,
            rows
        )

    except oracledb.Error:

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve launch sites."
        )

    finally:
        cursor.close()


# ==========================================
# GET LAUNCH SITE BY ID
# ==========================================

@router.get(
    "/{site_id}",
    response_model=LaunchSiteResponse
)
def get_launch_site(
    site_id: int,
    connection=Depends(get_oracle_connection)
):

    return get_launch_site_or_404(
        connection,
        site_id
    )


# ==========================================
# CREATE LAUNCH SITE
# ==========================================

@router.post(
    "/",
    response_model=LaunchSiteResponse,
    status_code=201
)
def create_launch_site(
    site: LaunchSiteCreate,
    connection=Depends(get_oracle_connection)
):

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            INSERT INTO LAUNCH_SITE (
                SiteID,
                Site_Name,
                Location,
                Country,
                CenterID
            )
            VALUES (
                :site_id,
                :site_name,
                :location,
                :country,
                :center_id
            )
            """,
            {
                "site_id": site.SiteID,
                "site_name": site.Site_Name,
                "location": site.Location,
                "country": site.Country,
                "center_id": site.CenterID,
            }
        )

        connection.commit()

    except oracledb.Error as error:

        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()

    return get_launch_site_or_404(
        connection,
        site.SiteID
    )


# ==========================================
# UPDATE LAUNCH SITE
# ==========================================

@router.put(
    "/{site_id}",
    response_model=LaunchSiteResponse
)
def update_launch_site(
    site_id: int,
    site: LaunchSiteUpdate,
    connection=Depends(get_oracle_connection)
):

    update_data = site.model_dump(
        exclude_unset=True
    )

    if not update_data:

        raise HTTPException(
            status_code=400,
            detail="No fields provided for update."
        )

    get_launch_site_or_404(
        connection,
        site_id
    )

    assignments = ", ".join(
        f"{column} = :{column}"
        for column in update_data
    )

    update_data["site_id"] = site_id

    query = f"""
        UPDATE LAUNCH_SITE
        SET {assignments}
        WHERE SiteID = :site_id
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

    return get_launch_site_or_404(
        connection,
        site_id
    )


# ==========================================
# DELETE LAUNCH SITE
# ==========================================

@router.delete("/{site_id}")
def delete_launch_site(
    site_id: int,
    connection=Depends(get_oracle_connection)
):

    get_launch_site_or_404(
        connection,
        site_id
    )

    cursor = connection.cursor()

    try:

        cursor.execute(
            """
            DELETE FROM LAUNCH_SITE
            WHERE SiteID = :site_id
            """,
            {
                "site_id": site_id
            }
        )

        connection.commit()

        return {
            "message": "Launch site deleted successfully.",
            "SiteID": site_id
        }

    except oracledb.Error as error:

        connection.rollback()
        handle_oracle_error(error)

    finally:
        cursor.close()