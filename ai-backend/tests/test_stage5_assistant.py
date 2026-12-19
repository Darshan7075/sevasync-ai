"""
Stage 5 unit tests for the context-aware SevaSync AI NGO Assistant.

Runs directly without requiring FastAPI's HTTP TestClient.
Covers:
  - General NGO summary question
  - Emergency report summary
  - Volunteer availability question (real IDs, no PII)
  - Resource shortage / low-buffer question
  - Missing Gemini API key safe fallback
  - Empty backend data (must NOT fabricate facts)
  - Invalid blank message request (HTTP 400)
"""

from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path

from fastapi import HTTPException

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.chdir(BACKEND_DIR)

import ai_context
import ai_engine
import ai_routes


class TestStage5Assistant(unittest.TestCase):
    def setUp(self) -> None:
        self._orig_key = os.environ.pop("GEMINI_API_KEY", None)

    def tearDown(self) -> None:
        if self._orig_key is not None:
            os.environ["GEMINI_API_KEY"] = self._orig_key
        else:
            os.environ.pop("GEMINI_API_KEY", None)

    def test_general_ngo_summary(self) -> None:
        res = ai_routes.api_assistant(
            ai_routes.AssistantRequest(message="Give me an overview of NGO operations and status")
        )
        self.assertEqual(res["status"], "ok")
        self.assertEqual(res["provider"], "local_fallback")
        self.assertIn("1000 reports", res["reply"])
        self.assertIn("30 NGO", res["reply"])
        self.assertIn("community_reports_cleaned.csv", res["data_sources_used"])
        self.assertNotIn("api_key", res)
        self.assertNotIn("aiza", str(res).lower())

    def test_emergency_report_summary(self) -> None:
        res = ai_routes.api_assistant(
            ai_routes.AssistantRequest(message="Summarize emergency report urgency breakdown")
        )
        self.assertIn("Validated Urgency", res["reply"])
        self.assertEqual(res["context_summary"]["total_reports"], 1000)

    def test_volunteer_availability_grounded_no_pii(self) -> None:
        res = ai_routes.api_assistant(
            ai_routes.AssistantRequest(message="Which Medical volunteers are available in Ahmedabad?")
        )
        self.assertIn("Volunteer ID 11", res["reply"])
        self.assertIn("99.66/100", res["reply"])
        self.assertEqual(res["context_summary"]["detected_city"], "Ahmedabad")
        self.assertEqual(res["context_summary"]["detected_skill"], "Medical")
        # Ensure no personal contact/email leaked into context or reply
        ctx = ai_context.build_operational_context("Medical volunteers in Ahmedabad")
        for m in ctx["volunteers"]["matches"]:
            self.assertNotIn("contact", m)
            self.assertNotIn("email", m)
            self.assertNotIn("phone", m)

    def test_resource_shortage_question(self) -> None:
        res = ai_routes.api_assistant(
            ai_routes.AssistantRequest(message="Are there any resource shortages or low buffer alerts in Vadodara?")
        )
        self.assertIn("Low Buffer", res["reply"])
        self.assertIn("Vadodara", res["reply"])
        self.assertIn("resource_prediction_engine", res["data_sources_used"])

    def test_empty_backend_data_does_not_fabricate(self) -> None:
        empty_ctx = ai_context.build_operational_context(
            "Give me a volunteer and resource summary",
            reports_override=[],
            resources_override=[],
            volunteers_override=[],
        )
        reply, provider = ai_engine.AIEngine.ngo_assistant("summary", empty_ctx)
        self.assertEqual(provider, "local_fallback")
        self.assertIn("No operational data is currently available", reply)

    def test_invalid_blank_message(self) -> None:
        with self.assertRaises(HTTPException) as ctx:
            ai_routes.api_assistant(ai_routes.AssistantRequest(message="   "))
        self.assertEqual(ctx.exception.status_code, 400)


if __name__ == "__main__":
    unittest.main(verbosity=2)
