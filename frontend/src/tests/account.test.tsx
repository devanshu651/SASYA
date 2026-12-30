import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AccountPage } from '@/features/auth/AccountPage';
import { ThemeProvider } from '@/app/ThemeProvider';

describe('preview account forms', () => {
  it.each(['login', 'signup'] as const)(
    '%s prevents submission and keeps credentials in the inputs',
    (mode) => {
      render(
        <MemoryRouter>
          <ThemeProvider>
            <AccountPage mode={mode} />
          </ThemeProvider>
        </MemoryRouter>,
      );
      const network = vi.spyOn(window, 'fetch');
      const storage = vi.spyOn(Storage.prototype, 'setItem');
      const email = screen.getByLabelText('Email address');
      const password = screen.getByLabelText('Password');
      fireEvent.change(email, { target: { value: 'preview@example.com' } });
      fireEvent.change(password, { target: { value: 'sample-value' } });
      expect(screen.getByRole('status')).toHaveTextContent(
        'Account access is coming soon',
      );
      expect(
        screen.getByRole('button', {
          name: mode === 'login' ? 'Sign In' : 'Create account',
        }),
      ).toBeDisabled();
      const form = screen.getByRole('form');
      expect(fireEvent.submit(form)).toBe(false);
      expect(network).not.toHaveBeenCalled();
      expect(storage).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
      expect(password).toHaveAttribute('type', 'text');
      expect(
        screen.getByRole('button', { name: 'Hide password' }),
      ).toHaveAttribute('aria-pressed', 'true');
      fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
      expect(password).toHaveAttribute('type', 'password');
      expect(
        screen.getByRole('link', { name: /Explore the demo/ }),
      ).toHaveAttribute('href', '/#walkthrough');
      expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    },
  );
});
