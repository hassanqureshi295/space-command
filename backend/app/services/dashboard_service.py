"""
Dashboard queries (Oracle).

Every function takes an open Oracle connection and returns plain
JSON-friendly data (dates are converted to 'YYYY-MM-DD' strings).
"""

from datetime import date, datetime

from app.utils.oracle_helpers import fetch_all, fetch_one


# --------------------------------------------------
# HELPERS
# --------------------------------------------------

def to_iso_date(value):
    """Convert Oracle DATE values (datetime) to 'YYYY-MM-DD'."""
    if isinstance(value, datetime):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    return value


# Tables are fixed internally, never supplied by users.
SUMMARY_TABLES = {
    "agencies": "SPACE_AGENCY",
    "missions": "MISSION",
    "astronauts": "ASTRONAUT",
    "rockets": "ROCKET",
    "launch_sites": "LAUNCH_SITE",
    "launches": "LAUNCH",
    "customers": "SATELLITE_CUSTOMER",
    "satellites": "SATELLITE",
}


def get_total(connection, table_name: str) -> int:
    result = fetch_one(
        connection,
        f"SELECT COUNT(*) AS TOTAL FROM {table_name}",
    )
    return int(result["Total"]) if result else 0


# --------------------------------------------------
# 1. SUMMARY
# --------------------------------------------------

def get_summary(connection):
    return {
        key: get_total(connection, table)
        for key, table in SUMMARY_TABLES.items()
    }


# --------------------------------------------------
# 2. LAUNCH RESULTS
# --------------------------------------------------

def get_launch_results(connection):
    rows = fetch_all(
        connection,
        """
        SELECT Result, COUNT(*) AS TOTAL
        FROM LAUNCH
        GROUP BY Result
        ORDER BY Result
        """,
    )
    return [{"result": r["Result"], "total": r["Total"]} for r in rows]


# --------------------------------------------------
# 3. MISSIONS BY STATUS
# --------------------------------------------------

def get_missions_by_status(connection):
    rows = fetch_all(
        connection,
        """
        SELECT Status, COUNT(*) AS TOTAL
        FROM MISSION
        GROUP BY Status
        ORDER BY Status
        """,
    )
    return [{"status": r["Status"], "total": r["Total"]} for r in rows]


# --------------------------------------------------
# 4. MISSIONS BY AGENCY
# --------------------------------------------------

def get_missions_by_agency(connection):
    rows = fetch_all(
        connection,
        """
        SELECT
            A.AgencyID,
            A.Agency_Name,
            COUNT(M.MissionID) AS TOTAL_MISSIONS
        FROM SPACE_AGENCY A
        LEFT JOIN MISSION M ON A.AgencyID = M.AgencyID
        GROUP BY A.AgencyID, A.Agency_Name
        ORDER BY TOTAL_MISSIONS DESC, A.Agency_Name
        """,
    )
    return [
        {
            "agency_id": r["AgencyID"],
            "agency_name": r["Agency_Name"],
            "total_missions": r["Total_Missions"],
        }
        for r in rows
    ]


# --------------------------------------------------
# 5. RECENT LAUNCHES
# --------------------------------------------------

def get_recent_launches(connection, limit: int = 10):
    rows = fetch_all(
        connection,
        """
        SELECT
            L.MissionID,
            L.Launch_No,
            M.Mission_Name,
            L.Launch_Date,
            L.Launch_Time,
            L.Result,
            R.Rocket_Name,
            S.Site_Name
        FROM LAUNCH L
        JOIN MISSION M     ON L.MissionID = M.MissionID
        JOIN ROCKET R      ON L.RocketID  = R.RocketID
        JOIN LAUNCH_SITE S ON L.SiteID    = S.SiteID
        ORDER BY L.Launch_Date DESC, L.Launch_Time DESC
        FETCH FIRST :limit ROWS ONLY
        """,
        {"limit": limit},
    )
    return [
        {
            "mission_id": r["MissionID"],
            "launch_no": r["Launch_No"],
            "mission_name": r["Mission_Name"],
            "launch_date": to_iso_date(r["Launch_Date"]),
            "launch_time": r["Launch_Time"],
            "result": r["Result"],
            "rocket_name": r["Rocket_Name"],
            "site_name": r["Site_Name"],
        }
        for r in rows
    ]


# --------------------------------------------------
# 6. ASTRONAUT STATISTICS
# --------------------------------------------------

def get_astronaut_statistics(connection, limit: int = 10):
    rows = fetch_all(
        connection,
        """
        SELECT
            A.AstronautID,
            A.First_Name,
            A.Last_Name,
            A.Rank,
            AG.Agency_Name,
            COUNT(MA.MissionID) AS TOTAL_MISSIONS
        FROM ASTRONAUT A
        LEFT JOIN MISSION_ASSIGNMENT MA ON A.AstronautID = MA.AstronautID
        LEFT JOIN SPACE_AGENCY AG       ON A.AgencyID = AG.AgencyID
        GROUP BY
            A.AstronautID, A.First_Name, A.Last_Name, A.Rank, AG.Agency_Name
        ORDER BY TOTAL_MISSIONS DESC, A.Last_Name
        FETCH FIRST :limit ROWS ONLY
        """,
        {"limit": limit},
    )
    return [
        {
            "astronaut_id": r["AstronautID"],
            "first_name": r["First_Name"],
            "last_name": r["Last_Name"],
            "rank": r["Rank"],
            "agency_name": r["Agency_Name"],
            "total_missions": r["Total_Missions"],
        }
        for r in rows
    ]


# --------------------------------------------------
# 7. LAUNCHES BY YEAR
# --------------------------------------------------

def get_launches_by_year(connection):
    rows = fetch_all(
        connection,
        """
        SELECT
            EXTRACT(YEAR FROM Launch_Date) AS LAUNCH_YEAR,
            COUNT(*) AS TOTAL_LAUNCHES
        FROM LAUNCH
        GROUP BY EXTRACT(YEAR FROM Launch_Date)
        ORDER BY LAUNCH_YEAR
        """,
    )
    return [
        {"year": int(r["Launch_Year"]), "total_launches": r["Total_Launches"]}
        for r in rows
    ]


# --------------------------------------------------
# 7b. LAUNCHES BY MONTH  (new)
# --------------------------------------------------

def get_launches_by_month(connection):
    rows = fetch_all(
        connection,
        """
        SELECT
            TO_CHAR(Launch_Date, 'YYYY-MM') AS LAUNCH_MONTH,
            COUNT(*) AS TOTAL_LAUNCHES
        FROM LAUNCH
        GROUP BY TO_CHAR(Launch_Date, 'YYYY-MM')
        ORDER BY LAUNCH_MONTH
        """,
    )
    return [
        {"month": r["Launch_Month"], "total_launches": r["Total_Launches"]}
        for r in rows
    ]


# --------------------------------------------------
# 8. ROCKET UTILIZATION
# --------------------------------------------------

def get_rocket_utilization(connection):
    rows = fetch_all(
        connection,
        """
        SELECT
            R.RocketID,
            R.Rocket_Name,
            R.Manufacturer,
            R.Status,
            COUNT(L.Launch_No) AS TOTAL_LAUNCHES
        FROM ROCKET R
        LEFT JOIN LAUNCH L ON R.RocketID = L.RocketID
        GROUP BY R.RocketID, R.Rocket_Name, R.Manufacturer, R.Status
        ORDER BY TOTAL_LAUNCHES DESC, R.Rocket_Name
        """,
    )
    return [
        {
            "rocket_id": r["RocketID"],
            "rocket_name": r["Rocket_Name"],
            "manufacturer": r["Manufacturer"],
            "status": r["Status"],
            "total_launches": r["Total_Launches"],
        }
        for r in rows
    ]


# --------------------------------------------------
# 9. RECENT MISSIONS  (new)
# --------------------------------------------------

def get_recent_missions(connection, limit: int = 5):
    rows = fetch_all(
        connection,
        """
        SELECT
            M.MissionID,
            M.Mission_Name,
            M.Objective,
            M.Mission_Type,
            M.Start_Date,
            M.Status,
            M.AgencyID,
            A.Agency_Name
        FROM MISSION M
        JOIN SPACE_AGENCY A ON M.AgencyID = A.AgencyID
        ORDER BY M.Start_Date DESC, M.MissionID DESC
        FETCH FIRST :limit ROWS ONLY
        """,
        {"limit": limit},
    )
    return [
        {
            "mission_id": r["MissionID"],
            "mission_name": r["Mission_Name"],
            "objective": r["Objective"],
            "mission_type": r["Mission_Type"],
            "start_date": to_iso_date(r["Start_Date"]),
            "status": r["Status"],
            "agency_id": r["AgencyID"],
            "agency_name": r["Agency_Name"],
        }
        for r in rows
    ]


# --------------------------------------------------
# 10. UPCOMING LAUNCHES  (new)
# Delayed launches use their Rescheduled_Date when present.
# --------------------------------------------------

def get_upcoming_launches(connection, limit: int = 6):
    rows = fetch_all(
        connection,
        """
        SELECT
            L.MissionID,
            L.Launch_No,
            M.Mission_Name,
            L.Launch_Time,
            L.Result,
            R.Rocket_Name,
            S.Site_Name,
            DL.Delay_Reason,
            COALESCE(DL.Rescheduled_Date, L.Launch_Date) AS DISPLAY_DATE
        FROM LAUNCH L
        JOIN MISSION M     ON L.MissionID = M.MissionID
        JOIN ROCKET R      ON L.RocketID  = R.RocketID
        JOIN LAUNCH_SITE S ON L.SiteID    = S.SiteID
        LEFT JOIN DELAYED_LAUNCH DL
               ON L.MissionID = DL.MissionID
              AND L.Launch_No = DL.Launch_No
        WHERE COALESCE(DL.Rescheduled_Date, L.Launch_Date) >= TRUNC(SYSDATE)
        ORDER BY DISPLAY_DATE, L.Launch_Time
        FETCH FIRST :limit ROWS ONLY
        """,
        {"limit": limit},
    )
    return [
        {
            "mission_id": r["MissionID"],
            "launch_no": r["Launch_No"],
            "mission_name": r["Mission_Name"],
            "display_date": to_iso_date(r["Display_Date"]),
            "launch_time": r["Launch_Time"],
            "result": r["Result"],
            "rocket_name": r["Rocket_Name"],
            "site_name": r["Site_Name"],
            "delay_reason": r["Delay_Reason"],
        }
        for r in rows
    ]


# --------------------------------------------------
# OVERVIEW: everything the dashboard needs, ONE connection
# --------------------------------------------------

def get_overview(connection):
    return {
        "summary": get_summary(connection),
        "launch_results": get_launch_results(connection),
        "missions_by_status": get_missions_by_status(connection),
        "launches_by_month": get_launches_by_month(connection),
        "launches_by_year": get_launches_by_year(connection),
        "recent_missions": get_recent_missions(connection, 5),
        "recent_launches": get_recent_launches(connection, 5),
        "upcoming_launches": get_upcoming_launches(connection, 6),
    }