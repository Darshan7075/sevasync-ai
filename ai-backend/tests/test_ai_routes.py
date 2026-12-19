"""
Stage 3 FastAPI endpoint tests for SevaSync AI.

Tests:
- Existing root endpoint still works (GET /)
- Existing /analytics/stats endpoint still works
- GET /api/ai/status reports real artifact presence
- POST /api/ai/predict-urgency handles missing model (503) and invalid input (422)
- POST /api/ai/classify-report handles missing model (503) and invalid input (422)
- POST /api/ai/match-volunteers returns ranked matches and rejects invalid input
- POST /api/ai/predict-resources returns real supply/demand balance and empty filtered results
- POST /api/ai/assistant works cleanly without exposing any API key
"""

from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.chdir(BACKEND_DIR)

from fastapi.testclient import TestClient

import models
from auth import get_current_user
from main import app

client = TestClient(app)


class TestStage3Endpoints(unittest.TestCase):
    def setUp(self) -> None:
        self.previous_overrides = app.dependency_overrides.copy()
        app.dependency_overrides[get_current_user] = lambda: models.User(
            id=1,
            name="Test Administrator",
            email="admin@example.test",
            password="not-used",
            role="admin",
            status="approved",
        )

    def tearDown(self) -> None:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(self.previous_overrides)

    def test_existing_root_and_stats(self) -> None:
        r_root = client.get("/")
        self.assertEqual(r_root.status_code, 200)
        self.assertIn("message", r_root.json())

        r_stats = client.get("/analytics/stats")
        self.assertEqual(r_stats.status_code, 200)
        self.assertIn("totalReports", r_stats.json())

    def test_ai_status(self) -> None:
        r = client.get("/api/ai/status")
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(body["status"], "ok")
        self.assertIn("artifacts", body)
        self.assertIn("engines", body)
        self.assertNotIn("api_key", str(body).lower())

    def test_predict_urgency_validation_and_missing_model(self) -> None:
        r_bad = client.post(
            "/api/ai/predict-urgency",
            json={"issue_type": "Medical", "people_affected": -10, "area_name": "Ahmedabad"},
        )
        self.assertEqual(r_bad.status_code, 422)

        r = client.post(
            "/api/ai/predict-urgency",
            json={
                "issue_type": "Medical",
                "people_affected": 45,
                "area_name": "Ahmedabad",
                "vulnerable_group": "Elderly",
                "has_attachment": True,
            },
        )
        # 503 if urgency_model.pkl hasn't been trained yet; 200 if it exists
        self.assertIn(r.status_code, (200, 503))

    def test_classify_report_validation_and_missing_model(self) -> None:
        r_bad = client.post("/api/ai/classify-report", json={"description": "hi"})
        self.assertEqual(r_bad.status_code, 422)

        r = client.post(
            "/api/ai/classify-report",
            json={
                "description": "Medical issue reported in Ahmedabad",
                "reported_issue_type": "Food",
            },
        )
        self.assertIn(r.status_code, (200, 503))

    def test_match_volunteers_valid_and_invalid(self) -> None:
        r_ok = client.post(
            "/api/ai/match-volunteers",
            json={"required_skill": "Medical", "location": "Ahmedabad", "min_hours_needed": 4, "top_k": 3},
        )
        self.assertEqual(r_ok.status_code, 200)
        body = r_ok.json()
        self.assertEqual(body["status"], "ok")
        self.assertEqual(len(body["matches"]), 3)
        self.assertGreaterEqual(body["matches"][0]["match_score"], body["matches"][1]["match_score"])

        r_bad = client.post(
            "/api/ai/match-volunteers",
            json={"required_skill": "", "location": "Ahmedabad"},
        )
        self.assertEqual(r_bad.status_code, 422)

    def test_predict_resources_and_empty_filter(self) -> None:
        r_ok = client.post("/api/ai/predict-resources", json={"safety_buffer_ratio": 0.2})
        self.assertEqual(r_ok.status_code, 200)
        body = r_ok.json()
        self.assertEqual(body["summary"]["total_pairs"], 25)

        r_empty = client.post(
            "/api/ai/predict-resources",
            json={"city_filter": "NonExistentCity"},
        )
        self.assertEqual(r_empty.status_code, 200)
        self.assertEqual(r_empty.json()["allocations"], [])

    def test_assistant_safe_response(self) -> None:
        r = client.post("/api/ai/assistant", json={"message": "hello"})
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(body["status"], "ok")
        self.assertIn(body["provider"], ("gemini", "local_fallback"))
        self.assertTrue(len(body["reply"]) > 0)

        r_bad = client.post("/api/ai/assistant", json={"message": "   "})
        self.assertEqual(r_bad.status_code, 400)


if __name__ == "__main__":
    unittest.main(verbosity=2)
