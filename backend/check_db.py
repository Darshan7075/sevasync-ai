import sqlite3

db_path = 'd:/Google Hackathon/sevasync-ai/backend/sevasync.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

print("--- Reports Sample ---")
cursor.execute("SELECT id, case_id, ngo_name, issue_type, area, city FROM reports LIMIT 10")
for row in cursor.fetchall():
    print(row)

print("\n--- NGOs Sample ---")
cursor.execute("SELECT * FROM ngos LIMIT 5")
for row in cursor.fetchall():
    print(row)

conn.close()
