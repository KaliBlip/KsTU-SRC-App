import { DrawerActions } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { router, useNavigation } from 'expo-router';
import { ChevronLeft, Menu } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';
import Animated, { type AnimatedProps } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

export const TOP_HEADER_HEIGHT = 64;

type TopHeaderProps = {
  title: string;
  subtitle?: string;
  /** 'menu' opens the flyout drawer; 'back' pops the stack; 'none' hides the left button. */
  leftMode?: 'menu' | 'back' | 'none';
  rightSlot?: ReactNode;
  /** Float transparently over scrolling content so content refracts behind the glass. */
  floating?: boolean;
  /** Optional Reanimated style for scroll-driven hide/show transitions. */
  animatedStyle?: AnimatedProps<ViewProps>['style'];
};

export function TopHeader({
  title,
  subtitle,
  leftMode = 'menu',
  rightSlot,
  floating = false,
  animatedStyle,
}: TopHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const useLiquidGlass = isLiquidGlassAvailable();
  const isDark = theme.scheme === 'dark';

  const handleLeftPress = () => {
    if (leftMode === 'menu') {
      navigation.dispatch(DrawerActions.openDrawer());
    } else if (leftMode === 'back') {
      router.back();
    }
  };

  const glassBorderColor = isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(255, 255, 255, 0.55)';
  const fallbackBg = isDark
    ? 'rgba(23, 23, 23, 0.68)'
    : 'rgba(255, 255, 255, 0.68)';
  const buttonBg = isDark
    ? 'rgba(255, 255, 255, 0.10)'
    : 'rgba(0, 0, 0, 0.05)';

  const innerContent = (
    <View style={styles.innerRow}>
      <View style={styles.leftGroup}>
        {leftMode !== 'none' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={leftMode === 'menu' ? 'Open menu' : 'Go back'}
            onPress={handleLeftPress}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: buttonBg,
                borderColor: glassBorderColor,
              },
              pressed && styles.pressed,
            ]}>
            {leftMode === 'menu' ? (
              <Menu size={19} color={theme.foreground} strokeWidth={1.8} />
            ) : (
              <ChevronLeft size={20} color={theme.foreground} strokeWidth={1.8} />
            )}
          </Pressable>
        ) : null}

        <View style={styles.titleStack}>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[
                styles.subtitle,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.mono,
                },
              ]}>
              {subtitle.toUpperCase()}
            </Text>
          ) : null}
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            {title}
          </Text>
        </View>
      </View>

      {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
    </View>
  );

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        floating
          ? styles.floatingOuter
          : [styles.inlineOuter, { marginTop: -insets.top }],
        animatedStyle,
      ]}>
      {useLiquidGlass ? (
        <GlassView
          glassEffectStyle="regular"
          colorScheme={theme.scheme}
          style={[
            styles.glassBar,
            { paddingTop: insets.top, borderColor: glassBorderColor },
          ]}>
          <View
            pointerEvents="none"
            style={[
              styles.statusAreaTint,
              { height: insets.top, backgroundColor: theme.background },
            ]}
          />
          {innerContent}
        </GlassView>
      ) : (
        <BlurView
          intensity={65}
          tint={isDark ? 'dark' : 'light'}
          style={[
            styles.glassBar,
            {
              paddingTop: insets.top,
              borderColor: glassBorderColor,
              backgroundColor: fallbackBg,
            },
          ]}>
          <View
            pointerEvents="none"
            style={[
              styles.statusAreaTint,
              { height: insets.top, backgroundColor: theme.background },
            ]}
          />
          {innerContent}
        </BlurView>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  inlineOuter: {
    paddingBottom: roofiSpacing[2],
  },
  floatingOuter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  glassBar: {
    borderRadius: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  statusAreaTint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 10,
    gap: roofiSpacing[3],
  },
  leftGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleStack: {
    flex: 1,
    gap: 2,
  },
  subtitle: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.2,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
