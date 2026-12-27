"""
Pure Domain Services: Reverse-BOM, Dynamic Safety Stock, Overstock Salvage Optimizer,
Stock Variance Audit, Hybrid Opname Suggestions, Multi-Horizon Trends, and Executive KPIs.
Contains zero infrastructure or database code.
"""

from __future__ import annotations

import math
from datetime import date, timedelta
from typing import Any, Callable, Dict, List, Optional

import pandas as pd

from backend.domain.entities import (
    IngredientEntity,
    MenuEntity,
    MenuForecastEntity,
    OpnameAuditEntity,
    OpnameSuggestionEntity,
    OverstockSalvagePlanEntity,
    ProcurementRecommendationEntity,
    RecipeBOMEntity,
)

RISK_LABEL_ID: Dict[str, str] = {
    "CRITICAL_STOCKOUT": "Stok Hampir Habis",
    "HEALTHY_RESTOCK": "Perlu Belanja Normal",
    "OVERSTOCK_HOLD": "Stok Masih Banyak",
    "SPOILAGE_DANGER": "Rawan Basi / Menumpuk",
}


class ReverseBOMDomainService:
    """Computes Gross Need, Dynamic Safety Stock, Overstock Salvage, Trends, and Stock Audits."""

    @staticmethod
    def _compute_menu_cogs_map(
        ingredients: List[IngredientEntity],
        boms: List[RecipeBOMEntity],
    ) -> Dict[str, float]:
        ing_cost = {i.id: i.cost_per_unit for i in ingredients}
        cogs_map: Dict[str, float] = {}
        for bom in boms:
            cogs_map[bom.menu_id] = cogs_map.get(bom.menu_id, 0.0) + (
                bom.quantity_per_portion * ing_cost.get(bom.ingredient_id, 0.0)
            )
        return {k: round(v, 0) for k, v in cogs_map.items()}

    @staticmethod
    def _build_overstock_salvage_plan(
        ing: IngredientEntity,
        rel_boms: List[RecipeBOMEntity],
        gross_p50: float,
        menus_by_id: Dict[str, MenuEntity],
        forecast_by_menu: Dict[str, MenuForecastEntity],
        menu_cogs_map: Dict[str, float],
    ) -> Optional[OverstockSalvagePlanEntity]:
        if not rel_boms:
            return None

        if ing.shelf_life_days <= 21:
            safe_horizon_days = min(2.0, max(1.0, ing.shelf_life_days * 0.55))
        else:
            safe_horizon_days = 3.5

        safe_target_stock = round(max(ing.safety_stock, gross_p50 * safe_horizon_days), 2)
        excess_qty = round(max(0.0, ing.current_stock - safe_target_stock), 2)
        if excess_qty <= 0.05:
            return None

        best_bom: Optional[RecipeBOMEntity] = None
        best_score = -1.0
        for bom in rel_boms:
            menu = menus_by_id.get(bom.menu_id)
            fc = forecast_by_menu.get(bom.menu_id)
            if menu is None or fc is None:
                continue
            score = bom.quantity_per_portion * max(fc.predicted_portions, 1.0) * max(menu.price, 1.0)
            if score > best_score:
                best_score = score
                best_bom = bom

        if best_bom is None:
            return None

        target_menu = menus_by_id[best_bom.menu_id]
        target_fc = forecast_by_menu[best_bom.menu_id]
        bom_qty = max(best_bom.quantity_per_portion, 0.001)

        extra_portions_needed = int(math.ceil(excess_qty / bom_qty))
        clearance_window_days = max(1, min(int(math.floor(ing.shelf_life_days * 0.65)), 4))
        extra_per_day = round(extra_portions_needed / clearance_window_days, 1)
        daily_lift_pct = round((extra_per_day / max(target_fc.predicted_portions, 1.0)) * 100.0, 1)

        est_cogs = menu_cogs_map.get(target_menu.id, target_menu.price * 0.55)
        raw_disc = min(0.25, max(0.05, (daily_lift_pct / 100.0) / 1.8))
        stepped_disc_pct = int(round((raw_disc * 100.0) / 5.0) * 5)
        stepped_disc_pct = max(5, min(25, stepped_disc_pct))

        min_safe_price = est_cogs * 1.15
        max_safe_disc_pct = max(
            0, int(math.floor((1.0 - (min_safe_price / max(target_menu.price, 1.0))) * 20) * 5)
        )
        recommended_discount_pct = min(stepped_disc_pct, max(5, max_safe_disc_pct))
        promo_price = round(target_menu.price * (1.0 - recommended_discount_pct / 100.0), -2)

        potential_spoilage_loss_rp = round(excess_qty * ing.cost_per_unit, 0)
        discount_cost_total = extra_portions_needed * max(0.0, target_menu.price - promo_price)
        net_financial_benefit_rp = round(
            max(potential_spoilage_loss_rp * 0.6, potential_spoilage_loss_rp - discount_cost_total * 0.35),
            0,
        )
        expected_waste_reduction_pct = round(min(95.0, 72.0 + recommended_discount_pct * 0.9), 1)

        strategy_summary = (
            f"Habiskan kelebihan {excess_qty} {ing.unit} lewat menu {target_menu.name}: "
            f"target jual +{extra_portions_needed} porsi dalam {clearance_window_days} hari "
            f"(+{extra_per_day} porsi/hari) dengan diskon {recommended_discount_pct}% "
            f"(harga promo Rp {promo_price:,.0f})."
        )

        return OverstockSalvagePlanEntity(
            excess_qty=excess_qty,
            potential_spoilage_loss_rp=potential_spoilage_loss_rp,
            target_menu_id=target_menu.id,
            target_menu_name=target_menu.name,
            bom_qty_per_portion=round(bom_qty, 4),
            extra_portions_needed=extra_portions_needed,
            clearance_window_days=clearance_window_days,
            extra_portions_per_day=extra_per_day,
            daily_lift_pct_needed=daily_lift_pct,
            menu_price=target_menu.price,
            estimated_menu_cogs=est_cogs,
            recommended_discount_pct=recommended_discount_pct,
            promo_price=promo_price,
            expected_waste_reduction_pct=expected_waste_reduction_pct,
            net_financial_benefit_rp=net_financial_benefit_rp,
            strategy_summary=strategy_summary,
        )

    @staticmethod
    def calculate_procurement_plans(
        ingredients: List[IngredientEntity],
        boms: List[RecipeBOMEntity],
        forecasts: List[MenuForecastEntity],
        historical_3d_forecasts: Dict[str, float],
        risk_predictor: Callable[[Dict[str, Any]], Dict[str, Any]],
        menus: Optional[List[MenuEntity]] = None,
        horizon_days: int = 7,
    ) -> List[ProcurementRecommendationEntity]:
        forecast_by_menu = {f.menu_id: f for f in forecasts}
        menus_by_id = {m.id: m for m in (menus or [])}
        menu_cogs_map = ReverseBOMDomainService._compute_menu_cogs_map(ingredients, boms)

        boms_by_ing: Dict[str, List[RecipeBOMEntity]] = {}
        for bom in boms:
            boms_by_ing.setdefault(bom.ingredient_id, []).append(bom)

        plans: List[ProcurementRecommendationEntity] = []
        for ing in ingredients:
            rel_boms = boms_by_ing.get(ing.id, [])
            menu_dep_count = len(rel_boms)

            gross_p50 = 0.0
            gross_p90 = 0.0
            gross_horizon = 0.0
            avg_3d_need = 0.0

            for bom in rel_boms:
                fc = forecast_by_menu.get(bom.menu_id)
                if fc is None:
                    continue
                gross_p50 += fc.predicted_portions * bom.quantity_per_portion
                gross_p90 += fc.predicted_p90 * bom.quantity_per_portion
                horizon_portions = fc.predicted_portions_horizon or (fc.predicted_portions * horizon_days)
                gross_horizon += horizon_portions * bom.quantity_per_portion
                hist_menu_avg = historical_3d_forecasts.get(bom.menu_id, fc.predicted_portions)
                avg_3d_need += hist_menu_avg * bom.quantity_per_portion

            gross_p50 = round(gross_p50, 2)
            gross_p90 = round(max(gross_p50, gross_p90), 2)
            gross_horizon = round(gross_horizon, 2)
            avg_3d_need = max(avg_3d_need, 0.05)

            quantile_buffer = max(0.0, (gross_p90 - gross_p50) * (ing.lead_time_days ** 0.5))
            dynamic_safety = round(max(ing.safety_stock * 0.65, quantile_buffer), 2)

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
            risk_label = RISK_LABEL_ID.get(risk_class, "Perlu Belanja Normal")
            risk_confidence = float(risk_result["confidence"])
            risk_probs = dict(risk_result["probabilities"])

            raw_net_daily = (gross_p50 + dynamic_safety) - ing.current_stock
            net_rec = round(max(0.0, raw_net_daily), 2)

            raw_net_horizon = (gross_horizon + dynamic_safety) - ing.current_stock
            net_rec_horizon = round(max(0.0, raw_net_horizon), 2)
            estimated_cost_horizon = round(net_rec_horizon * ing.cost_per_unit, 0)

            salvage_plan: Optional[OverstockSalvagePlanEntity] = None

            if risk_class == "SPOILAGE_DANGER" or (net_rec <= 0 and days_of_supply >= 2.8):
                action_status = "STOP RESTOCK"
                net_rec = 0.0
                estimated_cost = 0.0
                capital_saved = round((gross_p50 + dynamic_safety) * ing.cost_per_unit, 0)
                salvage_plan = ReverseBOMDomainService._build_overstock_salvage_plan(
                    ing=ing,
                    rel_boms=rel_boms,
                    gross_p50=gross_p50,
                    menus_by_id=menus_by_id,
                    forecast_by_menu=forecast_by_menu,
                    menu_cogs_map=menu_cogs_map,
                )
                prescriptive_action = (
                    salvage_plan.strategy_summary
                    if salvage_plan is not None
                    else (
                        f"Jangan beli {ing.name} dulu (stok di gudang masih cukup untuk "
                        f"{days_of_supply:.1f} hari, daya tahan bahan {ing.shelf_life_days} hari)."
                    )
                )
                reason = (
                    f"Stok di dapur ({ing.current_stock} {ing.unit}) menumpuk dan berisiko turun kualitas. "
                    f"Cukup untuk sekitar {days_of_supply:.1f} hari pemakaian."
                )
            elif net_rec <= 0 or risk_class == "OVERSTOCK_HOLD":
                action_status = "HOLD"
                net_rec = 0.0
                estimated_cost = 0.0
                capital_saved = round((gross_p50 + dynamic_safety) * ing.cost_per_unit, 0)
                salvage_plan = ReverseBOMDomainService._build_overstock_salvage_plan(
                    ing=ing,
                    rel_boms=rel_boms,
                    gross_p50=gross_p50,
                    menus_by_id=menus_by_id,
                    forecast_by_menu=forecast_by_menu,
                    menu_cogs_map=menu_cogs_map,
                )
                prescriptive_action = (
                    salvage_plan.strategy_summary
                    if salvage_plan is not None
                    else f"Tahan belanja besok; pakai sisa stok gudang ({ing.current_stock} {ing.unit})."
                )
                reason = (
                    f"Sisa stok ({ing.current_stock} {ing.unit}) masih mencukupi untuk {days_of_supply:.1f} hari, "
                    f"lebih banyak dari kebutuhan harian ({gross_p50} {ing.unit})."
                )
            else:
                action_status = "BELI"
                estimated_cost = round(net_rec * ing.cost_per_unit, 0)
                capital_saved = 0.0
                prescriptive_action = (
                    f"Belanja {net_rec} {ing.unit} untuk kebutuhan besok (perkiraan Rp {estimated_cost:,.0f})."
                )
                reason = (
                    f"Stok tersisa ({ing.current_stock} {ing.unit}) kurang untuk menutup kebutuhan besok "
                    f"({gross_p50} {ing.unit}) ditambah cadangan aman ({dynamic_safety} {ing.unit})."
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
                    gross_horizon_need=gross_horizon,
                    net_recommendation_horizon=net_rec_horizon,
                    estimated_cost_horizon=estimated_cost_horizon,
                    horizon_days=horizon_days,
                    days_of_supply=days_of_supply,
                    risk_class=risk_class,
                    risk_label=risk_label,
                    risk_confidence=risk_confidence,
                    risk_probabilities=risk_probs,
                    action_status=action_status,
                    estimated_cost=estimated_cost,
                    capital_saved=capital_saved,
                    prescriptive_action=prescriptive_action,
                    reason=reason,
                    salvage_plan=salvage_plan,
                )
            )

        return plans

    @staticmethod
    def build_opname_suggestions(
        ingredients: List[IngredientEntity],
        boms: List[RecipeBOMEntity],
        latest_menu_sales: Dict[str, float],
    ) -> List[OpnameSuggestionEntity]:
        boms_by_ing: Dict[str, List[RecipeBOMEntity]] = {}
        for bom in boms:
            boms_by_ing.setdefault(bom.ingredient_id, []).append(bom)

        suggestions: List[OpnameSuggestionEntity] = []
        for ing in ingredients:
            theoretical_usage = 0.0
            for bom in boms_by_ing.get(ing.id, []):
                theoretical_usage += latest_menu_sales.get(bom.menu_id, 0.0) * bom.quantity_per_portion
            theoretical_usage = round(theoretical_usage, 2)

            prev_stock = round(ing.current_stock, 2)
            inferred_restock = round(theoretical_usage, 2) if prev_stock < theoretical_usage else 0.0
            pos_est = round(max(0.0, prev_stock + inferred_restock - theoretical_usage), 2)

            if ing.shelf_life_days <= 5:
                tier = "FAST_PERISHABLE"
                priority = "WAJIB_HARIAN"
                mode_default = "MANUAL_WEIGHING"
            elif ing.shelf_life_days <= 21:
                tier = "SEMI_PERISHABLE"
                priority = "WAJIB_HARIAN"
                mode_default = "MANUAL_WEIGHING"
            else:
                tier = "DRY_STABLE"
                priority = "AUTO_POS_MINGGUAN"
                mode_default = "AUTO_POS"

            suggestions.append(
                OpnameSuggestionEntity(
                    ingredient_id=ing.id,
                    ingredient_name=ing.name,
                    unit=ing.unit,
                    category=ing.category,
                    shelf_life_days=ing.shelf_life_days,
                    perishability_tier=tier,
                    weighing_priority=priority,
                    previous_recorded_stock=prev_stock,
                    latest_pos_theoretical_usage=theoretical_usage,
                    inferred_restock=inferred_restock,
                    pos_estimated_remaining=pos_est,
                    entry_mode_default=mode_default,
                )
            )

        return suggestions

    @staticmethod
    def audit_stock_opname(
        audit_date: str,
        ingredients: List[IngredientEntity],
        boms: List[RecipeBOMEntity],
        latest_menu_sales: Dict[str, float],
        submitted_stocks: Dict[str, float],
        recorded_by: str,
        entry_modes: Optional[Dict[str, str]] = None,
    ) -> List[OpnameAuditEntity]:
        boms_by_ing: Dict[str, List[RecipeBOMEntity]] = {}
        for bom in boms:
            boms_by_ing.setdefault(bom.ingredient_id, []).append(bom)

        audits: List[OpnameAuditEntity] = []
        for ing in ingredients:
            if ing.id not in submitted_stocks:
                continue

            opening_stock = round(ing.current_stock, 2)
            actual_remaining = round(max(0.0, float(submitted_stocks[ing.id])), 2)

            theoretical_usage = 0.0
            for bom in boms_by_ing.get(ing.id, []):
                portions = latest_menu_sales.get(bom.menu_id, 0.0)
                theoretical_usage += portions * bom.quantity_per_portion
            theoretical_usage = round(theoretical_usage, 2)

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
            mode = (entry_modes or {}).get(
                ing.id, "MANUAL_WEIGHING" if ing.shelf_life_days <= 21 else "AUTO_POS"
            )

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
                    entry_mode=mode,
                )
            )

        return audits

    @staticmethod
    def compute_business_trends(
        sales_df: pd.DataFrame,
        opnames_history: List[OpnameAuditEntity],
        menus: List[MenuEntity],
        ingredients: List[IngredientEntity],
        boms: List[RecipeBOMEntity],
        forecasts: List[MenuForecastEntity],
        plans: List[ProcurementRecommendationEntity],
        horizon_days: int = 7,
    ) -> Dict[str, Any]:
        """
        Compute multi-horizon trends (3d, 7d, 30d) for:
        1) Tren Menu (Menu Paling Laris vs Kurang Laku / Tidak Perlu Dibuat Dulu)
        2) Tren Pemakaian Stok & Uang Tertahan (Daily Series)
        3) Tren Bahan yang Tidak Perlu Beli
        4) Tren Kebocoran Uang Dapur
        """
        ing_map = {i.id: i for i in ingredients}
        fc_map = {f.menu_id: f for f in forecasts}

        # 1. Menu Trends
        menu_trends: List[Dict[str, Any]] = []
        if not sales_df.empty:
            unique_dates = sorted(sales_df["date"].unique())
            recent_dates = set(unique_dates[-horizon_days:])
            prev_slice = unique_dates[-(horizon_days * 2) : -horizon_days]
            prev_dates = set(prev_slice) if prev_slice else recent_dates

            recent_df = sales_df[sales_df["date"].isin(recent_dates)]
            prev_df = sales_df[sales_df["date"].isin(prev_dates)]

            recent_sums = recent_df.groupby("menu_id")["portions_sold"].sum().to_dict()
            prev_sums = prev_df.groupby("menu_id")["portions_sold"].sum().to_dict()

            raw_items = []
            for m in menus:
                sold_period = int(recent_sums.get(m.id, 0))
                prev_period = int(prev_sums.get(m.id, sold_period))
                growth_pct = round(((sold_period - prev_period) / max(prev_period, 1)) * 100.0, 1)
                avg_daily = round(sold_period / max(len(recent_dates), 1), 1)
                fc = fc_map.get(m.id)
                proj_period = int(
                    round(fc.predicted_portions_horizon if fc and fc.predicted_portions_horizon > 0 else avg_daily * horizon_days)
                )
                raw_items.append(
                    {
                        "menu_id": m.id,
                        "menu_name": m.name,
                        "category": m.category,
                        "price": m.price,
                        "sold_period": sold_period,
                        "avg_daily": avg_daily,
                        "growth_pct": growth_pct,
                        "revenue_period_rp": round(sold_period * m.price, 0),
                        "projected_period": proj_period,
                    }
                )

            raw_items.sort(key=lambda x: x["sold_period"], reverse=True)
            total_menus = len(raw_items)
            for idx, item in enumerate(raw_items):
                if idx < max(1, total_menus // 3) or (idx < 2 and item["sold_period"] >= 0):
                    tier = "TOP_SELLER"
                    status_label = "Menu Paling Laris"
                    advice = "Menu andalan toko — pastikan bahan utamanya selalu tersedia sebelum jam ramai."
                elif idx >= max(1, total_menus - max(1, total_menus // 3)) or item["growth_pct"] < -5.0:
                    tier = "LOW_DEMAND"
                    status_label = "Kurang Laku · Buat Saat Dipesan"
                    advice = "Peminat paling rendah di periode ini — jangan stok bahan berlebih, buat sesuai pesanan saja."
                else:
                    tier = "STEADY"
                    status_label = "Penjualan Stabil"
                    advice = "Perputaran stabil — ikuti jumlah belanja normal sesuai perkiraan harian."

                menu_trends.append({**item, "tier": tier, "status_label": status_label, "advice": advice})

        # 2. Daily Series (Stock usage value, Overstock count, Money leakage)
        opnames_by_date: Dict[str, List[OpnameAuditEntity]] = {}
        for op in opnames_history:
            opnames_by_date.setdefault(op.date, []).append(op)

        boms_by_menu: Dict[str, List[RecipeBOMEntity]] = {}
        for b in boms:
            boms_by_menu.setdefault(b.menu_id, []).append(b)

        daily_series: List[Dict[str, Any]] = []
        if not sales_df.empty:
            recent_dates_sorted = sorted(sales_df["date"].unique())[-horizon_days:]
            day_names = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]

            for dt_str in recent_dates_sorted:
                day_sales = sales_df[sales_df["date"] == dt_str]
                portions_total = int(day_sales["portions_sold"].sum())

                # Value of ingredients consumed on that day
                used_rp = 0.0
                for _, row in day_sales.iterrows():
                    for bom in boms_by_menu.get(str(row["menu_id"]), []):
                        ing = ing_map.get(bom.ingredient_id)
                        if ing:
                            used_rp += float(row["portions_sold"]) * bom.quantity_per_portion * ing.cost_per_unit

                day_ops = opnames_by_date.get(dt_str, [])
                leakage_rp = sum(o.shrinkage_loss_rp for o in day_ops)
                overstock_cnt = 0
                overstock_val = 0.0
                for o in day_ops:
                    ing = ing_map.get(o.ingredient_id)
                    rate = max(o.theoretical_usage, 0.05)
                    if ing and (o.actual_remaining / rate) >= 2.5:
                        overstock_cnt += 1
                        overstock_val += max(0.0, o.actual_remaining - (rate * 2.0)) * ing.cost_per_unit

                dt_obj = date.fromisoformat(str(dt_str))
                daily_series.append(
                    {
                        "date": str(dt_str),
                        "label": f"{day_names[dt_obj.weekday()]} {dt_obj.strftime('%d/%m')}",
                        "portions_sold": portions_total,
                        "stock_used_rp": round(used_rp, 0),
                        "overstock_count": overstock_cnt,
                        "overstock_value_rp": round(overstock_val, 0),
                        "leakage_loss_rp": round(leakage_rp, 0),
                    }
                )

        # 3. Unnecessary Stock (Bahan Tak Perlu Beli) Trends
        overstock_days_map: Dict[str, int] = {}
        for op in opnames_history:
            rate = max(op.theoretical_usage, 0.05)
            if (op.actual_remaining / rate) >= 2.5:
                overstock_days_map[op.ingredient_id] = overstock_days_map.get(op.ingredient_id, 0) + 1

        unnecessary_stock_list: List[Dict[str, Any]] = []
        for p in plans:
            if p.action_status != "BELI" or overstock_days_map.get(p.ingredient_id, 0) >= 2:
                excess = p.salvage_plan.excess_qty if p.salvage_plan else max(0.0, round(p.current_stock - p.gross_forecast_need * 2, 2))
                tied_rp = round(excess * p.cost_per_unit, 0)
                unnecessary_stock_list.append(
                    {
                        "ingredient_id": p.ingredient_id,
                        "ingredient_name": p.ingredient_name,
                        "unit": p.unit,
                        "current_stock": p.current_stock,
                        "days_of_supply": p.days_of_supply,
                        "overstock_days_in_period": overstock_days_map.get(p.ingredient_id, 0),
                        "tied_up_capital_rp": tied_rp,
                        "status_text": "Jangan Beli Dulu (Rawan Basi)" if p.action_status == "STOP RESTOCK" else "Tahan Belanja (Stok Aman)",
                        "advice": p.prescriptive_action,
                    }
                )
        unnecessary_stock_list.sort(key=lambda x: x["tied_up_capital_rp"], reverse=True)

        # 4. Money Leakage (Kebocoran Uang) Trends
        culprit_map: Dict[str, Dict[str, Any]] = {}
        total_leakage_rp = 0.0
        anomaly_events = 0
        for op in opnames_history:
            if op.audit_status == "ANOMALY_LEAKAGE":
                anomaly_events += 1
            if op.shrinkage_loss_rp > 0:
                total_leakage_rp += op.shrinkage_loss_rp
                entry = culprit_map.setdefault(
                    op.ingredient_id,
                    {
                        "ingredient_id": op.ingredient_id,
                        "ingredient_name": op.ingredient_name,
                        "unit": op.unit,
                        "total_lost_qty": 0.0,
                        "total_lost_rp": 0.0,
                        "incident_days": 0,
                    },
                )
                entry["total_lost_qty"] = round(entry["total_lost_qty"] + max(0.0, -op.variance_qty), 2)
                entry["total_lost_rp"] = round(entry["total_lost_rp"] + op.shrinkage_loss_rp, 0)
                entry["incident_days"] += 1

        top_culprits = sorted(culprit_map.values(), key=lambda x: x["total_lost_rp"], reverse=True)[:5]
        for c in top_culprits:
            c["advice"] = (
                f"Selisih berulang {c['incident_days']} kali — cek takaran saji staf dapur "
                f"dan pastikan tempat penyimpanan rapat agar tidak terbuang."
            )

        return {
            "horizon_days": horizon_days,
            "menu_trends": menu_trends,
            "daily_series": daily_series,
            "unnecessary_stock_trends": unnecessary_stock_list,
            "money_leakage_trends": {
                "total_leakage_rp": round(total_leakage_rp, 0),
                "avg_daily_leakage_rp": round(total_leakage_rp / max(horizon_days, 1), 0),
                "anomaly_events_count": anomaly_events,
                "top_culprits": top_culprits,
            },
        }

    @staticmethod
    def compute_executive_kpis(
        plans: List[ProcurementRecommendationEntity],
        forecasts: List[MenuForecastEntity],
        menus: List[MenuEntity],
        latest_audits: List[OpnameAuditEntity],
        horizon_days: int = 7,
    ) -> Dict[str, Any]:
        total_capital_saved = sum(p.capital_saved for p in plans)
        total_procurement_cost = sum(p.estimated_cost for p in plans if p.action_status == "BELI")
        total_procurement_cost_horizon = sum(p.estimated_cost_horizon for p in plans)
        total_predicted_portions = int(round(sum(f.predicted_portions for f in forecasts)))
        total_predicted_portions_horizon = int(
            round(sum((f.predicted_portions_horizon or f.predicted_portions * horizon_days) for f in forecasts))
        )

        stop_restock_count = sum(1 for p in plans if p.action_status == "STOP RESTOCK")
        hold_count = sum(1 for p in plans if p.action_status == "HOLD")
        beli_count = sum(1 for p in plans if p.action_status == "BELI")
        spoilage_danger_count = sum(1 for p in plans if p.risk_class == "SPOILAGE_DANGER")
        critical_stockout_count = sum(1 for p in plans if p.risk_class == "CRITICAL_STOCKOUT")

        price_map = {m.id: m.price for m in menus}
        projected_revenue_rp = round(
            sum(f.predicted_portions * price_map.get(f.menu_id, 0.0) for f in forecasts), 0
        )
        projected_revenue_horizon_rp = round(
            sum(
                (f.predicted_portions_horizon or f.predicted_portions * horizon_days)
                * price_map.get(f.menu_id, 0.0)
                for f in forecasts
            ),
            0,
        )

        anomaly_count = sum(1 for a in latest_audits if a.audit_status == "ANOMALY_LEAKAGE")
        shrinkage_total_rp = sum(a.shrinkage_loss_rp for a in latest_audits)

        controlled_ratio = stop_restock_count + hold_count + beli_count
        spoilage_penalty = spoilage_danger_count * 4.5
        waste_prevention_index = round(
            max(60.0, min(98.5, 95.0 - spoilage_penalty + (stop_restock_count + hold_count) * 1.2)),
            1,
        )

        return {
            "horizon_days": horizon_days,
            "total_capital_saved_rp": round(total_capital_saved, 0),
            "total_estimated_procurement_cost_rp": round(total_procurement_cost, 0),
            "total_estimated_procurement_cost_horizon_rp": round(total_procurement_cost_horizon, 0),
            "projected_revenue_rp": projected_revenue_rp,
            "projected_revenue_horizon_rp": projected_revenue_horizon_rp,
            "total_predicted_portions": total_predicted_portions,
            "total_predicted_portions_horizon": total_predicted_portions_horizon,
            "stop_restock_count": stop_restock_count,
            "hold_count": hold_count,
            "need_restock_count": beli_count,
            "spoilage_danger_count": spoilage_danger_count,
            "critical_stockout_count": critical_stockout_count,
            "waste_prevention_index_pct": waste_prevention_index if controlled_ratio > 0 else 90.0,
            "audit_anomaly_count": anomaly_count,
            "audit_shrinkage_loss_rp": round(shrinkage_total_rp, 0),
        }
