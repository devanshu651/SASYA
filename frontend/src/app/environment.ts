interface PublicEnvironment {
  VITE_USE_MOCK?: string;
  VITE_API_BASE_URL?: string;
}

export function readEnvironment(env: PublicEnvironment) {
  const mode = env.VITE_USE_MOCK;
  if (mode !== undefined && mode !== 'true' && mode !== 'false') {
    throw new Error('VITE_USE_MOCK must be true or false.');
  }
  return {
    useMock: mode === 'true',
    baseURL: env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api/v1',
  };
}
