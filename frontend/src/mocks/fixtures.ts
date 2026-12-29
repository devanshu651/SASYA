import type {
  CompareRequest,
  CompareResponse,
  LatestReadingResponse,
} from '@/types/api';

export const latestFixture: LatestReadingResponse = {
  reading: {
    device_id: 'ESP-01',
    lot_id: 'LOT-001',
    event_id: 'boot7-42',
    captured_at: '2026-12-29T08:00:00Z',
    temperature_c: 28.5,
    humidity_pct: 75,
    fan_on: true,
    source: 'simulated',
  },
  status: 'INSPECT',
};

const sample: CompareRequest = {
  lot_id: 'LOT-001',
  current_kg: 1000,
  expected_kg: 900,
  today_inr_per_kg: 20,
  future_inr_per_kg: 22,
  extra_cost_inr: 500,
};

export const comparisonFixtures: ReadonlyArray<{
  input: CompareRequest;
  result: CompareResponse;
}> = [
  {
    input: sample,
    result: {
      sell_now_inr: 20000,
      hold_net_inr: 19300,
      difference_inr: -700,
      decision: 'SELL',
      min_whole_kg_to_beat: 932,
    },
  },
  {
    input: { ...sample, expected_kg: 980 },
    result: {
      sell_now_inr: 20000,
      hold_net_inr: 21060,
      difference_inr: 1060,
      decision: 'HOLD',
      min_whole_kg_to_beat: 932,
    },
  },
  {
    input: {
      ...sample,
      expected_kg: 1000,
      future_inr_per_kg: 20,
      extra_cost_inr: 0,
    },
    result: {
      sell_now_inr: 20000,
      hold_net_inr: 20000,
      difference_inr: 0,
      decision: 'TIE',
      min_whole_kg_to_beat: null,
    },
  },
];
