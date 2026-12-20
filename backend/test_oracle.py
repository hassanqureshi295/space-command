import oracledb
from app.config.settings import settings

try:
    connection = oracledb.connect(
        user=settings.ORACLE_USER,
        password=settings.ORACLE_PASSWORD,
        dsn=settings.ORACLE_DSN,
    )

    cursor = connection.cursor()

    cursor.execute("SELECT 'Connected to SPACE COMMAND!' FROM DUAL")

    result = cursor.fetchone()

    print(result[0])

    cursor.close()
    connection.close()

except Exception as error:
    print("Oracle connection failed:")
    print(error)