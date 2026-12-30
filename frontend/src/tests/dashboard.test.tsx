import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/app/ThemeProvider';
import { createQueryClient } from '@/app/queryClient';
import { api } from '@/api';
import { latestFixture } from '@/mocks/fixtures';
import { Dashboard } from '@/features/dashboard/Dashboard';
import App from '@/App';

function open(path?: string) {
  const client = createQueryClient();
  render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[path ?? '/app/dashboard']}>
          {path ? <App /> : <Dashboard />}
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  );
  return client;
}
describe('warehouse dashboard', () => {
  it('shows loading with clearly labelled sample context on direct access', () => {
    vi.spyOn(api, 'latest').mockImplementation(() => new Promise(() => {}));
    open();
    expect(screen.getByText('Sample warehouse and batch')).toBeVisible();
    expect(
      screen.getByText('Loading the latest warehouse reading…'),
    ).toBeVisible();
    expect(
      screen.getByText(/Preview setup details reset on refresh/),
    ).toBeVisible();
  });
  it.each(['NORMAL', 'INSPECT', 'STALE', 'NO_DATA'] as const)(
    'renders %s from the server without deriving device connectivity',
    async (status) => {
      vi.spyOn(api, 'latest').mockResolvedValue(
        status === 'NO_DATA'
          ? { reading: null, status }
          : { ...latestFixture, reading: latestFixture.reading!, status },
      );
      open();
      expect(await screen.findByText(status)).toBeVisible();
      expect(screen.getAllByText('Unknown').length).toBeGreaterThan(0);
      if (status === 'INSPECT')
        expect(screen.getByText('Check this crop batch')).toBeVisible();
      if (status === 'STALE')
        expect(screen.getByText('The reading is out of date')).toBeVisible();
      if (status === 'NO_DATA')
        expect(screen.getAllByText('No reading').length).toBeGreaterThan(0);
      else {
        expect(screen.getByText('28.5 °C')).toBeVisible();
        expect(screen.getByText('Simulated data')).toBeVisible();
      }
    },
  );
  it('retains the last reading and capture time after a failed refresh', async () => {
    vi.spyOn(api, 'latest')
      .mockResolvedValueOnce(latestFixture)
      .mockRejectedValue(new Error('Server unavailable'));
    const client = open();
    await screen.findByText('Check this crop batch');
    const success = client.getQueryState([
      'lots',
      'LOT-001',
      'latest',
    ])!.dataUpdatedAt;
    await act(async () => {
      await client.invalidateQueries();
    });
    expect(await screen.findByText('Unable to reach the server')).toBeVisible();
    expect(screen.getByText('28.5 °C')).toBeVisible();
    expect(screen.getByText('2026-12-29T08:00:00Z')).toBeVisible();
    expect(screen.getByText(new Date(success).toISOString())).toBeVisible();
    expect(screen.getByText('Unknown · request failed')).toBeVisible();
    expect(screen.queryByText('Check this crop batch')).toBeNull();
  });
  it('shows a first-request failure without inventing a reading', async () => {
    vi.spyOn(api, 'latest').mockRejectedValue(new Error('Unavailable'));
    open();
    expect(await screen.findByText('Unable to reach the server')).toBeVisible();
    expect(screen.queryByText('28.5 °C')).toBeNull();
    expect(screen.getByText('None yet')).toBeVisible();
  });
  it('passes setup context in memory while retaining LOT-001 feed identity', async () => {
    open('/onboarding/warehouse');
    for (const [label, value] of [
      ['Warehouse name', 'East store'],
      ['Location', 'Akola'],
    ] as const)
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.submit(screen.getByRole('form'));
    fireEvent.click(screen.getByRole('radio'));
    fireEvent.submit(screen.getByRole('form'));
    fireEvent.change(screen.getByLabelText('Crop name'), {
      target: { value: 'Chickpea' },
    });
    fireEvent.change(screen.getByLabelText('Starting weight (kg)'), {
      target: { value: '840' },
    });
    fireEvent.submit(screen.getByRole('form'));
    fireEvent.click(
      screen.getByRole('button', { name: 'Open demo dashboard' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'East store' }),
    ).toBeVisible();
    expect(screen.getByText('Akola')).toBeVisible();
    expect(screen.getByText(/Chickpea.*840 kg/)).toBeVisible();
    expect(screen.getByText('Demo setup context')).toBeVisible();
    expect(screen.getByText('Latest reading · LOT-001')).toBeVisible();
    expect(
      screen.getByRole('link', { name: /Sell today or wait/ }),
    ).toHaveAttribute('href', '/#walkthrough');
  });
});
