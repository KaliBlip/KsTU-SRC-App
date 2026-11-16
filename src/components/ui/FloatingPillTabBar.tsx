import { DrawerActions } from '@react-navigation/native';
import { router, useNavigation, type Tabs } from 'expo-router';
import { Home, Menu, type LucideIcon } from 'lucide-react-native';
import React from 'react';

type BottomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  brandPalette,
  roofiNavigation,
  roofiRadii,
  roofiTypography,
} from '@/constants/theme';
import { hapticSelection } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';

export type TabIconMap = Record<string, LucideIcon>;

export function FloatingPillTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  icons,
  showHomeTab = false,
}: BottomTabBarProps & { icons: TabIconMap; showHomeTab?: boolean }) {
  const { scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const drawerNav = useNavigation();
  const isDark = scheme === 'dark';

  const visibleRoutes = state.routes.filter((route) => {
    const options = descriptors[route.key]?.options as
      | { href?: string | null }
      | undefined;
    return options?.href !== null;
  });

  const dockBg = isDark
    ? brandPalette.ultramarineBlue
    : roofiNavigation.background;
  const activePillBg = isDark
    ? brandPalette.chineseBlack
    : roofiNavigation.activeSurface;
  const activeFg = '#FFFFFF';
  const inactiveFg = isDark
    ? 'rgba(255, 255, 255, 0.78)'
    : roofiNavigation.inactive;
  const menuBg = brandPalette.golden;
  const menuFg = brandPalette.chineseBlack;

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
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 7,
          paddingVertical: 6,
          borderRadius: 28,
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
        {showHomeTab ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Home"
            onPress={() => router.navigate('/(app)/(hub)')}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 8,
              borderRadius: roofiRadii.pill,
              opacity: pressed ? 0.6 : 1,
            })}>
            <Home
              size={17}
              color={inactiveFg}
              strokeWidth={1.7}
            />
            <Text
              numberOfLines={1}
              style={{
                color: inactiveFg,
                fontFamily: roofiTypography.fontFamily.body,
                fontSize: 12.5,
                letterSpacing: -0.2,
              }}>
              Home
            </Text>
          </Pressable>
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

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              hapticSelection();
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          if (isFocused) {
            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={{ selected: true }}
                accessibilityLabel={options?.tabBarAccessibilityLabel ?? label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: roofiRadii.pill,
                  backgroundColor: activePillBg,
                  opacity: pressed ? 0.85 : 1,
                })}>
                {Icon ? (
                  <Icon
                    size={17}
                    color={activeFg}
                    strokeWidth={2.1}
                  />
                ) : null}
                <Text
                  numberOfLines={1}
                  style={{
                    color: activeFg,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                    fontSize: 13,
                    letterSpacing: -0.2,
                  }}>
                  {label}
                </Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: false }}
              accessibilityLabel={options?.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: roofiRadii.pill,
                opacity: pressed ? 0.6 : 1,
              })}>
              {Icon ? (
                <Icon
                  size={17}
                  color={inactiveFg}
                  strokeWidth={1.7}
                />
              ) : null}
              <Text
                numberOfLines={1}
                style={{
                  color: inactiveFg,
                  fontFamily: roofiTypography.fontFamily.body,
                  fontSize: 12.5,
                  letterSpacing: -0.2,
                }}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Detached circular Flyout Menu trigger matching Field Shift's extension dock */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open navigation menu"
        onPress={() => drawerNav.dispatch(DrawerActions.openDrawer())}
        style={({ pressed }) => ({
          width: 46,
          height: 46,
          borderRadius: 23,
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
          opacity: pressed ? 0.82 : 1,
        })}>
        <Menu size={20} color={menuFg} strokeWidth={2.2} />
      </Pressable>
    </View>
  );
}
