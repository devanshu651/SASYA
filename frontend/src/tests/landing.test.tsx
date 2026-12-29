import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/app/ThemeProvider';
import LandingPage from '@/features/landing/LandingPage';
import { systems } from '@/features/landing/data';
vi.mock('motion/react', async (original) => ({
  ...(await original<typeof import('motion/react')>()),
  useReducedMotion: () => true,
}));
function openPage() {
  render(
    <ThemeProvider>
      <LandingPage />
    </ThemeProvider>,
  );
}
describe('warehouse landing experience without WebGL', () => {
  it('keeps the headline and a static cutaway available', async () => {
    openPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Inside a smarter warehouse.',
    );
    expect(await screen.findByText('Static cutaway')).toBeVisible();
    expect(
      screen.getByRole('img', { name: /Isometric cutaway/ }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole('button', { name: 'Explore the cutaway' }),
    );
    expect(
      screen.getByRole('heading', { name: systems[0].title }),
    ).toBeVisible();
  });
  it.each(systems)(
    'opens component $id from the index and restores focus on Escape',
    async (s) => {
      openPage();
      await screen.findByText('Static cutaway');
      const index = screen.getByRole('region', { name: 'System index' });
      const trigger = within(index).getByRole('button', {
        name: new RegExp(s.label),
      });
      trigger.focus();
      fireEvent.click(trigger);
      expect(screen.getByRole('heading', { name: s.title })).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Close component details' }),
      ).toHaveFocus();
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByRole('heading', { name: s.title })).toBeNull();
      expect(trigger).toHaveFocus();
    },
  );
  it('explains planned sign-in without collecting credentials', async () => {
    openPage();
    await screen.findByText('Static cutaway');
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign In' })[0]!);
    expect(
      screen.getByRole('dialog', { name: 'Account access' }),
    ).toHaveTextContent('later release');
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
