import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// The rendering suite always uses deterministic fixtures, including on a live-mode workstation.
vi.stubEnv('VITE_USE_MOCK', 'true');
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
