from datetime import datetime, date
from decimal import Decimal
from bson import ObjectId
from bson.decimal128 import Decimal128
from bson.binary import Binary


def serialize_value(value):
    """Convert BSON and Python values into JSON-compatible values."""

    if isinstance(value, ObjectId):
        return str(value)

    if isinstance(value, (datetime, date)):
        return value.isoformat()

    if isinstance(value, Decimal128):
        return str(value.to_decimal())

    if isinstance(value, Decimal):
        return str(value)

    if isinstance(value, Binary):
        import base64
        return base64.b64encode(bytes(value)).decode("utf-8")

    if isinstance(value, bytes):
        import base64
        return base64.b64encode(value).decode("utf-8")

    if isinstance(value, dict):
        return {
            key: serialize_value(item)
            for key, item in value.items()
        }

    if isinstance(value, (list, tuple)):
        return [
            serialize_value(item)
            for item in value
        ]

    return value


def serialize_document(document):
    """Convert a single MongoDB document into a JSON-compatible dictionary."""

    if document is None:
        return None

    return serialize_value(document)


def serialize_documents(documents):
    """Convert multiple MongoDB documents into JSON-compatible dictionaries."""

    return [
        serialize_document(document)
        for document in documents
    ]


def validate_object_id(object_id: str):
    """Validate and convert a string into MongoDB ObjectId."""

    if not ObjectId.is_valid(object_id):
        return None

    return ObjectId(object_id)