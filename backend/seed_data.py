import json
from datetime import datetime
from sqlalchemy.orm import Session
from database import SessionLocal, engine
from models import Base, Volunteer, Report, BloodBank, NGO

def seed():
    db = SessionLocal()
    
    # 1. Add Volunteers
    volunteers = [
        Volunteer(name="Rahul Sharma", skill="Medical/First Aid", area="Sector 62, Noida", latitude=28.62, longitude=77.36, status="Available", rating=4.9),
        Volunteer(name="Sneha Gupta", skill="Rescue/Logistics", area="Old Gurgaon", latitude=28.45, longitude=77.02, status="Available", rating=4.8),
        Volunteer(name="Amit Singh", skill="Food Distribution", area="Dwarka, Delhi", latitude=28.59, longitude=77.06, status="Available", rating=4.7),
        Volunteer(name="Priya Verma", skill="Medical/Nursing", area="Sector 44, Noida", latitude=28.56, longitude=77.34, status="Available", rating=4.9),
    ]
    db.add_all(volunteers)

    # 2. Add some open reports
    reports = [
        Report(case_id="SS-1001", source_type="WhatsApp", area="Sector 62, Noida", city="Noida", issue_type="Medical", description="Elderly person collapsed near metro station. Possible heart attack.", urgency="High", people_affected=1, latitude=28.62, longitude=77.36),
        Report(case_id="SS-1002", source_type="Manual", area="Noida City Center", city="Noida", issue_type="Food", description="Shortage of food in local shelter for 50 people.", urgency="Medium", people_affected=50, latitude=28.58, longitude=77.33),
    ]
    db.add_all(reports)

    # 3. Add Blood Bank
    groups = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]
    for g in groups:
        qty = 25 if g.startswith("O") else 12
        db.add(BloodBank(blood_group=g, quantity=qty, status="Adequate" if qty > 10 else "Low"))

    db.commit()
    db.close()
    print("Database seeded successfully!")

if __name__ == "__main__":
    seed()
