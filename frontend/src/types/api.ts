export type RiskClass =
  | 'CRITICAL_STOCKOUT'
  | 'HEALTHY_RESTOCK'
  | 'OVERSTOCK_HOLD'
  | 'SPOILAGE_DANGER';

export type ActionStatus = 'BELI' | 'HOLD' | 'STOP RESTOCK';

export interface HealthResponse {
  status: string;
  app: string;
  version: string;
  database_backend: string;
  database_note: string;
  ml_models_loaded: boolean;
  active_profile: string;
}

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
}

export interface ExecutiveKPIsDTO {
  total_capital_saved_rp: number;
  total_estimated_procurement_cost_rp: number;
  projected_revenue_rp: number;
  total_predicted_portions: number;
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
  days_of_supply: number;
  risk_class: RiskClass;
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

export interface DashboardResponse {
  store: StoreDTO;
  simulation: SimulationDTO;
  kpis: ExecutiveKPIsDTO;
  menu_forecasts: MenuForecastDTO[];
  trend_7d: TrendPointDTO[];
  procurement_plans: ProcurementPlanDTO[];
  opname_suggestions: OpnameSuggestionDTO[];
  ingredients: IngredientDTO[];
  menus: MenuDTO[];
  boms: RecipeBOMDTO[];
  recent_audits: OpnameAuditDTO[];
}

export interface RegressionModelMetric {
  model_name: string;
  mae: number;
  rmse: number;
  mape_pct: number;
  wape_pct: number;
  r2: number;
}

export interface ClassificationModelMetric {
  model_name: string;
  accuracy: number;
  macro_f1: number;
  weighted_f1: number;
  macro_precision: number;
  macro_recall: number;
}

export interface MLEvaluationResponse {
  generated_at: string;
  profile_id: string;
  store_name: string;
  dataset_stats: {
    days: number;
    sales_records: number;
    inventory_records: number;
    menus_count: number;
    ingredients_count: number;
  };
  demand_forecasting: {
    task: string;
    train_rows: number;
    test_rows: number;
    cutoff_date: string;
    cv_5fold: {
      xgb_mean_mae: number;
      xgb_std_mae: number;
      xgb_mean_rmse: number;
      ridge_mean_mae: number;
    };
    models: RegressionModelMetric[];
    feature_importance: { feature: string; importance: number }[];
    menu_error_std: Record<string, number>;
    holdout_daily_comparison: {
      date: string;
      actual: number;
      predicted: number;
      predicted_p90: number;
    }[];
  };
  risk_classification: {
    task: string;
    train_rows: number;
    test_rows: number;
    cutoff_date: string;
    class_distribution: Record<string, number>;
    models: ClassificationModelMetric[];
    labels: string[];
    confusion_matrix: number[][];
    per_class_report: Record<
      string,
      { precision: number; recall: number; f1_score: number; support: number }
    >;
    feature_importance: { feature: string; importance: number }[];
  };
}

export interface SandboxProfileDTO {
  profile_id: string;
  store_name: string;
  location: string;
  menus_count: string;
  ingredients_count: string;
}
