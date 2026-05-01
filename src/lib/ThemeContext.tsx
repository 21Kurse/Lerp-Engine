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
  sidebarBg: '#121212',
  sidebarBorder: '#2a2a2a',
  cardBg: '#1e1e1e',
  controlBg: '#252525',
  controlHoverBg: '#333333',

  textPrimary: '#e0e0e0',
  textSecondary: '#a0a0a0',
  textMuted: '#707070',

  inputBg: '#121212',
  inputText: '#e0e0e0',

  canvasBg: '#0f0f0f',
  gridMinor: '#222222',
  gridMajor: '#333333',
  axisColor: '#555555',
  tickLabelColor: '#888888',

  tooltipBg: '#1e1e1e',
  tooltipText: '#e0e0e0',

  accentHighlight: '#4ecdc4',

  tabActiveBg: '#2a2a2a',
  tabBorder: '#333333',

  resultBg: '#1e1e1e',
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
  const [mode, setMode] = useState<ThemeMode>('dark');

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
