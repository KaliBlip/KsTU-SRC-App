import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

interface TopScrollEdgeBlurProps {
  /** Total height from the top of the screen (including safe-area inset). */
  height: number;
  zIndex?: number;
}

/**
 * Sovra-style iOS 26 progressive faded top edge extending into the safe area / Dynamic Island
 * so scrolling content dissolves smoothly behind floating headers with zero hard border.
 */
export const TopScrollEdgeBlur = React.memo(function TopScrollEdgeBlur({
  height,
  zIndex = 18,
}: TopScrollEdgeBlurProps) {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';

  const colors: [string, string, string, string] = isDark
    ? [
        'rgba(0, 0, 0, 0.96)',
        'rgba(0, 0, 0, 0.76)',
        'rgba(0, 0, 0, 0.28)',
        'rgba(0, 0, 0, 0)',
      ]
    : [
        'rgba(242, 242, 247, 0.96)',
        'rgba(242, 242, 247, 0.76)',
        'rgba(242, 242, 247, 0.28)',
        'rgba(242, 242, 247, 0)',
      ];

  return (
    <View pointerEvents="none" style={[styles.container, { height, zIndex }]}>
      <LinearGradient
        colors={colors}
        locations={[0, 0.48, 0.8, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
