export const routes = {
  public: {
    home: '/',
    about: '/about',
    technology: '/technology',
    login: '/login',
    signup: '/signup',
    forgotPassword: '/forgot-password',
  },
  onboarding: {
    profile: '/onboarding/profile',
    warehouse: '/onboarding/warehouse',
    device: '/onboarding/device',
    inventory: '/onboarding/inventory',
    review: '/onboarding/review',
  },
  app: {
    dashboard: '/app/dashboard',
    warehouse: '/app/warehouse',
    inventory: '/app/inventory',
    market: '/app/market',
    advisor: '/app/advisor',
    inspection: '/app/inspection',
    logistics: '/app/logistics',
    alerts: '/app/alerts',
    devices: '/app/devices',
    settings: '/app/settings',
  },
} as const;
