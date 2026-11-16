import { roofiThemes } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSettingsStore } from '@/stores/settings-store';

export function useTheme() {
  const systemScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const preference = useSettingsStore((s) => s.themePreference);
  const scheme = preference === 'system' ? systemScheme : preference;
  return { scheme, colors: roofiThemes[scheme], ...roofiThemes[scheme] };
}
