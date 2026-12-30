import { DrawerActions } from '@react-navigation/native';
import { useNavigation, type Href } from 'expo-router';
import { ChevronLeft, Menu } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';
import Animated, { type AnimatedProps } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  LiquidGlassGroup,
  LiquidGlassSurface,
} from '@/components/ui/LiquidGlassSurface';
import { TopScrollEdgeBlur } from '@/components/ui/TopScrollEdgeBlur';
import { brandPalette, roofiSpacing, roofiTypography } from '@/constants/theme';
import { safeBack } from '@/lib/navigation';
import { useTheme } from '@/theme/useTheme';

export const TOP_HEADER_HEIGHT = 56;

type TopHeaderProps = {
  title: string;
  subtitle?: string;
  /** 'menu' opens the flyout drawer; 'back' pops the stack; 'none' hides the left button. */
  leftMode?: 'menu' | 'back' | 'none';
  /** Fallback route when leftMode="back" has no history (e.g. cold-start deep link). */
  fallbackHref?: Href;
  rightSlot?: ReactNode;
  /** Float over scrolling content with iOS 26 progressive edge fade. */
  floating?: boolean;
  /** Optional Reanimated style for scroll-driven hide/show transitions. */
  animatedStyle?: AnimatedProps<ViewProps>['style'];
};

/**
 * Sovra-inspired iOS 26 Header & Title Section:
 * - No hard bottom border or boxed chrome bar.
 * - Progressive faded top edge into the Dynamic Island / safe area.
 * - Floating Liquid Glass circular orbs for navigation & actions.
 * - Large editorial display title on top-level screens, crisp compact title on sub-routes.
 */
export function TopHeader({
  title,
  subtitle,
  leftMode = 'menu',
  fallbackHref = '/',
  rightSlot,
  floating = false,
  animatedStyle,
}: TopHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const isSubRoute = leftMode === 'back';

  const handleLeftPress = () => {
    if (leftMode === 'menu') {
      navigation.dispatch(DrawerActions.openDrawer());
    } else if (leftMode === 'back') {
      safeBack(fallbackHref);
    }
  };

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        floating
          ? [styles.floatingOuter, { paddingTop: insets.top + 6 }]
          : [
              styles.inlineOuter,
              { marginTop: -insets.top, paddingTop: insets.top + 6 },
            ],
        animatedStyle,
      ]}>
      {floating ? (
        <TopScrollEdgeBlur height={insets.top + TOP_HEADER_HEIGHT + 24} zIndex={0} />
      ) : null}

      <View style={styles.innerRow}>
        {isSubRoute ? (
          <LiquidGlassSurface
            borderRadius={21}
            intensity={68}
            tint={theme.scheme}
            glassStyle="regular"
            interactive
            style={styles.orb}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={handleLeftPress}
              hitSlop={8}
              style={({ pressed }) => [styles.orbInner, pressed && styles.pressed]}>
              <ChevronLeft size={20} color={theme.foreground} strokeWidth={2.1} />
            </Pressable>
          </LiquidGlassSurface>
        ) : null}

        <View style={styles.titleStack}>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[
                styles.subtitle,
                {
                  color: isSubRoute
                    ? theme.secondary
                    : brandPalette.ultramarineBlue,
                  fontFamily: isSubRoute
                    ? roofiTypography.fontFamily.mono
                    : roofiTypography.fontFamily.ui,
                },
              ]}>
              {subtitle}
            </Text>
          ) : null}
          <Text
            numberOfLines={isSubRoute ? 1 : 2}
            style={[
              isSubRoute ? styles.subTitle : styles.largeTitle,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            {title}
          </Text>
        </View>

        <LiquidGlassGroup spacing={10} style={styles.rightGroup}>
          {rightSlot}
          {leftMode === 'menu' ? (
            <LiquidGlassSurface
              borderRadius={21}
              intensity={68}
              tint={theme.scheme}
              glassStyle="regular"
              interactive
              style={styles.orb}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open menu"
                onPress={handleLeftPress}
                hitSlop={8}
                style={({ pressed }) => [styles.orbInner, pressed && styles.pressed]}>
                <Menu size={19} color={theme.foreground} strokeWidth={1.9} />
              </Pressable>
            </LiquidGlassSurface>
          ) : null}
        </LiquidGlassGroup>
      </View>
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
    paddingBottom: 12,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 6,
    gap: 12,
    zIndex: 2,
  },
  orb: {
    width: 42,
    height: 42,
  },
  orbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleStack: {
    flex: 1,
    gap: 2,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  largeTitle: {
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.7,
  },
  subTitle: {
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.3,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pressed: {
    opacity: 0.72,
  },
});
