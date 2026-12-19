from database import SessionLocal
from models import BloodBank, BloodRequest, Volunteer
import random

db = SessionLocal()

def seed():
    # Update some volunteers with blood groups
    vols = db.query(Volunteer).limit(50).all()
    groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    for v in vols:
        v.blood_group = random.choice(groups)
    
    # Add initial stock if empty
    if db.query(BloodBank).count() == 0:
        for g in groups:
            qty = random.randint(5, 45)
            status = "Adequate"
            if qty < 10: status = "Critical"
            elif qty < 20: status = "Low"
            db.add(BloodBank(blood_group=g, quantity=qty, status=status, location="Main Storage"))

    # Add dummy blood requests
    if db.query(BloodRequest).count() == 0:
        requests = [
            {"bg": "O-", "hospital": "Navsari General Hospital", "area": "Navsari", "urgency": "Critical"},
            {"bg": "B+", "hospital": "Surat Medical Center", "area": "Adajan", "urgency": "High"},
            {"bg": "AB-", "hospital": "City Heart Clinic", "area": "Vesu", "urgency": "High"},
            {"bg": "O+", "hospital": "Red Cross Center", "area": "Varachha", "urgency": "Normal"},
        ]
        for r in requests:
            db.add(BloodRequest(
                request_id=f"REQ-{random.randint(1000, 9999)}",
                blood_group=r["bg"],
                units_required=random.randint(1, 5),
                urgency=r["urgency"],
                area=r["area"],
                hospital_name=r["hospital"],
                status="Pending",
                time_left=f"{random.randint(20, 60)} mins"
            ))

    db.commit()
    print("Blood Bank seeded successfully.")

if __name__ == "__main__":
    seed()
