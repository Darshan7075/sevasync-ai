"""
Stage 9 integration tests for SevaSync AI ML model loading & predictions.

Run with `ml_models/venv/Scripts/python.exe` (or `backend/.venv/Scripts/python.exe`
after installing numpy, pandas, scikit-learn, and joblib).
"""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
ML_SRC_DIR = PROJECT_ROOT / "ml_models" / "src"
sys.path.insert(0, str(ML_SRC_DIR))

import predict as ml_predict


class TestStage9MLIntegration(unittest.TestCase):
    def test_preload_models_loads_all_artifacts(self) -> None:
        status = ml_predict.preload_models()
        for fname in ("urgency_model.pkl", "tfidf_vectorizer.pkl", "text_classifier.pkl"):
            self.assertTrue(status[fname]["loaded"], f"{fname} failed to load: {status[fname]['error']}")

    def test_urgency_prediction_valid(self) -> None:
        res = ml_predict.predict_urgency(
            issue_type="Medical",
            people_affected=75,
            area_name="Ahmedabad",
            vulnerable_group="Elderly",
            has_attachment=True,
        )
        self.assertEqual(res["status"], "ok")
        self.assertIn(res["predicted_urgency_level"], ("Low", "Medium", "High", "Critical"))
        self.assertIsNotNone(res["confidence"])
        self.assertGreaterEqual(res["confidence"], 0.0)
        self.assertLessEqual(res["confidence"], 1.0)

    def test_urgency_prediction_invalid_and_missing(self) -> None:
        self.assertEqual(
            ml_predict.predict_urgency(issue_type="", people_affected=10, area_name="Surat")["status"],
            "invalid_input",
        )
        self.assertEqual(
            ml_predict.predict_urgency(issue_type="Food", people_affected=-5, area_name="Surat")["status"],
            "invalid_input",
        )
        self.assertEqual(
            ml_predict.predict_urgency(
                issue_type="Food",
                people_affected=10,
                area_name="Surat",
                model_filename="missing_urgency.pkl",
            )["status"],
            "model_unavailable",
        )

    def test_text_classification_valid_and_mismatch(self) -> None:
        res_match = ml_predict.classify_report(
            description="Water issue reported in Surat",
            reported_issue_type="Water",
        )
        self.assertEqual(res_match["status"], "ok")
        self.assertEqual(res_match["predicted_category"], "Water")
        self.assertFalse(res_match["mismatch_detected"])

        res_mismatch = ml_predict.classify_report(
            description="Medical issue reported in Ahmedabad",
            reported_issue_type="Food",
        )
        self.assertEqual(res_mismatch["status"], "ok")
        self.assertEqual(res_mismatch["predicted_category"], "Medical")
        self.assertTrue(res_mismatch["mismatch_detected"])

    def test_text_classification_empty_and_missing(self) -> None:
        self.assertEqual(ml_predict.classify_report(description="")["status"], "invalid_input")
        self.assertEqual(ml_predict.classify_report(description="   ")["status"], "invalid_input")
        self.assertEqual(
            ml_predict.classify_report(
                description="Shelter issue reported in Rajkot",
                vectorizer_filename="missing_vec.pkl",
            )["status"],
            "model_unavailable",
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
