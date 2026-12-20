from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config.settings import settings

from app.database import oracle, mongodb

# from app.routes import missions
from app.routes import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application startup and shutdown."""

    try:
        # Initialize Oracle
        oracle.connect_oracle()

        print("Oracle connected successfully.")

        # Initialize MongoDB
        mongodb.connect_mongodb()

        print("MongoDB connected successfully.")

        yield

    except Exception:
        oracle.close_oracle()
        mongodb.close_mongodb()
        raise

    finally:
        oracle.close_oracle()
        mongodb.close_mongodb()

        print("Database connections closed.")


# Initialize FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="SPACE COMMAND Database Management API",
    lifespan=lifespan,
)


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# API ROUTER REGISTRATION
# ==========================================

# app.include_router(missions.router)
app.include_router(api_router)


# ==========================================
# ROOT ENDPOINT
# ==========================================

@app.get("/")
def home():

    return {
        "message": "SPACE COMMAND Backend is running.",
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
    }


# ==========================================
# APPLICATION HEALTH
# ==========================================

@app.get("/health")
def health():

    return {
        "status": "ok",
        "application": settings.APP_NAME,
    }


# ==========================================
# DATABASE HEALTH
# ==========================================

@app.get("/health/databases")
def database_health():

    results = {
        "oracle": "disconnected",
        "mongodb": "disconnected",
    }

    # Check Oracle
    try:
        pool = oracle.get_oracle_pool()

        connection = pool.acquire()

        try:
            cursor = connection.cursor()

            try:
                cursor.execute("SELECT 1 FROM DUAL")
                cursor.fetchone()

                results["oracle"] = "connected"

            finally:
                cursor.close()

        finally:
            connection.close()

    except Exception:
        pass

    # Check MongoDB
    try:
        database = mongodb.get_mongodb()

        database.client.admin.command("ping")

        results["mongodb"] = "connected"

    except Exception:
        pass

    # Return database health
    if "disconnected" in results.values():

        raise HTTPException(
            status_code=503,
            detail={
                "message": "One or more databases are unavailable.",
                "databases": results,
            },
        )

    return {
        "status": "healthy",
        "databases": results,
    }