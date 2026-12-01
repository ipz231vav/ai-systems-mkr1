
import sqlite3

from pathlib import Path
from contextlib import contextmanager


# ========================================
# DATABASE CONFIGURATION
# ========================================

BASE_DIR = Path(__file__).resolve().parent

DATABASE_PATH = BASE_DIR / "studymate.db"


# ========================================
# DATABASE CONNECTION
# ========================================

@contextmanager
def get_db():

    connection = sqlite3.connect(
        DATABASE_PATH,
        timeout=10
    )

    connection.row_factory = sqlite3.Row

    try:

        connection.execute(
            "PRAGMA foreign_keys = ON"
        )

        yield connection

        connection.commit()

    except Exception:

        connection.rollback()

        raise

    finally:

        connection.close()


# ========================================
# INITIALISE DATABASE
# ========================================

def init_db():

    with get_db() as db:

        db.executescript("""

            CREATE TABLE IF NOT EXISTS users (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                name TEXT NOT NULL,

                email TEXT NOT NULL COLLATE NOCASE UNIQUE,

                password_hash TEXT NOT NULL,

                created_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP

            );


            CREATE TABLE IF NOT EXISTS user_progress (

                user_id INTEGER PRIMARY KEY,

                words_json TEXT NOT NULL
                    DEFAULT '[]',

                quizzes_json TEXT NOT NULL
                    DEFAULT '[]',

                updated_at TEXT NOT NULL
                    DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (user_id)
                    REFERENCES users(id)
                    ON DELETE CASCADE

            );

        """)


# ========================================
# DATABASE TEST
# ========================================

if __name__ == "__main__":

    init_db()

    print("StudyMate database created successfully!")

    print(f"Database: {DATABASE_PATH}")

    with get_db() as db:

        tables = db.execute("""

            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
            AND name NOT LIKE 'sqlite_%'
            ORDER BY name

        """).fetchall()

        print("\nAvailable tables:")

        for table in tables:

            print(f" - {table['name']}")
