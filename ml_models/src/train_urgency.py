"""
Model 3: Emergency Urgency Classification (Experimental / Rule-Backed Target).

Compares Logistic Regression, Decision Tree, and Random Forest classifiers on
ml_models/data/processed/community_reports_cleaned.csv using `validated_urgency_level`
(NOT the random original `urgency_score`).

Data leakage prevention:
- Excludes validated_urgency_score, original_urgency_score, urgency_label_source,
  and report_id from input features.
- Splits train/test FIRST (stratified, random_state=42), then fits encoders/scalers
  ONLY on the training split inside scikit-learn Pipelines.

IMPORTANT LIMITATION:
Because the raw dataset's original urgency_score was uniformly random (r=0.0515),
`validated_urgency_level` is a transparent rule-based target. Therefore, high
scores here confirm the model learned those rules — NOT real-world emergency
prediction accuracy.

Requires: pandas, numpy, scikit-learn, joblib (optional: matplotlib, seaborn)
"""

from __future__ import annotations

import datetime
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

SCRIPT_DIR = Path(__file__).resolve().parent
ML_ROOT = SCRIPT_DIR.parent
DATA_PATH = ML_ROOT / "data" / "processed" / "community_reports_cleaned.csv"
MODELS_DIR = ML_ROOT / "models"
REPORTS_DIR = ML_ROOT / "reports"

MODEL_VERSION = "urgency_v1.0.0_experimental"
NUMERIC_FEATURES = ["people_affected"]
CATEGORICAL_FEATURES = [
    "validated_issue_type",
    "vulnerable_group",
    "area_name",
    "source_type",
    "has_attachment",
]
TARGET_COL = "validated_urgency_level"


def save_confusion_matrix_plot(cm: np.ndarray, labels: list[str], out_path: Path, title: str) -> bool:
    try:
        import matplotlib.pyplot as plt
        import seaborn as sns
    except ImportError:
        return False

    plt.figure(figsize=(6, 5))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", xticklabels=labels, yticklabels=labels)
    plt.xlabel("Predicted")
    plt.ylabel("Actual")
    plt.title(title)
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close()
    return True


def build_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_FEATURES),
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
        ]
    )


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    print("\n===== MODEL 3: EMERGENCY URGENCY CLASSIFICATION =====\n")
    df = pd.read_csv(DATA_PATH)
    if df.empty:
        raise ValueError(f"Dataset is empty: {DATA_PATH}")

    # Convert boolean column cleanly for OneHotEncoder
    df["has_attachment"] = df["has_attachment"].astype(str)

    print("Dataset shape:", df.shape)
    print("\nTarget class distribution:")
    print(df[TARGET_COL].value_counts().to_dict())

    feature_cols = NUMERIC_FEATURES + CATEGORICAL_FEATURES
    X = df[feature_cols].copy()
    y = df[TARGET_COL].copy()

    # Split BEFORE any preprocessing fitting
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    labels = sorted(y.unique().tolist())

    candidates = {
        "LogisticRegression": LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42),
        "DecisionTree": DecisionTreeClassifier(max_depth=8, min_samples_leaf=3, random_state=42),
        "RandomForest": RandomForestClassifier(
            n_estimators=200, max_depth=12, min_samples_leaf=2, random_state=42
        ),
    }

    comparison: dict[str, dict] = {}
    best_name = None
    best_f1 = -1.0
    best_pipeline = None
    best_cm = None
    best_report = None

    for name, estimator in candidates.items():
        pipe = Pipeline(
            steps=[
                ("preprocessor", build_preprocessor()),
                ("classifier", estimator),
            ]
        )
        # 5-fold stratified cross-validation on training split only (no leakage)
        cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
        cv_scores = cross_val_score(pipe, X_train, y_train, cv=cv, scoring="f1_weighted")

        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)

        acc = float(accuracy_score(y_test, y_pred))
        prec_w = float(precision_score(y_test, y_pred, average="weighted", zero_division=0))
        rec_w = float(recall_score(y_test, y_pred, average="weighted", zero_division=0))
        f1_w = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))
        f1_m = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
        cm = confusion_matrix(y_test, y_pred, labels=labels)

        comparison[name] = {
            "accuracy": round(acc, 4),
            "precision_weighted": round(prec_w, 4),
            "recall_weighted": round(rec_w, 4),
            "f1_weighted": round(f1_w, 4),
            "f1_macro": round(f1_m, 4),
            "cv5_f1_weighted_mean": round(float(cv_scores.mean()), 4),
            "cv5_f1_weighted_std": round(float(cv_scores.std()), 4),
            "confusion_matrix_labels": labels,
            "confusion_matrix": cm.tolist(),
        }

        print(
            f"\n[{name}] accuracy={acc:.4f}, f1_weighted={f1_w:.4f}, "
            f"cv5_f1={cv_scores.mean():.4f}±{cv_scores.std():.4f}"
        )

        if f1_w > best_f1:
            best_f1 = f1_w
            best_name = name
            best_pipeline = pipe
            best_cm = cm
            best_report = classification_report(y_test, y_pred, labels=labels, output_dict=True, zero_division=0)

    assert best_pipeline is not None and best_name is not None and best_cm is not None

    model_path = MODELS_DIR / "urgency_model.pkl"
    joblib.dump(best_pipeline, model_path)

    plot_path = REPORTS_DIR / "urgency_confusion_matrix.png"
    plot_saved = save_confusion_matrix_plot(
        best_cm,
        labels,
        plot_path,
        f"Urgency Model ({best_name}) - Experimental Rule-Backed Target",
    )

    eval_payload = {
        "model_version": MODEL_VERSION,
        "generated_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "dataset": "data/processed/community_reports_cleaned.csv",
        "dataset_rows": int(len(df)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "target_column": TARGET_COL,
        "feature_columns": feature_cols,
        "best_model": best_name,
        "best_model_metrics": comparison[best_name],
        "classification_report": best_report,
        "saved_model_path": "models/urgency_model.pkl",
        "confusion_matrix_plot": "reports/urgency_confusion_matrix.png" if plot_saved else None,
        "experimental_disclaimer": (
            "TARGET IS RULE-BASED (validated_urgency_level), because the raw dataset's "
            "original urgency_score was uniformly random (r=0.0515). High metrics reflect "
            "how well the classifier reproduces the transparent urgency rule, NOT real-world "
            "emergency prediction performance."
        ),
    }

    (REPORTS_DIR / "urgency_evaluation.json").write_text(json.dumps(eval_payload, indent=2), encoding="utf-8")

    comparison_payload = {
        "model_version": MODEL_VERSION,
        "generated_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "urgency_models": comparison,
        "selected_urgency_model": best_name,
        "note": "See urgency_evaluation.json and text_classification_evaluation.json for full caveats.",
    }
    (REPORTS_DIR / "model_comparison.json").write_text(json.dumps(comparison_payload, indent=2), encoding="utf-8")

    print(f"\nBest model: {best_name} (f1_weighted={best_f1:.4f})")
    print(f"Saved model: {model_path}")
    print(f"Saved evaluation: {REPORTS_DIR / 'urgency_evaluation.json'}")
    print(f"Saved comparison: {REPORTS_DIR / 'model_comparison.json'}")
    if plot_saved:
        print(f"Saved confusion matrix plot: {plot_path}")


if __name__ == "__main__":
    main()
