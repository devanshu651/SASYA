import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { SetupPreview } from '@/features/onboarding/SetupPreview';
import { ThemeProvider } from '@/app/ThemeProvider';

function openSetup(path = '/onboarding/warehouse') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <Routes>
          <Route path="/onboarding/*" element={<SetupPreview />} />
        </Routes>
      </ThemeProvider>
    </MemoryRouter>,
  );
}
function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function next() {
  fireEvent.submit(screen.getByRole('form'));
}
function reachBatch() {
  fill('Warehouse name', 'West shed');
  fill('Location', 'Nagpur');
  next();
  fireEvent.click(screen.getByRole('radio'));
  next();
}
describe('temporary warehouse setup', () => {
  it('validates warehouse and device requirements and retains the draft on Back', () => {
    openSetup();
    next();
    expect(screen.getByLabelText('Warehouse name')).toHaveFocus();
    expect(screen.getByText('Enter a location.')).toBeVisible();
    fill('Warehouse name', 'West shed');
    fill('Location', 'Nagpur');
    next();
    next();
    expect(
      screen.getByText('Choose simulated readings to continue.'),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('radio'));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Warehouse name')).toHaveValue('West shed');
    expect(screen.getByLabelText('Location')).toHaveValue('Nagpur');
    next();
    expect(screen.getByRole('radio')).toBeChecked();
  });
  it.each(['', '0', '-2', 'NaN', 'Infinity', '1e309', 'abc'])(
    'rejects invalid kg input %j',
    (weight) => {
      openSetup();
      reachBatch();
      fill('Crop name', 'Millet');
      fill('Starting weight (kg)', weight);
      next();
      expect(
        screen.getByText('Enter a finite weight greater than zero.'),
      ).toBeVisible();
      expect(screen.getByLabelText('Starting weight (kg)')).toHaveAttribute(
        'aria-invalid',
        'true',
      );
    },
  );
  it('requires crop name and reviews edited values accurately without persistence or requests', () => {
    openSetup();
    const requests = vi.spyOn(window, 'fetch');
    const storage = vi.spyOn(Storage.prototype, 'setItem');
    reachBatch();
    fill('Starting weight (kg)', '1000.5');
    next();
    expect(screen.getByText('Enter a crop name.')).toBeVisible();
    fill('Crop name', '  Finger millet  ');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    next();
    expect(screen.getByLabelText('Crop name')).toHaveValue('  Finger millet  ');
    fireEvent.click(screen.getByRole('button', { name: 'Review setup' }));
    expect(
      screen.getByRole('heading', { name: 'Review your setup' }),
    ).toHaveFocus();
    for (const text of [
      'West shed',
      'Nagpur',
      'Simulated readings',
      'Finger millet',
      '1,000.5 kg',
    ])
      expect(screen.getByText(text)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Edit warehouse' }));
    fill('Warehouse name', 'East shed');
    next();
    next();
    next();
    expect(screen.getByText('East shed')).toBeVisible();
    expect(screen.getByText('1,000.5 kg')).toBeVisible();
    expect(
      screen.getByRole('link', { name: /Explore the demo/ }),
    ).toHaveAttribute('href', '/#walkthrough');
    expect(requests).not.toHaveBeenCalled();
    expect(storage).not.toHaveBeenCalled();
  });
  it('returns a fresh deep link to the first required step', () => {
    openSetup('/onboarding/review');
    expect(
      screen.getByRole('heading', { name: 'Your warehouse' }),
    ).toBeVisible();
    expect(screen.getByLabelText('Warehouse name')).toHaveValue('');
  });
});
