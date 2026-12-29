import { createContext, useContext } from 'react';
export type ThemePreference = 'light' | 'dark' | 'system';
export const themeContext = createContext<{
  preference: ThemePreference;
  setPreference: (next: ThemePreference) => void;
} | null>(null);
export function useTheme() {
  const theme = useContext(themeContext);
  if (!theme) throw new Error('Theme controls require ThemeProvider.');
  return theme;
}
