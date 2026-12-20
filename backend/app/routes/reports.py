from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.oracle import get_oracle_connection
from app.utils.oracle_helpers import fetch_all


router = APIRouter(
    prefix="/reports",
    tags=["Reports"]
)


# ---------------------------------------------------------
# 1. LAUNCH HISTORY REPORT
# ---------------------------------------------------------

@router.get("/launch-history")
def launch_history_report(
    start_date: date | None = None,
    end_date: date | None = None,
    result: str | None = Query(
        default=None,
        pattern="^(Success|Failure|Delayed)$"
    ),
    mission_id: int | None = Query(default=None, gt=0),
    limit: int = Query(default=50, ge=1, le=500),
    connection=Depends(get_oracle_connection)
):

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date."
        )

    conditions = []
    params = {"limit": limit}

    if start_date:
        conditions.append("L.Launch_Date >= :start_date")
        params["start_date"] = start_date

    if end_date:
        conditions.append("L.Launch_Date < :end_date + 1")
        params["end_date"] = end_date

    if result:
        conditions.append("L.Result = :result")
        params["result"] = result

    if mission_id:
        conditions.append("L.MissionID = :mission_id")
        params["mission_id"] = mission_id

    where_clause = ""

    if conditions:
        where_clause = "WHERE " + " AND ".join(conditions)

    query = f"""
        SELECT
            L.MissionID,
            L.Launch_No,
            M.Mission_Name,
            L.Launch_Date,
            L.Launch_Time,
            L.Result,
            R.Rocket_Name,
            S.Site_Name,
            S.Country
        FROM LAUNCH L
        JOIN MISSION M
            ON L.MissionID = M.MissionID
        JOIN ROCKET R
            ON L.RocketID = R.RocketID
        JOIN LAUNCH_SITE S
            ON L.SiteID = S.SiteID
        {where_clause}
        ORDER BY L.Launch_Date DESC
        FETCH FIRST :limit ROWS ONLY
    """

    rows = fetch_all(connection, query, params)

    return {
        "total_records": len(rows),
        "filters": {
            "start_date": start_date,
            "end_date": end_date,
            "result": result,
            "mission_id": mission_id
        },
        "data": rows
    }


# ---------------------------------------------------------
# 2. MISSION PERFORMANCE REPORT
# ---------------------------------------------------------

@router.get("/mission-performance")
def mission_performance_report(
    agency_id: int | None = Query(default=None, gt=0),
    status: str | None = Query(
        default=None,
        pattern="^(Active|Completed|Failed)$"
    ),
    connection=Depends(get_oracle_connection)
):

    conditions = []
    params = {}

    if agency_id:
        conditions.append("M.AgencyID = :agency_id")
        params["agency_id"] = agency_id

    if status:
        conditions.append("M.Status = :status")
        params["status"] = status

    where_clause = ""

    if conditions:
        where_clause = "WHERE " + " AND ".join(conditions)

    query = f"""
        SELECT
            M.MissionID,
            M.Mission_Name,
            M.Mission_Type,
            M.Status,
            M.Start_Date,
            A.Agency_Name,

            NVL(L.TOTAL_LAUNCHES, 0) AS TOTAL_LAUNCHES,
            NVL(L.SUCCESSFUL_LAUNCHES, 0) AS SUCCESSFUL_LAUNCHES,
            NVL(L.FAILED_LAUNCHES, 0) AS FAILED_LAUNCHES,
            NVL(L.DELAYED_LAUNCHES, 0) AS DELAYED_LAUNCHES,

            NVL(S.TOTAL_SATELLITES, 0) AS TOTAL_SATELLITES

        FROM MISSION M

        JOIN SPACE_AGENCY A
            ON M.AgencyID = A.AgencyID

        LEFT JOIN (
            SELECT
                MissionID,
                COUNT(*) AS TOTAL_LAUNCHES,
                SUM(CASE WHEN Result = 'Success' THEN 1 ELSE 0 END)
                    AS SUCCESSFUL_LAUNCHES,
                SUM(CASE WHEN Result = 'Failure' THEN 1 ELSE 0 END)
                    AS FAILED_LAUNCHES,
                SUM(CASE WHEN Result = 'Delayed' THEN 1 ELSE 0 END)
                    AS DELAYED_LAUNCHES
            FROM LAUNCH
            GROUP BY MissionID
        ) L
            ON M.MissionID = L.MissionID

        LEFT JOIN (
            SELECT
                MissionID,
                COUNT(*) AS TOTAL_SATELLITES
            FROM SATELLITE
            GROUP BY MissionID
        ) S
            ON M.MissionID = S.MissionID

        {where_clause}

        ORDER BY M.Start_Date DESC
    """

    rows = fetch_all(connection, query, params)

    return {
        "total_records": len(rows),
        "data": rows
    }


# ---------------------------------------------------------
# 3. SPACE AGENCY PERFORMANCE REPORT
# ---------------------------------------------------------

@router.get("/agency-performance")
def agency_performance_report(
    country: str | None = None,
    connection=Depends(get_oracle_connection)
):

    conditions = []
    params = {}

    if country:
        conditions.append("A.Country = :country")
        params["country"] = country

    where_clause = ""

    if conditions:
        where_clause = "WHERE " + " AND ".join(conditions)

    query = f"""
        SELECT
            A.AgencyID,
            A.Agency_Name,
            A.Country,
            A.Founded_Year,

            NVL(M.TOTAL_MISSIONS, 0) AS TOTAL_MISSIONS,
            NVL(M.ACTIVE_MISSIONS, 0) AS ACTIVE_MISSIONS,
            NVL(M.COMPLETED_MISSIONS, 0) AS COMPLETED_MISSIONS,
            NVL(M.FAILED_MISSIONS, 0) AS FAILED_MISSIONS,

            NVL(ASG.TOTAL_ASTRONAUTS, 0) AS TOTAL_ASTRONAUTS

        FROM SPACE_AGENCY A

        LEFT JOIN (
            SELECT
                AgencyID,
                COUNT(*) AS TOTAL_MISSIONS,
                SUM(CASE WHEN Status = 'Active' THEN 1 ELSE 0 END)
                    AS ACTIVE_MISSIONS,
                SUM(CASE WHEN Status = 'Completed' THEN 1 ELSE 0 END)
                    AS COMPLETED_MISSIONS,
                SUM(CASE WHEN Status = 'Failed' THEN 1 ELSE 0 END)
                    AS FAILED_MISSIONS
            FROM MISSION
            GROUP BY AgencyID
        ) M
            ON A.AgencyID = M.AgencyID

        LEFT JOIN (
            SELECT
                AgencyID,
                COUNT(*) AS TOTAL_ASTRONAUTS
            FROM ASTRONAUT
            GROUP BY AgencyID
        ) ASG
            ON A.AgencyID = ASG.AgencyID

        {where_clause}

        ORDER BY TOTAL_MISSIONS DESC, A.Agency_Name
    """

    rows = fetch_all(connection, query, params)

    return {
        "total_records": len(rows),
        "data": rows
    }


# ---------------------------------------------------------
# 4. ROCKET PERFORMANCE REPORT
# ---------------------------------------------------------

@router.get("/rocket-performance")
def rocket_performance_report(
    status: str | None = Query(
        default=None,
        pattern="^(Active|Retired)$"
    ),
    connection=Depends(get_oracle_connection)
):

    conditions = []
    params = {}

    if status:
        conditions.append("R.Status = :status")
        params["status"] = status

    where_clause = ""

    if conditions:
        where_clause = "WHERE " + " AND ".join(conditions)

    query = f"""
        SELECT
            R.RocketID,
            R.Rocket_Name,
            R.Manufacturer,
            R.Payload_Capacity,
            R.Status,

            COUNT(L.Launch_No) AS TOTAL_LAUNCHES,

            SUM(
                CASE WHEN L.Result = 'Success'
                THEN 1 ELSE 0 END
            ) AS SUCCESSFUL_LAUNCHES,

            SUM(
                CASE WHEN L.Result = 'Failure'
                THEN 1 ELSE 0 END
            ) AS FAILED_LAUNCHES,

            SUM(
                CASE WHEN L.Result = 'Delayed'
                THEN 1 ELSE 0 END
            ) AS DELAYED_LAUNCHES

        FROM ROCKET R

        LEFT JOIN LAUNCH L
            ON R.RocketID = L.RocketID

        {where_clause}

        GROUP BY
            R.RocketID,
            R.Rocket_Name,
            R.Manufacturer,
            R.Payload_Capacity,
            R.Status

        ORDER BY TOTAL_LAUNCHES DESC, R.Rocket_Name
    """

    rows = fetch_all(connection, query, params)

    return {
        "total_records": len(rows),
        "data": rows
    }


# ---------------------------------------------------------
# 5. ASTRONAUT WORKLOAD REPORT
# ---------------------------------------------------------

@router.get("/astronaut-workload")
def astronaut_workload_report(
    agency_id: int | None = Query(default=None, gt=0),
    limit: int = Query(default=100, ge=1, le=500),
    connection=Depends(get_oracle_connection)
):

    conditions = []
    params = {"limit": limit}

    if agency_id:
        conditions.append("A.AgencyID = :agency_id")
        params["agency_id"] = agency_id

    where_clause = ""

    if conditions:
        where_clause = "WHERE " + " AND ".join(conditions)

    query = f"""
        SELECT
            A.AstronautID,
            A.First_Name,
            A.Last_Name,
            A.Rank,
            AG.Agency_Name,

            COUNT(MA.MissionID) AS TOTAL_MISSIONS,

            MAX(MA.Assigned_Date) AS LAST_ASSIGNED_DATE

        FROM ASTRONAUT A

        JOIN SPACE_AGENCY AG
            ON A.AgencyID = AG.AgencyID

        LEFT JOIN MISSION_ASSIGNMENT MA
            ON A.AstronautID = MA.AstronautID

        {where_clause}

        GROUP BY
            A.AstronautID,
            A.First_Name,
            A.Last_Name,
            A.Rank,
            AG.Agency_Name

        ORDER BY TOTAL_MISSIONS DESC, A.Last_Name

        FETCH FIRST :limit ROWS ONLY
    """

    rows = fetch_all(connection, query, params)

    return {
        "total_records": len(rows),
        "data": rows
    }


# ---------------------------------------------------------
# 6. SATELLITE CUSTOMER REPORT
# ---------------------------------------------------------

@router.get("/satellite-customers")
def satellite_customer_report(
    connection=Depends(get_oracle_connection)
):

    query = """
        SELECT
            SC.CustomerID,
            SC.Contact_Email,

            PC.Company_Name,
            PC.Country AS COMPANY_COUNTRY,

            U.University_Name,
            U.Country AS UNIVERSITY_COUNTRY,

            COUNT(S.SatelliteID) AS TOTAL_SATELLITES

        FROM SATELLITE_CUSTOMER SC

        LEFT JOIN PRIVATE_COMPANY PC
            ON SC.CompanyID = PC.CompanyID

        LEFT JOIN UNIVERSITY U
            ON SC.UniversityID = U.UniversityID

        LEFT JOIN SATELLITE S
            ON SC.CustomerID = S.CustomerID

        GROUP BY
            SC.CustomerID,
            SC.Contact_Email,
            PC.Company_Name,
            PC.Country,
            U.University_Name,
            U.Country

        ORDER BY TOTAL_SATELLITES DESC
    """

    rows = fetch_all(connection, query)

    return {
        "total_records": len(rows),
        "data": rows
    }