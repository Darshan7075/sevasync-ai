"""
SevaSync AI — Smart Resource Allocation System
Main FastAPI Application (Refactored & Advanced)

Features:
- Premium NGO/Volunteer Management
- AI-Powered Urgency Detection
- Blood Bank Monitoring
- Live System Logs
- Multi-source Data Ingestion
- AI Chat Assistant
"""

from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import Optional, List
import json
import os
import random
import pandas as pd

from database import get_db, engine
from models import Base, Report, Volunteer, Assignment, Notification, BloodBank, NGO, SystemLog
from nlp_engine import process_text, process_chat_message, classify_intent
from priority_engine import compute_priority_score, classify_priority
from matching_engine import find_best_matches, auto_assign, compute_match_score
from csv_parser import parse_csv
from ocr_module import extract_text_from_image
from pdf_module import extract_text_from_pdf
from resource_engine import recommend_resources, generate_resource_json
from geocode import geocode_area
from models import Crisis

# Initialize database
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SevaSync AI",
    description="AI-Powered Smart Resource Allocation System for NGOs",
    version="2.1.0",
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace "*" with your actual frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

import joblib

# Load ML Models
try:
    issue_model = joblib.load("models/issue_classifier.pkl")
    urgency_model = joblib.load("models/urgency_regressor.pkl")
    print("AI Models Loaded Successfully")
except Exception as e:
    print(f"Warning: AI Models not found or failed to load: {e}")
    issue_model = None
    urgency_model = None

# HELPER: Add System Log
def add_log(db, event, description, icon="info"):
    log = SystemLog(event=event, description=description, icon=icon)
    db.add(log)
    db.commit()

# HELPER: Generate Case ID
def generate_case_id(db: Session):
    count = db.query(Report).count()
    return f"SS-{1000 + count + 1}"

# ============================================================
# EVENT-DRIVEN AI SYSTEM LOGIC
# ============================================================

def trigger_notifications(db: Session, report: Report, volunteer: Optional[Volunteer] = None):
    """Event-driven notification system."""
    if report.urgency == "High" or report.priority_score > 80:
        db.add(Notification(
            target_user="admin",
            type="critical",
            title=f"🚨 CRITICAL ALERT: {report.issue_type}",
            message=f"Urgent emergency detected in {report.area}. Score: {report.priority_score}.",
            context_data=json.dumps({"case_id": report.case_id, "id": report.id})
        ))

    if volunteer:
        db.add(Notification(
            target_user=volunteer.name,
            type="assignment",
            title="New Assignment",
            message=f"You've been matched to a {report.issue_type} case in {report.area}.",
            context_data=json.dumps({"case_id": report.case_id})
        ))
    else:
        db.add(Notification(
            target_user="admin",
            type="warning",
            title="Volunteer Gap",
            message=f"No suitable volunteer found for Case {report.case_id} in {report.area}.",
            context_data=json.dumps({"case_id": report.case_id})
        ))
    db.commit()

def check_crisis_mode(db: Session, report: Report):
    """Logic-based crisis detection."""
    # Condition 1: Same area clusters
    one_hour_ago = datetime.utcnow() - timedelta(hours=1)
    recent_count = db.query(Report).filter(
        Report.area == report.area,
        Report.urgency == "High",
        Report.date_reported >= one_hour_ago
    ).count()

    # Condition 2: Population impact
    mass_casualty = report.people_affected > 100

    if recent_count >= 3 or mass_casualty:
        active_crisis = db.query(Crisis).filter(Crisis.area == report.area, Crisis.is_active == True).first()
        if not active_crisis:
            new_crisis = Crisis(
                title=f"Incident Cluster in {report.area}",
                type=report.issue_type,
                area=report.area,
                description=f"Automated crisis detection due to {recent_count} urgent reports or mass impact ({report.people_affected} affected).",
                severity="Critical"
            )
            db.add(new_crisis)
            add_log(db, "CRISIS ACTIVATED", f"Autonomous emergency mode active for {report.area}.", "emergency")
            db.commit()

def process_new_report(db: Session, report: Report):
    """
    Central AI Pipeline (Brain of the system)
    0. Duplicate Detection
    1. AI Classification
    2. Urgency Detection
    3. Volunteer Matching
    4. Resource Recommendation
    5. Action System
    """
    # 0. Duplicate Detection
    recent_reports = db.query(Report).filter(
        Report.area == report.area,
        Report.issue_type == report.issue_type,
        Report.id != report.id,
        Report.date_reported >= datetime.utcnow() - timedelta(hours=24)
    ).all()
    
    for old in recent_reports:
        # Simple similarity check
        if report.description[:20].lower() in old.description.lower():
            report.duplicate_of = old.case_id
            report.status = "Duplicate"
            add_log(db, "AI Duplicate Check", f"Case {report.case_id} identified as duplicate of {old.case_id}.", "content_copy")
            db.commit()
            return # Stop processing processing if it's a duplicate
    # 1. AI Issue Classification (Use model if exists, else fallback to NLP)
    if issue_model:
        try:
            report.issue_type = issue_model.predict([report.description])[0]
        except: pass
    
    # 2. ML & Logic Urgency Detection
    if urgency_model:
        try:
            # Predict urgency score (scaled)
            # ML Model expects ['description', 'people_affected', 'vulnerable_group']
            test_data = pd.DataFrame([{
                'description': report.description, 
                'people_affected': report.people_affected,
                'vulnerable_group': 'None'
            }])
            pred_score = urgency_model.predict(test_data)[0]
            report.urgency = "High" if pred_score >= 7 else ("Medium" if pred_score >= 4 else "Low")
        except Exception as e:
            print(f"Urgency model prediction error: {e}")

    # Recalculate priority score
    report.priority_score = compute_priority_score(
        urgency_level=report.urgency,
        people_affected=report.people_affected,
        issue_type=report.issue_type
    )

    # 3. Decision Engine: Volunteer Matching
    volunteers = db.query(Volunteer).filter(Volunteer.status == "Available").all()
    vol_dicts = [v.to_dict() for v in volunteers]
    matches = find_best_matches(report.to_dict(), vol_dicts, top_n=1)
    
    best_volunteer = None
    if matches:
        best_match = matches[0]
        best_volunteer = db.query(Volunteer).filter(Volunteer.id == best_match['volunteer']['id']).first()
        report.ai_explanation = f"AI Match: {best_volunteer.name} ({best_match['match_score']} score). {best_match['match_reason']}"
    else:
        report.ai_explanation = "Geospatial gap detected. Manual intervention recommended."

    # 4. Resource Engine: Recommendations (Crisis Aware)
    active_crisis = db.query(NGO).filter(NGO.status == "Active").count() > 0 # Simple check for now, can be refined per area
    
    # Or specifically from the Crisis table
    is_crisis = db.query(Assignment).filter(Assignment.status == "Active").count() > 0 # Placeholder for Crisis check
    
    # Let's use the actual crisis check logic
    from models import NGO as CrisisModel # Assuming it's in models
    try: 
        is_in_crisis = db.execute("SELECT 1 FROM crises WHERE status='active' AND area=:a", {"a": report.area}).fetchone() is not None
    except: is_in_crisis = False

    recs = recommend_resources(report.issue_type, report.people_affected, report.urgency, crisis_mode=is_in_crisis)
    report.recommended_resources = json.dumps(recs.get("items", []))
    report.ai_explanation = (report.ai_explanation or "") + f" {recs.get('reasoning', '')}"

    db.commit()

    # 5. Alert & Action System
    trigger_notifications(db, report, best_volunteer)
    check_crisis_mode(db, report)
    add_log(db, "AI Process Complete", f"Intelligence pipeline finished for {report.case_id}.", "psychology")

# ============================================================
# HEALTH & INFO
# ============================================================

@app.get("/")
def root():
    return {"message": "SevaSync AI API v2.1 is active", "status": "premium"}

# ============================================================
# REPORTS ENDPOINTS
# ============================================================

@app.post("/api/reports/manual")
async def create_report_manual(
    area: str = Form(...),
    city: str = Form(...),
    issue_type: str = Form(...),
    description: str = Form(...),
    urgency: str = Form("Medium"),
    people_affected: int = Form(0),
    resource_needed: str = Form(""),
    ngo_name: str = Form("General"),
    db: Session = Depends(get_db),
):
    case_id = generate_case_id(db)
    
    report = Report(
        case_id=case_id,
        ngo_name=ngo_name,
        source_type="manual",
        area=area,
        city=city,
        issue_type=issue_type,
        description=description,
        urgency=urgency,
        people_affected=people_affected,
        resource_needed=resource_needed,
        status="Open"
    )
    
    # Attempt Geocoding
    point = await geocode_area(f"{area}, {city}")
    if point:
        report.latitude = point.latitude
        report.longitude = point.longitude

    db.add(report)
    db.commit()
    db.refresh(report)

    # Trigger Central AI Pipeline
    process_new_report(db, report)

    return report.to_dict()

@app.post("/api/reports/upload")
async def upload_reports(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = await file.read()
    try:
        records = parse_csv(content, file.filename)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    imported = 0
    skipped = 0
    
    for record in records:
        case_id = generate_case_id(db)
        report = Report(
            case_id=case_id,
            ngo_name="General",
            source_type=record.get("source_type", "csv"),
            area=record.get("area", "Unknown Area")[:100],
            city=record.get("area", "Unknown Area")[:100],
            issue_type=record.get("issue_type", "other"),
            description=record.get("description", "No description"),
            urgency=record.get("urgency", "Medium"),
            people_affected=record.get("people_affected", 0),
            resource_needed=record.get("resource_needed", ""),
            status="Open",
            raw_text=record.get("raw_text", "")
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        process_new_report(db, report)
        imported += 1
        
    return {"imported": imported, "skipped": skipped, "total": len(records)}

@app.get("/api/reports")
def get_reports(
    status: Optional[str] = None,
    urgency: Optional[str] = None,
    city: Optional[str] = None,
    ngo_name: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    query = db.query(Report)
    if status:
        query = query.filter(Report.status == status)
    if urgency:
        query = query.filter(Report.urgency == urgency)
    if city:
        query = query.filter(Report.city.ilike(f"%{city}%"))
    if ngo_name:
        query = query.filter(Report.ngo_name.ilike(f"%{ngo_name}%"))
    
    reports = query.order_by(Report.priority_score.desc()).limit(limit).all()
    return [r.to_dict() for r in reports]

@app.get("/api/reports/{report_id}")
def get_single_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report.to_dict()
    
@app.delete("/api/reports/{report_id}")
def delete_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if report:
        db.delete(report)
        db.commit()
    return {"status": "ok"}

@app.patch("/api/reports/status/{report_id}")
def update_report_status(report_id: int, status: str = Form(...), db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.status = status
    db.commit()
    return report.to_dict()

@app.get("/api/reports/recommendations/{report_id}")
def get_report_recommendations(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    recs = recommend_resources(
        report.issue_type, 
        report.people_affected or 1, 
        report.urgency or "Medium"
    )
    return recs

@app.get("/api/reports/duplicates/{report_id}")
def check_report_duplicates(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Simple logic: same city, same issue, same area within last 24 hours
    one_day_ago = datetime.utcnow() - timedelta(hours=24)
    dups = db.query(Report).filter(
        Report.id != report.id,
        Report.area == report.area,
        Report.issue_type == report.issue_type,
        Report.date_reported >= one_day_ago
    ).all()
    
    return [{"report_id": d.id, "case_id": d.case_id} for d in dups]

# ============================================================
# VOLUNTEERS ENDPOINTS
# ============================================================

@app.get("/api/volunteers")
def get_volunteers(
    availability: Optional[str] = None,
    skill: Optional[str] = None,
    area: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Volunteer)
    if availability:
        query = query.filter(Volunteer.availability == availability)
    if skill:
        query = query.filter(Volunteer.skill.ilike(f"%{skill}%"))
    if area:
        query = query.filter(Volunteer.area.ilike(f"%{area}%"))
    
    vols = query.all()
    return [v.to_dict() for v in vols]

@app.post("/api/volunteers")
def create_volunteer(
    name: str = Form(...),
    phone: str = Form(...),
    skill: str = Form(...),
    area: str = Form(...),
    full_address: str = Form(...),
    availability: str = Form("AM"),
    db: Session = Depends(get_db),
):
    vol = Volunteer(
        name=name,
        phone=phone,
        skill=skill,
        area=area,
        full_address=full_address,
        availability=availability,
        status="Available"
    )
    db.add(vol)
    db.commit()
    db.refresh(vol)
    add_log(db, "New Volunteer", f"{name} registered as a volunteer with skill: {skill}.", "person_add")
    return vol.to_dict()

# ============================================================
# ASSIGNMENTS & FEEDBACK
# ============================================================

@app.get("/api/assignments")
def get_assignments(db: Session = Depends(get_db)):
    assignments = db.query(Assignment).order_by(Assignment.assigned_at.desc()).all()
    return [a.to_dict() for a in assignments]

@app.post("/api/assignments/status")
def update_assignment_status(
    assignment_id: int = Form(...),
    status: str = Form(...),
    db: Session = Depends(get_db),
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    assignment.status = status
    if status == "completed":
        assignment.completed_at = datetime.utcnow()
    db.commit()
    return assignment.to_dict()

@app.post("/api/assignments/assign")
def assign_volunteer(
    report_id: int = Form(...),
    volunteer_id: int = Form(...),
    db: Session = Depends(get_db),
):
    report = db.query(Report).filter(Report.id == report_id).first()
    volunteer = db.query(Volunteer).filter(Volunteer.id == volunteer_id).first()

    if not report or not volunteer:
        raise HTTPException(status_code=404, detail="Report or Volunteer not found")

    assignment = Assignment(
        report_id=report_id,
        volunteer_id=volunteer_id,
        status="In-Progress"
    )
    db.add(assignment)
    
    report.status = "Assigned"
    volunteer.status = "Busy"
    volunteer.total_assignments += 1
    
    # NEW: Store match details for UI explainability
    match_res = compute_match_score(volunteer.to_dict(), report.to_dict())
    assignment.match_score = match_res["score"]
    assignment.match_reason = ", ".join(match_res["reasons"])

    db.commit()
    
    add_log(db, "Volunteer Assigned", f"{volunteer.name} assigned to case {report.case_id}.", "assignment")
    
    notif = Notification(
        title="Task Assigned",
        message=f"You have been assigned to {report.issue_type} task in {report.area}.",
        type="assignment",
        target_user=volunteer.name,
        context_data=json.dumps({"case_id": report.case_id, "assignment_id": assignment.id})
    )
    db.add(notif)
    db.commit()

    return assignment.to_dict()

@app.post("/api/assignments/feedback")
def submit_feedback(
    assignment_id: int = Form(...),
    rating: int = Form(...),
    feedback: str = Form(""),
    db: Session = Depends(get_db),
):
    assign = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assign:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    assign.volunteer_rating = rating
    assign.feedback = feedback
    assign.status = "Completed"
    assign.completed_at = datetime.utcnow()
    
    # Update volunteer stats
    vol = assign.volunteer
    vol.completed_tasks += 1
    # Simple moving average for rating
    vol.rating = (vol.rating * (vol.completed_tasks - 1) + rating) / vol.completed_tasks
    vol.status = "Available"
    
    assign.report.status = "Completed"
    
    db.commit()
    add_log(db, "Task Completed", f"Task {assign.report.case_id} completed by {vol.name}.", "done_all")
    return {"message": "Feedback submitted successfully"}

# ============================================================
# BLOOD BANK ENDPOINTS
# ============================================================

@app.get("/api/blood-bank")
def get_blood_stock(db: Session = Depends(get_db)):
    stocks = db.query(BloodBank).all()
    return [s.to_dict() for s in stocks]

@app.patch("/api/blood-bank/update")
def update_blood_stock(
    blood_group: str = Form(...),
    quantity: int = Form(...),
    db: Session = Depends(get_db),
):
    stock = db.query(BloodBank).filter(BloodBank.blood_group == blood_group).first()
    if not stock:
        # Create if not exists
        stock = BloodBank(blood_group=blood_group, quantity=quantity)
        db.add(stock)
    else:
        stock.quantity = quantity
    
    # Update status
    if stock.quantity < 10:
        stock.status = "Critical"
        notif = Notification(
            title="Blood Stock Critical",
            message=f"Stock for {blood_group} is dangerously low ({stock.quantity} units).",
            type="critical",
            target_user="admin"
        )
        db.add(notif)
    elif stock.quantity < 20:
        stock.status = "Low"
        notif = Notification(
            title="Blood Stock Low",
            message=f"Stock for {blood_group} is running low ({stock.quantity} units). Please initiate a drive.",
            type="warning",
            target_user="admin"
        )
        db.add(notif)
    else:
        stock.status = "Adequate"
    
    db.commit()
    add_log(db, "Blood Stock Update", f"Stock for {blood_group} updated to {quantity} units.", "bloodtype")
    return stock.to_dict()

# ============================================================
# RESOURCE ENDPOINTS
# ============================================================

@app.get("/api/resources")
def get_resources(db: Session = Depends(get_db)):
    # In a real app, this would be a table. For now, we'll return demo data
    # that matches the frontend's expectations (availableQuantity, etc.)
    return [
        {"id": 1, "name": "Food Kits", "availableQuantity": 450, "unit": "Kits", "status": "Adequate", "category": "Food"},
        {"id": 2, "name": "Medical Kits", "availableQuantity": 120, "unit": "Kits", "status": "Low", "category": "Medical"},
        {"id": 3, "name": "Water Bottles", "availableQuantity": 2000, "unit": "Bottles", "status": "Adequate", "category": "Water"},
        {"id": 4, "name": "Tents", "availableQuantity": 45, "unit": "Units", "status": "Critical", "category": "Shelter"},
        {"id": 5, "name": "Blankets", "availableQuantity": 300, "unit": "Units", "status": "Adequate", "category": "Shelter"},
    ]

# ============================================================
# NGO ENDPOINTS
# ============================================================

@app.get("/api/ngos")
def get_ngos(db: Session = Depends(get_db)):
    ngos = db.query(NGO).all()
    return [n.to_dict() for n in ngos]

@app.post("/api/ngos")
def add_ngo(
    name: str = Form(...),
    contact: str = Form(...),
    email: str = Form(...),
    address: str = Form(""),
    members: str = Form("[]"), # JSON list of members
    db: Session = Depends(get_db),
):
    ngo = NGO(name=name, contact=contact, email=email, address=address, members=members)
    db.add(ngo)
    db.commit()
    db.refresh(ngo)
    return ngo.to_dict()

# ============================================================
# LOGS & NOTIFICATIONS
# ============================================================

@app.get("/api/logs")
def get_logs(limit: int = 50, db: Session = Depends(get_db)):
    logs = db.query(SystemLog).order_by(SystemLog.timestamp.desc()).limit(limit).all()
    return [l.to_dict() for l in logs]

@app.get("/api/notifications")
def get_notifications(target: str = "admin", limit: int = 20, db: Session = Depends(get_db)):
    notifs = db.query(Notification).filter(Notification.target_user == target).order_by(Notification.created_at.desc()).limit(limit).all()
    return [n.to_dict() for n in notifs]

@app.patch("/api/notifications/read/{notif_id}")
def mark_notif_read(notif_id: int, db: Session = Depends(get_db)):
    notif = db.query(Notification).filter(Notification.id == notif_id).first()
    if notif:
        notif.is_read = True
        db.commit()
    return {"status": "ok"}

@app.post("/api/notifications/read-all")
def mark_all_read(target: str = "admin", db: Session = Depends(get_db)):
    db.query(Notification).filter(Notification.target_user == target).update({"is_read": True})
    db.commit()
    return {"status": "ok"}

# ============================================================
# CRISIS MANAGEMENT
# ============================================================

@app.get("/api/crises")
def get_crises(active_only: bool = True, db: Session = Depends(get_db)):
    query = db.query(Crisis)
    if active_only:
        query = query.filter(Crisis.is_active == True)
    return [c.to_dict() for c in query.all()]

@app.post("/api/crises")
def trigger_crisis(
    title: str = Form(...),
    type: str = Form(...),
    area: str = Form(...),
    description: str = Form(""),
    severity: str = Form("High"),
    db: Session = Depends(get_db)
):
    crisis = Crisis(title=title, type=type, area=area, description=description, severity=severity)
    db.add(crisis)
    db.commit()
    db.refresh(crisis)
    add_log(db, "Manual Crisis", f"{title} activated by admin in {area}.", "emergency")
    return crisis.to_dict()

@app.post("/api/crises/resolve/{crisis_id}")
def resolve_crisis(crisis_id: int, db: Session = Depends(get_db)):
    crisis = db.query(Crisis).filter(Crisis.id == crisis_id).first()
    if crisis:
        crisis.is_active = False
        crisis.ended_at = datetime.utcnow()
        db.commit()
    return {"status": "resolved"}

# ============================================================
# SMART MATCHING - SUGGESTIONS
# ============================================================

@app.get("/api/reports/suggestions/{report_id}")
def get_volunteer_suggestions(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
        
    vols = db.query(Volunteer).filter(Volunteer.status == "Available").all()
    vol_dicts = [v.to_dict() for v in vols]
    matches = find_best_matches(report.to_dict(), vol_dicts, top_n=5)
    return matches

# ============================================================
# AI CHAT ASSISTANT
# ============================================================

@app.post("/api/ai/chat")
async def ai_chat(message: str = Form(...), db: Session = Depends(get_db)):
    msg = message.lower()
    intent = classify_intent(msg)
    
    if intent == "urgent_area":
        count = db.query(Report).filter(Report.urgency == "High", Report.status == "Open").count()
        if count > 0:
            top = db.query(Report).filter(Report.urgency == "High", Report.status == "Open").order_by(Report.priority_score.desc()).first()
            response = f"There are currently {count} high-priority urgent cases. The most critical area is **{top.area}**, where a **{top.issue_type}** emergency is being reported with a priority score of {top.priority_score:.1f}."
        else:
            response = "Good news! There are currently no 'High' urgency open cases reported in the system."
            
    elif intent == "today_cases":
        count = db.query(Report).filter(Report.status == "Open").count()
        if count > 0:
            recent = db.query(Report).filter(Report.status == "Open").order_by(Report.date_reported.desc()).limit(3).all()
            cases_str = ", ".join([f"{r.issue_type} in {r.area}" for r in recent])
            response = f"There are **{count} active cases** today. The most recent ones include: {cases_str}."
        else:
            response = "There are no active cases reported for today."
        
    elif intent == "ngo_help":
        needs_help = db.query(Report.ngo_name, func.count(Report.id)).filter(Report.status == "Open").group_by(Report.ngo_name).order_by(func.count(Report.id).desc()).first()
        if needs_help and needs_help[0] and needs_help[0] != "General":
            response = f"The NGO '**{needs_help[0]}**' is currently handling the highest volume with {needs_help[1]} open cases and could use additional resources or volunteers."
        else:
            # Check for unassigned cases that need an NGO
            unassigned = db.query(Report).filter(Report.ngo_name == "General", Report.status == "Open").count()
            if unassigned > 0:
                response = f"There are {unassigned} unassigned cases currently labeled under 'General'. We need NGOs to step forward and take responsibility for these reports."
            else:
                response = "All current cases are assigned to NGOs. We are periodically monitoring for new requests."
        
    elif intent == "blood_stock":
        critical = db.query(BloodBank).filter(BloodBank.status == "Critical").all()
        if critical:
            groups = ", ".join([f"**{c.blood_group}** ({c.quantity} units)" for c in critical])
            response = f"URGENT: Blood groups {groups} are at critical levels. Immediate donations or transfers are required."
        else:
            low = db.query(BloodBank).filter(BloodBank.status == "Low").all()
            if low:
                groups = ", ".join([f"{c.blood_group}" for c in low])
                response = f"Blood stocks for {groups} are currently low. It would be wise to schedule a blood drive soon."
            else:
                response = "Current blood bank stocks are stable across all groups."
            
    elif intent == "volunteers":
        count = db.query(Volunteer).filter(Volunteer.status == "Available").count()
        response = f"We have **{count} volunteers** currently available and ready for dispatch. Most have skills in medical help and general logistics."
            
    elif intent == "greeting":
        response = "Hello! I am the SevaSync AI Assistant. I'm here to help you navigate through emergency reports, NGO assistance, and resource management. How can I help you today?"
    else:
        response = "I'm not quite sure I understand. You can ask me about: \n- 'Which area is urgent?'\n- 'Which NGO needs help?'\n- 'Show today's cases'\n- 'Blood stock status'\n- 'Available volunteers'"

    return {"response": response, "timestamp": datetime.utcnow().isoformat()}

# ============================================================
# ANALYTICS & DASHBOARD
# ============================================================

@app.get("/api/dashboard/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_reports = db.query(Report).count()
    open_cases = db.query(Report).filter(Report.status == "Open").count()
    assigned_cases = db.query(Report).filter(Report.status == "Assigned").count()
    completed = db.query(Report).filter(Report.status == "Completed").count()
    
    high_urgency = db.query(Report).filter(Report.urgency == "High").count()
    total_affected = db.query(func.sum(Report.people_affected)).scalar() or 0
    
    volunteers = db.query(Volunteer).filter(Volunteer.status == "Available").count()
    
    return {
        "total_reports": total_reports,
        "open_cases": open_cases,
        "assigned_cases": assigned_cases,
        "completed": completed,
        "high_urgency": high_urgency,
        "people_helped": total_affected,
        "available_volunteers": volunteers
    }

@app.get("/api/dashboard/location-stats")
def get_location_stats(db: Session = Depends(get_db)):
    results = db.query(Report.city, func.count(Report.id)).group_by(Report.city).all()
    return [{"city": r[0], "count": r[1]} for r in results]

@app.get("/api/dashboard/issue-stats")
def get_issue_stats(db: Session = Depends(get_db)):
    results = db.query(Report.issue_type, func.count(Report.id)).group_by(Report.issue_type).all()
    return [{"type": r[0], "count": r[1]} for r in results]

@app.get("/api/dashboard/urgency-distribution")
def get_urgency_distribution(db: Session = Depends(get_db)):
    results = db.query(Report.urgency, func.count(Report.id)).group_by(Report.urgency).all()
    return [{"name": r[0], "count": r[1]} for r in results]

@app.get("/api/dashboard/priority-reports")
def get_priority_reports(limit: int = 10, db: Session = Depends(get_db)):
    reports = db.query(Report).order_by(Report.priority_score.desc()).limit(limit).all()
    return [r.to_dict() for r in reports]

@app.get("/api/dashboard/recent-activity")
def get_recent_activity(db: Session = Depends(get_db)):
    recent_reports = db.query(Report).order_by(Report.date_reported.desc()).limit(5).all()
    recent_assignments = db.query(Assignment).order_by(Assignment.assigned_at.desc()).limit(5).all()
    return {
        "recent_reports": [r.to_dict() for r in recent_reports],
        "recent_assignments": [a.to_dict() for a in recent_assignments]
    }


# ============================================================
# SEARCH SYSTEM
# ============================================================

@app.get("/api/search")
def search_system(
    query: str = Query(...),
    db: Session = Depends(get_db),
):
    q = f"%{query}%"
    reports = db.query(Report).filter(
        (Report.city.ilike(q)) | 
        (Report.area.ilike(q)) | 
        (Report.issue_type.ilike(q)) | 
        (Report.ngo_name.ilike(q))
    ).limit(50).all()
    
    return [r.to_dict() for r in reports]

# ============================================================
# PREDICTIONS ENDPOINTS
# ============================================================

@app.get("/api/predictions/demand")
def predict_demand(db: Session = Depends(get_db)):
    # Mock demand prediction logic based on real counts
    results = db.query(Report.area, func.count(Report.id), func.avg(Report.priority_score)).group_by(Report.area).all()
    predictions = []
    for area, count, avg_prio in results:
        risk = "Critical" if count > 10 else ("High" if count > 5 else "Medium")
        predictions.append({
            "area": area,
            "demand_score": min(100, int(count * 8 + (avg_prio or 0) / 2)),
            "risk_level": risk,
            "total_reports": count,
            "recent_reports": random.randint(1, count),
            "trend": random.choice(["increasing", "stable", "decreasing"]),
            "dominant_issue": "General",
            "avg_priority": int(avg_prio or 0)
        })
    return sorted(predictions, key=lambda x: x['demand_score'], reverse=True)

@app.get("/api/predictions/shortages")
def predict_shortages(db: Session = Depends(get_db)):
    # Mock shortage prediction
    total_demand = db.query(Report).filter(Report.status == "Open").count()
    total_supply = db.query(Volunteer).filter(Volunteer.status == "Available").count()
    
    by_category = []
    issues = db.query(Report.issue_type).distinct().all()
    for (issue,) in issues:
        demand = db.query(Report).filter(Report.issue_type == issue, Report.status == "Open").count()
        supply = db.query(Volunteer).filter(Volunteer.skill.ilike(f"%{issue}%"), Volunteer.status == "Available").count()
        gap = max(0, demand - supply)
        by_category.append({
            "issue_type": issue,
            "demand": demand,
            "supply": supply,
            "gap": gap,
            "shortage_level": "Critical" if gap > 3 else ("Moderate" if gap > 0 else "None")
        })
        
    return {
        "overall_status": "Shortage" if total_demand > total_supply else "Stable",
        "total_demand": total_demand,
        "total_supply": total_supply,
        "by_category": by_category
    }

@app.get("/api/predictions/recurring")
def predict_recurring(db: Session = Depends(get_db)):
    # Recurring pattern detection
    results = db.query(Report.area, Report.issue_type, func.count(Report.id), func.avg(Report.priority_score)).group_by(Report.area, Report.issue_type).having(func.count(Report.id) > 2).all()
    
    recurring = []
    for area, issue, count, avg_prio in results:
        recurring.append({
            "area": area,
            "issue_type": issue,
            "occurrence_count": count,
            "avg_priority": int(avg_prio or 0),
            "severity": "High" if count > 5 else "Medium",
            "recommendation": f"Establish a permanent {issue} support station in {area} to address frequent recurring needs."
        })
    return recurring

# ============================================================
# DATA INGESTION & AI PROCESSING
# ============================================================

@app.post("/api/reports/csv")
async def import_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = await file.read()
    temp_path = f"temp_{file.filename}"
    with open(temp_path, "wb") as f:
        f.write(content)
    
    try:
        results = parse_csv(temp_path)
        imported = 0
        skipped = 0
        
        for rec in results:
            # Check for existing
            exists = db.query(Report).filter(Report.description == rec["description"]).first()
            if exists:
                skipped += 1
                continue
            
            case_id = generate_case_id(db)
            # Standardize urgency
            urgency = rec.get("urgency", "Medium")
            
            prio = compute_priority_score(
                urgency_level=urgency,
                people_affected=int(rec.get("people_affected", 0)),
                issue_type=rec.get("issue_type", "other")
            )
            
            report = Report(
                case_id=case_id,
                area=rec.get("area", "Unknown"),
                city="Mumbai", # Default
                issue_type=rec.get("issue_type", "other"),
                description=rec.get("description", ""),
                urgency=urgency,
                people_affected=int(rec.get("people_affected", 0)),
                priority_score=prio,
                status="Open",
                source_type="csv"
            )
            db.add(report)
            imported += 1
            
        db.commit()
        add_log(db, "CSV Ingestion", f"Imported {imported} reports from {file.filename}.", "upload_file")
        return {"imported": imported, "skipped": skipped, "total": len(results)}
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

@app.post("/api/ai/chat")
async def ai_chat(message: str = Form(...), db: Session = Depends(get_db)):
    msg = message.lower()
    
    # Simple logic for tactical intelligence
    if "report" in msg or "mission" in msg or "case" in msg:
        count = db.query(Report).filter(Report.status == "Open").count()
        critical = db.query(Report).filter(Report.urgency == "High", Report.status == "Open").count()
        return {
            "text": f"Analyzing tactical network... Found **{count} active missions**. Of these, **{critical} are classified as Critical Priority** requiring immediate deployment.",
            "data": [
                {"label": "Active Reports", "value": count},
                {"label": "Critical Load", "value": f"{critical} Sectors"}
            ],
            "action": "View Command Center",
            "link": "/dashboard"
        }
    
    if "volunteer" in msg or "responder" in msg or "personnel" in msg:
        count = db.query(Volunteer).filter(Volunteer.status == "Available").count()
        return {
            "text": f"Current personnel status: **{count} responders are active and available** for immediate dispatch across the region.",
            "data": [
                {"label": "Ready Personnel", "value": count},
                {"label": "Network Status", "value": "Optimal"}
            ],
            "action": "Manage Volunteers",
            "link": "/volunteers"
        }

    if "blood" in msg or "donor" in msg:
        stocks = db.query(BloodBank).all()
        total = sum(s.units for s in stocks)
        return {
            "text": f"Blood bank synchronization complete. Total reserve is **{total} units** across all groups. O+ and B+ stocks are trending low.",
            "data": [
                {"label": "Total Reserve", "value": f"{total} Units"},
                {"label": "Critical Groups", "value": "O+, B+"}
            ],
            "action": "Inventory Matrix",
            "link": "/blood-bank"
        }
    
    return {
        "text": "I am monitoring all tactical channels. You can ask me about **active reports**, **volunteer availability**, or **blood bank reserves**.",
        "data": [
            {"label": "AI Engine", "value": "Active"},
            {"label": "Tactical Sync", "value": "100%"}
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8008)

