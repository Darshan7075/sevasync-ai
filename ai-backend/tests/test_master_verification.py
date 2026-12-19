"""
Master end-to-end verification suite for SevaSync AI.

Uses an isolated in-memory SQLite database so local/project sevasync.db
records are never modified or deleted.
"""

from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.chdir(BACKEND_DIR)

import ai_routes
import main
import models
import schemas


class TestMasterVerification(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
        models.Base.metadata.create_all(bind=self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.db = self.Session()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def test_auth_signup_login_and_pending_admin(self) -> None:
        vol = main.signup(
            schemas.UserCreate(
                name="Priya Patel",
                email="priya@sevasync.com",
                password="strongPassword9",
                role="Volunteer",
            ),
            db=self.db,
        )
        self.assertEqual(vol.status, "pending")

        with self.assertRaises(HTTPException) as dup:
            main.signup(
                schemas.UserCreate(
                    name="Priya",
                    email="priya@sevasync.com",
                    password="x",
                    role="Volunteer",
                ),
                db=self.db,
            )
        self.assertEqual(dup.exception.status_code, 400)

        vol_row = self.db.query(models.User).filter(models.User.email == vol.email).first()
        vol_row.status = "approved"
        self.db.commit()

        logged = main.login(
            schemas.UserLogin(email="priya@sevasync.com", password="strongPassword9"),
            db=self.db,
        )
        self.assertEqual(logged.email, "priya@sevasync.com")

        with self.assertRaises(HTTPException) as pending_err:
            main.signup(
                schemas.UserCreate(
                    name="Public Admin",
                    email="newadmin@sevasync.com",
                    password="adminPass1",
                    role="admin",
                ),
                db=self.db,
            )
        self.assertEqual(pending_err.exception.status_code, 400)

    def test_report_assignment_and_real_stats(self) -> None:
        rep = main.create_report(
            schemas.ReportCreate(
                ngo_name="SevaSync",
                area="Ahmedabad",
                city="Ahmedabad",
                issue_type="Medical",
                description="Medical emergency near civil hospital",
                people_affected=35,
                resource_needed="Medical Kits",
                lat=23.0225,
                lng=72.5714,
            ),
            db=self.db,
        )
        self.assertEqual(rep.status, "Pending")

        vol = main.create_volunteer(
            schemas.VolunteerBase(
                name="Rohan",
                skill="Medical",
                location="Ahmedabad",
                availability="Full",
                rating=4.9,
                contact="9999999999",
            ),
            db=self.db,
        )

        assign = main.assign_volunteer(rep.id, vol.id, db=self.db)
        self.assertIn("assignment_id", assign)

        main.update_report_status(rep.id, "Resolved", db=self.db)
        stats = main.get_stats(db=self.db)
        self.assertEqual(stats["totalReports"], 1)
        self.assertEqual(stats["peopleHelped"], 35)  # real sum, not * 20

        with self.assertRaises(HTTPException) as resolved_assign:
            main.assign_volunteer(rep.id, vol.id, db=self.db)
        self.assertEqual(resolved_assign.exception.status_code, 400)

    def test_resource_validation_and_stock_guards(self) -> None:
        with self.assertRaises(HTTPException) as neg_create:
            main.create_resource(
                schemas.ResourceCreate(type="Food Packets", quantity=-5, location="Surat"),
                db=self.db,
            )
        self.assertEqual(neg_create.exception.status_code, 400)

        res = main.create_resource(
            schemas.ResourceCreate(type="Food Packets", quantity=50, location="Surat"),
            db=self.db,
        )
        with self.assertRaises(HTTPException) as neg_restock:
            main.restock_resource(res.id, quantity=-10, db=self.db)
        self.assertEqual(neg_restock.exception.status_code, 400)

        main.restock_resource(res.id, quantity=25, db=self.db)
        updated = main.dispatch_resource(res.id, quantity=30, db=self.db)
        self.assertEqual(updated.quantity, 45)

        with self.assertRaises(HTTPException) as over_dispatch:
            main.dispatch_resource(res.id, quantity=100, db=self.db)
        self.assertEqual(over_dispatch.exception.status_code, 400)

    def test_all_five_ai_endpoints_with_live_db(self) -> None:
        # 1. Urgency with factors
        u = ai_routes.api_predict_urgency(
            ai_routes.UrgencyPredictionRequest(
                issue_type="Medical",
                people_affected=75,
                area_name="Ahmedabad",
                vulnerable_group="Elderly",
                has_attachment=True,
            )
        )
        self.assertEqual(u["status"], "ok")
        self.assertTrue(len(u.get("top_contributing_factors", [])) > 0)

        # 2. Text classifier
        c = ai_routes.api_classify_report(
            ai_routes.ReportClassificationRequest(
                description="Medical issue reported in Ahmedabad",
                reported_issue_type="Food",
            )
        )
        self.assertEqual(c["predicted_category"], "Medical")
        self.assertTrue(c["mismatch_detected"])

        # 3. Volunteer matching with live assignment workload
        self.db.add(models.Assignment(report_id=1, volunteer_id=11, status="Active"))
        self.db.commit()
        vm = ai_routes.api_match_volunteers(
            ai_routes.VolunteerMatchRequest(required_skill="Medical", location="Ahmedabad", top_k=3),
            db=self.db,
        )
        self.assertEqual(vm["live_active_assignments_checked"], 1)

        # 4. Resource prediction merging DB resource
        self.db.add(models.Resource(type="Water Bottles", quantity=200, location="Vadodara", status="Available"))
        self.db.commit()
        rp = ai_routes.api_predict_resources(ai_routes.ResourcePredictionRequest(), db=self.db)
        self.assertEqual(rp["live_db_records_merged"]["resources"], 1)

        # 5. Assistant
        asst = ai_routes.api_assistant(
            ai_routes.AssistantRequest(message="Summarize shortages and NGO readiness")
        )
        self.assertEqual(asst["status"], "ok")


if __name__ == "__main__":
    unittest.main(verbosity=2)
