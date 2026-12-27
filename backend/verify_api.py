"""
End-to-End Backend & ML Verification Suite for SISA-BIJAK.
Validates DB initialization, dummy data seeding, XGBoost forecasting,
Random Forest risk classification, Reverse-BOM calculation, and Stock Opname Audit.
"""

from __future__ import annotations

import json
import urllib.request
from multiprocessing import Process
import time

import uvicorn

from backend.application.use_cases import SisaBijakUseCases
from backend.core.config import settings
from backend.infrastructure.db.session import db_manager
from backend.infrastructure.ml.ml_bridge import ml_bridge


def verify_domain_and_use_cases() -> None:
    print("-> Initializing database & ML artifacts...", flush=True)
    db_manager.initialize()
    ml_bridge.ensure_loaded()

    with db_manager.session_scope() as session:
        uc = SisaBijakUseCases(session, ml_bridge)
        uc.ensure_seeded(settings.default_profile_id)
        dash = uc.get_dashboard_state()

        assert len(dash["menu_forecasts"]) == 5, "Expected 5 menu forecasts"
        assert len(dash["procurement_plans"]) == 8, "Expected 8 ingredient procurement plans"
        assert len(dash["opname_suggestions"]) == 8, "Expected 8 opname suggestions"
        assert len(dash["trend_7d"]) == 7, "Expected 7 trend points (4 actual + 3 forecast)"

        # Verify Hybrid Opname splits WAJIB_HARIAN vs AUTO_POS_MINGGUAN
        priorities = {s["weighing_priority"] for s in dash["opname_suggestions"]}
        assert priorities == {"WAJIB_HARIAN", "AUTO_POS_MINGGUAN"}, f"Unexpected priorities: {priorities}"

        # Verify Prescriptive Overstock Salvage Plan exists on overstocked items (e.g., Oat Milk / Whipping Cream)
        salvage_plans = [p["salvage_plan"] for p in dash["procurement_plans"] if p.get("salvage_plan")]
        assert len(salvage_plans) >= 1, "Expected at least one overstock salvage_plan"
        assert salvage_plans[0]["extra_portions_needed"] > 0
        assert 5 <= salvage_plans[0]["recommended_discount_pct"] <= 25

        # Verify ML Risk classes exist
        risk_classes = {p["risk_class"] for p in dash["procurement_plans"]}
        valid_classes = {"CRITICAL_STOCKOUT", "HEALTHY_RESTOCK", "OVERSTOCK_HOLD", "SPOILAGE_DANGER"}
        assert risk_classes.issubset(valid_classes), f"Unexpected risk classes: {risk_classes}"

        # Simulate extreme weather & holiday
        sim_dash = uc.get_dashboard_state(rainfall_mm=50.0, temperature_c=23.0, is_holiday=True, promo_active=True)
        assert sim_dash["kpis"]["total_predicted_portions"] > 0

        # Ensure deterministic baseline opening stock before anomaly test
        uc.inventory.update_ingredient_stock("ing-fresh-milk", 30.0)
        session.flush()

        # Test Stock Opname Audit anomaly detection (>-15% variance -> ANOMALY_LEAKAGE)
        opname_res = uc.submit_stock_opname(
            stocks={"ing-fresh-milk": 0.5},
            recorded_by="Test Auditor",
        )
        assert len(opname_res["submitted_audits"]) == 1
        assert (
            opname_res["submitted_audits"][0]["audit_status"] == "ANOMALY_LEAKAGE"
        ), f"Unexpected audit payload: {opname_res['submitted_audits'][0]}"

        # Restore clean initial stock on ing-fresh-milk
        uc.inventory.update_ingredient_stock("ing-fresh-milk", 11.0)

    print("1. Domain & UseCases verification PASSED.", flush=True)
    print("   Active DB Backend:", db_manager.active_backend, flush=True)


def _run_server() -> None:
    uvicorn.run("backend.api.main:app", host="127.0.0.1", port=8011, log_level="warning")


def verify_http_endpoints() -> None:
    proc = Process(target=_run_server, daemon=True)
    proc.start()
    try:
        # Poll until server responds (allows ~45s for ML library imports on Windows)
        for _ in range(90):
            try:
                with urllib.request.urlopen("http://127.0.0.1:8011/api/health", timeout=2) as resp:
                    health = json.loads(resp.read().decode("utf-8"))
                    assert health["status"] == "ok"
                    break
            except Exception:
                time.sleep(0.5)
        else:
            raise RuntimeError("FastAPI server failed to respond on port 8011")

        for endpoint in ["/api/health", "/api/dashboard", "/api/ml-lab/metrics", "/api/sandbox/profiles"]:
            with urllib.request.urlopen(f"http://127.0.0.1:8011{endpoint}", timeout=5) as resp:
                assert resp.status == 200, f"GET {endpoint} returned {resp.status}"
                payload = json.loads(resp.read().decode("utf-8"))
                assert payload is not None
        print("2. HTTP FastAPI endpoints verification PASSED (health, dashboard, ml-lab/metrics, sandbox/profiles).")
    finally:
        proc.terminate()
        proc.join(timeout=3)


if __name__ == "__main__":
    verify_domain_and_use_cases()
    verify_http_endpoints()
    print("=== ALL BACKEND VERIFICATION CHECKS PASSED ===")
