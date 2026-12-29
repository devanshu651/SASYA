import { Suspense, lazy } from 'react';
import { Route, Routes, Link } from 'react-router';
import { routes } from '@/constants/routes';
import LandingPage from '@/features/landing/LandingPage';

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
  return (
    <Suspense
      fallback={
        <main className="page-container" role="status">
          Loading…
        </main>
      }
    >
      <Routes>
        <Route path={routes.public.home} element={<LandingPage />} />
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
    </Suspense>
  );
}
