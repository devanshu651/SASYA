import { act, render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { api } from '@/api';
import { createQueryClient } from '@/app/queryClient';
import { latestFixture } from '@/mocks/fixtures';

function openApp() {
  const client = createQueryClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/dev/verification']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

describe('Phase 1 verification screen', () => {
  it('renders the environment, mode and labelled sample with units', async () => {
    openApp();
    expect(await screen.findByRole('heading', { name: 'SASYA' })).toBeVisible();
    expect(screen.getByText('Frontend environment ready')).toBeVisible();
    expect(screen.getByText('Mock')).toBeVisible();
    expect(
      await screen.findByText('Simulated data · Fixed sample'),
    ).toBeVisible();
    for (const value of [
      'LOT-001',
      'ESP-01',
      '28.5 °C',
      '75%',
      'On',
      'INSPECT',
      '2026-12-29T08:00:00Z',
    ]) {
      expect(screen.getByText(value)).toBeVisible();
    }
  });

  it('shows NO_DATA for a null reading', async () => {
    vi.spyOn(api, 'latest').mockResolvedValue({
      reading: null,
      status: 'NO_DATA',
    });
    openApp();
    expect(await screen.findByText(/NO_DATA/)).toBeVisible();
    expect(screen.queryByText('Temperature')).toBeNull();
  });

  it('shows offline and the last successful request after a failed refresh', async () => {
    vi.spyOn(api, 'latest')
      .mockResolvedValueOnce(latestFixture)
      .mockRejectedValue(new Error('Unavailable'));
    const client = openApp();
    await screen.findByText('INSPECT');
    const lastSuccess = client.getQueryState([
      'lots',
      'LOT-001',
      'latest',
    ])?.dataUpdatedAt;
    expect(lastSuccess).toBeTruthy();
    await act(async () => {
      await client.invalidateQueries();
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Offline. Last successful request:',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      new Date(Number(lastSuccess)).toISOString(),
    );
    expect(screen.queryByText('INSPECT')).toBeNull();
  });
});
