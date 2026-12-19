"""
Stage 8 model artifact & prediction tests for SevaSync AI.

Runs real checks against trained artifacts when present in `ml_models/models/`.
When artifacts or ML dependencies are not yet installed, tests are explicitly
skipped with the exact blocker reason (never fabricated as passing).
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

ML_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ML_ROOT / "src"
MODELS_DIR = ML_ROOT / "models"
sys.path.insert(0, str(SRC_DIR))

from predict import classify_report, predict_urgency

HAS_URGENCY_MODEL = (MODELS_DIR / "urgency_model.pkl").exists()
HAS_TEXT_MODEL = (
    (MODELS_DIR / "text_classifier.pkl").exists()
    and (MODELS_DIR / "tfidf_vectorizer.pkl").exists()
)


class TestStage8Models(unittest.TestCase):
    def test_invalid_inputs_handled_without_models(self) -> None:
        self.assertEqual(
            predict_urgency(issue_type="", people_affected=10, area_name="Ahmedabad")["status"],
            "invalid_input",
        )
        self.assertEqual(
            predict_urgency(issue_type="Medical", people_affected=-1, area_name="Ahmedabad")["status"],
            "invalid_input",
        )
        self.assertEqual(classify_report(description="")["status"], "invalid_input")
        self.assertEqual(classify_report(description="   ")["status"], "invalid_input")

    @unittest.skipUnless(
        HAS_URGENCY_MODEL,
        "BLOCKED: ml_models/models/urgency_model.pkl not generated yet. Run src/train_urgency.py.",
    )
    def test_urgency_model_loads_and_predicts(self) -> None:
        res = predict_urgency(
            issue_type="Medical",
            people_affected=60,
            area_name="Ahmedabad",
            vulnerable_group="Elderly",
            has_attachment=True,
        )
        self.assertEqual(res["status"], "ok")
        self.assertIn(res["predicted_urgency_level"], ("Low", "Medium", "High", "Critical"))

    @unittest.skipUnless(
        HAS_TEXT_MODEL,
        "BLOCKED: text_classifier.pkl / tfidf_vectorizer.pkl not generated yet. Run src/train_text_classifier.py.",
    )
    def test_text_classifier_loads_and_detects_mismatch(self) -> None:
        res = classify_report(
            description="Medical issue reported in Ahmedabad",
            reported_issue_type="Food",
        )
        self.assertEqual(res["status"], "ok")
        self.assertEqual(res["predicted_category"], "Medical")
        self.assertTrue(res["mismatch_detected"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
