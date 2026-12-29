import axios from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { createApi } from '@/api';
import { readEnvironment } from '@/app/environment';
import { comparisonFixtures, latestFixture } from '@/mocks/fixtures';
import { mockApi } from '@/mocks/adapter';

describe('shared example adapter', () => {
  it('returns health and the exact latest reading from page 3', async () => {
    expect(await mockApi.health()).toEqual({ ok: true });
    expect(await mockApi.latest()).toEqual({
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
    });
  });

  it.each([
    [900, 22, 500, 19300, -700, 'SELL', 932],
    [980, 22, 500, 21060, 1060, 'HOLD', 932],
    [1000, 20, 0, 20000, 0, 'TIE', null],
  ] as const)(
    'matches the page 4 case for %i expected kg',
    async (
      expected_kg,
      future_inr_per_kg,
      extra_cost_inr,
      net,
      difference,
      decision,
      minimum,
    ) => {
      expect(
        await mockApi.compare({
          lot_id: 'LOT-001',
          current_kg: 1000,
          expected_kg,
          today_inr_per_kg: 20,
          future_inr_per_kg,
          extra_cost_inr,
        }),
      ).toEqual({
        sell_now_inr: 20000,
        hold_net_inr: net,
        difference_inr: difference,
        decision,
        min_whole_kg_to_beat: minimum,
      });
    },
  );

  it('rejects the documented invalid weight and unsupported mock inputs', async () => {
    const [sample] = comparisonFixtures;
    if (!sample) throw new Error('Missing sample fixture');
    for (const expected_kg of [1001, 905]) {
      await expect(
        mockApi.compare({ ...sample.input, expected_kg }),
      ).rejects.toMatchObject({
        response: { status: 422, data: { detail: expect.any(String) } },
      });
    }
  });
});

describe('client selection and v1 transport', () => {
  it('requires explicit mock opt-in', () => {
    expect(readEnvironment({}).useMock).toBe(false);
    expect(readEnvironment({ VITE_USE_MOCK: 'false' }).useMock).toBe(false);
    expect(readEnvironment({ VITE_USE_MOCK: 'true' }).useMock).toBe(true);
    expect(() => readEnvironment({ VITE_USE_MOCK: 'yes' })).toThrow(
      'VITE_USE_MOCK',
    );
  });

  it('uses the configured origin, v1 routes and exact JSON comparison input', async () => {
    const [sample] = comparisonFixtures;
    if (!sample) throw new Error('Missing sample fixture');
    const adapter = vi
      .fn()
      .mockResolvedValueOnce({ data: { ok: true } })
      .mockResolvedValueOnce({ data: latestFixture })
      .mockResolvedValueOnce({ data: sample.result });
    const realCreate = axios.create.bind(axios);
    vi.spyOn(axios, 'create').mockImplementation((config) =>
      realCreate({ ...config, adapter }),
    );
    const baseURL = 'http://warehouse.test/api/v1';
    const client = createApi({ baseURL, useMock: false });
    expect(await client.health()).toEqual({ ok: true });
    expect(await client.latest()).toEqual(latestFixture);
    expect(await client.compare(sample.input)).toEqual(sample.result);
    expect(
      adapter.mock.calls.map(([request]) => [
        request.baseURL,
        request.method,
        request.url,
      ]),
    ).toEqual([
      [baseURL, 'get', '/health'],
      [baseURL, 'get', '/lots/LOT-001/latest'],
      [baseURL, 'post', '/compare'],
    ]);
    expect(JSON.parse(adapter.mock.calls[2]?.[0].data)).toEqual(sample.input);
  });

  it('propagates real transport failures without calling the mock adapter', async () => {
    const failure = new Error('Connection refused');
    const realCreate = axios.create.bind(axios);
    vi.spyOn(axios, 'create').mockImplementation((config) =>
      realCreate({
        ...config,
        adapter: async () => {
          throw failure;
        },
      }),
    );
    const fallback = vi.spyOn(mockApi, 'latest');
    const client = createApi(readEnvironment({}));
    await expect(client.latest()).rejects.toBe(failure);
    expect(fallback).not.toHaveBeenCalled();
  });
});
