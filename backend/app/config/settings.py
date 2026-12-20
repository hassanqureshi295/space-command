import os

from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]

ENV_FILE = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_FILE)


class Settings:

    # Application
    APP_NAME = os.getenv(
        "APP_NAME",
        "SPACE COMMAND API"
    )

    APP_VERSION = os.getenv(
        "APP_VERSION",
        "1.0.0"
    )

    DEBUG = os.getenv(
        "DEBUG",
        "False"
    ).lower() == "true"

    # CORS
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173"
        ).split(",")
        if origin.strip()
    ]

    # Oracle Database
    ORACLE_USER = os.getenv(
        "ORACLE_USER",
        ""
    )

    ORACLE_PASSWORD = os.getenv(
        "ORACLE_PASSWORD",
        ""
    )

    ORACLE_DSN = os.getenv(
        "ORACLE_DSN",
        ""
    )

    ORACLE_POOL_MIN = int(
        os.getenv("ORACLE_POOL_MIN", "1")
    )

    ORACLE_POOL_MAX = int(
        os.getenv("ORACLE_POOL_MAX", "5")
    )

    ORACLE_POOL_INCREMENT = int(
        os.getenv("ORACLE_POOL_INCREMENT", "1")
    )

    # MongoDB
    MONGO_URI = os.getenv(
        "MONGO_URI",
        "mongodb://localhost:27017"
    )

    MONGO_DATABASE = os.getenv(
        "MONGO_DATABASE",
        "Space_Management"
    )

    MONGO_TIMEOUT = int(
        os.getenv("MONGO_TIMEOUT", "5000")
    )


settings = Settings()



