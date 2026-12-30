import { useContext, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api, apiMode } from '@/api';
import { dashboardContext } from '@/app/dashboardContext';
import { SasyaWordmark } from '@/components/brand/Brand';
import { ThemeToggle } from '@/components/ui/Navigation';
import { Alert } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Buttons';
import { Badge, Skeleton } from '@/components/ui/Data';
import {
  TemperatureDisplay,
  HumidityDisplay,
  FanStatus,
  LastUpdated,
  WarehouseStatus,
  DeviceConnectivity,
  SimulatedDataIndicator,
} from '@/features/warehouse/WarehouseParts';
import type { WarehouseStatus as Status } from '@/types/api';
import './dashboard.css';

const attention: Record<
  Status,
  { title: string; detail: string; tone: 'success' | 'warning' | 'info' }
> = {
  NORMAL: {
    title: 'Storage reading is normal',
    detail: 'Continue routine checks of the crop batch.',
    tone: 'success',
  },
  INSPECT: {
    title: 'Check this crop batch',
    detail:
      'Inspect the LOT-001 crop batch and estimate how much produce is still good enough to sell.',
    tone: 'warning',
  },
  STALE: {
    title: 'The reading is out of date',
    detail: 'Check the reading source before relying on these measurements.',
    tone: 'warning',
  },
  NO_DATA: {
    title: 'Waiting for a reading',
    detail: 'No reading has been received for LOT-001 yet.',
    tone: 'info',
  },
};
export function Dashboard() {
  const { setup } = useContext(dashboardContext);
  const heading = useRef<HTMLHeadingElement>(null);
  const query = useQuery({
    queryKey: ['lots', 'LOT-001', 'latest'],
    queryFn: api.latest,
    refetchInterval: 5000,
  });
  const latest = query.data;
  const reading = latest?.reading;
  const status = latest ? attention[latest.status] : null;
  useEffect(() => {
    const previous = document.title;
    document.title = 'Warehouse dashboard · SASYA';
    heading.current?.focus();
    return () => {
      document.title = previous;
    };
  }, []);
  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <Link to="/" aria-label="SASYA home">
          <SasyaWordmark />
        </Link>
        <ThemeToggle />
      </header>
      <main className="dashboard-main">
        <div className="dashboard-title">
          <Badge>
            {setup ? 'Demo setup context' : 'Sample warehouse and batch'}
          </Badge>
          <h1 ref={heading} tabIndex={-1}>
            {setup?.warehouse ?? 'Sample warehouse'}
          </h1>
          <p>{setup?.location ?? 'Nagpur · sample location'}</p>
          <p className="dashboard-batch">
            {setup?.crop ?? 'Wheat · sample crop'} <span>·</span>{' '}
            {(setup?.kg ?? 1000).toLocaleString('en-IN', {
              maximumSignificantDigits: 21,
            })}{' '}
            kg starting weight
          </p>
          <p className="dashboard-context-note">
            Preview setup details reset on refresh. The v1 LOT-001 telemetry
            below is separate from this setup context.
          </p>
        </div>
        <section
          aria-labelledby="attention-title"
          className="dashboard-attention"
        >
          <h2 id="attention-title">What needs attention?</h2>
          {query.isPending && !query.isError && (
            <>
              <p role="status">Loading the latest warehouse reading…</p>
              <Skeleton label="Loading telemetry" />
            </>
          )}
          {query.isError && (
            <Alert title="Unable to reach the server" tone="error">
              {latest
                ? 'Showing the last successful response. Current reading freshness is unavailable.'
                : 'No successful response yet. Check the API connection and try again.'}
            </Alert>
          )}
          {!query.isError && status && (
            <Alert title={status.title} tone={status.tone}>
              {status.detail}
            </Alert>
          )}
          {query.isError && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void query.refetch();
              }}
              disabled={query.isFetching}
            >
              Try again
            </Button>
          )}
        </section>
        <section
          className="dashboard-telemetry"
          aria-labelledby="telemetry-title"
        >
          <div className="dashboard-feed-title">
            <h2 id="telemetry-title">Latest reading · LOT-001</h2>
            <Badge>{apiMode} mode</Badge>
            {reading && <SimulatedDataIndicator source={reading.source} />}
          </div>
          <p className="dashboard-context-note">
            Feed identifiers · LOT-001 / ESP-01
            {apiMode === 'Mock'
              ? ' · Fixed example with illustrative status'
              : ''}
          </p>
          {query.isError && latest && (
            <p className="dashboard-context-note">
              Last reported status <WarehouseStatus status={latest.status} />
            </p>
          )}
          {!query.isError && latest && (
            <WarehouseStatus status={latest.status} />
          )}
          <div className="dashboard-metrics">
            <TemperatureDisplay value={reading?.temperature_c ?? null} />
            <HumidityDisplay value={reading?.humidity_pct ?? null} />
            <FanStatus on={reading?.fan_on ?? null} />
          </div>
          <dl className="dashboard-details">
            <div>
              <dt>Captured at (UTC)</dt>
              <dd>
                <LastUpdated timestamp={reading?.captured_at ?? null} />
              </dd>
              {reading && (
                <dd className="capture-exact">{reading.captured_at}</dd>
              )}
            </div>
            <div>
              <dt>API connectivity</dt>
              <dd>
                {query.isError
                  ? 'Unavailable'
                  : latest
                    ? apiMode === 'Mock'
                      ? 'Mock adapter · server untested'
                      : 'Reachable'
                    : 'Checking'}
              </dd>
            </div>
            <div>
              <dt>Device connectivity</dt>
              <dd>Unknown</dd>
              <dd>
                <DeviceConnectivity state="unknown" />
              </dd>
            </div>
            <div>
              <dt>Reading freshness</dt>
              <dd>
                {query.isError
                  ? 'Unknown · request failed'
                  : !latest
                    ? 'Unknown'
                    : latest.status === 'NO_DATA'
                      ? 'No reading'
                      : latest.status === 'STALE'
                        ? 'Stale'
                        : apiMode === 'Mock'
                          ? 'Illustrative · fixed sample'
                          : 'Fresh · server status'}
              </dd>
            </div>
            <div>
              <dt>Last successful API response</dt>
              <dd>
                {query.dataUpdatedAt ? (
                  <time dateTime={new Date(query.dataUpdatedAt).toISOString()}>
                    {new Date(query.dataUpdatedAt).toISOString()}
                  </time>
                ) : (
                  'None yet'
                )}
              </dd>
            </div>
          </dl>
        </section>
        <Link className="dashboard-walkthrough" to="/#walkthrough">
          Sell today or wait? Explore the example →
        </Link>
      </main>
    </div>
  );
}
