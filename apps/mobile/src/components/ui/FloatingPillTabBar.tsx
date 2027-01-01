import { DrawerActions } from '@react-navigation/native';
import { router, useNavigation, type Tabs } from 'expo-router';
import { Home, Menu, type LucideIcon } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/ui/PressableScale';

import {
  brandPalette,
  roofiNavigation,
  roofiTypography,
} from '@/constants/theme';
import { hapticSelection } from '@/lib/haptics';
import { emitTabScrollToTop } from '@/lib/tab-scroll-top';
import { useTheme } from '@/theme/useTheme';

type BottomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

export type TabIconMap = Record<string, LucideIcon>;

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

  const dockBg = isDark
    ? 'rgba(28, 29, 34, 0.94)'
    : roofiNavigation.background;
  const activePillBg = isDark
    ? theme.primary
    : roofiNavigation.activeSurface;
  const activeFg = '#FFFFFF';
  const inactiveFg = isDark
    ? 'rgba(235, 235, 245, 0.74)'
    : roofiNavigation.inactive;
  const menuBg = brandPalette.golden;
  const menuFg = brandPalette.chineseBlack;

  const reduceMotion = useReducedMotion();
  const layoutsRef = useRef<
    Record<string, { x: number; width: number; height: number }>
  >({});
  const hasInitializedRef = useRef(false);
  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillHeight = useSharedValue(46);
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
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        gap: 8,
        paddingBottom: Math.max(insets.bottom, 12),
      }}>
      {/* Floating dark pill tab dock */}
      <View
        accessibilityRole="tablist"
        style={{
          position: 'relative',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 6,
          paddingVertical: 6,
          borderRadius: 22,
          borderCurve: 'continuous',
          backgroundColor: dockBg,
          borderWidth: 1,
          borderColor: isDark
            ? 'rgba(255,255,255,0.12)'
            : 'rgba(23,23,23,0.08)',
          elevation: 8,
          shadowColor: '#171717',
          shadowOpacity: isDark ? 0.4 : 0.16,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 4 },
          gap: 2,
        }}>
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 0,
              top: 6,
              borderRadius: 16,
              borderCurve: 'continuous',
              backgroundColor: activePillBg,
            },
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
            style={{
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              minWidth: 58,
              minHeight: 46,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 16,
            }}>
            <Home
              size={19}
              color={inactiveFg}
              strokeWidth={1.7}
            />
            <Text
              numberOfLines={1}
              style={{
                color: inactiveFg,
                fontFamily: roofiTypography.fontFamily.ui,
                fontSize: 11,
                lineHeight: 14,
              }}>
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
              style={{
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                minWidth: 58,
                minHeight: 46,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
              {Icon ? (
                <View style={{ position: 'relative' }}>
                  <Icon
                    size={19}
                    color={isFocused ? activeFg : inactiveFg}
                    strokeWidth={isFocused ? 2.1 : 1.7}
                  />
                  {badgeCount > 0 ? (
                    <View
                      style={{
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
                      }}>
                      <Text
                        style={{
                          color: brandPalette.chineseBlack,
                          fontSize: 11,
                          fontWeight: '700',
                          fontFamily: roofiTypography.fontFamily.mono,
                        }}>
                        {badgeCount > 99 ? '99+' : badgeCount}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
              <Text
                numberOfLines={1}
                style={{
                  color: isFocused ? activeFg : inactiveFg,
                  fontFamily: roofiTypography.fontFamily.ui,
                  fontSize: 11,
                  lineHeight: 14,
                }}>
                {label}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {/* Detached circular Flyout Menu trigger matching Field Shift's extension dock */}
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Open navigation menu"
        onPress={() => {
          hapticSelection();
          drawerNav.dispatch(DrawerActions.openDrawer());
        }}
        style={{
          width: 50,
          height: 50,
          borderRadius: 25,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: menuBg,
          borderWidth: 2,
          borderColor: isDark ? '#171717' : '#FFFFFF',
          elevation: 8,
          shadowColor: '#171717',
          shadowOpacity: isDark ? 0.4 : 0.18,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 4 },
        }}>
        <Menu size={21} color={menuFg} strokeWidth={2.2} />
      </PressableScale>
    </View>
  );
}
