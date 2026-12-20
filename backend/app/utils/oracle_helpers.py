from typing import Any, Mapping

import oracledb


# def rows_to_dicts(cursor, rows):
#     """Convert Oracle query results into dictionaries."""

#     columns = [
#         column[0]
#         for column in cursor.description
#     ]

#     return [
#         dict(zip(columns, row))
#         for row in rows
#     ]


def normalize_column_name(column_name: str) -> str:
    """Convert Oracle uppercase column names to API field naming."""

    name = column_name.upper()

    # Convert identifiers such as MISSIONID to MissionID.
    if name.endswith("ID") and "_" not in name:
        return name[:-2].title() + "ID"

    # Convert names such as DATE_OF_BIRTH to Date_of_Birth.
    parts = name.split("_")

    formatted_parts = [
        part.title() if part != "OF" else "of"
        for part in parts
    ]

    return "_".join(formatted_parts)


def rows_to_dicts(cursor, rows):
    """Convert Oracle query results into API-compatible dictionaries."""

    columns = [
        normalize_column_name(column[0])
        for column in cursor.description
    ]

    return [
        dict(zip(columns, row))
        for row in rows
    ]

def fetch_all(
    connection,
    query: str,
    params: Mapping[str, Any] | None = None,
):
    """Execute SELECT query and return all records."""

    cursor = connection.cursor()

    try:
        cursor.execute(query, params or {})

        rows = cursor.fetchall()

        return rows_to_dicts(cursor, rows)

    finally:
        cursor.close()


def fetch_one(
    connection,
    query: str,
    params: Mapping[str, Any] | None = None,
):
    """Execute SELECT query and return one record."""

    cursor = connection.cursor()

    try:
        cursor.execute(query, params or {})

        row = cursor.fetchone()

        if row is None:
            return None

        return rows_to_dicts(cursor, [row])[0]

    finally:
        cursor.close()


def execute_write(
    connection,
    query: str,
    params: Mapping[str, Any] | None = None,
):
    """Execute INSERT, UPDATE or DELETE query."""

    cursor = connection.cursor()

    try:
        cursor.execute(query, params or {})

        affected_rows = cursor.rowcount

        connection.commit()

        return affected_rows

    except oracledb.Error:
        connection.rollback()
        raise

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()