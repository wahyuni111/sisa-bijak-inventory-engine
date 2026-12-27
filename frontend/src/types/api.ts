export type RiskClass =
  | 'CRITICAL_STOCKOUT'
  | 'HEALTHY_RESTOCK'
  | 'OVERSTOCK_HOLD'
  | 'SPOILAGE_DANGER';

export type ActionStatus = 'BELI' | 'HOLD' | 'STOP RESTOCK';

export type HorizonDays = 3 | 7 | 30;

export interface StoreDTO {
  id: string;
  profile_id: string;
  name: string;
  location: string;
}

export interface SimulationDTO {
  target_date: string;
  rainfall_mm: number;
  temperature_c: number;
  is_holiday: boolean;
  promo_active: boolean;
  horizon_days: number;
}

export interface ExecutiveKPIsDTO {
  horizon_days: number;
  total_capital_saved_rp: number;
  total_estimated_procurement_cost_rp: number;
  total_estimated_procurement_cost_horizon_rp: number;
  projected_revenue_rp: number;
  projected_revenue_horizon_rp: number;
  total_predicted_portions: number;
  total_predicted_portions_horizon: number;
  stop_restock_count: number;
  hold_count: number;
  need_restock_count: number;
  spoilage_danger_count: number;
  critical_stockout_count: number;
  waste_prevention_index_pct: number;
  audit_anomaly_count: number;
  audit_shrinkage_loss_rp: number;
}

export interface MenuForecastDTO {
  menu_id: string;
  menu_name: string;
  category: string;
  predicted_portions: number;
  predicted_p90: number;
  residual_std: number;
  predicted_portions_horizon: number;
  predicted_p90_horizon: number;
}

export interface TrendPointDTO {
  day_name: string;
  date: string;
  total_portions: number;
  p90_upper: number;
  is_forecast: boolean;
}

export interface OverstockSalvagePlanDTO {
  excess_qty: number;
  potential_spoilage_loss_rp: number;
  target_menu_id: string;
  target_menu_name: string;
  bom_qty_per_portion: number;
  extra_portions_needed: number;
  clearance_window_days: number;
  extra_portions_per_day: number;
  daily_lift_pct_needed: number;
  menu_price: number;
  estimated_menu_cogs: number;
  recommended_discount_pct: number;
  promo_price: number;
  expected_waste_reduction_pct: number;
  net_financial_benefit_rp: number;
  strategy_summary: string;
}

export interface ProcurementPlanDTO {
  ingredient_id: string;
  ingredient_name: string;
  unit: string;
  cost_per_unit: number;
  shelf_life_days: number;
  current_stock: number;
  gross_forecast_need: number;
  gross_p90_need: number;
  dynamic_safety_stock: number;
  net_recommendation: number;
  gross_horizon_need: number;
  net_recommendation_horizon: number;
  estimated_cost_horizon: number;
  horizon_days: number;
  days_of_supply: number;
  risk_class: RiskClass;
  risk_label: string;
  risk_confidence: number;
  risk_probabilities: Record<string, number>;
  action_status: ActionStatus;
  estimated_cost: number;
  capital_saved: number;
  prescriptive_action: string;
  reason: string;
  salvage_plan?: OverstockSalvagePlanDTO | null;
}

export interface OpnameSuggestionDTO {
  ingredient_id: string;
  ingredient_name: string;
  unit: string;
  category: string;
  shelf_life_days: number;
  perishability_tier: 'FAST_PERISHABLE' | 'SEMI_PERISHABLE' | 'DRY_STABLE';
  weighing_priority: 'WAJIB_HARIAN' | 'AUTO_POS_MINGGUAN';
  previous_recorded_stock: number;
  latest_pos_theoretical_usage: number;
  inferred_restock: number;
  pos_estimated_remaining: number;
  entry_mode_default: 'MANUAL_WEIGHING' | 'AUTO_POS';
}

export interface IngredientDTO {
  id: string;
  store_id: string;
  name: string;
  unit: string;
  cost_per_unit: number;
  safety_stock: number;
  current_stock: number;
  shelf_life_days: number;
  lead_time_days: number;
  category: string;
}

export interface MenuDTO {
  id: string;
  store_id: string;
  name: string;
  category: string;
  price: number;
  base_demand: number;
  is_active: boolean;
}

export interface RecipeBOMDTO {
  id: number;
  store_id: string;
  menu_id: string;
  ingredient_id: string;
  quantity_per_portion: number;
}

export interface OpnameAuditDTO {
  date: string;
  ingredient_id: string;
  ingredient_name: string;
  unit: string;
  opening_stock: number;
  restock_qty: number;
  theoretical_usage: number;
  expected_closing: number;
  actual_remaining: number;
  variance_qty: number;
  variance_pct: number;
  shrinkage_loss_rp: number;
  audit_status: 'NORMAL' | 'WARNING_DRIFT' | 'ANOMALY_LEAKAGE';
  recorded_by: string;
  entry_mode?: string;
  recorded_at?: string;
}

export interface MenuTrendDTO {
  menu_id: string;
  menu_name: string;
  category: string;
  price: number;
  sold_period: number;
  avg_daily: number;
  growth_pct: number;
  revenue_period_rp: number;
  projected_period: number;
  tier: 'TOP_SELLER' | 'STEADY' | 'LOW_DEMAND';
  status_label: string;
  advice: string;
}

export interface DailyTrendSeriesDTO {
  date: string;
  label: string;
  portions_sold: number;
  stock_used_rp: number;
  overstock_count: number;
  overstock_value_rp: number;
  leakage_loss_rp: number;
}

export interface UnnecessaryStockTrendDTO {
  ingredient_id: string;
  ingredient_name: string;
  unit: string;
  current_stock: number;
  days_of_supply: number;
  overstock_days_in_period: number;
  tied_up_capital_rp: number;
  status_text: string;
  advice: string;
}

export interface MoneyLeakageCulpritDTO {
  ingredient_id: string;
  ingredient_name: string;
  unit: string;
  total_lost_qty: number;
  total_lost_rp: number;
  incident_days: number;
  advice: string;
}

export interface TrendsDTO {
  horizon_days: number;
  menu_trends: MenuTrendDTO[];
  daily_series: DailyTrendSeriesDTO[];
  unnecessary_stock_trends: UnnecessaryStockTrendDTO[];
  money_leakage_trends: {
    total_leakage_rp: number;
    avg_daily_leakage_rp: number;
    anomaly_events_count: number;
    top_culprits: MoneyLeakageCulpritDTO[];
  };
}

export interface DashboardResponse {
  store: StoreDTO;
  simulation: SimulationDTO;
  kpis: ExecutiveKPIsDTO;
  menu_forecasts: MenuForecastDTO[];
  trend_7d: TrendPointDTO[];
  trends: TrendsDTO;
  procurement_plans: ProcurementPlanDTO[];
  opname_suggestions: OpnameSuggestionDTO[];
  ingredients: IngredientDTO[];
  menus: MenuDTO[];
  boms: RecipeBOMDTO[];
  recent_audits: OpnameAuditDTO[];
}

export interface StoreProfileDTO {
  profile_id: string;
  store_name: string;
  location: string;
  menus_count: string;
  ingredients_count: string;
}

export interface IngredientPayload {
  name: string;
  unit: string;
  cost_per_unit: number;
  safety_stock: number;
  current_stock: number;
  shelf_life_days: number;
  category: string;
}

export interface SalesSimulationPayload {
  sales: Record<string, number>;
  sale_date?: string;
  rainfall_mm?: number;
  temperature_c?: number;
  is_holiday?: boolean;
  promo_active?: boolean;
  deduct_stock?: boolean;
  horizon_days?: number;
}

export interface SoldMenuBreakdownDTO {
  menu_id: string;
  menu_name: string;
  category: string;
  previous_portions: number;
  portions_sold: number;
  delta_portions: number;
  unit_price: number;
  revenue_rp: number;
}

export interface IngredientDeductionDTO {
  ingredient_id: string;
  ingredient_name: string;
  unit: string;
  stock_before: number;
  used_qty: number;
  delta_used_qty: number;
  stock_after: number;
  shortfall_qty: number;
  used_cost_rp: number;
  safety_stock: number;
  is_low_after: boolean;
}

export interface SalesSimulationSummaryDTO {
  sale_date: string;
  previous_total_portions: number;
  total_portions: number;
  delta_portions: number;
  previous_revenue_rp: number;
  total_revenue_rp: number;
  total_cogs_rp: number;
  estimated_gross_profit_rp: number;
  stock_deducted: boolean;
  sold_menus: SoldMenuBreakdownDTO[];
  ingredient_deductions: IngredientDeductionDTO[];
}

export interface DailySalesHistoryItemDTO {
  date: string;
  day_name: string;
  is_today: boolean;
  has_record: boolean;
  total_portions: number;
  total_revenue_rp: number;
  rainfall_mm: number;
  temperature_c: number;
  is_holiday: boolean;
  promo_active: boolean;
  menu_sales: Record<string, number>;
}

export interface EditableSalesHistoryResponse {
  today: string;
  tomorrow: string;
  min_editable_date: string;
  max_editable_date: string;
  max_window_days: number;
  history: DailySalesHistoryItemDTO[];
}

export interface SalesSimulationResponse {
  summary: SalesSimulationSummaryDTO;
  history: EditableSalesHistoryResponse;
  dashboard: DashboardResponse;
}
