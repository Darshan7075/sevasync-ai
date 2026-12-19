import pandas as pd
import sqlite3
from sqlalchemy.orm import Session
from database import SessionLocal, engine, init_db
from models import Report, Volunteer, NGO, BloodBank, SystemLog, Resource
from datetime import datetime
import random
import json

def ingest_data():
    print("Initializing SevaSync AI Database...")
    init_db()
    db = SessionLocal()

    try:
        # 1. Ingest NGOs
        print("Loading NGOs...")
        ngo_df = pd.read_csv("d:/Google Hackathon/ngos_300.csv")
        for _, row in ngo_df.iterrows():
            ngo = NGO(
                name=row['name'],
                members=json.dumps({"members_count": row.get('members', 0)}),
                contact=row.get('contact', 'N/A'),
                email=f"{row['name'].lower().replace(' ', '.')}@ngo.org",
                address=row.get('coverage', 'General')
            )
            db.add(ngo)
        
        # 2. Ingest Volunteers
        print("Loading Volunteers...")
        vol_df = pd.read_csv("d:/Google Hackathon/volunteers_final_am_pm.csv")
        for _, row in vol_df.iterrows():
            vol = Volunteer(
                name=row['name'],
                email=f"{row['name'].lower().replace(' ', '.')}@gmail.com",
                phone="9876543210",
                skill=row['skill'],
                area=row['location'],
                full_address=f"{row['location']}, Gujarat, India",
                availability="Both" if "am" in str(row['available_time']).lower() and "pm" in str(row['available_time']).lower() else ("AM" if "am" in str(row['available_time']).lower() else "PM"),
                latitude=random.uniform(20.0, 24.0), # Mock coordinates if not present
                longitude=random.uniform(70.0, 75.0),
                rating=row.get('rating_reliability', 4.5)
            )
            db.add(vol)

        # 3. Ingest Community Reports
        print("Loading Community Reports...")
        report_df = pd.read_csv("d:/Google Hackathon/community_reports_1000.csv")
        for i, row in report_df.iterrows():
            urgency = "High" if row['urgency_score'] >= 7 else ("Medium" if row['urgency_score'] >= 4 else "Low")
            report = Report(
                case_id=f"SS-{1000 + i}",
                ngo_name=random.choice(ngo_df['name'].tolist()),
                source_type=row['source_type'],
                area=row['area_name'],
                city=row['area_name'], # Using area as city for now
                issue_type=row['issue_type'],
                description=row['description'],
                urgency=urgency,
                people_affected=row['people_affected'],
                resource_needed=row.get('resource_needed', 'General Support'),
                priority_score=row['urgency_score'] * 10,
                status="Open",
                latitude=row['latitude'],
                longitude=row['longitude']
            )
            db.add(report)

        # 4. Ingest Blood Bank from CSV
        print("Initializing Blood Bank from CSV...")
        blood_df = pd.read_csv("d:/Google Hackathon/blood_group_3000_names.csv")
        # Aggregate by blood_group and city to get quantities
        blood_agg = blood_df.groupby(['blood_group', 'city']).size().reset_index(name='quantity')
        for _, row in blood_agg.iterrows():
            qty = row['quantity']
            status = "Adequate" if qty > 20 else ("Low" if qty > 10 else "Critical")
            bb = BloodBank(
                blood_group=row['blood_group'],
                quantity=qty,
                status=status,
                location=row['city']
            )
            db.add(bb)

        # 4.1 Ingest Resources
        print("Loading Resources...")
        resource_df = pd.read_csv("d:/Google Hackathon/resources_500.csv")
        for _, row in resource_df.iterrows():
            qty = row['quantity']
            status = "Available" if qty > 50 else ("Low" if qty > 20 else "Critical")
            resource = Resource(
                name=row['type'],
                quantity=qty,
                location=row['location'],
                status=status
            )
            db.add(resource)

        # 5. Add initial System Logs
        print("Adding System Logs...")
        logs = [
            ("System Ready", "SevaSync AI platform initialized with community data.", "check_circle"),
            ("Data Ingested", "1000 reports and 300 volunteers synchronized.", "sync"),
            ("Blood Bank Alert", "O- Negative blood stock is low.", "error")
        ]
        for event, desc, icon in logs:
            log = SystemLog(event=event, description=desc, icon=icon)
            db.add(log)

        db.commit()
        print("Data Ingestion Complete!")

    except Exception as e:
        print(f"Error during ingestion: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    ingest_data()
