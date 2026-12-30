import { Suspense, lazy, useState } from 'react';
import { Route, Routes, Link } from 'react-router';
import { routes } from '@/constants/routes';
import LandingPage from '@/features/landing/LandingPage';
import { AccountPage } from '@/features/auth/AccountPage';
import { SetupPreview } from '@/features/onboarding/SetupPreview';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { dashboardContext, type DashboardSetup } from '@/app/dashboardContext';

const Guide = import.meta.env.DEV
  ? lazy(() => import('@/features/design-system/DesignGuide'))
  : null;
const Verification = import.meta.env.DEV
  ? lazy(() =>
      import('@/features/warehouse/VerificationScreen').then((m) => ({
        default: m.VerificationScreen,
      })),
    )
  : null;

export default function App() {
  const [setup, setSetup] = useState<DashboardSetup | null>(null);
  return (
    <Suspense
      fallback={
        <main className="page-container" role="status">
          Loading…
        </main>
      }
    >
      <dashboardContext.Provider value={{ setup, setSetup }}>
        <Routes>
          <Route path={routes.public.home} element={<LandingPage />} />
          <Route path="/onboarding/*" element={<SetupPreview />} />
          <Route path={routes.app.dashboard} element={<Dashboard />} />
          <Route
            path={routes.public.login}
            element={<AccountPage key="login" mode="login" />}
          />
          <Route
            path={routes.public.signup}
            element={<AccountPage key="signup" mode="signup" />}
          />
          {Guide && <Route path="/dev/design-system" element={<Guide />} />}
          {Verification && (
            <Route path="/dev/verification" element={<Verification />} />
          )}
          <Route
            path="*"
            element={
              <main className="page-container">
                <h1>Page not found</h1>
                <Link to="/">Return to SASYA</Link>
              </main>
            }
          />
        </Routes>
      </dashboardContext.Provider>
    </Suspense>
  );
}
