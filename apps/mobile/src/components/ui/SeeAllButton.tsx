import { ChevronRight } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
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
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.primarySoft },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: roofiSpacing[1],
    paddingHorizontal: roofiSpacing[3],
    borderRadius: roofiRadii.pill,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.72,
  },
});
