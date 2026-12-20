from fastapi import APIRouter

from app.routes import (
    missions,
    agencies,
    astronauts,
    astronaut_nationalities,
    rockets,
    control_centers,
    launch_sites,
    launches,
    mission_assignments,
    astronaut_specializations,
    customers,
    satellites,
    mongo_explorer,
    dashboard,
    reports,
)

api_router = APIRouter()

# ==========================================
# ORACLE API ROUTES
# ==========================================

api_router.include_router(missions.router)
api_router.include_router(agencies.router)
api_router.include_router(astronauts.router)
api_router.include_router(astronaut_nationalities.router)
api_router.include_router(rockets.router)
api_router.include_router(control_centers.router)
api_router.include_router(launch_sites.router)
api_router.include_router(launches.router)
api_router.include_router(mission_assignments.router)
api_router.include_router(astronaut_specializations.router)
api_router.include_router(customers.router)
api_router.include_router(satellites.router)

# ==========================================
# MONGODB API ROUTES
# ==========================================

api_router.include_router(mongo_explorer.router)

# ==========================================
# DASHBOARD AND REPORTS
# ==========================================

api_router.include_router(dashboard.router)
api_router.include_router(reports.router)