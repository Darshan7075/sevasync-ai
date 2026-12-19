import os
import random
from datetime import datetime, timedelta
from database import engine, get_db, Base
from models import Report, Volunteer, Task, Assignment, Notification, SystemLog, Resource, BloodBank, NGO

# Indian cities for realistic data
CITIES = [
    {"city": "Vadodara", "areas": ["Ward 4", "Akota", "Alkapuri", "Fatehgunj", "Gotri"]},
    {"city": "Ahmedabad", "areas": ["Sector 2", "Bopal", "Satellite", "Navrangpura"]},
    {"city": "Surat", "areas": ["Surat West", "Adajan", "Vesu", "Varachha"]},
    {"city": "Mumbai", "areas": ["Andheri East", "Dharavi", "Kurla West", "Bandra"]},
    {"city": "Delhi", "areas": ["Dwarka", "Rohini", "Vasant Kunj", "Lajpat Nagar"]},
    {"city": "Pune", "areas": ["Kothrud", "Hinjewadi", "Viman Nagar", "Baner"]},
    {"city": "Jaipur", "areas": ["Malviya Nagar", "Mansarovar", "Vaishali Nagar"]}
]

ISSUE_TYPES = [
    "Medical emergency", "Food kit needed", "Water shortage", 
    "Blood requirement", "School supplies needed", "Shelter support", 
    "Flood rescue help", "Elderly care support", "Women safety support", "Medicine delivery"
]

VOLUNTEER_SKILLS = [
    "Medical responder", "Driver", "Food distribution", "First aid", 
    "Teaching", "Logistics", "Blood donor", "Rescue support", 
    "Counseling", "Field coordinator"
]

def seed_database():
    print("Initializing Database Seeding...")
    Base.metadata.create_all(bind=engine)
    db = next(get_db())

    # Clear old demo data
    for model in [Task, Assignment, Notification, SystemLog, Report, Volunteer, Resource, BloodBank, NGO]:
        db.query(model).delete()
    db.commit()

    print("Generating 6 NGO Partners...")
    for i in range(6):
        db.add(NGO(
            name=f"Seva {['Foundation', 'Trust', 'Relief', 'Care', 'Network', 'Mission'][i]}",
            contact=f"+91 98765432{i}0",
            email=f"contact@seva{i}.org",
            address=random.choice(CITIES)["city"]
        ))
    db.commit()

    print("Generating 20 Volunteers...")
    volunteers = []
    for i in range(20):
        city_info = random.choice(CITIES)
        v = Volunteer(
            name=f"Volunteer {i+1}",
            phone=f"+91 99999000{i:02d}",
            skill=random.choice(VOLUNTEER_SKILLS),
            area=f"{random.choice(city_info['areas'])}, {city_info['city']}",
            full_address=f"Flat {i}, {city_info['city']}",
            availability="Available" if random.random() > 0.3 else "Busy",
            status="Available" if random.random() > 0.3 else "Busy",
            rating=round(random.uniform(4.0, 5.0), 1),
            completed_tasks=random.randint(0, 15)
        )
        db.add(v)
        volunteers.append(v)
    db.commit()

    print("Generating 25 Community Reports...")
    reports = []
    for i in range(25):
        city_info = random.choice(CITIES)
        issue = random.choice(ISSUE_TYPES)
        urgency = random.choices(["Critical", "High", "Medium", "Low"], weights=[10, 30, 40, 20])[0]
        r = Report(
            case_id=f"SS-200{i}",
            ngo_name="SevaSync Main",
            source_type="manual",
            area=random.choice(city_info['areas']),
            city=city_info['city'],
            issue_type=issue,
            description=f"Need urgent assistance for {issue.lower()} in this area.",
            urgency=urgency,
            people_affected=random.randint(5, 500),
            status="Open",
            priority_score=random.randint(40, 95),
            date_reported=datetime.utcnow() - timedelta(minutes=random.randint(5, 1440))
        )
        db.add(r)
        reports.append(r)
    db.commit()

    print("Generating 15 Active Tasks & 10 Completed Tasks...")
    # Select reports to turn into tasks
    active_reports = reports[:15]
    completed_reports = reports[15:25]
    
    for idx, r in enumerate(active_reports):
        r.status = "In Progress"
        v = random.choice(volunteers)
        t = Task(
            report_id=r.id,
            assigned_volunteer_id=v.id,
            title=r.issue_type,
            ngo_name=r.ngo_name,
            location=f"{r.area}, {r.city}",
            issue_type=r.issue_type,
            priority=r.urgency,
            status="In Progress",
            progress=random.choice([25, 40, 60, 80]),
            stage="On-site action" if random.random() > 0.5 else "Resource dispatched",
            eta_minutes=random.randint(10, 120),
            resources_needed="Emergency Kits",
            updated_at=datetime.utcnow() - timedelta(minutes=random.randint(1, 60))
        )
        db.add(t)

    for idx, r in enumerate(completed_reports):
        r.status = "Completed"
        v = random.choice(volunteers)
        t = Task(
            report_id=r.id,
            assigned_volunteer_id=v.id,
            title=r.issue_type,
            ngo_name=r.ngo_name,
            location=f"{r.area}, {r.city}",
            issue_type=r.issue_type,
            priority=r.urgency,
            status="Resolved",
            progress=100,
            stage="Mission resolved",
            eta_minutes=0,
            resources_needed="Resolved",
            updated_at=datetime.utcnow() - timedelta(hours=random.randint(1, 48))
        )
        db.add(t)
    db.commit()

    print("Generating 8 Resource Inventory Items...")
    resources_list = [
        ("Food Packets", 150), ("Water Bottles", 300), ("First Aid Kits", 45), 
        ("Blankets", 80), ("Flashlights", 120), ("Medicines", 60), 
        ("Tents", 15), ("Sanitary Pads", 200)
    ]
    for name, qty in resources_list:
        db.add(Resource(name=name, quantity=qty, location="Central Hub", status="Available" if qty > 20 else "Low"))
    
    print("Generating 5 Blood Bank Records...")
    blood_groups = ["A+", "B+", "O+", "AB+", "O-"]
    for bg in blood_groups:
        qty = random.randint(5, 50)
        db.add(BloodBank(blood_group=bg, quantity=qty, status="Adequate" if qty > 10 else "Critical"))
    
    print("Generating 20 Activity Logs/Notifications...")
    for i in range(20):
        db.add(SystemLog(
            event="SYSTEM_SYNC",
            description=f"Tactical update recorded from field operative in {random.choice(CITIES)['city']}.",
            icon="radar",
            timestamp=datetime.utcnow() - timedelta(minutes=random.randint(1, 120))
        ))
    db.commit()

    print("Data Seeding Complete! Hackathon Dashboard is ready.")

if __name__ == "__main__":
    seed_database()
