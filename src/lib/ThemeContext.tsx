'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

// ── Theme palette type ─────────────────────────────────────────

export interface ThemePalette {
  // Sidebar
  sidebarBg: string;
  sidebarBorder: string;
  cardBg: string;
  controlBg: string;
  controlHoverBg: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  // Inputs
  inputBg: string;
  inputText: string;

  // Canvas / workspace
  canvasBg: string;
  gridMinor: string;
  gridMajor: string;
  axisColor: string;
  tickLabelColor: string;

  // Tooltips
  tooltipBg: string;
  tooltipText: string;

  // Accent
  accentHighlight: string;

  // Tab bar
  tabActiveBg: string;
  tabBorder: string;

  // Results panel
  resultBg: string;
}

// ── Palettes ───────────────────────────────────────────────────

export const LIGHT_THEME: ThemePalette = {
  sidebarBg: '#e8e8ec',
  sidebarBorder: '#d0d0d8',
  cardBg: '#f0f0f5',
  controlBg: '#d8d8e0',
  controlHoverBg: '#c8c8d4',

  textPrimary: '#1a1a2e',
  textSecondary: '#555',
  textMuted: '#777',

  inputBg: '#ffffff',
  inputText: '#1a1a2e',

  canvasBg: '#f5f5f8',
  gridMinor: '#d8d8e0',
  gridMajor: '#c0c0cc',
  axisColor: '#444',
  tickLabelColor: '#555',

  tooltipBg: '#ffffff',
  tooltipText: '#1a1a2e',

  accentHighlight: '#4ecdc4',

  tabActiveBg: '#dddde5',
  tabBorder: '#d0d0d8',

  resultBg: '#e0e0e8',
};

export const DARK_THEME: ThemePalette = {
  sidebarBg: '#1a1a2e',
  sidebarBorder: '#2a2a4a',
  cardBg: '#252545',
  controlBg: '#2a2a4a',
  controlHoverBg: '#3a3a5a',

  textPrimary: '#c8c8d8',
  textSecondary: '#888',
  textMuted: '#666',

  inputBg: '#1a1a2e',
  inputText: '#c8c8d8',

  canvasBg: '#1a1a2e',
  gridMinor: '#2a2a4a',
  gridMajor: '#3a3a5a',
  axisColor: '#666',
  tickLabelColor: '#aaa',

  tooltipBg: '#1a1a2e',
  tooltipText: '#eee',

  accentHighlight: '#4ecdc4',

  tabActiveBg: '#252545',
  tabBorder: '#2a2a4a',

  resultBg: '#252545',
};

// ── Context ────────────────────────────────────────────────────

export type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  theme: ThemePalette;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  theme: LIGHT_THEME,
  toggleTheme: () => {},
});

// ── Provider ───────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');

  const toggleTheme = useCallback(() => {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const theme = mode === 'light' ? LIGHT_THEME : DARK_THEME;

  return (
    <ThemeContext.Provider value={{ mode, theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ── Hook ───────────────────────────────────────────────────────

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
