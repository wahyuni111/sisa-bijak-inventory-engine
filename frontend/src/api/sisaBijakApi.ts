import {
  DashboardResponse,
  EditableSalesHistoryResponse,
  IngredientPayload,
  OpnameAuditDTO,
  SalesSimulationPayload,
  SalesSimulationResponse,
  SimulationDTO,
  StoreProfileDTO,
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, options);
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export class SisaBijakApiClient {
  public static getDashboard(horizonDays: number = 7): Promise<DashboardResponse> {
    return requestJson<DashboardResponse>(`/api/dashboard?horizon_days=${horizonDays}`);
  }

  public static simulateForecast(params: Partial<SimulationDTO>): Promise<DashboardResponse> {
    return requestJson<DashboardResponse>('/api/forecast/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
  }

  public static submitStockOpname(
    stocks: Record<string, number>,
    recordedBy: string,
    entryModes?: Record<string, string>
  ): Promise<{ submitted_audits: OpnameAuditDTO[]; dashboard: DashboardResponse }> {
    return requestJson('/api/opname/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stocks, recorded_by: recordedBy, entry_modes: entryModes }),
    });
  }

  public static getSalesHistory(days: number = 30): Promise<EditableSalesHistoryResponse> {
    return requestJson<EditableSalesHistoryResponse>(`/api/sales/history?days=${days}`);
  }

  public static submitSalesSimulation(
    payload: SalesSimulationPayload
  ): Promise<SalesSimulationResponse> {
    return requestJson<SalesSimulationResponse>('/api/sales/simulate-submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  public static updateBOM(bomId: number, quantityPerPortion: number): Promise<DashboardResponse> {
    return requestJson<DashboardResponse>(`/api/bom/${bomId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity_per_portion: quantityPerPortion }),
    });
  }

  public static addIngredient(payload: IngredientPayload): Promise<DashboardResponse> {
    return requestJson<DashboardResponse>('/api/ingredients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  public static updateIngredient(
    ingredientId: string,
    payload: IngredientPayload
  ): Promise<DashboardResponse> {
    return requestJson<DashboardResponse>(`/api/ingredients/${ingredientId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  public static getStoreProfiles(): Promise<{ profiles: StoreProfileDTO[] }> {
    return requestJson<{ profiles: StoreProfileDTO[] }>('/api/sandbox/profiles');
  }

  public static switchStoreProfile(
    profileId: string,
    nDays: number = 365
  ): Promise<{ dashboard: DashboardResponse }> {
    return requestJson('/api/sandbox/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile_id: profileId, n_days: nDays }),
    });
  }
}
