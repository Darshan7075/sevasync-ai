"""
Stage 2 unit tests for SevaSync AI ML module.

Covers:
- Volunteer matching ranking & unavailable exclusion
- Empty volunteer dataset
- Invalid volunteer matching inputs
- Resource shortage detection & adequate stock calculation
- Empty resource/report datasets
- Missing model file handling in predict.py
- Invalid input handling in predict.py
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parent.parent / "src"
sys.path.insert(0, str(SRC_DIR))

from predict import classify_report, predict_resources, predict_urgency, recommend_volunteers
from resource_prediction import analyze_resources
from volunteer_matching import match_volunteers


class TestVolunteerMatching(unittest.TestCase):
    def test_ranking_prefers_exact_skill_and_location(self) -> None:
        pool = [
            {
                "volunteer_id": 1,
                "skill": "Education",
                "preferred_task": "Education",
                "location": "Surat",
                "available_hours_per_day": 2,
                "language": "Hindi",
                "transport": "None",
                "task_history": 5,
                "rating_reliability": 3.5,
            },
            {
                "volunteer_id": 2,
                "skill": "Medical",
                "preferred_task": "Medical",
                "location": "Ahmedabad",
                "available_hours_per_day": 6,
                "language": "Gujarati",
                "transport": "Car",
                "task_history": 35,
                "rating_reliability": 4.8,
            },
            {
                "volunteer_id": 3,
                "skill": "Medical",
                "preferred_task": "Food",
                "location": "Ahmedabad",
                "available_hours_per_day": 0,  # unavailable
                "language": "Hindi",
                "transport": "Car",
                "task_history": 50,
                "rating_reliability": 5.0,
            },
        ]
        res = match_volunteers("Medical", "Ahmedabad", volunteers=pool, min_hours_needed=3, top_k=5)
        self.assertEqual(res["total_evaluated"], 2)  # unavailable excluded
        self.assertEqual(res["matches"][0]["volunteer_id"], 2)
        self.assertGreater(res["matches"][0]["match_score"], res["matches"][1]["match_score"])

    def test_empty_volunteers(self) -> None:
        res = match_volunteers("Medical", "Ahmedabad", volunteers=[])
        self.assertEqual(res["total_evaluated"], 0)
        self.assertEqual(res["matches"], [])

    def test_invalid_inputs(self) -> None:
        res = recommend_volunteers("", "Ahmedabad")
        self.assertEqual(res["status"], "invalid_input")
        res2 = recommend_volunteers("Medical", "Ahmedabad", top_k=0)
        self.assertEqual(res2["status"], "invalid_input")


class TestResourcePrediction(unittest.TestCase):
    def test_shortage_detection(self) -> None:
        resources = [
            {"location": "Ahmedabad", "issue_category": "Medical", "quantity": 50},
            {"location": "Surat", "issue_category": "Water", "quantity": 500},
        ]
        reports = [
            {
                "area_name": "Ahmedabad",
                "validated_issue_type": "Medical",
                "people_affected": 100,
                "validated_urgency_level": "Critical",  # 100 * 1.35 = 135 demand
            },
            {
                "area_name": "Surat",
                "validated_issue_type": "Water",
                "people_affected": 100,
                "validated_urgency_level": "Low",  # 100 * 0.85 = 85 demand
            },
        ]
        res = analyze_resources(resources=resources, reports=reports)
        self.assertEqual(res["summary"]["shortages"], 1)
        self.assertEqual(res["summary"]["adequate"], 1)
        shortage_row = res["allocations"][0]
        self.assertEqual(shortage_row["city"], "Ahmedabad")
        self.assertEqual(shortage_row["status"], "Shortage")
        self.assertEqual(shortage_row["recommended_additional_units"], 85)

    def test_empty_datasets(self) -> None:
        res = analyze_resources(resources=[], reports=[])
        self.assertEqual(res["summary"]["total_pairs"], 0)
        self.assertEqual(res["allocations"], [])

    def test_invalid_safety_buffer(self) -> None:
        res = predict_resources(safety_buffer_ratio=-0.5)
        self.assertEqual(res["status"], "invalid_input")


class TestPredictMissingModelsAndValidation(unittest.TestCase):
    def test_missing_urgency_model_file(self) -> None:
        res = predict_urgency(
            issue_type="Medical",
            people_affected=40,
            area_name="Ahmedabad",
            model_filename="nonexistent_model.pkl",
        )
        self.assertEqual(res["status"], "model_unavailable")
        self.assertIn("not found", res["error"].lower())

    def test_invalid_urgency_inputs(self) -> None:
        res = predict_urgency(issue_type="", people_affected=10, area_name="Surat")
        self.assertEqual(res["status"], "invalid_input")
        res2 = predict_urgency(issue_type="Food", people_affected=-5, area_name="Surat")
        self.assertEqual(res2["status"], "invalid_input")

    def test_missing_text_classifier_files(self) -> None:
        res = classify_report(
            description="Medical emergency reported in Ahmedabad",
            vectorizer_filename="missing_vec.pkl",
            classifier_filename="missing_clf.pkl",
        )
        self.assertEqual(res["status"], "model_unavailable")

    def test_invalid_classify_input(self) -> None:
        res = classify_report(description="   ")
        self.assertEqual(res["status"], "invalid_input")


if __name__ == "__main__":
    unittest.main(verbosity=2)
