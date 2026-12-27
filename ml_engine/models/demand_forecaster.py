"""
Demand Forecasting Model (Pillar 1: Supervised Regression).

Combines:
- Primary Model: XGBoost Regressor (non-linear calendar + weather + time-series lags)
- Uncertainty Model: GradientBoosting Quantile Regressor (alpha=0.90) for P90 buffer
- Benchmark Model: Ridge Regression (linear baseline for model comparison)
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error, r2_score, root_mean_squared_error
from sklearn.model_selection import TimeSeriesSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from xgboost import XGBRegressor

from ml_engine.features.feature_engineering import (
    DEMAND_CATEGORICAL_FEATURES,
    DEMAND_NUMERIC_FEATURES,
    build_demand_features,
)


@dataclass
class RegressionMetrics:
    model_name: str
    mae: float
    rmse: float
    mape_pct: float
    wape_pct: float
    r2: float


class DemandForecaster:
    """Encapsulates training, time-series evaluation, and prediction for menu demand."""

    def __init__(self) -> None:
        self.xgb_pipeline: Pipeline | None = None
        self.quantile_p90_pipeline: Pipeline | None = None
        self.ridge_pipeline: Pipeline | None = None
        self.menu_error_std: Dict[str, float] = {}
        self.evaluation_report: Dict[str, Any] = {}

    @staticmethod
    def _make_preprocessor() -> ColumnTransformer:
        return ColumnTransformer(
            transformers=[
                (
                    "cat",
                    OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                    DEMAND_CATEGORICAL_FEATURES,
                ),
                ("num", StandardScaler(), DEMAND_NUMERIC_FEATURES),
            ]
        )

    @staticmethod
    def _compute_metrics(name: str, y_true: np.ndarray, y_pred: np.ndarray) -> RegressionMetrics:
        y_pred_clipped = np.maximum(0.0, y_pred)
        mae = float(mean_absolute_error(y_true, y_pred_clipped))
        rmse = float(root_mean_squared_error(y_true, y_pred_clipped))
        mape_pct = float(mean_absolute_percentage_error(np.maximum(y_true, 1.0), y_pred_clipped) * 100.0)
        wape_pct = float((np.sum(np.abs(y_true - y_pred_clipped)) / max(np.sum(y_true), 1.0)) * 100.0)
        r2 = float(r2_score(y_true, y_pred_clipped))
        return RegressionMetrics(
            model_name=name,
            mae=round(mae, 3),
            rmse=round(rmse, 3),
            mape_pct=round(mape_pct, 2),
            wape_pct=round(wape_pct, 2),
            r2=round(r2, 4),
        )

    def fit_and_evaluate(self, sales_df: pd.DataFrame) -> Dict[str, Any]:
        """Train models using chronological split + TimeSeriesSplit cross-validation."""
        X, y, meta = build_demand_features(sales_df)

        # Chronological 80/20 train-test split (no future leakage)
        unique_dates = sorted(meta["date"].unique())
        split_idx = int(len(unique_dates) * 0.80)
        cutoff_date = unique_dates[split_idx]

        train_mask = meta["date"] < cutoff_date
        test_mask = meta["date"] >= cutoff_date

        X_train, y_train = X.loc[train_mask], y.loc[train_mask]
        X_test, y_test = X.loc[test_mask], y.loc[test_mask]
        meta_test = meta.loc[test_mask].copy()

        # 5-fold TimeSeriesSplit CV on training window
        tscv = TimeSeriesSplit(n_splits=5)
        cv_mae_xgb: List[float] = []
        cv_rmse_xgb: List[float] = []
        cv_mae_ridge: List[float] = []

        for tr_idx, val_idx in tscv.split(X_train):
            X_tr, y_tr = X_train.iloc[tr_idx], y_train.iloc[tr_idx]
            X_val, y_val = X_train.iloc[val_idx], y_train.iloc[val_idx]

            xgb_cv = Pipeline(
                [
                    ("prep", self._make_preprocessor()),
                    (
                        "model",
                        XGBRegressor(
                            n_estimators=220,
                            max_depth=4,
                            learning_rate=0.06,
                            subsample=0.85,
                            colsample_bytree=0.85,
                            random_state=42,
                        ),
                    ),
                ]
            )
            xgb_cv.fit(X_tr, y_tr)
            preds_cv = np.maximum(0.0, xgb_cv.predict(X_val))
            cv_mae_xgb.append(float(mean_absolute_error(y_val, preds_cv)))
            cv_rmse_xgb.append(float(root_mean_squared_error(y_val, preds_cv)))

            ridge_cv = Pipeline([("prep", self._make_preprocessor()), ("model", Ridge(alpha=5.0))])
            ridge_cv.fit(X_tr, y_tr)
            preds_r = np.maximum(0.0, ridge_cv.predict(X_val))
            cv_mae_ridge.append(float(mean_absolute_error(y_val, preds_r)))

        # Fit final evaluation models on train split
        self.xgb_pipeline = Pipeline(
            [
                ("prep", self._make_preprocessor()),
                (
                    "model",
                    XGBRegressor(
                        n_estimators=240,
                        max_depth=4,
                        learning_rate=0.055,
                        subsample=0.85,
                        colsample_bytree=0.85,
                        random_state=42,
                    ),
                ),
            ]
        )
        self.xgb_pipeline.fit(X_train, y_train)
        test_preds_xgb = np.maximum(0.0, self.xgb_pipeline.predict(X_test))

        self.ridge_pipeline = Pipeline(
            [("prep", self._make_preprocessor()), ("model", Ridge(alpha=5.0))]
        )
        self.ridge_pipeline.fit(X_train, y_train)
        test_preds_ridge = np.maximum(0.0, self.ridge_pipeline.predict(X_test))

        self.quantile_p90_pipeline = Pipeline(
            [
                ("prep", self._make_preprocessor()),
                (
                    "model",
                    GradientBoostingRegressor(
                        loss="quantile",
                        alpha=0.90,
                        n_estimators=160,
                        max_depth=3,
                        learning_rate=0.06,
                        random_state=42,
                    ),
                ),
            ]
        )
        self.quantile_p90_pipeline.fit(X_train, y_train)
        test_preds_p90 = np.maximum(test_preds_xgb, self.quantile_p90_pipeline.predict(X_test))

        xgb_metrics = self._compute_metrics("XGBoost Regressor", y_test.to_numpy(), test_preds_xgb)
        ridge_metrics = self._compute_metrics("Ridge Regression (Baseline)", y_test.to_numpy(), test_preds_ridge)

        # Residual std per menu on holdout test set (used for Dynamic Safety Stock)
        meta_test["predicted"] = test_preds_xgb
        meta_test["predicted_p90"] = test_preds_p90
        meta_test["residual"] = meta_test["portions_sold"] - meta_test["predicted"]

        for menu_id, grp in meta_test.groupby("menu_id"):
            self.menu_error_std[str(menu_id)] = round(float(max(1.5, grp["residual"].std(ddof=1))), 3)

        # Feature importance extraction
        prep: ColumnTransformer = self.xgb_pipeline.named_steps["prep"]
        model: XGBRegressor = self.xgb_pipeline.named_steps["model"]
        feat_names = list(prep.get_feature_names_out())
        importances = model.feature_importances_
        fi_pairs = sorted(
            [
                {
                    "feature": fname.replace("num__", "").replace("cat__", ""),
                    "importance": round(float(imp), 4),
                }
                for fname, imp in zip(feat_names, importances)
            ],
            key=lambda x: x["importance"],
            reverse=True,
        )

        # Refit final production estimators on 100% of historical dataset for forward forecasting
        self.xgb_pipeline.fit(X, y)
        self.quantile_p90_pipeline.fit(X, y)
        self.ridge_pipeline.fit(X, y)

        holdout_preview = (
            meta_test.groupby("date", as_index=False)[["portions_sold", "predicted", "predicted_p90"]]
            .sum()
            .tail(21)
            .to_dict(orient="records")
        )

        self.evaluation_report = {
            "task": "Demand Forecasting (Regression)",
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "cutoff_date": cutoff_date,
            "cv_5fold": {
                "xgb_mean_mae": round(float(np.mean(cv_mae_xgb)), 3),
                "xgb_std_mae": round(float(np.std(cv_mae_xgb)), 3),
                "xgb_mean_rmse": round(float(np.mean(cv_rmse_xgb)), 3),
                "ridge_mean_mae": round(float(np.mean(cv_mae_ridge)), 3),
            },
            "models": [
                xgb_metrics.__dict__,
                ridge_metrics.__dict__,
            ],
            "feature_importance": fi_pairs[:10],
            "menu_error_std": self.menu_error_std,
            "holdout_daily_comparison": [
                {
                    "date": r["date"],
                    "actual": int(round(r["portions_sold"])),
                    "predicted": int(round(r["predicted"])),
                    "predicted_p90": int(round(r["predicted_p90"])),
                }
                for r in holdout_preview
            ],
        }
        return self.evaluation_report

    def predict(self, feature_row: pd.DataFrame, menu_id: str) -> Dict[str, float]:
        """Return P50 point forecast, P90 upper bound, and residual std."""
        if self.xgb_pipeline is None or self.quantile_p90_pipeline is None:
            raise RuntimeError("DemandForecaster must be trained or loaded before calling predict().")

        p50 = float(max(1.0, self.xgb_pipeline.predict(feature_row)[0]))
        p90 = float(max(p50, self.quantile_p90_pipeline.predict(feature_row)[0]))
        err_std = self.menu_error_std.get(menu_id, max(2.0, p50 * 0.12))

        return {
            "predicted_p50": round(p50, 2),
            "predicted_p90": round(p90, 2),
            "residual_std": round(err_std, 3),
        }
