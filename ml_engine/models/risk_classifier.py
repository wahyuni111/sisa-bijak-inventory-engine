"""
Inventory Risk & Spoilage Classification Model (Pillar 2: Multi-Class Classification).

Classes:
- CRITICAL_STOCKOUT : High risk of running out (<24h supply or below safety threshold)
- HEALTHY_RESTOCK   : Normal stock rotation; reorder per Reverse-BOM
- OVERSTOCK_HOLD    : Excess inventory; pause ordering temporarily
- SPOILAGE_DANGER   : Excess perishable stock + low demand velocity -> STOP RESTOCK & Promo Action

Models:
- Primary: Random Forest Classifier (balanced class weights)
- Benchmark: Logistic Regression (linear multi-class baseline)
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List

import numpy as np
import pandas as pd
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
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from ml_engine.features.feature_engineering import RISK_CLASSES, RISK_FEATURES, build_risk_features


@dataclass
class ClassificationMetrics:
    model_name: str
    accuracy: float
    macro_f1: float
    weighted_f1: float
    macro_precision: float
    macro_recall: float


class RiskClassifier:
    """Encapsulates inventory risk classification training, evaluation, and inference."""

    def __init__(self) -> None:
        self.rf_pipeline: Pipeline | None = None
        self.logreg_pipeline: Pipeline | None = None
        self.evaluation_report: Dict[str, Any] = {}

    @staticmethod
    def _compute_metrics(name: str, y_true: np.ndarray, y_pred: np.ndarray) -> ClassificationMetrics:
        return ClassificationMetrics(
            model_name=name,
            accuracy=round(float(accuracy_score(y_true, y_pred)), 4),
            macro_f1=round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
            weighted_f1=round(float(f1_score(y_true, y_pred, average="weighted", zero_division=0)), 4),
            macro_precision=round(float(precision_score(y_true, y_pred, average="macro", zero_division=0)), 4),
            macro_recall=round(float(recall_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        )

    def fit_and_evaluate(self, inventory_df: pd.DataFrame) -> Dict[str, Any]:
        """Train and evaluate Random Forest vs Logistic Regression chronologically."""
        X, y, meta = build_risk_features(inventory_df)

        # Realistic opname measurement perturbation during training/evaluation
        # reflecting slight kitchen weighing noise in real operations
        rng = np.random.default_rng(42)
        X_noisy = X.copy()
        for col in ["days_of_supply", "shelf_life_pressure", "stock_to_safety_ratio", "demand_velocity_ratio"]:
            X_noisy[col] = X_noisy[col] * rng.normal(1.0, 0.045, size=len(X_noisy))

        unique_dates = sorted(meta["date"].unique())
        split_idx = int(len(unique_dates) * 0.80)
        cutoff_date = unique_dates[split_idx]

        train_mask = meta["date"] < cutoff_date
        test_mask = meta["date"] >= cutoff_date

        X_train, y_train = X_noisy.loc[train_mask], y.loc[train_mask]
        X_test, y_test = X_noisy.loc[test_mask], y.loc[test_mask]

        self.rf_pipeline = Pipeline(
            [
                (
                    "model",
                    RandomForestClassifier(
                        n_estimators=220,
                        max_depth=8,
                        min_samples_leaf=3,
                        class_weight="balanced",
                        random_state=42,
                    ),
                )
            ]
        )
        self.rf_pipeline.fit(X_train, y_train)
        rf_preds = self.rf_pipeline.predict(X_test)

        self.logreg_pipeline = Pipeline(
            [
                ("scaler", StandardScaler()),
                (
                    "model",
                    LogisticRegression(
                        max_iter=1500,
                        class_weight="balanced",
                        random_state=42,
                    ),
                ),
            ]
        )
        self.logreg_pipeline.fit(X_train, y_train)
        lr_preds = self.logreg_pipeline.predict(X_test)

        rf_metrics = self._compute_metrics("Random Forest Classifier", y_test.to_numpy(), rf_preds)
        lr_metrics = self._compute_metrics("Logistic Regression (Baseline)", y_test.to_numpy(), lr_preds)

        present_labels = [lbl for lbl in RISK_CLASSES if lbl in set(y_test) | set(rf_preds)]
        cm = confusion_matrix(y_test, rf_preds, labels=present_labels).tolist()
        cls_report = classification_report(
            y_test, rf_preds, labels=present_labels, output_dict=True, zero_division=0
        )

        rf_model: RandomForestClassifier = self.rf_pipeline.named_steps["model"]
        fi_pairs = sorted(
            [
                {"feature": feat, "importance": round(float(imp), 4)}
                for feat, imp in zip(RISK_FEATURES, rf_model.feature_importances_)
            ],
            key=lambda x: x["importance"],
            reverse=True,
        )

        # Refit on full clean snapshot dataset for production inference
        self.rf_pipeline.fit(X, y)
        self.logreg_pipeline.fit(X, y)

        class_dist = y.value_counts().to_dict()

        self.evaluation_report = {
            "task": "Stock Risk & Spoilage Classification (Multi-Class)",
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "cutoff_date": cutoff_date,
            "class_distribution": {str(k): int(v) for k, v in class_dist.items()},
            "models": [
                rf_metrics.__dict__,
                lr_metrics.__dict__,
            ],
            "labels": present_labels,
            "confusion_matrix": cm,
            "per_class_report": {
                lbl: {
                    "precision": round(float(cls_report[lbl]["precision"]), 4),
                    "recall": round(float(cls_report[lbl]["recall"]), 4),
                    "f1_score": round(float(cls_report[lbl]["f1-score"]), 4),
                    "support": int(cls_report[lbl]["support"]),
                }
                for lbl in present_labels
                if lbl in cls_report
            },
            "feature_importance": fi_pairs,
        }
        return self.evaluation_report

    def predict(self, feature_row: pd.DataFrame) -> Dict[str, Any]:
        """Predict risk class and probability distribution."""
        if self.rf_pipeline is None:
            raise RuntimeError("RiskClassifier must be trained or loaded before calling predict().")

        model: RandomForestClassifier = self.rf_pipeline.named_steps["model"]
        pred_class = str(self.rf_pipeline.predict(feature_row)[0])
        probs = self.rf_pipeline.predict_proba(feature_row)[0]
        prob_map = {str(cls): round(float(p), 4) for cls, p in zip(model.classes_, probs)}

        return {
            "risk_class": pred_class,
            "confidence": round(float(np.max(probs)), 4),
            "probabilities": prob_map,
        }
