from pymongo import MongoClient
from pymongo.errors import PyMongoError

from app.config.settings import settings


mongo_client = None
mongo_database = None


def connect_mongodb():
    """Initialize MongoDB client and database connection."""

    global mongo_client, mongo_database

    if mongo_client is not None:
        return mongo_database

    if not settings.MONGO_URI:
        raise RuntimeError(
            "MongoDB connection URI is missing."
        )

    client = None

    try:
        client = MongoClient(
            settings.MONGO_URI,
            serverSelectionTimeoutMS=settings.MONGO_TIMEOUT,
            connectTimeoutMS=settings.MONGO_TIMEOUT,
        )

        # Verify MongoDB connectivity.
        client.admin.command("ping")

        database = client[settings.MONGO_DATABASE]

        # Assign globals only after successful connection.
        mongo_client = client
        mongo_database = database

        return mongo_database

    except PyMongoError as error:

        if client is not None:
            client.close()

        raise RuntimeError(
            f"Failed to connect to MongoDB: {error}"
        ) from error


def get_mongodb():
    """Return the initialized MongoDB database."""

    if mongo_database is None:
        raise RuntimeError(
            "MongoDB connection has not been initialized."
        )

    return mongo_database


def get_mongo_client():
    """Return the initialized MongoDB client."""

    if mongo_client is None:
        raise RuntimeError(
            "MongoDB client has not been initialized."
        )

    return mongo_client


def close_mongodb():
    """Close MongoDB connection and release resources."""

    global mongo_client, mongo_database

    if mongo_client is not None:
        mongo_client.close()

    mongo_client = None
    mongo_database = None