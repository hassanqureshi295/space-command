# from app.database.oracle import connect_oracle, close_oracle

# try:
#     # Initialize Oracle connection pool
#     pool = connect_oracle()

#     # Acquire a database connection
#     with pool.acquire() as conn:

#         cur = conn.cursor()

#         cur.execute("""
#             SELECT table_name
#             FROM user_tables
#             ORDER BY table_name
#         """)

#         rows = cur.fetchall()

#         print("\nExisting Oracle tables:", len(rows))
#         print("-" * 40)

#         for row in rows:
#             print(row[0])

#         cur.close()

# except Exception as e:
#     print("\nOracle inspection failed:", e)

# finally:
#     close_oracle()



from app.database.oracle import connect_oracle, close_oracle

project_tables = [
    "SPACE_AGENCY",
    "MISSION",
    "ASTRONAUT",
    "ASTRONAUT_NATIONALITY",
    "ROCKET",
    "CONTROL_CENTER",
    "CONTROL_CENTER_CONTACT",
    "LAUNCH_SITE",
    "LAUNCH",
    "SUCCESSFUL_LAUNCH",
    "FAILED_LAUNCH",
    "DELAYED_LAUNCH",
    "MISSION_ASSIGNMENT",
    "PILOT_ASTRONAUT",
    "MISSION_SPECIALIST",
    "PILOT_SPECIALIST",
    "PRIVATE_COMPANY",
    "UNIVERSITY",
    "SATELLITE_CUSTOMER",
    "SATELLITE"
]

try:
    pool = connect_oracle()

    with pool.acquire() as conn:
        cur = conn.cursor()

        print("\nSPACE COMMAND - ORACLE DATA VERIFICATION")
        print("=" * 55)

        total_records = 0

        for table in project_tables:
            cur.execute(f'SELECT COUNT(*) FROM "{table}"')
            count = cur.fetchone()[0]

            total_records += count

            print(f"{table:<30} {count:>8} records")

        print("=" * 55)
        print(f"{'TOTAL RECORDS':<30} {total_records:>8}")

        cur.close()

except Exception as e:
    print("Oracle verification failed:", e)

finally:
    close_oracle()