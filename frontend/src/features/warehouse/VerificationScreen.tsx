import { useQuery } from '@tanstack/react-query';
import { api, apiMode } from '@/api';

export function VerificationScreen() {
  const query = useQuery({
    queryKey: ['lots', 'LOT-001', 'latest'],
    queryFn: api.latest,
    refetchInterval: 5000,
  });
  const latest = query.isSuccess ? query.data : undefined;
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-4xl font-semibold">SASYA</h1>
      <p className="mt-2">Frontend environment ready</p>
      <p className="mt-1">
        API mode: <strong>{apiMode}</strong>
      </p>
      <section aria-labelledby="reading-title" className="mt-8">
        <h2 id="reading-title" className="text-xl font-semibold">
          Warehouse reading
        </h2>
        {query.isPending && <p role="status">Loading warehouse reading…</p>}
        {query.isError && (
          <p role="alert">
            Offline.{' '}
            {query.dataUpdatedAt ? (
              <>
                Last successful request:{' '}
                <time>{new Date(query.dataUpdatedAt).toISOString()}</time>.
              </>
            ) : (
              'No successful request yet.'
            )}
          </p>
        )}
        {latest?.status === 'NO_DATA' && (
          <p role="status">NO_DATA · No reading received for LOT-001.</p>
        )}
        {latest?.reading && (
          <>
            <p className="mt-2">
              {latest.reading.source === 'simulated'
                ? 'Simulated data'
                : 'Device data'}
              {apiMode === 'Mock' ? ' · Fixed sample' : ''}
            </p>
            <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-5 gap-y-1">
              <dt>Lot</dt>
              <dd>{latest.reading.lot_id}</dd>
              <dt>Device</dt>
              <dd>{latest.reading.device_id}</dd>
              <dt>Status</dt>
              <dd>{latest.status}</dd>
              <dt>Temperature</dt>
              <dd>{latest.reading.temperature_c} °C</dd>
              <dt>Humidity</dt>
              <dd>{latest.reading.humidity_pct}%</dd>
              <dt>Fan</dt>
              <dd>{latest.reading.fan_on ? 'On' : 'Off'}</dd>
              <dt>Captured (UTC)</dt>
              <dd className="break-all">
                <time dateTime={latest.reading.captured_at}>
                  {latest.reading.captured_at}
                </time>
              </dd>
            </dl>
          </>
        )}
      </section>
    </main>
  );
}
