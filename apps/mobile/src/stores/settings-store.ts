import { Platform } from 'react-native';
import { create } from 'zustand';

import { getJSON, setJSON } from '@/lib/storage';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppSettings {
  pushEnabled: boolean;
  noticeAlerts: boolean;
  newsAlerts: boolean;
  passkeyEnabled: boolean;
  chatGuidelinesAccepted: boolean;
  themePreference: ThemePreference;
}

const SETTINGS_KEY = 'app_settings';

const DEFAULT_SETTINGS: AppSettings = {
  pushEnabled: true,
  noticeAlerts: true,
  newsAlerts: true,
  passkeyEnabled: false,
  chatGuidelinesAccepted: false,
  themePreference: 'system',
};

function loadInitialSettings(): AppSettings {
  if (Platform.OS === 'web' && typeof window === 'undefined') {
    return DEFAULT_SETTINGS;
  }
  const saved = getJSON<Partial<AppSettings>>(SETTINGS_KEY);
  if (!saved) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...saved };
}

interface SettingsState extends AppSettings {
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  cycleThemePreference: () => ThemePreference;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...loadInitialSettings(),

  setSetting: (key, value) => {
    set({ [key]: value } as Partial<SettingsState>);
    const next: AppSettings = {
      pushEnabled: key === 'pushEnabled' ? (value as boolean) : get().pushEnabled,
      noticeAlerts: key === 'noticeAlerts' ? (value as boolean) : get().noticeAlerts,
      newsAlerts: key === 'newsAlerts' ? (value as boolean) : get().newsAlerts,
      passkeyEnabled:
        key === 'passkeyEnabled' ? (value as boolean) : get().passkeyEnabled,
      chatGuidelinesAccepted:
        key === 'chatGuidelinesAccepted'
          ? (value as boolean)
          : get().chatGuidelinesAccepted,
      themePreference:
        key === 'themePreference'
          ? (value as ThemePreference)
          : get().themePreference,
    };
    setJSON(SETTINGS_KEY, next);
  },

  cycleThemePreference: () => {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const current = get().themePreference;
    const next = order[(order.indexOf(current) + 1) % order.length];
    get().setSetting('themePreference', next);
    return next;
  },
}));
