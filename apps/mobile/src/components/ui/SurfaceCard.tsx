import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { CardShadow, roofiRadii, roofiSpacing } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

export function SurfaceCard({
  children,
  style,
  subtle = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  subtle?: boolean;
}) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: subtle ? theme.surfaceSubtle : theme.surface,
          borderWidth: !subtle && theme.isDark ? StyleSheet.hairlineWidth : 0,
          borderColor: theme.border,
        },
        !subtle && !theme.isDark && CardShadow,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: roofiRadii['2xl'],
    borderCurve: 'continuous',
    padding: roofiSpacing[4],
  },
});
