"""
Model 4: Community Report Text Classification (TF-IDF + Logistic Regression).

Classifies report descriptions into: Food, Medical, Shelter, Water, Education.
Also provides `detect_issue_mismatch()` to flag when a user's selected issue_type
disagrees with the text description.

LEAKAGE PREVENTION:
The cleaned dataset contains 1,000 rows but only 25 unique templated descriptions
(e.g. "{Issue} issue reported in {City}"). A naive random row split would put
identical descriptions in both train and test. Therefore this script uses
`GroupShuffleSplit` grouped by normalized description text so NO template is
shared between train and test splits.

IMPORTANT LIMITATION:
Because only 25 unique templated sentences exist, this model demonstrates the
real TF-IDF + LogisticRegression NLP pipeline and mismatch checker, NOT
real-world free-text disaster report accuracy.

Requires: pandas, numpy, scikit-learn, joblib (optional: matplotlib, seaborn)
"""

from __future__ import annotations

import datetime
import json
import re
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import GroupShuffleSplit

SCRIPT_DIR = Path(__file__).resolve().parent
ML_ROOT = SCRIPT_DIR.parent
DATA_PATH = ML_ROOT / "data" / "processed" / "community_reports_cleaned.csv"
MODELS_DIR = ML_ROOT / "models"
REPORTS_DIR = ML_ROOT / "reports"

MODEL_VERSION = "text_clf_v1.0.0_experimental"


def clean_text(text: str) -> str:
    text = str(text).lower().strip()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text


def detect_issue_mismatch(
    predicted_category: str,
    reported_issue_type: str | None,
    confidence: float,
) -> dict:
    if not reported_issue_type:
        return {
            "mismatch_detected": False,
            "reason": "No reported issue_type provided for comparison.",
        }
    rep_norm = reported_issue_type.strip().title()
    pred_norm = predicted_category.strip().title()
    mismatch = rep_norm != pred_norm
    return {
        "mismatch_detected": mismatch,
        "reported_issue_type": rep_norm,
        "predicted_category": pred_norm,
        "confidence": round(float(confidence), 4),
        "reason": (
            f"Description indicates '{pred_norm}' ({confidence*100:.1f}% confidence) "
            f"but reported issue_type is '{rep_norm}'."
            if mismatch
            else f"Reported issue_type '{rep_norm}' matches description."
        ),
    }


def save_confusion_matrix_plot(cm: np.ndarray, labels: list[str], out_path: Path, title: str) -> bool:
    try:
        import matplotlib.pyplot as plt
        import seaborn as sns
    except ImportError:
        return False

    plt.figure(figsize=(6, 5))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Greens", xticklabels=labels, yticklabels=labels)
    plt.xlabel("Predicted")
    plt.ylabel("Actual")
    plt.title(title)
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close()
    return True


# Independent paraphrased stress-test examples (NEVER used for training)
# Used solely to measure generalization beyond the 25 synthetic CSV templates.
PARAPHRASED_STRESS_TEST = [
    ("Need emergency ambulance and trauma medicines for injured patients", "Medical"),
    ("Clinic has run out of insulin and antibiotics in Vadodara", "Medical"),
    ("Severe fever outbreak reported, doctor assistance urgently needed", "Medical"),
    ("Hospital ward needs oxygen cylinders and bandages immediately", "Medical"),
    ("Hungry families need cooked meals and dry ration kits", "Food"),
    ("Children at the relief camp have not eaten since yesterday", "Food"),
    ("Requesting rice, dal, and baby food packets for 40 people", "Food"),
    ("Community kitchen needs grocery supplies for flood victims", "Food"),
    ("Drinking water pipeline contaminated, clean water tankers needed", "Water"),
    ("Village borewell dried up, families need bottled drinking water", "Water"),
    ("No safe drinking water available in Navsari shelter camp", "Water"),
    ("Water purification tablets and tankers urgently required", "Water"),
    ("Heavy rain damaged roofs, displaced families need tents and blankets", "Shelter"),
    ("Elderly residents sleeping outdoors after wall collapse, need shelter", "Shelter"),
    ("Requesting tarpaulins and temporary sleeping mats for 30 people", "Shelter"),
    ("Safe night shelter needed for homeless families in Rajkot", "Shelter"),
    ("School books and notebooks lost in flooding, children need study kits", "Education"),
    ("Volunteers needed to teach primary school kids at relief center", "Education"),
    ("Local learning center needs stationery, bags, and textbooks", "Education"),
    ("Students need exam preparation guides and classroom supplies", "Education"),
]


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    print("\n===== MODEL 4: COMMUNITY REPORT TEXT CLASSIFICATION =====\n")
    df = pd.read_csv(DATA_PATH)
    if df.empty:
        raise ValueError(f"Dataset is empty: {DATA_PATH}")

    df["clean_description"] = df["description"].apply(clean_text)
    unique_templates = int(df["clean_description"].nunique())
    print(f"Rows: {len(df)} | Unique cleaned descriptions: {unique_templates}")
    print("Target distribution:", df["validated_issue_type"].value_counts().to_dict())

    # Group-based split so identical description templates never leak into test
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=42)
    train_idx, test_idx = next(splitter.split(df, df["validated_issue_type"], groups=df["clean_description"]))

    train_df = df.iloc[train_idx]
    test_df = df.iloc[test_idx]

    print(
        f"Group split -> train rows={len(train_df)} ({train_df['clean_description'].nunique()} templates), "
        f"test rows={len(test_df)} ({test_df['clean_description'].nunique()} templates)"
    )

    vectorizer = FeatureUnion(
        transformer_list=[
            ("word", TfidfVectorizer(ngram_range=(1, 2), min_df=1)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=2)),
        ]
    )
    X_train = vectorizer.fit_transform(train_df["clean_description"])
    X_test = vectorizer.transform(test_df["clean_description"])
    y_train = train_df["validated_issue_type"]
    y_test = test_df["validated_issue_type"]

    clf = LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)
    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)

    labels = sorted(df["validated_issue_type"].unique().tolist())
    acc = float(accuracy_score(y_test, y_pred))
    prec_w = float(precision_score(y_test, y_pred, average="weighted", zero_division=0))
    rec_w = float(recall_score(y_test, y_pred, average="weighted", zero_division=0))
    f1_w = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))
    f1_m = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    cm = confusion_matrix(y_test, y_pred, labels=labels)
    report = classification_report(y_test, y_pred, labels=labels, output_dict=True, zero_division=0)

    # Independent paraphrased stress-test (unseen phrasing, never in training)
    stress_texts = [clean_text(t) for t, _ in PARAPHRASED_STRESS_TEST]
    stress_true = [lbl for _, lbl in PARAPHRASED_STRESS_TEST]
    stress_pred = clf.predict(vectorizer.transform(stress_texts))
    stress_acc = float(accuracy_score(stress_true, stress_pred))
    stress_f1_m = float(f1_score(stress_true, stress_pred, average="macro", zero_division=0))
    stress_cm = confusion_matrix(stress_true, stress_pred, labels=labels)
    print(f"Paraphrased stress-test ({len(stress_true)} unseen phrases): acc={stress_acc:.4f}, f1_macro={stress_f1_m:.4f}")

    joblib.dump(vectorizer, MODELS_DIR / "tfidf_vectorizer.pkl")
    joblib.dump(clf, MODELS_DIR / "text_classifier.pkl")

    plot_path = REPORTS_DIR / "text_confusion_matrix.png"
    plot_saved = save_confusion_matrix_plot(
        cm,
        labels,
        plot_path,
        "Report Text Classifier (Group Split on Templates)",
    )

    payload = {
        "model_version": MODEL_VERSION,
        "generated_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "dataset": "data/processed/community_reports_cleaned.csv",
        "dataset_rows": int(len(df)),
        "unique_description_templates": unique_templates,
        "split_strategy": "GroupShuffleSplit grouped by clean_description (prevents template leakage)",
        "train_rows": int(len(train_df)),
        "test_rows": int(len(test_df)),
        "train_unique_templates": int(train_df["clean_description"].nunique()),
        "test_unique_templates": int(test_df["clean_description"].nunique()),
        "metrics": {
            "accuracy": round(acc, 4),
            "precision_weighted": round(prec_w, 4),
            "recall_weighted": round(rec_w, 4),
            "f1_weighted": round(f1_w, 4),
            "f1_macro": round(f1_m, 4),
            "confusion_matrix_labels": labels,
            "confusion_matrix": cm.tolist(),
        },
        "classification_report": report,
        "paraphrased_stress_test": {
            "sample_count": len(stress_true),
            "accuracy": round(stress_acc, 4),
            "f1_macro": round(stress_f1_m, 4),
            "confusion_matrix_labels": labels,
            "confusion_matrix": stress_cm.tolist(),
            "note": "Unseen paraphrased sentences never used during training; measures real-world wording sensitivity.",
        },
        "saved_artifacts": {
            "vectorizer": "models/tfidf_vectorizer.pkl",
            "classifier": "models/text_classifier.pkl",
        },
        "confusion_matrix_plot": "reports/text_confusion_matrix.png" if plot_saved else None,
        "known_limitations": (
            f"Only {unique_templates} unique templated descriptions exist across {len(df)} rows "
            "(e.g. 'Medical issue reported in Ahmedabad'). Metrics do NOT represent generalization "
            "to diverse real-world free-text emergency reports."
        ),
    }

    out_json = REPORTS_DIR / "text_classification_evaluation.json"
    out_json.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    print(f"\nMetrics: accuracy={acc:.4f}, f1_weighted={f1_w:.4f}, f1_macro={f1_m:.4f}")
    print(f"Saved vectorizer: {MODELS_DIR / 'tfidf_vectorizer.pkl'}")
    print(f"Saved classifier: {MODELS_DIR / 'text_classifier.pkl'}")
    print(f"Saved evaluation: {out_json}")
    if plot_saved:
        print(f"Saved confusion matrix plot: {plot_path}")


if __name__ == "__main__":
    main()
