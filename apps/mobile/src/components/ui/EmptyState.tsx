import { Pressable, StyleSheet, Text, View } from 'react-native';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { hapticLight } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}: EmptyStateProps) {
  const theme = useTheme();

  return (
    <View style={[styles.container, compact && styles.compact]}>
      <Text
        accessibilityRole="header"
        style={[
          styles.title,
          {
            color: theme.foreground,
            fontFamily: roofiTypography.fontFamily.display,
          },
        ]}>
        {title}
      </Text>

      {description ? (
        <Text
          style={[
            styles.description,
            {
              color: theme.secondary,
              fontFamily: roofiTypography.fontFamily.body,
            },
          ]}>
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={() => {
            hapticLight();
            onAction();
          }}
          style={({ pressed }) => [
            styles.actionBtn,
            { backgroundColor: theme.primary },
            pressed && styles.pressed,
          ]}>
          <Text
            style={[
              styles.actionText,
              {
                color: theme.onPrimary,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: roofiSpacing[8],
    paddingHorizontal: roofiSpacing[6],
    gap: roofiSpacing[2],
  },
  compact: {
    paddingVertical: roofiSpacing[5],
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: roofiSpacing[1],
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 280,
  },
  actionBtn: {
    marginTop: roofiSpacing[3],
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: roofiSpacing[3],
    borderRadius: roofiRadii.pill,
  },
  actionText: {
    fontSize: 14,
  },
  pressed: {
    opacity: 0.8,
  },
});
