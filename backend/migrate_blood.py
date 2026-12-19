import sqlite3

def migrate():
    conn = sqlite3.connect('sevasync.db')
    cursor = conn.cursor()
    
    # Add blood_group to volunteers
    try:
        cursor.execute("ALTER TABLE volunteers ADD COLUMN blood_group TEXT")
        print("Added blood_group to volunteers")
    except sqlite3.OperationalError:
        print("blood_group already exists in volunteers")

    # Create blood_requests table
    try:
        cursor.execute("""
            CREATE TABLE blood_requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                request_id TEXT UNIQUE,
                blood_group TEXT NOT NULL,
                units_required INTEGER DEFAULT 1,
                urgency TEXT DEFAULT 'High',
                area TEXT NOT NULL,
                hospital_name TEXT,
                status TEXT DEFAULT 'Pending',
                time_left TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                latitude FLOAT,
                longitude FLOAT
            )
        """)
        print("Created blood_requests table")
    except sqlite3.OperationalError:
        print("blood_requests table already exists")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    migrate()
