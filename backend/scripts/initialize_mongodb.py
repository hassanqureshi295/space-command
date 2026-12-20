
import sys
from pathlib import Path

from bson import json_util
from app.database.mongodb import connect_mongodb, close_mongodb


DATA_DIR = (
    Path(__file__).resolve().parents[2]
    / "database"
    / "mongodb"
)
COLLECTION_FILES = {
    "astronaut": "Space_Management.astronaut.json",
    "mission": "Space_Management.mission.json",
    "mission_assignment": "Space_Management.mission_assignment.json",
    "space_agency": "Space_Management.space_agency.json",
}


def load_documents(file_path):
    with open(file_path, "r", encoding="utf-8-sig") as file:
        documents = json_util.loads(file.read())

    if not isinstance(documents, list):
        raise ValueError(
            f"{file_path.name} must contain a JSON array."
        )

    if not documents:
        raise ValueError(
            f"{file_path.name} contains no documents."
        )

    return documents


def initialize_mongodb():

    database = None

    try:
        print("\nConnecting to MongoDB Atlas...")

        database = connect_mongodb()

        print("MongoDB Atlas connection successful.")

        # ---------------------------------------
        # STEP 1: Validate all files first
        # ---------------------------------------

        prepared_data = {}

        print("\nValidating JSON files...")

        for collection_name, filename in COLLECTION_FILES.items():

            file_path = DATA_DIR / filename

            if not file_path.exists():
                raise FileNotFoundError(
                    f"Missing file: {file_path}"
                )

            documents = load_documents(file_path)

            prepared_data[collection_name] = documents

            print(
                f"{collection_name:<25} "
                f"{len(documents):>5} documents"
            )

        # ---------------------------------------
        # STEP 2: Check existing collections
        # ---------------------------------------

        print("\nChecking existing Atlas data...")

        for collection_name in COLLECTION_FILES:

            count = database[collection_name].count_documents({})

            if count > 0:
                raise RuntimeError(
                    f"Collection '{collection_name}' already "
                    f"contains {count} documents. Import cancelled "
                    "to prevent duplicates."
                )

        print("All four collections are empty.")

        # ---------------------------------------
        # STEP 3: Import documents
        # ---------------------------------------

        print("\nStarting MongoDB import...\n")

        total_imported = 0
        imported_collections = []

        for collection_name, documents in prepared_data.items():

            result = database[collection_name].insert_many(
                documents,
                ordered=True
            )

            imported_count = len(result.inserted_ids)

            total_imported += imported_count

            imported_collections.append(collection_name)

            print(
                f"{collection_name:<25} "
                f"{imported_count:>5} imported"
            )

        # ---------------------------------------
        # STEP 4: Verify imported documents
        # ---------------------------------------

        print("\nVerifying MongoDB records...")

        verification_failed = False

        for collection_name, documents in prepared_data.items():

            actual_count = database[collection_name].count_documents({})
            expected_count = len(documents)

            status = "PASS" if actual_count == expected_count else "FAIL"

            print(
                f"{collection_name:<25} "
                f"{actual_count:>5}/{expected_count:<5} "
                f"{status}"
            )

            if actual_count != expected_count:
                verification_failed = True

        print("\n" + "=" * 50)
        print("MONGODB IMPORT SUMMARY")
        print("=" * 50)

        print("Total imported:", total_imported)

        if verification_failed:
            raise RuntimeError(
                "MongoDB verification failed. Check the counts above."
            )

        print("Verification: SUCCESS")
        print("MongoDB initialization completed successfully.")

    except Exception as error:

        print("\nMONGODB INITIALIZATION FAILED")
        print("-" * 40)
        print(error)

        sys.exit_code = 1

    finally:
        close_mongodb()


if __name__ == "__main__":
    initialize_mongodb()
