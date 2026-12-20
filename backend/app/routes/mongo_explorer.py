from bson import ObjectId
from pymongo.errors import PyMongoError, DuplicateKeyError

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    Body
)

from app.database.mongodb import get_mongodb
from app.utils.mongodb_helpers import (
    serialize_document,
    serialize_documents,
    validate_object_id
)


router = APIRouter(
    prefix="/mongo",
    tags=["MongoDB Explorer"]
)


# ==========================================
# ALLOWED COLLECTIONS
# ==========================================

ALLOWED_COLLECTIONS = {
    "astronaut": [
        "First_Name",
        "Last_Name",
        "Rank"
    ],
    "mission": [
        "Mission_Name",
        "Objective",
        "Mission_Type",
        "Status"
    ],
    "mission_assignment": [
        "Role"
    ],
    "space_agency": [
        "Agency_Name",
        "Country"
    ]
}


def get_collection(database, collection_name):

    if collection_name not in ALLOWED_COLLECTIONS:
        raise HTTPException(
            status_code=404,
            detail="Collection not found or not allowed."
        )

    return database[collection_name]


def get_document_or_404(collection, object_id):

    document_id = validate_object_id(object_id)

    if document_id is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid MongoDB ObjectId."
        )

    document = collection.find_one({
        "_id": document_id
    })

    if document is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    return document


# ==========================================
# GET AVAILABLE COLLECTIONS
# ==========================================

@router.get("/collections")
def get_collections(
    database=Depends(get_mongodb)
):

    collections = []

    for name in ALLOWED_COLLECTIONS:

        collection = database[name]

        collections.append({
            "name": name,
            "document_count": collection.count_documents({})
        })

    return {
        "database": database.name,
        "total_collections": len(collections),
        "collections": collections
    }


# ==========================================
# GET COLLECTION STATISTICS
# ==========================================

@router.get("/collections/{collection_name}/stats")
def get_collection_stats(
    collection_name: str,
    database=Depends(get_mongodb)
):

    collection = get_collection(
        database,
        collection_name
    )

    try:

        total = collection.count_documents({})

        return {
            "collection": collection_name,
            "total_documents": total,
            "estimated_size": collection.estimated_document_count()
        }

    except PyMongoError as error:

        raise HTTPException(
            status_code=503,
            detail=f"MongoDB operation failed: {error}"
        )


# ==========================================
# GET ALL DOCUMENTS
# ==========================================

@router.get("/collections/{collection_name}/documents")
def get_documents(
    collection_name: str,
    search: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    database=Depends(get_mongodb)
):

    collection = get_collection(
        database,
        collection_name
    )

    query = {}

    if search:

        searchable_fields = ALLOWED_COLLECTIONS[
            collection_name
        ]

        query = {
            "$or": [
                {
                    field: {
                        "$regex": search,
                        "$options": "i"
                    }
                }
                for field in searchable_fields
            ]
        }

    try:

        total = collection.count_documents(query)

        documents = list(
            collection.find(query)
            .sort("_id", 1)
            .skip(skip)
            .limit(limit)
        )

        return {
            "collection": collection_name,
            "total_documents": total,
            "skip": skip,
            "limit": limit,
            "returned_documents": len(documents),
            "documents": serialize_documents(documents)
        }

    except PyMongoError as error:

        raise HTTPException(
            status_code=503,
            detail=f"MongoDB operation failed: {error}"
        )


# ==========================================
# GET SINGLE DOCUMENT
# ==========================================

@router.get(
    "/collections/{collection_name}/documents/{object_id}"
)
def get_document(
    collection_name: str,
    object_id: str,
    database=Depends(get_mongodb)
):

    collection = get_collection(
        database,
        collection_name
    )

    document = get_document_or_404(
        collection,
        object_id
    )

    return serialize_document(document)


# ==========================================
# CREATE DOCUMENT
# ==========================================

@router.post(
    "/collections/{collection_name}/documents",
    status_code=201
)
def create_document(
    collection_name: str,
    document: dict = Body(...),
    database=Depends(get_mongodb)
):

    collection = get_collection(
        database,
        collection_name
    )

    if not document:
        raise HTTPException(
            status_code=400,
            detail="Document cannot be empty."
        )

    if "_id" in document:
        raise HTTPException(
            status_code=400,
            detail="Do not provide _id. MongoDB generates it automatically."
        )

    try:

        result = collection.insert_one(document)

        created = collection.find_one({
            "_id": result.inserted_id
        })

        return {
            "message": "Document created successfully.",
            "document": serialize_document(created)
        }

    except DuplicateKeyError:

        raise HTTPException(
            status_code=409,
            detail="A document with these unique values already exists."
        )

    except PyMongoError as error:

        raise HTTPException(
            status_code=400,
            detail=f"MongoDB insert failed: {error}"
        )


# ==========================================
# UPDATE DOCUMENT
# ==========================================

@router.put(
    "/collections/{collection_name}/documents/{object_id}"
)
def update_document(
    collection_name: str,
    object_id: str,
    updates: dict = Body(...),
    database=Depends(get_mongodb)
):

    collection = get_collection(
        database,
        collection_name
    )

    document_id = validate_object_id(object_id)

    if document_id is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid MongoDB ObjectId."
        )

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="Update data cannot be empty."
        )

    if "_id" in updates:
        raise HTTPException(
            status_code=400,
            detail="_id cannot be modified."
        )

    existing = collection.find_one({
        "_id": document_id
    })

    if existing is None:
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    try:

        collection.update_one(
            {"_id": document_id},
            {"$set": updates}
        )

        updated = collection.find_one({
            "_id": document_id
        })

        return {
            "message": "Document updated successfully.",
            "document": serialize_document(updated)
        }

    except DuplicateKeyError:

        raise HTTPException(
            status_code=409,
            detail="Update conflicts with a unique database value."
        )

    except PyMongoError as error:

        raise HTTPException(
            status_code=400,
            detail=f"MongoDB update failed: {error}"
        )


# ==========================================
# DELETE DOCUMENT
# ==========================================

@router.delete(
    "/collections/{collection_name}/documents/{object_id}"
)
def delete_document(
    collection_name: str,
    object_id: str,
    database=Depends(get_mongodb)
):

    collection = get_collection(
        database,
        collection_name
    )

    document_id = validate_object_id(object_id)

    if document_id is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid MongoDB ObjectId."
        )

    try:

        result = collection.delete_one({
            "_id": document_id
        })

        if result.deleted_count == 0:
            raise HTTPException(
                status_code=404,
                detail="Document not found."
            )

        return {
            "message": "Document deleted successfully.",
            "object_id": object_id
        }

    except PyMongoError as error:

        raise HTTPException(
            status_code=400,
            detail=f"MongoDB delete failed: {error}"
        )