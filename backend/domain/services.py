"""
Pure Domain Services: Reverse-BOM, Dynamic Safety Stock, Stock Variance Audit, and KPIs.
Contains zero infrastructure or database code.
"""

from __future__ import annotations

from typing import Any, Callable, Dict, List

from backend.domain.entities import (
    IngredientEntity,
    MenuEntity,
    MenuForecastEntity,
    OpnameAuditEntity,
    ProcurementRecommendationEntity,
    RecipeBOMEntity,
)


class ReverseBOMDomainService:
    """Computes Gross Need, Dynamic Safety Stock, Net Purchase, and Stock Variance Audits."""

    @staticmethod
    def calculate_procurement_plans(
        ingredients: List[IngredientEntity],
        boms: List[RecipeBOMEntity],
        forecasts: List[MenuForecastEntity],
        historical_3d_forecasts: Dict[str, float],
        risk_predictor: Callable[[Dict[str, Any]], Dict[str, Any]],
    ) -> List[ProcurementRecommendationEntity]:
        forecast_by_menu = {f.menu_id: f for f in forecasts}

        boms_by_ing: Dict[str, List[RecipeBOMEntity]] = {}
        for bom in boms:
            boms_by_ing.setdefault(bom.ingredient_id, []).append(bom)

        plans: List[ProcurementRecommendationEntity] = []
        for ing in ingredients:
            rel_boms = boms_by_ing.get(ing.id, [])
            menu_dep_count = len(rel_boms)

            # 1. Reverse-BOM Gross Forecast (P50) & Upper Uncertainty (P90)
            gross_p50 = 0.0
            gross_p90 = 0.0
            avg_3d_need = 0.0

            for bom in rel_boms:
                fc = forecast_by_menu.get(bom.menu_id)
                if fc is None:
                    continue
                gross_p50 += fc.predicted_portions * bom.quantity_per_portion
                gross_p90 += fc.predicted_p90 * bom.quantity_per_portion
                hist_menu_avg = historical_3d_forecasts.get(bom.menu_id, fc.predicted_portions)
                avg_3d_need += hist_menu_avg * bom.quantity_per_portion

            gross_p50 = round(gross_p50, 2)
            gross_p90 = round(max(gross_p50, gross_p90), 2)
            avg_3d_need = max(avg_3d_need, 0.05)

            # 2. Error-Driven Dynamic Safety Stock (combines P90 quantile spread + lead time)
            quantile_buffer = max(0.0, (gross_p90 - gross_p50) * (ing.lead_time_days ** 0.5))
            dynamic_safety = round(max(ing.safety_stock * 0.65, quantile_buffer), 2)

            # 3. ML Risk Classification (Pillar 2)
            daily_rate = max(gross_p50, 0.05)
            days_of_supply = round(ing.current_stock / daily_rate, 2)
            demand_velocity_ratio = round(gross_p50 / avg_3d_need, 3)
            stock_to_safety_ratio = round(ing.current_stock / max(dynamic_safety, 0.1), 3)

            risk_result = risk_predictor(
                {
                    "days_of_supply": days_of_supply,
                    "shelf_life_days": ing.shelf_life_days,
                    "demand_velocity_ratio": demand_velocity_ratio,
                    "stock_to_safety_ratio": stock_to_safety_ratio,
                    "cost_per_unit": ing.cost_per_unit,
                    "menu_dependency_count": max(menu_dep_count, 1),
                }
            )
            risk_class = str(risk_result["risk_class"])
            risk_confidence = float(risk_result["confidence"])
            risk_probs = dict(risk_result["probabilities"])

            # 4. Net Purchase Solver & Prescriptive Decision
            raw_net = (gross_p50 + dynamic_safety) - ing.current_stock
            net_rec = round(max(0.0, raw_net), 2)

            if risk_class == "SPOILAGE_DANGER" or (net_rec <= 0 and days_of_supply >= 2.8):
                action_status = "STOP RESTOCK"
                net_rec = 0.0
                estimated_cost = 0.0
                capital_saved = round((gross_p50 + dynamic_safety) * ing.cost_per_unit, 0)
                prescriptive_action = (
                    f"Hentikan belanja & buat paket promo menu berbahan {ing.name} "
                    f"(stok tahan {days_of_supply:.1f} hari, umur simpan {ing.shelf_life_days} hari)."
                )
                reason = (
                    f"Klasifikasi ML: {risk_class} (keyakinan {risk_confidence*100:.0f}%). "
                    f"Stok saat ini ({ing.current_stock} {ing.unit}) berpotensi kedaluwarsa/dead-stock."
                )
            elif net_rec <= 0 or risk_class == "OVERSTOCK_HOLD":
                action_status = "HOLD"
                net_rec = 0.0
                estimated_cost = 0.0
                capital_saved = round((gross_p50 + dynamic_safety) * ing.cost_per_unit, 0)
                prescriptive_action = (
                    f"Tahan pembelian esok hari; manfaatkan stok gudang ({ing.current_stock} {ing.unit})."
                )
                reason = (
                    f"Klasifikasi ML: {risk_class}. Sisa stok masih mencukupi {days_of_supply:.1f} hari "
                    f"di atas kebutuhan forecast {gross_p50} {ing.unit}."
                )
            else:
                action_status = "BELI"
                estimated_cost = round(net_rec * ing.cost_per_unit, 0)
                capital_saved = 0.0
                prescriptive_action = (
                    f"Order {net_rec} {ing.unit} ke supplier (Estimasi Rp {estimated_cost:,.0f})."
                )
                reason = (
                    f"Klasifikasi ML: {risk_class} (keyakinan {risk_confidence*100:.0f}%). "
                    f"Stok gudang ({ing.current_stock} {ing.unit}) di bawah kebutuhan forecast ({gross_p50}) "
                    f"+ Dynamic Safety Stock ({dynamic_safety} {ing.unit})."
                )

            plans.append(
                ProcurementRecommendationEntity(
                    ingredient_id=ing.id,
                    ingredient_name=ing.name,
                    unit=ing.unit,
                    cost_per_unit=ing.cost_per_unit,
                    shelf_life_days=ing.shelf_life_days,
                    current_stock=round(ing.current_stock, 2),
                    gross_forecast_need=gross_p50,
                    gross_p90_need=gross_p90,
                    dynamic_safety_stock=dynamic_safety,
                    net_recommendation=net_rec,
                    days_of_supply=days_of_supply,
                    risk_class=risk_class,
                    risk_confidence=risk_confidence,
                    risk_probabilities=risk_probs,
                    action_status=action_status,
                    estimated_cost=estimated_cost,
                    capital_saved=capital_saved,
                    prescriptive_action=prescriptive_action,
                    reason=reason,
                )
            )

        return plans

    @staticmethod
    def audit_stock_opname(
        audit_date: str,
        ingredients: List[IngredientEntity],
        boms: List[RecipeBOMEntity],
        latest_menu_sales: Dict[str, float],
        submitted_stocks: Dict[str, float],
        recorded_by: str,
    ) -> List[OpnameAuditEntity]:
        """
        Compare physical stock opname against theoretical stock remaining (via BOM & POS sales)
        to detect hidden kitchen shrinkage / over-portioning.
        """
        boms_by_ing: Dict[str, List[RecipeBOMEntity]] = {}
        for bom in boms:
            boms_by_ing.setdefault(bom.ingredient_id, []).append(bom)

        audits: List[OpnameAuditEntity] = []
        for ing in ingredients:
            if ing.id not in submitted_stocks:
                continue

            opening_stock = round(ing.current_stock, 2)
            actual_remaining = round(max(0.0, float(submitted_stocks[ing.id])), 2)

            # Theoretical daily usage derived from latest POS sales * recipe BOM
            theoretical_usage = 0.0
            for bom in boms_by_ing.get(ing.id, []):
                portions = latest_menu_sales.get(bom.menu_id, 0.0)
                theoretical_usage += portions * bom.quantity_per_portion
            theoretical_usage = round(theoretical_usage, 2)

            # If opening stock was smaller than today's theoretical consumption,
            # assume morning fresh-market restock covered daily usage.
            inferred_restock = round(theoretical_usage, 2) if opening_stock < theoretical_usage else 0.0
            expected_closing = round(max(0.0, opening_stock + inferred_restock - theoretical_usage), 2)
            variance_qty = round(actual_remaining - expected_closing, 2)
            denom = max(theoretical_usage, 0.5)
            variance_pct = round((variance_qty / denom) * 100.0, 2)

            if abs(variance_pct) >= 15.0:
                audit_status = "ANOMALY_LEAKAGE"
            elif abs(variance_pct) >= 7.0:
                audit_status = "WARNING_DRIFT"
            else:
                audit_status = "NORMAL"

            shrinkage_loss_rp = round(max(0.0, -variance_qty) * ing.cost_per_unit, 0)

            audits.append(
                OpnameAuditEntity(
                    date=audit_date,
                    ingredient_id=ing.id,
                    ingredient_name=ing.name,
                    unit=ing.unit,
                    opening_stock=opening_stock,
                    restock_qty=inferred_restock,
                    theoretical_usage=theoretical_usage,
                    expected_closing=expected_closing,
                    actual_remaining=actual_remaining,
                    variance_qty=variance_qty,
                    variance_pct=variance_pct,
                    shrinkage_loss_rp=shrinkage_loss_rp,
                    audit_status=audit_status,
                    recorded_by=recorded_by,
                )
            )

        return audits

    @staticmethod
    def compute_executive_kpis(
        plans: List[ProcurementRecommendationEntity],
        forecasts: List[MenuForecastEntity],
        menus: List[MenuEntity],
        latest_audits: List[OpnameAuditEntity],
    ) -> Dict[str, Any]:
        total_capital_saved = sum(p.capital_saved for p in plans)
        total_procurement_cost = sum(p.estimated_cost for p in plans if p.action_status == "BELI")
        total_predicted_portions = int(round(sum(f.predicted_portions for f in forecasts)))

        stop_restock_count = sum(1 for p in plans if p.action_status == "STOP RESTOCK")
        hold_count = sum(1 for p in plans if p.action_status == "HOLD")
        beli_count = sum(1 for p in plans if p.action_status == "BELI")
        spoilage_danger_count = sum(1 for p in plans if p.risk_class == "SPOILAGE_DANGER")
        critical_stockout_count = sum(1 for p in plans if p.risk_class == "CRITICAL_STOCKOUT")

        price_map = {m.id: m.price for m in menus}
        projected_revenue_rp = round(
            sum(f.predicted_portions * price_map.get(f.menu_id, 0.0) for f in forecasts), 0
        )

        anomaly_count = sum(1 for a in latest_audits if a.audit_status == "ANOMALY_LEAKAGE")
        shrinkage_total_rp = sum(a.shrinkage_loss_rp for a in latest_audits)

        controlled_ratio = (stop_restock_count + hold_count + beli_count)
        spoilage_penalty = spoilage_danger_count * 4.5
        waste_prevention_index = round(
            max(60.0, min(98.5, 95.0 - spoilage_penalty + (stop_restock_count + hold_count) * 1.2)),
            1,
        )

        return {
            "total_capital_saved_rp": round(total_capital_saved, 0),
            "total_estimated_procurement_cost_rp": round(total_procurement_cost, 0),
            "projected_revenue_rp": projected_revenue_rp,
            "total_predicted_portions": total_predicted_portions,
            "stop_restock_count": stop_restock_count,
            "hold_count": hold_count,
            "need_restock_count": beli_count,
            "spoilage_danger_count": spoilage_danger_count,
            "critical_stockout_count": critical_stockout_count,
            "waste_prevention_index_pct": waste_prevention_index if controlled_ratio > 0 else 90.0,
            "audit_anomaly_count": anomaly_count,
            "audit_shrinkage_loss_rp": round(shrinkage_total_rp, 0),
        }
