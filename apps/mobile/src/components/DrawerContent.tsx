import { DrawerActions } from '@react-navigation/native';
import { Image } from 'expo-image';
import { router, usePathname, useSegments } from 'expo-router';
import type { Drawer } from 'expo-router/drawer';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Globe,
  HeartHandshake,
  Home,
  Info,
  LogOut,
  MapPin,
  MessageCircle,
  User as UserIcon,
  Users,
} from '@/components/ui/icons';
import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SocialLinksGrid } from '@/components/SocialLinksGrid';
import {
  brandPalette,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useLogout } from '@/hooks/use-auth';
import { formatIndexNumber, userImageUrl } from '@/lib/format';
import { hapticSelection } from '@/lib/haptics';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

type DrawerContentProps = Parameters<
  NonNullable<React.ComponentProps<typeof Drawer>['drawerContent']>
>[0];

type DrawerItemConfig = {
  label: string;
  href: string;
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
};

const CAMPUS_ITEMS: DrawerItemConfig[] = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Group Chats', href: '/chats', icon: MessageCircle },
  { label: 'Campus Map', href: '/map', icon: MapPin },
  { label: 'Resources', href: '/(app)/(drawer)/(resources)', icon: BookOpen },
  {
    label: 'Scholarship & Claims',
    href: '/welfare',
    icon: HeartHandshake,
  },
];

const ACCOUNT_ITEMS: DrawerItemConfig[] = [
  { label: 'My Profile', href: '/profile', icon: UserIcon },
  { label: 'SRC Executives', href: '/executives', icon: Users },
  { label: 'About KsTU SRC', href: '/about', icon: Info },
];

const EXTERNAL_LINKS = [
  { label: 'KsTU vClass', url: 'https://vclass.kstu.edu.gh' },
  { label: 'Student Portal', url: 'https://student.kstu.edu.gh/login' },
  { label: 'KsTU Website', url: 'https://kstu.edu.gh' },
];

export function DrawerContent(props: DrawerContentProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const segments = useSegments() as string[];
  const user = useAuthStore((s) => s.user);
  const logoutMutation = useLogout();

  const drawerBg = theme.surface;
  const activeRowBg = theme.primary;

  const photoUrl = userImageUrl(user?.user_img);
  const initials = (user?.name ?? 'S').trim().charAt(0).toUpperCase();
  const metaParts = [
    formatIndexNumber(user?.index_no) || user?.email,
    user?.current_level ? `L${user.current_level}` : null,
  ].filter(Boolean);

  const navigateTo = (href: string) => {
    props.navigation.dispatch(DrawerActions.closeDrawer());
    if (href === '/') {
      props.navigation.navigate('(hub)', { screen: 'index' });
      return;
    }
    if (href === '/(app)/(drawer)/(resources)') {
      props.navigation.navigate('(resources)', { screen: 'index' });
      return;
    }
    if (href === '/welfare') {
      props.navigation.navigate('welfare', { screen: 'index' });
      return;
    }
    router.navigate(href as never);
  };

  const openExternal = async (url: string) => {
    props.navigation.dispatch(DrawerActions.closeDrawer());
    await WebBrowser.openBrowserAsync(url);
  };

  const isRouteActive = (href: string) => {
    if (href === '/') {
      return (
        segments.includes('(hub)') &&
        !segments.includes('chats') &&
        pathname !== '/chats'
      );
    }
    if (href === '/chats') {
      return pathname === '/chats' || pathname.startsWith('/chat/');
    }
    if (href === '/map') {
      return pathname === '/map' || segments.includes('map');
    }
    if (href === '/(app)/(drawer)/(resources)') {
      return segments.includes('(resources)');
    }
    if (href === '/welfare') {
      return pathname === '/welfare' || pathname.startsWith('/welfare/');
    }
    if (href === '/profile') {
      return pathname === '/profile' || pathname === '/edit-profile';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderGroup = (title: string, items: DrawerItemConfig[]) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.mutedText }]}>
        {title}
      </Text>
      <View style={styles.sectionItems}>
        {items.map((item) => {
          const active = isRouteActive(item.href);
          const Icon = item.icon;
          return (
            <Pressable
              key={item.href}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                hapticSelection();
                navigateTo(item.href);
              }}
              style={({ pressed }) => [
                styles.navRow,
                active && { backgroundColor: activeRowBg },
                pressed && styles.pressed,
              ]}>
              <Icon
                size={18}
                color={active ? theme.onPrimary : theme.secondary}
                strokeWidth={active ? 2.1 : 1.75}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.navLabel,
                  {
                    color: active ? theme.onPrimary : theme.secondary,
                    fontFamily: roofiTypography.fontFamily.ui,
                  },
                ]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: drawerBg,
          paddingTop: insets.top + 12,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}>
      {/* Calm Tappable Profile Header */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open profile for ${user?.name?.trim() || 'KsTU Student'}`}
        onPress={() => {
          hapticSelection();
          navigateTo('/profile');
        }}
        style={({ pressed }) => [
          styles.profileHeader,
          { borderBottomColor: theme.divider },
          pressed && styles.pressed,
        ]}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarInitial}>{initials}</Text>
          </View>
        )}

        <View style={styles.profileInfo}>
          <Text
            numberOfLines={1}
            style={[styles.studentName, { color: theme.foreground }]}>
            {user?.name?.trim() || 'KsTU Student'}
          </Text>
          {metaParts.length > 0 ? (
            <Text
              numberOfLines={1}
              style={[styles.studentMeta, { color: theme.mutedText }]}>
              {metaParts.join(' · ')}
            </Text>
          ) : null}
        </View>

        <ChevronRight size={17} color={theme.mutedText} strokeWidth={1.9} />
      </Pressable>

      {/* Navigation Sections */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {renderGroup('Campus', CAMPUS_ITEMS)}
        {renderGroup('Account', ACCOUNT_ITEMS)}

        {/* External Portals */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.mutedText }]}>
            KsTU Portals
          </Text>
          <View style={styles.sectionItems}>
            {EXTERNAL_LINKS.map((link) => (
              <Pressable
                key={link.url}
                accessibilityRole="link"
                accessibilityLabel={link.label}
                onPress={() => {
                  hapticSelection();
                  void openExternal(link.url);
                }}
                style={({ pressed }) => [
                  styles.navRow,
                  pressed && styles.pressed,
                ]}>
                <Globe size={18} color={theme.secondary} strokeWidth={1.75} />
                <Text
                  numberOfLines={1}
                  style={[styles.navLabel, { color: theme.secondary }]}>
                  {link.label}
                </Text>
                <ArrowUpRight
                  size={15}
                  color={theme.mutedText}
                  strokeWidth={1.8}
                />
              </Pressable>
            ))}
          </View>
        </View>

        <SocialLinksGrid
          onOpenLink={() =>
            props.navigation.dispatch(DrawerActions.closeDrawer())
          }
        />
      </ScrollView>

      {/* Quiet Unfilled Sign Out Row */}
      <View style={[styles.footer, { borderTopColor: theme.divider }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          onPress={() => {
            Alert.alert(
              'Sign out?',
              'You will need to sign in again to access your student account.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Sign Out',
                  style: 'destructive',
                  onPress: () => {
                    props.navigation.dispatch(DrawerActions.closeDrawer());
                    logoutMutation.mutate();
                  },
                },
              ],
            );
          }}
          style={({ pressed }) => [
            styles.logoutRow,
            pressed && styles.pressed,
          ]}>
          <LogOut size={18} color={theme.error} strokeWidth={1.9} />
          <Text style={[styles.logoutText, { color: theme.error }]}>
            Sign out
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: brandPalette.ultramarineBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: roofiTypography.fontFamily.display,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  studentName: {
    fontSize: 16,
    lineHeight: 21,
    fontFamily: roofiTypography.fontFamily.display,
  },
  studentMeta: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: roofiTypography.fontFamily.mono,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: roofiSpacing[4],
    gap: 20,
  },
  section: {
    gap: 4,
  },
  sectionTitle: {
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 10,
    marginBottom: 2,
    fontFamily: roofiTypography.fontFamily.ui,
  },
  sectionItems: {
    gap: 2,
  },
  navRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    borderCurve: 'continuous',
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: roofiTypography.fontFamily.ui,
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  logoutRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    borderCurve: 'continuous',
  },
  logoutText: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: {
    opacity: 0.72,
  },
});
