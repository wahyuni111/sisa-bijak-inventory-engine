import {
  DashboardResponse,
  HealthResponse,
  MLEvaluationResponse,
  OpnameAuditDTO,
  SandboxProfileDTO,
  SimulationDTO,
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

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
  public static getHealth(): Promise<HealthResponse> {
    return requestJson<HealthResponse>('/api/health');
  }

  public static getDashboard(): Promise<DashboardResponse> {
    return requestJson<DashboardResponse>('/api/dashboard');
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

  public static updateBOM(bomId: number, quantityPerPortion: number): Promise<DashboardResponse> {
    return requestJson<DashboardResponse>(`/api/bom/${bomId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity_per_portion: quantityPerPortion }),
    });
  }

  public static getMLMetrics(): Promise<MLEvaluationResponse> {
    return requestJson<MLEvaluationResponse>('/api/ml-lab/metrics');
  }

  public static getSandboxProfiles(): Promise<{ profiles: SandboxProfileDTO[] }> {
    return requestJson<{ profiles: SandboxProfileDTO[] }>('/api/sandbox/profiles');
  }

  public static switchSandboxProfile(
    profileId: string,
    nDays: number = 365
  ): Promise<{ metrics: MLEvaluationResponse; dashboard: DashboardResponse }> {
    return requestJson('/api/sandbox/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile_id: profileId, n_days: nDays }),
    });
  }

  public static uploadSalesCSV(
    file: File
  ): Promise<{ rows_ingested: number; metrics: MLEvaluationResponse }> {
    const formData = new FormData();
    formData.append('file', file);
    return requestJson('/api/sandbox/upload-sales', {
      method: 'POST',
      body: formData,
    });
  }
}
