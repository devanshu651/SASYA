/** The v1 JSON shapes agreed in the SASYA development plan, pages 3–4. */
export interface Reading {
  device_id: 'ESP-01';
  lot_id: 'LOT-001';
  event_id: string;
  captured_at: string;
  temperature_c: number;
  humidity_pct: number;
  fan_on: boolean;
  source: 'device' | 'simulated';
}

export type WarehouseStatus = 'NORMAL' | 'INSPECT' | 'STALE' | 'NO_DATA';

export type LatestReadingResponse =
  | { reading: Reading; status: Exclude<WarehouseStatus, 'NO_DATA'> }
  | { reading: null; status: 'NO_DATA' };

// Device ingestion contracts are documented for integration. The browser only reads telemetry.
export type IngestReadingRequest = Reading;
export interface IngestReadingResponse {
  accepted: true;
  duplicate: boolean;
}
export interface HealthResponse {
  ok: true;
}
export interface ApiErrorResponse {
  detail: string;
}

export interface CompareRequest {
  lot_id: 'LOT-001';
  current_kg: number;
  expected_kg: number;
  today_inr_per_kg: number;
  future_inr_per_kg: number;
  extra_cost_inr: number;
}
export interface CompareResponse {
  sell_now_inr: number;
  hold_net_inr: number;
  difference_inr: number;
  decision: 'SELL' | 'HOLD' | 'TIE';
  min_whole_kg_to_beat: number | null;
}

export interface WarehouseApi {
  health(): Promise<HealthResponse>;
  latest(): Promise<LatestReadingResponse>;
  compare(input: CompareRequest): Promise<CompareResponse>;
}
