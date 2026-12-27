"""
End-to-End ML Training, Evaluation, and Artifact Persistence Orchestrator.

Can be executed as CLI (`python -m ml_engine.pipeline`) or invoked programmatically
by the FastAPI backend whenever the user switches business profile or uploads custom CSV data.
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
import pandas as pd

from ml_engine.data_generator.culinary_simulator import generate_synthetic_dataset
from ml_engine.models.demand_forecaster import DemandForecaster
from ml_engine.models.risk_classifier import RiskClassifier

IS_VERCEL = bool(os.environ.get("VERCEL"))
ARTIFACTS_DIR = (
    Path("/tmp/sisa_bijak/artifacts")
    if IS_VERCEL
    else Path(__file__).resolve().parent / "artifacts"
)


def train_and_save_artifacts(
    profile_id: str = "coffee_bar",
    n_days: int = 365,
    seed: int = 42,
    custom_sales_df: Optional[pd.DataFrame] = None,
    custom_inventory_df: Optional[pd.DataFrame] = None,
) -> Dict[str, Any]:
    """
    Generate (or ingest) historical datasets, train both ML pillars,
    evaluate metrics cleanly, and serialize models + metrics into `ml_engine/artifacts/`.
    """
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    sales_df, inventory_df, catalog = generate_synthetic_dataset(
        profile_id=profile_id,
        n_days=n_days,
        seed=seed,
    )

    if custom_sales_df is not None and not custom_sales_df.empty:
        sales_df = custom_sales_df.copy()
    if custom_inventory_df is not None and not custom_inventory_df.empty:
        inventory_df = custom_inventory_df.copy()

    forecaster = DemandForecaster()
    demand_eval = forecaster.fit_and_evaluate(sales_df)

    classifier = RiskClassifier()
    risk_eval = classifier.fit_and_evaluate(inventory_df)

    # Save raw historical datasets for notebook reproducibility and audit inspection
    sales_path = ARTIFACTS_DIR / "sales_history.csv"
    inv_path = ARTIFACTS_DIR / "inventory_history.csv"
    sales_df.to_csv(sales_path, index=False)
    inventory_df.to_csv(inv_path, index=False)

    # Save trained serialized models
    joblib.dump(forecaster, ARTIFACTS_DIR / "demand_forecaster.joblib")
    joblib.dump(classifier, ARTIFACTS_DIR / "risk_classifier.joblib")

    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "profile_id": profile_id,
        "store_name": catalog.store_name,
        "dataset_stats": {
            "days": int(sales_df["date"].nunique()),
            "sales_records": int(len(sales_df)),
            "inventory_records": int(len(inventory_df)),
            "menus_count": int(sales_df["menu_id"].nunique()),
            "ingredients_count": int(inventory_df["ingredient_id"].nunique()),
        },
        "demand_forecasting": demand_eval,
        "risk_classification": risk_eval,
    }

    with open(ARTIFACTS_DIR / "evaluation_metrics.json", "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    return summary


def load_artifacts() -> Dict[str, Any]:
    """Load pre-trained models and evaluation summary; auto-train if missing."""
    demand_path = ARTIFACTS_DIR / "demand_forecaster.joblib"
    risk_path = ARTIFACTS_DIR / "risk_classifier.joblib"
    metrics_path = ARTIFACTS_DIR / "evaluation_metrics.json"

    if not (demand_path.exists() and risk_path.exists() and metrics_path.exists()):
        train_and_save_artifacts()

    forecaster: DemandForecaster = joblib.load(demand_path)
    classifier: RiskClassifier = joblib.load(risk_path)
    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics = json.load(f)

    sales_df = pd.read_csv(ARTIFACTS_DIR / "sales_history.csv")
    inventory_df = pd.read_csv(ARTIFACTS_DIR / "inventory_history.csv")

    return {
        "forecaster": forecaster,
        "classifier": classifier,
        "metrics": metrics,
        "sales_df": sales_df,
        "inventory_df": inventory_df,
    }


if __name__ == "__main__":
    report = train_and_save_artifacts()
    print("=== SISA-BIJAK ML PIPELINE TRAINING COMPLETE ===")
    print("Dataset:", report["dataset_stats"])
    print("Demand Models:", report["demand_forecasting"]["models"])
    print("Risk Classification Models:", report["risk_classification"]["models"])
