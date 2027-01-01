import { RefreshCw } from '@/components/ui/icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';

type Props = {
  message: string;
  onRetry: () => void;
  /** Render high-contrast light-on-dark styling (e.g. on full-bleed black video surfaces). */
  inverted?: boolean;
};

export function ErrorRetryState({ message, onRetry, inverted = false }: Props) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={styles.container}>
      <Text
        style={[
          styles.message,
          {
            color: inverted ? 'rgba(255,255,255,0.88)' : theme.error,
            fontFamily: roofiTypography.fontFamily.body,
          },
        ]}>
        {message}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Try Again"
        onPress={() => {
          hapticLight();
          onRetry();
        }}
        style={({ pressed }) => [
          styles.retryBtn,
          { backgroundColor: inverted ? '#FFFFFF' : theme.primary },
          pressed && styles.pressed,
        ]}>
        <RefreshCw
          size={15}
          color={inverted ? '#111111' : theme.onPrimary}
          strokeWidth={2}
        />
        <Text
          style={[
            styles.retryText,
            {
              color: inverted ? '#111111' : theme.onPrimary,
              fontFamily: roofiTypography.fontFamily.bodyBold,
            },
          ]}>
          Try Again
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: roofiSpacing[6],
    gap: roofiSpacing[4],
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    gap: 8,
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: 11,
    borderRadius: roofiRadii.pill,
  },
  retryText: {
    fontSize: 14,
  },
  pressed: { opacity: 0.8 },
});
