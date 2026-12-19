from fastapi import APIRouter, FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect

from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session
from typing import List
import datetime
import json

import models, schemas, database, ai_engine, ai_routes, security
from auth import create_access_token, get_current_user, get_user_from_access_token, is_production_demo_email, require_admin
from database import engine, get_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="SevaSync AI API")
app.include_router(ai_routes.router)
private_router = APIRouter(dependencies=[Depends(get_current_user)])

# Enable CORS with configurable trusted origins (env: ALLOWED_ORIGINS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=security.get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_text(json.dumps(message))
            except Exception:
                pass

manager = ConnectionManager()

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    db = database.SessionLocal()
    try:
        user = get_user_from_access_token(websocket.query_params.get("token"), db)
    except HTTPException:
        await websocket.close(code=1008)
        return
    finally:
        db.close()

    await manager.connect(websocket)
    try:
        while True:
            message = json.loads(await websocket.receive_text())
            if not isinstance(message, dict) or message.get("type") not in {"CLAIM_MISSION", "UPDATE_STATUS"}:
                continue
            if message["type"] == "UPDATE_STATUS" and user.role.lower() != "admin":
                continue
            message["volunteer"] = user.name
            await manager.broadcast({
                "sender": user.name,
                "event": "notification",
                "message": json.dumps(message)
            })
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.get("/")
def read_root():

    return {"message": "SevaSync AI Backend Active"}

@private_router.post("/chat", response_model=schemas.ChatResponse)
def chat_with_command(req: schemas.ChatRequest):
    reply = ai_engine.AIEngine.chat_response(req.message)
    return {"reply": reply}

@private_router.get("/reports", response_model=List[schemas.Report])
def get_reports(db: Session = Depends(get_db)):
    return db.query(models.Report).all()

@private_router.post("/reports", response_model=schemas.Report)
def create_report(report: schemas.ReportCreate, db: Session = Depends(get_db)):
    # AI Processing
    level, score, explanation = ai_engine.AIEngine.calculate_urgency(report.description, report.people_affected)
    
    db_report = models.Report(
        **report.model_dump(),
        urgency=level,
        urgency_score=score,
        explanation=explanation,
        status="Pending",
        timestamp=datetime.datetime.now()
    )
    db.add(db_report)
    db.commit()
    db.refresh(db_report)
    return db_report

@private_router.get("/volunteers", response_model=List[schemas.Volunteer])
def get_volunteers(db: Session = Depends(get_db)):
    return db.query(models.Volunteer).all()

@private_router.post("/volunteers", response_model=schemas.Volunteer, dependencies=[Depends(require_admin)])
def create_volunteer(volunteer: schemas.VolunteerBase, db: Session = Depends(get_db)):
    db_volunteer = models.Volunteer(**volunteer.model_dump())
    db.add(db_volunteer)
    db.commit()
    db.refresh(db_volunteer)
    return db_volunteer

@private_router.post("/assign/{report_id}/{volunteer_id}", dependencies=[Depends(require_admin)])
def assign_volunteer(report_id: int, volunteer_id: int, db: Session = Depends(get_db)):
    report = db.query(models.Report).filter(models.Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.status in ("Resolved", "Completed"):
        raise HTTPException(status_code=400, detail="Cannot assign a volunteer to a completed report")
    
    assignment = models.Assignment(report_id=report_id, volunteer_id=volunteer_id)
    report.status = "Assigned"
    
    db.add(assignment)
    db.commit()
    return {"message": "Success", "assignment_id": assignment.id}

@private_router.patch("/reports/{report_id}/status", dependencies=[Depends(require_admin)])
def update_report_status(report_id: int, status: str, db: Session = Depends(get_db)):
    report = db.query(models.Report).filter(models.Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.status = status
    db.commit()
    db.refresh(report)
    return report

@private_router.delete("/reports/{report_id}", dependencies=[Depends(require_admin)])
def delete_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(models.Report).filter(models.Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    db.delete(report)
    db.commit()
    return {"message": "Report deleted successfully"}

@private_router.get("/analytics/stats")
def get_stats(db: Session = Depends(get_db)):
    total_reports = db.query(models.Report).count()
    high_urgency = db.query(models.Report).filter(models.Report.urgency.in_(["High", "Critical"])).count()
    active_volunteers = db.query(models.Volunteer).count()
    people_helped = (
        db.query(func.coalesce(func.sum(models.Report.people_affected), 0))
        .filter(models.Report.status.in_(["Resolved", "Completed"]))
        .scalar()
        or 0
    )
    
    return {
        "totalReports": total_reports,
        "highUrgency": high_urgency,
        "activeVolunteers": active_volunteers,
        "peopleHelped": int(people_helped)
    }
@private_router.get("/blood/donors", response_model=List[schemas.Donor])
def get_donors(db: Session = Depends(get_db)):
    return db.query(models.Donor).all()

@private_router.get("/blood/inventory")
def get_blood_inventory(db: Session = Depends(get_db)):
    return db.query(models.BloodInventory).all()

@private_router.get("/resources", response_model=List[schemas.Resource])
def get_resources(db: Session = Depends(get_db)):
    return db.query(models.Resource).all()

@private_router.post("/resources", response_model=schemas.Resource, dependencies=[Depends(require_admin)])
def create_resource(resource: schemas.ResourceCreate, db: Session = Depends(get_db)):
    if resource.quantity < 0:
        raise HTTPException(status_code=400, detail="Resource quantity cannot be negative")
    db_resource = models.Resource(**resource.model_dump())
    db.add(db_resource)
    db.commit()
    db.refresh(db_resource)
    return db_resource

@private_router.patch("/resources/{resource_id}/restock", dependencies=[Depends(require_admin)])
def restock_resource(resource_id: int, quantity: int, db: Session = Depends(get_db)):
    if quantity <= 0:
        raise HTTPException(status_code=400, detail="Restock quantity must be greater than 0")
    db_resource = db.query(models.Resource).filter(models.Resource.id == resource_id).first()
    if not db_resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    db_resource.quantity += quantity
    db.commit()
    db.refresh(db_resource)
    return db_resource

@private_router.patch("/resources/{resource_id}/dispatch", dependencies=[Depends(require_admin)])
def dispatch_resource(resource_id: int, quantity: int, db: Session = Depends(get_db)):
    if quantity <= 0:
        raise HTTPException(status_code=400, detail="Dispatch quantity must be greater than 0")
    db_resource = db.query(models.Resource).filter(models.Resource.id == resource_id).first()
    if not db_resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    if db_resource.quantity < quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")
    db_resource.quantity -= quantity
    db.commit()
    db.refresh(db_resource)
    return db_resource

@private_router.post("/blood/donate/{donor_id}", dependencies=[Depends(require_admin)])
def record_donation(donor_id: int, units: int, db: Session = Depends(get_db)):
    if units <= 0:
        raise HTTPException(status_code=400, detail="Donation units must be greater than 0")
    donor = db.query(models.Donor).filter(models.Donor.id == donor_id).first()
    if not donor:
        raise HTTPException(status_code=404, detail="Donor not found")
    
    inventory = db.query(models.BloodInventory).filter(models.BloodInventory.blood_group == donor.blood_group).first()
    if not inventory:
        inventory = models.BloodInventory(blood_group=donor.blood_group, units_available=0)
        db.add(inventory)
    
    inventory.units_available += units
    db.commit()
    return {"message": "Success", "new_total": inventory.units_available}

@private_router.get("/settings", response_model=List[schemas.SystemSetting])
def get_settings(db: Session = Depends(get_db)):
    return db.query(models.SystemSetting).all()

@private_router.post("/settings", response_model=schemas.SystemSetting, dependencies=[Depends(require_admin)])
def update_setting(setting: schemas.SystemSettingBase, db: Session = Depends(get_db)):
    db_setting = db.query(models.SystemSetting).filter(models.SystemSetting.key == setting.key).first()
    if db_setting:
        db_setting.value = setting.value
        db_setting.category = setting.category
    else:
        db_setting = models.SystemSetting(**setting.model_dump())
        db.add(db_setting)
    db.commit()
    db.refresh(db_setting)
    return db_setting

@app.on_event("startup")
def preload_models():
    ai_routes.ml_predict.preload_models()

@app.post("/users/signup", response_model=schemas.UserResponse)
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    email = user.email.strip().lower()
    if user.role != "Volunteer":
        raise HTTPException(status_code=400, detail="Public registration is limited to volunteers.")
    db_user = db.query(models.User).filter(models.User.email == email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="User already exists")
    
    new_user = models.User(
        name=user.name,
        email=email,
        password=security.hash_password(user.password),
        role="Volunteer",
        status="pending",
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/users/login", response_model=schemas.LoginResponse)
def login(login_data: schemas.UserLogin, db: Session = Depends(get_db)):
    email = login_data.email.strip().lower()
    if is_production_demo_email(email):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    db_user = db.query(models.User).filter(
        models.User.email == email
    ).first()

    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    is_valid, needs_rehash = security.verify_password(login_data.password, db_user.password)
    if not is_valid:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if needs_rehash:
        db_user.password = security.hash_password(login_data.password)
        db.commit()
        db.refresh(db_user)
        
    if db_user.status != "approved":
        raise HTTPException(status_code=403, detail="Account is pending approval or disabled.")

    return schemas.LoginResponse(
        **schemas.UserResponse.model_validate(db_user).model_dump(),
        access_token=create_access_token(db_user),
    )

@private_router.get("/users/me", response_model=schemas.UserResponse)
def get_current_user_profile(current_user: models.User = Depends(get_current_user)):
    return current_user

@private_router.get("/users", response_model=List[schemas.UserResponse], dependencies=[Depends(require_admin)])
def get_users(db: Session = Depends(get_db)):
    return db.query(models.User).all()

@private_router.patch("/users/{user_id}/status", response_model=schemas.UserResponse, dependencies=[Depends(require_admin)])
def update_user_status(user_id: int, status_update: schemas.UserUpdateStatus, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    if status_update.status not in {"pending", "approved", "disabled"}:
        raise HTTPException(status_code=400, detail="Invalid user status.")
    db_user.status = status_update.status
    db.commit()
    db.refresh(db_user)
    return db_user

@private_router.patch("/users/{user_id}/role", response_model=schemas.UserResponse, dependencies=[Depends(require_admin)])
def update_user_role(user_id: int, role_update: schemas.UserUpdateRole, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    if role_update.role not in {"Volunteer", "admin"}:
        raise HTTPException(status_code=400, detail="Role must be Volunteer or admin.")
    db_user.role = role_update.role
    db.commit()
    db.refresh(db_user)
    return db_user

@private_router.delete("/users/{user_id}", dependencies=[Depends(require_admin)])
def delete_user(user_id: int, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(db_user)
    db.commit()
    return {"message": "User deleted successfully"}

app.include_router(private_router)
