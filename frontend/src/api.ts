import { readEnvironment } from '@/app/environment';
import { mockApi } from '@/mocks/adapter';
import { createHttpApi } from '@/services/httpApi';
import type { WarehouseApi } from '@/types/api';

export function createApi(
  config: ReturnType<typeof readEnvironment>,
): WarehouseApi {
  return config.useMock ? mockApi : createHttpApi(config.baseURL);
}

const config = readEnvironment(import.meta.env);
export const apiMode = config.useMock ? 'Mock' : 'Live API';
export const api = createApi(config);
