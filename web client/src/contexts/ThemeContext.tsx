import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type ThemeColorKey = 'indigo' | 'blue' | 'emerald' | 'purple' | 'amber' | 'rose';

export interface ThemeColors {
  primary: string;
  primaryHover: string;
  primaryLight: string;
}

export const THEME_COLOR_MAP: Record<ThemeColorKey, ThemeColors> = {
  indigo: {
    primary: '#4F46E5',
    primaryHover: '#4338CA',
    primaryLight: '#EEF2FF',
  },
  blue: {
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    primaryLight: '#DBEAFE',
  },
  emerald: {
    primary: '#059669',
    primaryHover: '#047857',
    primaryLight: '#D1FAE5',
  },
  purple: {
    primary: '#7C3AED',
    primaryHover: '#6D28D9',
    primaryLight: '#EDE9FE',
  },
  amber: {
    primary: '#D97706',
    primaryHover: '#B45309',
    primaryLight: '#FEF3C7',
  },
  rose: {
    primary: '#E11D48',
    primaryHover: '#BE123C',
    primaryLight: '#FFE4E6',
  },
};

interface ThemeContextType {
  mode: ThemeMode;
  colorKey: ThemeColorKey;
  toggleMode: () => void;
  setColorKey: (color: ThemeColorKey) => void;
  isDark: boolean;
  colors: ThemeColors;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('hrms_theme_mode');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [colorKey, setColorKey] = useState<ThemeColorKey>(() => {
    const saved = localStorage.getItem('hrms_theme_color');
    if (saved && saved in THEME_COLOR_MAP) return saved as ThemeColorKey;
    return 'indigo';
  });

  useEffect(() => {
    localStorage.setItem('hrms_theme_mode', mode);
    if (mode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('hrms_theme_color', colorKey);
    const active = THEME_COLOR_MAP[colorKey];
    document.documentElement.style.setProperty('--color-primary', active.primary);
    document.documentElement.style.setProperty('--color-primary-hover', active.primaryHover);
  }, [colorKey]);

  const toggleMode = () => {
    setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider
      value={{
        mode,
        colorKey,
        toggleMode,
        setColorKey,
        isDark: mode === 'dark',
        colors: THEME_COLOR_MAP[colorKey],
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
