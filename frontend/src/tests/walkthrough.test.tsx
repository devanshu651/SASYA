import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProductWalkthrough } from '@/features/landing/components/ProductWalkthrough';

describe('product walkthrough demo', () => {
  it('labels the reading, inspection and example assumptions', () => {
    render(<ProductWalkthrough />);
    expect(screen.getByText('Simulated reading')).toBeVisible();
    expect(screen.getByText('28.5 °C')).toBeVisible();
    expect(screen.getByText('75%')).toBeVisible();
    expect(screen.getByText('Check storage')).toBeVisible();
    expect(
      screen.getByText(/Humidity alone cannot estimate crop losses/),
    ).toBeVisible();
    expect(screen.getByText('Initial batch · illustrative')).toBeVisible();
    expect(screen.getByText('Example scenario')).toBeVisible();
  });

  it('compares both fixed scenarios and restores the first option', () => {
    render(<ProductWalkthrough />);
    const higher = screen.getByRole('radio', { name: '980 kg still saleable' });
    const lower = screen.getByRole('radio', { name: '900 kg still saleable' });
    expect(higher).toBeChecked();
    expect(screen.getByText('₹20,000')).toBeVisible();
    expect(screen.getByText('₹21,060')).toBeVisible();
    expect(screen.getByText('₹1,060 more')).toBeVisible();
    fireEvent.click(lower);
    expect(lower).toBeChecked();
    expect(screen.getByText('₹19,300')).toBeVisible();
    expect(screen.getByText('₹700 less')).toBeVisible();
    expect(screen.getByText('₹20,000')).toBeVisible();
    fireEvent.click(higher);
    expect(screen.getByText('₹21,060')).toBeVisible();
  });
});
