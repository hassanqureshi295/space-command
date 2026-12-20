from fastapi import APIRouter, Depends, Query

from app.database.oracle import get_oracle_connection
from app.services import dashboard_service as service


router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"],
)


# One call, one DB connection: everything the dashboard page needs.
@router.get("/overview")
def dashboard_overview(connection=Depends(get_oracle_connection)):
    return service.get_overview(connection)


@router.get("/summary")
def dashboard_summary(connection=Depends(get_oracle_connection)):
    return service.get_summary(connection)


@router.get("/launch-results")
def launch_results(connection=Depends(get_oracle_connection)):
    return service.get_launch_results(connection)


@router.get("/missions-by-status")
def missions_by_status(connection=Depends(get_oracle_connection)):
    return service.get_missions_by_status(connection)


@router.get("/missions-by-agency")
def missions_by_agency(connection=Depends(get_oracle_connection)):
    return service.get_missions_by_agency(connection)


@router.get("/recent-launches")
def recent_launches(
    limit: int = Query(default=10, ge=1, le=100),
    connection=Depends(get_oracle_connection),
):
    return service.get_recent_launches(connection, limit)


@router.get("/recent-missions")
def recent_missions(
    limit: int = Query(default=5, ge=1, le=100),
    connection=Depends(get_oracle_connection),
):
    return service.get_recent_missions(connection, limit)


@router.get("/upcoming-launches")
def upcoming_launches(
    limit: int = Query(default=6, ge=1, le=100),
    connection=Depends(get_oracle_connection),
):
    return service.get_upcoming_launches(connection, limit)


@router.get("/astronaut-statistics")
def astronaut_statistics(
    limit: int = Query(default=10, ge=1, le=100),
    connection=Depends(get_oracle_connection),
):
    return service.get_astronaut_statistics(connection, limit)


@router.get("/launches-by-year")
def launches_by_year(connection=Depends(get_oracle_connection)):
    return service.get_launches_by_year(connection)


@router.get("/launches-by-month")
def launches_by_month(connection=Depends(get_oracle_connection)):
    return service.get_launches_by_month(connection)


@router.get("/rocket-utilization")
def rocket_utilization(connection=Depends(get_oracle_connection)):
    return service.get_rocket_utilization(connection)