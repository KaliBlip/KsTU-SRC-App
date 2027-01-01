import { ChevronRight } from '@/components/ui/icons';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { roofiTypography } from '@/constants/theme';
import { hapticSelection } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';

type SeeAllButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
  label?: string;
};

export function SeeAllButton({
  accessibilityLabel,
  onPress,
  label = 'See All',
}: SeeAllButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      onPress={() => {
        hapticSelection();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
      ]}>
      <Text
        style={[
          styles.label,
          {
            color: theme.primaryText,
            fontFamily: roofiTypography.fontFamily.bodyBold,
          },
        ]}>
        {label}
      </Text>
      <ChevronRight size={15} color={theme.primaryText} strokeWidth={2.2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.72,
  },
});
