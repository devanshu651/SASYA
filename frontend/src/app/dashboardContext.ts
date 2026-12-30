import { createContext } from 'react';

export interface DashboardSetup {
  warehouse: string;
  location: string;
  crop: string;
  kg: number;
}
export const dashboardContext = createContext<{
  setup: DashboardSetup | null;
  setSetup: (setup: DashboardSetup) => void;
}>({
  setup: null,
  setSetup: () => {
    throw new Error('Missing dashboard context.');
  },
});
