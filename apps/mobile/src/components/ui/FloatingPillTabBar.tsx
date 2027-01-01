import { DrawerActions } from '@react-navigation/native';
import { router, useNavigation, type Tabs } from 'expo-router';
import { Home, Menu, type AppIcon } from '@/components/ui/icons';
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  LiquidGlassGroup,
  LiquidGlassSurface,
} from '@/components/ui/LiquidGlassSurface';
import { PressableScale } from '@/components/ui/PressableScale';

import {
  brandPalette,
  roofiTypography,
} from '@/constants/theme';
import { hapticSelection } from '@/lib/haptics';
import { emitTabScrollToTop } from '@/lib/tab-scroll-top';
import { useTheme } from '@/theme/useTheme';

type BottomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

export type TabIconMap = Record<string, AppIcon>;

const DOCK_HEIGHT = 58;
const DOCK_RADIUS = DOCK_HEIGHT / 2;
const DOCK_PADDING = 5;
const PILL_RADIUS = DOCK_RADIUS - DOCK_PADDING;

export function FloatingPillTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  icons,
  showHomeTab = false,
  badges,
}: BottomTabBarProps & {
  icons: TabIconMap;
  showHomeTab?: boolean;
  badges?: Record<string, number>;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const drawerNav = useNavigation();
  const isDark = theme.isDark;

  const visibleRoutes = state.routes.filter((route) => {
    const options = descriptors[route.key]?.options as
      | { href?: string | null }
      | undefined;
    return options?.href !== null;
  });

  const activePillBg = theme.primary;
  const activeFg = theme.onPrimary;
  const inactiveFg = isDark
    ? 'rgba(242, 242, 247, 0.72)'
    : 'rgba(23, 23, 23, 0.68)';

  const reduceMotion = useReducedMotion();
  const layoutsRef = useRef<
    Record<string, { x: number; width: number; height: number }>
  >({});
  const hasInitializedRef = useRef(false);
  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillHeight = useSharedValue(DOCK_HEIGHT - DOCK_PADDING * 2);
  const pillOpacity = useSharedValue(0);

  const focusedKey = state.routes[state.index]?.key;

  const syncPillToKey = (key: string | undefined) => {
    if (!key) {
      pillOpacity.value = 0;
      return;
    }
    const frame = layoutsRef.current[key];
    if (!frame) {
      pillOpacity.value = 0;
      return;
    }
    if (!hasInitializedRef.current || reduceMotion) {
      pillX.value = frame.x;
      pillWidth.value = frame.width;
      pillHeight.value = frame.height;
      hasInitializedRef.current = true;
    } else {
      const springConfig = { duration: 280, dampingRatio: 0.85 };
      pillX.value = withSpring(frame.x, springConfig);
      pillWidth.value = withSpring(frame.width, springConfig);
      pillHeight.value = frame.height;
    }
    pillOpacity.value = 1;
  };

  useEffect(() => {
    syncPillToKey(focusedKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedKey, reduceMotion]);

  const activePillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    width: pillWidth.value,
    height: pillHeight.value,
    transform: [{ translateX: pillX.value }],
  }));

  return (
    <LiquidGlassGroup
      spacing={10}
      pointerEvents="box-none"
      style={[
        styles.outerRow,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}>
      {/* iOS 26 Liquid Glass Capsule Tab Dock */}
      <LiquidGlassSurface
        borderRadius={DOCK_RADIUS}
        intensity={78}
        tint={theme.scheme}
        glassStyle="regular"
        interactive
        style={styles.dockGlass}>
        <View
          accessibilityRole="tablist"
          style={styles.dockInner}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activePill,
              { backgroundColor: activePillBg },
              activePillStyle,
            ]}
          />

          {showHomeTab ? (
            <PressableScale
              accessibilityRole="tab"
              accessibilityLabel="Home"
              onPress={() => {
                hapticSelection();
                router.navigate('/');
              }}
              style={styles.tabItem}>
              <Home size={19} color={inactiveFg} strokeWidth={1.75} />
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, { color: inactiveFg }]}>
                Home
              </Text>
            </PressableScale>
          ) : null}

          {visibleRoutes.map((route) => {
            const routeIndex = state.routes.findIndex((r) => r.key === route.key);
            const options = descriptors[route.key]?.options as
              | {
                  tabBarLabel?: string;
                  title?: string;
                  tabBarAccessibilityLabel?: string;
                }
              | undefined;

            const isFocused = state.index === routeIndex;
            const label =
              typeof options?.tabBarLabel === 'string'
                ? options.tabBarLabel
                : typeof options?.title === 'string'
                  ? options.title
                  : route.name;

            const Icon = icons[route.name];
            const badgeCount = badges?.[route.name] ?? 0;

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                hapticSelection();
                navigateToTab(route.key);
              } else if (isFocused) {
                hapticSelection();
                emitTabScrollToTop(route.name);
              }
            };

            const onLongPress = () => {
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            const handleTabLayout = (e: LayoutChangeEvent) => {
              const { x, width, height } = e.nativeEvent.layout;
              layoutsRef.current[route.key] = { x, width, height };
              if (isFocused) {
                syncPillToKey(route.key);
              }
            };

            const baseLabel = options?.tabBarAccessibilityLabel ?? label;
            const a11yLabel =
              badgeCount > 0 ? `${baseLabel}, ${badgeCount} unread` : baseLabel;

            return (
              <PressableScale
                key={route.key}
                onLayout={handleTabLayout}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={a11yLabel}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.tabItem}>
                {Icon ? (
                  <View style={styles.iconWrap}>
                    <Icon
                      size={19}
                      color={isFocused ? activeFg : inactiveFg}
                      strokeWidth={isFocused ? 2.1 : 1.75}
                    />
                    {badgeCount > 0 ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>
                          {badgeCount > 99 ? '99+' : badgeCount}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    { color: isFocused ? activeFg : inactiveFg },
                  ]}>
                  {label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </LiquidGlassSurface>

      {/* Detached Matching 58pt Liquid Glass Menu Orb */}
      <LiquidGlassSurface
        borderRadius={DOCK_RADIUS}
        intensity={78}
        tint={theme.scheme}
        glassStyle="regular"
        interactive
        style={styles.menuOrbGlass}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
          onPress={() => {
            hapticSelection();
            drawerNav.dispatch(DrawerActions.openDrawer());
          }}
          style={styles.menuOrbInner}>
          <Menu size={21} color={theme.foreground} strokeWidth={2} />
        </PressableScale>
      </LiquidGlassSurface>
    </LiquidGlassGroup>
  );
}

const styles = StyleSheet.create({
  outerRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  dockGlass: {
    height: DOCK_HEIGHT,
  },
  dockInner: {
    flex: 1,
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: DOCK_PADDING,
    paddingVertical: DOCK_PADDING,
    gap: 2,
  },
  activePill: {
    position: 'absolute',
    left: 0,
    top: DOCK_PADDING,
    borderRadius: PILL_RADIUS,
    borderCurve: 'continuous',
  },
  tabItem: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: 62,
    height: DOCK_HEIGHT - DOCK_PADDING * 2,
    paddingHorizontal: 12,
    borderRadius: PILL_RADIUS,
  },
  iconWrap: {
    position: 'relative',
  },
  tabLabel: {
    fontFamily: roofiTypography.fontFamily.ui,
    fontSize: 11,
    lineHeight: 13,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: brandPalette.golden,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: brandPalette.chineseBlack,
    fontSize: 11,
    fontWeight: '700',
    fontFamily: roofiTypography.fontFamily.mono,
    fontVariant: ['tabular-nums'],
  },
  menuOrbGlass: {
    width: DOCK_HEIGHT,
    height: DOCK_HEIGHT,
  },
  menuOrbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
