import oracledb

from app.config.settings import settings


oracle_pool = None


def connect_oracle():
    """Initialize the Oracle connection pool."""

    global oracle_pool

    if oracle_pool is not None:
        return oracle_pool

    if not all([
        settings.ORACLE_USER,
        settings.ORACLE_PASSWORD,
        settings.ORACLE_DSN,
    ]):
        raise RuntimeError(
            "Oracle database configuration is incomplete."
        )

    try:
        oracle_pool = oracledb.create_pool(
            user=settings.ORACLE_USER,
            password=settings.ORACLE_PASSWORD,
            dsn=settings.ORACLE_DSN,
            min=settings.ORACLE_POOL_MIN,
            max=settings.ORACLE_POOL_MAX,
            increment=settings.ORACLE_POOL_INCREMENT,
        )

        return oracle_pool

    except oracledb.Error as error:
        oracle_pool = None

        raise RuntimeError(
            f"Failed to initialize Oracle connection pool: {error}"
        ) from error


def get_oracle_connection():
    """Provide an Oracle connection to FastAPI endpoints."""

    if oracle_pool is None:
        raise RuntimeError(
            "Oracle connection pool is not initialized."
        )

    connection = oracle_pool.acquire()

    try:
        yield connection

    finally:
        connection.close()


def get_oracle_pool():
    """Return the initialized Oracle connection pool."""

    if oracle_pool is None:
        raise RuntimeError(
            "Oracle connection pool is not initialized."
        )

    return oracle_pool


def close_oracle():
    """Close the Oracle connection pool."""

    global oracle_pool

    if oracle_pool is not None:
        oracle_pool.close()
        oracle_pool = None