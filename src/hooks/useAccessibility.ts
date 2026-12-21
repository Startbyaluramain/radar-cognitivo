import { useState, useEffect, useCallback } from 'react';

export type ThemeMode = 'light' | 'dark';
export type FontSizeLevel = 0 | 1 | 2 | 3; // 0: Pequeno (14px), 1: Padrão (16px), 2: Grande (18px), 3: Extra Grande (20px)

export interface AccessibilitySettings {
  theme: ThemeMode;
  fontSizeLevel: FontSizeLevel;
  highContrast: boolean;
}

const STORAGE_KEY = 'radar_cognitivo_a11y_v1';

const FONT_SIZE_PX: Record<FontSizeLevel, number> = {
  0: 14,
  1: 16,
  2: 18,
  3: 20,
};

export const FONT_SIZE_LABELS: Record<FontSizeLevel, string> = {
  0: '87%',
  1: '100%',
  2: '112%',
  3: '125%',
};

const DEFAULT_SETTINGS: AccessibilitySettings = {
  theme: 'light',
  fontSizeLevel: 1,
  highContrast: false,
};

function loadInitialSettings(): AccessibilitySettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      fontSizeLevel: [0, 1, 2, 3].includes(parsed.fontSizeLevel) ? (parsed.fontSizeLevel as FontSizeLevel) : 1,
      highContrast: Boolean(parsed.highContrast),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useAccessibility() {
  const [settings, setSettings] = useState<AccessibilitySettings>(loadInitialSettings);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    if (settings.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    root.style.fontSize = `${FONT_SIZE_PX[settings.fontSizeLevel]}px`;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignora erro de quota do localStorage
    }
  }, [settings]);

  const setTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const increaseFontSize = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      fontSizeLevel: Math.min(3, prev.fontSizeLevel + 1) as FontSizeLevel,
    }));
  }, []);

  const decreaseFontSize = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      fontSizeLevel: Math.max(0, prev.fontSizeLevel - 1) as FontSizeLevel,
    }));
  }, []);

  const resetFontSize = useCallback(() => {
    setSettings((prev) => ({ ...prev, fontSizeLevel: 1 }));
  }, []);

  const toggleHighContrast = useCallback(() => {
    setSettings((prev) => ({ ...prev, highContrast: !prev.highContrast }));
  }, []);

  const resetAll = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return {
    settings,
    setTheme,
    toggleTheme,
    increaseFontSize,
    decreaseFontSize,
    resetFontSize,
    toggleHighContrast,
    resetAll,
  };
}
