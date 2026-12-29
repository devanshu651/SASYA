import { useLayoutEffect, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { themeContext, type ThemePreference } from './theme';
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem('sasya.theme');
      if (saved === 'dark' || saved === 'system') return saved;
    } catch {
      /* Storage can be unavailable in private contexts. */
    }
    return 'light';
  });
  useLayoutEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.theme =
        preference === 'system'
          ? media?.matches
            ? 'dark'
            : 'light'
          : preference;
      document.documentElement.dataset.preference = preference;
    };
    apply();
    try {
      localStorage.setItem('sasya.theme', preference);
    } catch {
      /* In-memory selection remains available. */
    }
    if (preference !== 'system') return;
    media?.addEventListener('change', apply);
    return () => media?.removeEventListener('change', apply);
  }, [preference]);
  return (
    <themeContext.Provider value={{ preference, setPreference }}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </themeContext.Provider>
  );
}
