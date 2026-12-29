import axios from 'axios';
import type {
  CompareResponse,
  HealthResponse,
  LatestReadingResponse,
  WarehouseApi,
} from '@/types/api';

export function createHttpApi(baseURL: string): WarehouseApi {
  const http = axios.create({ baseURL, timeout: 8000 });
  return {
    async health() {
      return (await http.get<HealthResponse>('/health')).data;
    },
    async latest() {
      return (await http.get<LatestReadingResponse>('/lots/LOT-001/latest'))
        .data;
    },
    async compare(input) {
      return (await http.post<CompareResponse>('/compare', input)).data;
    },
  };
}
