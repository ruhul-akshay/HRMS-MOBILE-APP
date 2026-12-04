import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ThemeMode,
  ThemeColorKey,
  ThemePalette,
  THEME_PALETTES,
  getThemeColors,
  updateGlobalColors,
} from '@/src/constants/theme';

const STORAGE_KEY_MODE = '@hrms_theme_mode';
const STORAGE_KEY_COLOR = '@hrms_theme_color';

export type ThemeColorsType = ReturnType<typeof getThemeColors>;

interface ThemeContextType {
  mode: ThemeMode;
  isDark: boolean;
  colorTheme: ThemeColorKey;
  palette: ThemePalette;
  colors: ThemeColorsType;
  setMode: (mode: ThemeMode) => Promise<void>;
  toggleMode: () => Promise<void>;
  setColorTheme: (theme: ThemeColorKey) => Promise<void>;
  themeKey: number;
}

const defaultColors = getThemeColors('light', 'indigo');

const ThemeContext = createContext<ThemeContextType>({
  mode: 'light',
  isDark: false,
  colorTheme: 'indigo',
  palette: THEME_PALETTES.indigo,
  colors: defaultColors,
  setMode: async () => {},
  toggleMode: async () => {},
  setColorTheme: async () => {},
  themeKey: 0,
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [colorTheme, setColorThemeState] = useState<ThemeColorKey>('indigo');
  const [themeKey, setThemeKey] = useState<number>(1);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  // Load persisted user preferences on app startup
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const [savedMode, savedColor] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_MODE),
          AsyncStorage.getItem(STORAGE_KEY_COLOR),
        ]);

        const initialMode: ThemeMode =
          savedMode === 'dark' || savedMode === 'light' ? savedMode : 'light';
        const initialColor: ThemeColorKey =
          savedColor && savedColor in THEME_PALETTES ? (savedColor as ThemeColorKey) : 'indigo';

        setModeState(initialMode);
        setColorThemeState(initialColor);
        updateGlobalColors(initialMode, initialColor);
        setThemeKey((k) => k + 1);
      } catch (err) {
        console.warn('[ThemeContext] Error loading saved theme preferences:', err);
      } finally {
        setIsLoaded(true);
      }
    };

    loadPreferences();
  }, []);

  const setMode = useCallback(
    async (newMode: ThemeMode) => {
      try {
        setModeState(newMode);
        updateGlobalColors(newMode, colorTheme);
        setThemeKey((k) => k + 1);
        await AsyncStorage.setItem(STORAGE_KEY_MODE, newMode);
      } catch (err) {
        console.warn('[ThemeContext] Error saving theme mode:', err);
      }
    },
    [colorTheme]
  );

  const toggleMode = useCallback(async () => {
    const nextMode = mode === 'dark' ? 'light' : 'dark';
    await setMode(nextMode);
  }, [mode, setMode]);

  const setColorTheme = useCallback(
    async (newColor: ThemeColorKey) => {
      try {
        setColorThemeState(newColor);
        updateGlobalColors(mode, newColor);
        setThemeKey((k) => k + 1);
        await AsyncStorage.setItem(STORAGE_KEY_COLOR, newColor);
      } catch (err) {
        console.warn('[ThemeContext] Error saving color theme:', err);
      }
    },
    [mode]
  );

  const isDark = mode === 'dark';
  const palette = useMemo(() => THEME_PALETTES[colorTheme] || THEME_PALETTES.indigo, [colorTheme]);
  const colors = useMemo(() => getThemeColors(mode, colorTheme), [mode, colorTheme]);

  const contextValue = useMemo(
    () => ({
      mode,
      isDark,
      colorTheme,
      palette,
      colors,
      setMode,
      toggleMode,
      setColorTheme,
      themeKey,
    }),
    [mode, isDark, colorTheme, palette, colors, setMode, toggleMode, setColorTheme, themeKey]
  );

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
