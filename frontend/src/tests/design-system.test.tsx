import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/app/ThemeProvider';
import { ThemeToggle } from '@/components/ui/Navigation';
import { Button } from '@/components/ui/Buttons';
import { ModalDialog, ConfirmationDialog } from '@/components/ui/Feedback';
import { FormsDemo } from '@/features/design-system/ComponentExamples';
import { WarehouseDemo } from '@/features/design-system/WarehouseDemo';
import {
  WarehouseStatus,
  RecommendationBadge,
  SimulatedDataIndicator,
} from '@/features/warehouse/WarehouseParts';

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  vi.unstubAllGlobals();
});
describe('design system controls', () => {
  it('prevents interaction when loading or disabled while retaining the label', () => {
    const click = vi.fn();
    const { rerender } = render(
      <Button loading onClick={click}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: /Save/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    rerender(
      <Button disabled onClick={click}>
        Save
      </Button>,
    );
    fireEvent.click(button);
    expect(click).not.toHaveBeenCalled();
    rerender(<Button onClick={click}>Save</Button>);
    fireEvent.click(button);
    expect(click).toHaveBeenCalledOnce();
  });
  it('links a validation message to the invalid field and accepts a corrected name', () => {
    const notify = vi.fn();
    render(<FormsDemo notify={notify} />);
    fireEvent.click(screen.getByText('Validate form'));
    const input = screen.getByRole('textbox', { name: 'Batch name' });
    expect(input).toHaveFocus();
    expect(input).toHaveAccessibleDescription('Enter a batch name.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    fireEvent.change(input, { target: { value: 'Rice lot' } });
    fireEvent.click(screen.getByText('Validate form'));
    expect(notify).toHaveBeenCalledWith('Preview form validated');
    expect(input).toHaveAttribute('aria-invalid', 'false');
  });
  it('opens a named modal and restores trigger focus on Escape', async () => {
    render(
      <ModalDialog
        title="Lot details"
        description="Example"
        trigger={<Button>Details</Button>}
      />,
    );
    const trigger = screen.getByText('Details');
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Lot details' })).toBeVisible();
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: 'Escape',
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    await vi.waitFor(() => expect(trigger).toHaveFocus());
  });
  it('starts confirmation on Cancel and runs the action only on confirmation', () => {
    const confirm = vi.fn();
    render(
      <ConfirmationDialog
        trigger={<Button>Review</Button>}
        title="Clear preview?"
        description="Test"
        action="Clear"
        onConfirm={confirm}
      />,
    );
    fireEvent.click(screen.getByText('Review'));
    expect(screen.getByText('Cancel')).toHaveFocus();
    fireEvent.click(screen.getByText('Cancel'));
    expect(confirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Review'));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByText('Clear'));
    expect(confirm).toHaveBeenCalledOnce();
  });
});
describe('theme preferences', () => {
  it('starts in light and restores an explicit selection after remount', () => {
    const first = render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    expect(document.documentElement.dataset.theme).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: 'dark theme' }));
    expect(localStorage.getItem('sasya.theme')).toBe('dark');
    first.unmount();
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'dark theme' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
  it('updates system mode on OS changes', () => {
    const media = Object.assign(new EventTarget(), { matches: true });
    vi.stubGlobal('matchMedia', () => media);
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'system theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    act(() => {
      media.matches = false;
      media.dispatchEvent(new Event('change'));
    });
    expect(document.documentElement.dataset.theme).toBe('light');
  });
  it('retains a working in-memory selection when storage is denied', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw Error('Denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw Error('Denied');
    });
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
describe('warehouse presentation', () => {
  it.each(['NORMAL', 'INSPECT', 'STALE', 'NO_DATA'] as const)(
    'renders status %s as text',
    (status) => {
      render(<WarehouseStatus status={status} />);
      expect(screen.getByText(status)).toBeVisible();
    },
  );
  it.each(['SELL', 'HOLD', 'TIE'] as const)(
    'renders decision %s',
    (decision) => {
      render(<RecommendationBadge decision={decision} />);
      expect(screen.getByText(decision)).toBeVisible();
    },
  );
  it('distinguishes simulated from device readings', () => {
    const { rerender } = render(<SimulatedDataIndicator source="simulated" />);
    expect(screen.getByText('Simulated data')).toBeVisible();
    rerender(<SimulatedDataIndicator source="device" />);
    expect(screen.queryByText('Simulated data')).toBeNull();
    expect(screen.getByText('Device data')).toBeVisible();
  });
  it('preserves stale readings and handles null values independently of connectivity', () => {
    render(<WarehouseDemo />);
    const selection = screen.getByRole('combobox', { name: 'Reading status' });
    fireEvent.change(selection, { target: { value: 'STALE' } });
    expect(screen.getByText('28.5 °C')).toBeVisible();
    expect(screen.getByText('Device online')).toBeVisible();
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.getByText('Device offline')).toBeVisible();
    fireEvent.change(selection, { target: { value: 'NO_DATA' } });
    expect(screen.queryByText('28.5 °C')).toBeNull();
    expect(screen.getAllByText('No reading')).toHaveLength(2);
    expect(screen.getByText('No capture time')).toBeVisible();
  });
});
