import { useContext, useEffect, useRef, useState } from 'react';
import { dashboardContext } from '@/app/dashboardContext';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { SasyaWordmark } from '@/components/brand/Brand';
import { ThemeToggle } from '@/components/ui/Navigation';
import { Button } from '@/components/ui/Buttons';
import { FormField, Input } from '@/components/ui/Forms';
import { routes } from '@/constants/routes';
import '../auth/account.css';
import './setup.css';

const steps = [
  { path: routes.onboarding.warehouse, title: 'Your warehouse' },
  { path: routes.onboarding.device, title: 'Choose a data source' },
  { path: routes.onboarding.inventory, title: 'Your first crop batch' },
  { path: routes.onboarding.review, title: 'Review your setup' },
];
const emptyErrors = {
  warehouse: '',
  location: '',
  device: '',
  crop: '',
  kg: '',
};
export function SetupPreview() {
  const { setSetup } = useContext(dashboardContext);
  const [draft, setDraft] = useState({
    warehouse: '',
    location: '',
    simulated: false,
    crop: '',
    kg: '',
  });
  const [errors, setErrors] = useState(emptyErrors);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const index = steps.findIndex((step) => step.path === pathname);
  const warehouseValid = Boolean(
    draft.warehouse.trim() && draft.location.trim(),
  );
  const batchValid = Boolean(
    draft.crop.trim() &&
    draft.kg.trim() &&
    Number.isFinite(Number(draft.kg)) &&
    Number(draft.kg) > 0,
  );
  useEffect(() => {
    document.title = 'Demo setup · SASYA';
    heading.current?.focus();
  }, [pathname]);
  useEffect(
    () => () => {
      document.title = 'SASYA';
    },
    [],
  );
  function go(path: string) {
    setErrors(emptyErrors);
    navigate(path);
  }
  function change(
    field: 'warehouse' | 'location' | 'crop' | 'kg',
    value: string,
  ) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    const next = { ...emptyErrors };
    if (index === 0) {
      if (!draft.warehouse.trim()) next.warehouse = 'Enter a warehouse name.';
      if (!draft.location.trim()) next.location = 'Enter a location.';
    }
    if (index === 1 && !draft.simulated)
      next.device = 'Choose simulated readings to continue.';
    if (index === 2) {
      if (!draft.crop.trim()) next.crop = 'Enter a crop name.';
      if (
        !draft.kg.trim() ||
        !Number.isFinite(Number(draft.kg)) ||
        Number(draft.kg) <= 0
      )
        next.kg = 'Enter a finite weight greater than zero.';
    }
    setErrors(next);
    const invalid = Object.entries(next).find(([, message]) => message);
    if (invalid) {
      form.current
        ?.querySelector<HTMLInputElement>('[name="' + invalid[0] + '"]')
        ?.focus();
      return;
    }
    const following = steps[index + 1];
    if (following) go(following.path);
  }
  if (index < 0 || (index > 0 && !warehouseValid))
    return <Navigate replace to={routes.onboarding.warehouse} />;
  if (index > 1 && !draft.simulated)
    return <Navigate replace to={routes.onboarding.device} />;
  if (index === 3 && !batchValid)
    return <Navigate replace to={routes.onboarding.inventory} />;
  return (
    <div className="account-page">
      <header className="account-header">
        <Link to="/" aria-label="SASYA home">
          <SasyaWordmark />
        </Link>
        <ThemeToggle />
      </header>
      <main className="account-main setup-main">
        <p className="setup-label">Demo setup</p>
        <p className="setup-progress">
          {index === 3 ? 'Review' : 'Step ' + (index + 1) + ' of 3'} ·{' '}
          {['Warehouse', 'Device', 'First crop batch', 'Your draft'][index]}
        </p>
        <div className="account-intro">
          <h1 ref={heading} tabIndex={-1}>
            {steps[index]?.title}
          </h1>
        </div>
        <p className="setup-temporary">
          This preview is temporary. Your draft stays in memory while you move
          between steps and clears when you leave or reload.
        </p>
        {index < 3 ? (
          <form
            ref={form}
            noValidate
            autoComplete="off"
            className="stack"
            onSubmit={submit}
            aria-label="Demo setup"
          >
            {index === 0 && (
              <>
                <FormField label="Warehouse name" error={errors.warehouse}>
                  {(attrs) => (
                    <Input
                      {...attrs}
                      name="warehouse"
                      required
                      value={draft.warehouse}
                      onChange={(e) => change('warehouse', e.target.value)}
                    />
                  )}
                </FormField>
                <FormField label="Location" error={errors.location}>
                  {(attrs) => (
                    <Input
                      {...attrs}
                      name="location"
                      required
                      value={draft.location}
                      onChange={(e) => change('location', e.target.value)}
                    />
                  )}
                </FormField>
              </>
            )}
            {index === 1 && (
              <>
                <fieldset className="setup-device">
                  <legend>Preview data source</legend>
                  <label className="choice">
                    <input
                      name="device"
                      type="radio"
                      checked={draft.simulated}
                      aria-invalid={Boolean(errors.device)}
                      aria-describedby="device-help device-error"
                      onChange={() => {
                        setDraft((current) => ({
                          ...current,
                          simulated: true,
                        }));
                        setErrors(emptyErrors);
                      }}
                    />
                    Use simulated readings
                  </label>
                  <p id="device-help">
                    Physical device pairing will be available after the device
                    registration API is ready.
                  </p>
                  <p
                    id="device-error"
                    className="validation"
                    role={errors.device ? 'alert' : undefined}
                  >
                    {errors.device}
                  </p>
                </fieldset>
              </>
            )}
            {index === 2 && (
              <>
                <FormField
                  label="Crop name"
                  error={errors.crop}
                  hint="Enter any crop name."
                >
                  {(attrs) => (
                    <Input
                      {...attrs}
                      name="crop"
                      required
                      value={draft.crop}
                      onChange={(e) => change('crop', e.target.value)}
                    />
                  )}
                </FormField>
                <FormField label="Starting weight (kg)" error={errors.kg}>
                  {(attrs) => (
                    <Input
                      {...attrs}
                      name="kg"
                      inputMode="decimal"
                      required
                      value={draft.kg}
                      onChange={(e) => change('kg', e.target.value)}
                    />
                  )}
                </FormField>
              </>
            )}
            <div className="setup-actions">
              {index === 0 ? (
                <Link to={routes.public.signup}>Back to signup</Link>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => go(steps[index - 1]!.path)}
                >
                  Back
                </Button>
              )}
              <Button type="submit">
                {index === 2 ? 'Review setup' : 'Continue'}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <dl className="setup-summary">
              <div>
                <dt>Warehouse</dt>
                <dd>{draft.warehouse.trim()}</dd>
                <dt>Location</dt>
                <dd>{draft.location.trim()}</dd>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => go(routes.onboarding.warehouse)}
                >
                  Edit warehouse
                </Button>
              </div>
              <div>
                <dt>Device mode</dt>
                <dd>Simulated readings</dd>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => go(routes.onboarding.device)}
                >
                  Edit device mode
                </Button>
              </div>
              <div>
                <dt>Crop</dt>
                <dd>{draft.crop.trim()}</dd>
                <dt>Starting weight</dt>
                <dd>
                  {Number(draft.kg).toLocaleString('en-IN', {
                    maximumSignificantDigits: 21,
                  })}{' '}
                  kg
                </dd>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => go(routes.onboarding.inventory)}
                >
                  Edit crop batch
                </Button>
              </div>
            </dl>
            <Button
              className="setup-open-dashboard"
              onClick={() => {
                setSetup({
                  warehouse: draft.warehouse.trim(),
                  location: draft.location.trim(),
                  crop: draft.crop.trim(),
                  kg: Number(draft.kg),
                });
                navigate(routes.app.dashboard);
              }}
            >
              Open demo dashboard
            </Button>
            <div className="setup-actions">
              <Button
                variant="outline"
                onClick={() => go(routes.onboarding.inventory)}
              >
                Back
              </Button>
              <Link to="/#walkthrough">Explore the demo →</Link>
            </div>
          </>
        )}
      </main>
      <footer className="account-footer">SASYA · Setup preview</footer>
    </div>
  );
}
