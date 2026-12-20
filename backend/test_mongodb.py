from pymongo import MongoClient
from app.config.settings import settings


print(
    "Loaded MongoDB host:",
    settings.MONGO_URI.split("@")[-1]
)

try:
    client = MongoClient(
        settings.MONGO_URI,
        serverSelectionTimeoutMS=10000
    )

    client.admin.command("ping")

    print("Connected to MongoDB successfully!")

    print("Database:", settings.MONGO_DATABASE)

    client.close()

except Exception as error:
    print("MongoDB connection failed:")
    print(error)