import { AxiosError, AxiosHeaders } from 'axios';
import { comparisonFixtures, latestFixture } from './fixtures';
import type { CompareRequest, WarehouseApi } from '@/types/api';

export const mockApi: WarehouseApi = {
  async health() {
    return { ok: true };
  },
  async latest() {
    return structuredClone(latestFixture);
  },
  async compare(input) {
    const fixture = comparisonFixtures.find(({ input: example }) =>
      (Object.keys(example) as (keyof CompareRequest)[]).every(
        (key) => example[key] === input[key],
      ),
    );
    if (fixture) return { ...fixture.result };

    const detail =
      input.expected_kg > input.current_kg
        ? 'Expected weight exceeds current weight.'
        : 'No Phase 1 mock fixture matches this comparison.';
    const config = { headers: new AxiosHeaders() };
    throw new AxiosError(
      detail,
      AxiosError.ERR_BAD_REQUEST,
      config,
      undefined,
      {
        status: 422,
        statusText: 'Unprocessable Entity',
        data: { detail },
        config,
        headers: {},
      },
    );
  },
};
