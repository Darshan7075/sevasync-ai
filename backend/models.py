"""
SQLAlchemy ORM models for SevaSync AI v2.
Enhanced with language, transport, rating, similarity tracking,
and explainability fields.
"""

from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base


class Report(Base):
    """Community need/problem report from any source."""
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    case_id = Column(String(50), unique=True, index=True) # Simple ID like SS-1001
    ngo_name = Column(String(200), nullable=True) # NGO assigned or reporting
    source_type = Column(String(50), nullable=False)
    area = Column(String(200), nullable=False)
    city = Column(String(100), nullable=True)
    issue_type = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    urgency = Column(String(20), nullable=False, default="Medium") # High, Medium, Low
    people_affected = Column(Integer, default=0)
    resource_needed = Column(String(500), default="")
    date_reported = Column(DateTime, default=datetime.utcnow)
    priority_score = Column(Float, default=0.0) # Calculated internally
    status = Column(String(30), default="Open") # Open, Assigned, Completed
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    raw_text = Column(Text, nullable=True)
    
    # v2 fields
    duplicate_of = Column(Integer, nullable=True)
    duplicate_count = Column(Integer, default=0)
    ai_explanation = Column(Text, nullable=True)
    language = Column(String(20), default="en")
    recommended_resources = Column(Text, nullable=True)
    predicted_escalation = Column(Float, nullable=True)

    assignments = relationship("Assignment", back_populates="report")

    def to_dict(self):
        return {
            "id": self.id,
            "case_id": self.case_id,
            "ngo_name": self.ngo_name,
            "source_type": self.source_type,
            "area": self.area,
            "city": self.city,
            "issue_type": self.issue_type,
            "description": self.description,
            "urgency": self.urgency,
            "people_affected": self.people_affected,
            "resource_needed": self.resource_needed,
            "date_reported": self.date_reported.isoformat() if self.date_reported else None,
            "priority_score": self.priority_score,
            "status": self.status,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "raw_text": self.raw_text,
            "duplicate_of": self.duplicate_of,
            "duplicate_count": self.duplicate_count,
            "ai_explanation": self.ai_explanation,
            "language": self.language,
            "recommended_resources": self.recommended_resources,
            "predicted_escalation": self.predicted_escalation,
        }


class Volunteer(Base):
    """Registered volunteer with enhanced profile."""
    __tablename__ = "volunteers"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(200), nullable=False)
    email = Column(String(200), nullable=True)
    phone = Column(String(20), nullable=True)
    skill = Column(String(500), nullable=False)
    area = Column(String(200), nullable=False)
    full_address = Column(Text, nullable=True)
    availability = Column(String(50), default="AM") # AM, PM, Both
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    total_assignments = Column(Integer, default=0)
    rating = Column(Float, default=5.0)
    completed_tasks = Column(Integer, default=0)
    status = Column(String(30), default="Available") # Available, Busy

    assignments = relationship("Assignment", back_populates="volunteer")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "phone": self.phone,
            "skill": self.skill,
            "area": self.area,
            "full_address": self.full_address,
            "availability": self.availability,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "total_assignments": self.total_assignments,
            "rating": self.rating,
            "completed_tasks": self.completed_tasks,
            "status": self.status,
        }


class Assignment(Base):
    """Links volunteers to reports/tasks."""
    __tablename__ = "assignments"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False)
    volunteer_id = Column(Integer, ForeignKey("volunteers.id"), nullable=False)
    status = Column(String(30), default="Pending") # Pending, In-Progress, Completed
    assigned_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    match_score = Column(Float, default=0.0)
    match_reason = Column(Text, nullable=True) # AI Explanation for matching
    feedback = Column(Text, nullable=True)
    volunteer_rating = Column(Integer, nullable=True) # Rating given by NGO to volunteer

    report = relationship("Report", back_populates="assignments")
    volunteer = relationship("Volunteer", back_populates="assignments")

    def to_dict(self):
        return {
            "id": self.id,
            "report_id": self.report_id,
            "volunteer_id": self.volunteer_id,
            "status": self.status,
            "assigned_at": self.assigned_at.isoformat() if self.assigned_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "match_score": self.match_score,
            "match_reason": self.match_reason,
            "feedback": self.feedback,
            "volunteer_rating": self.volunteer_rating,
            "report": self.report.to_dict() if self.report else None,
            "volunteer": self.volunteer.to_dict() if self.volunteer else None,
        }

class Crisis(Base):
    """Active crisis situations triggered automatically or manually."""
    __tablename__ = "crises"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(300), nullable=False)
    type = Column(String(100), nullable=False) # Flood, Fire, Earthquake, Outbreak, General
    area = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    severity = Column(String(50), default="High") # Critical, High
    is_active = Column(Boolean, default=True)
    started_at = Column(DateTime, default=datetime.utcnow)
    ended_at = Column(DateTime, nullable=True)
    affected_people_estimate = Column(Integer, default=0)

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "type": self.type,
            "area": self.area,
            "description": self.description,
            "severity": self.severity,
            "is_active": self.is_active,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "ended_at": self.ended_at.isoformat() if self.ended_at else None,
            "affected_people_estimate": self.affected_people_estimate,
        }


class BloodBank(Base):
    """Blood stock management."""
    __tablename__ = "blood_bank"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    blood_group = Column(String(10), nullable=False)
    quantity = Column(Integer, default=0) # in units
    status = Column(String(30), default="Adequate") # Adequate, Low, Critical
    location = Column(String(200), nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "blood_group": self.blood_group,
            "quantity": self.quantity,
            "status": self.status,
            "location": self.location,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class NGO(Base):
    """NGO management."""
    __tablename__ = "ngos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(200), nullable=False)
    members = Column(Text, nullable=True) # JSON string of members/roles
    contact = Column(String(100), nullable=True)
    email = Column(String(200), nullable=True)
    address = Column(Text, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "members": self.members,
            "contact": self.contact,
            "email": self.email,
            "address": self.address,
        }


class Notification(Base):
    """System notifications for alerts."""
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String(300), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(30), default="info") # info, warning, critical, assignment
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    target_user = Column(String(200), nullable=True)
    context_data = Column(Text, nullable=True) # JSON for link_id, status, etc.

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "message": self.message,
            "type": self.type,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "target_user": self.target_user,
            "context_data": self.context_data,
        }

class SystemLog(Base):
    """Real-time logs for system events."""
    __tablename__ = "system_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    event = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    icon = Column(String(50), nullable=True) # For UI

    def to_dict(self):
        return {
            "id": self.id,
            "event": self.event,
            "description": self.description,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "icon": self.icon,
        }

class Resource(Base):
    """Resource inventory management."""
    __tablename__ = "resources"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(200), nullable=False)
    quantity = Column(Integer, default=0)
    location = Column(String(200), nullable=True)
    status = Column(String(30), default="Available") # Available, Low, Critical
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "quantity": self.quantity,
            "location": self.location,
            "status": self.status,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

