import { DrawerActions } from '@react-navigation/native';
import { router, usePathname } from 'expo-router';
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
  User as UserIcon,
  Users,
} from 'lucide-react-native';
import React from 'react';
import {
  Image,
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
  { label: 'Home', href: '/(app)/(hub)', icon: Home },
  { label: 'Resources', href: '/(app)/(resources)', icon: BookOpen },
  { label: 'Campus Map', href: '/(app)/(hub)/map', icon: MapPin },
  {
    label: 'Scholarship & Claims',
    href: '/(app)/welfare',
    icon: HeartHandshake,
  },
];

const ACCOUNT_ITEMS: DrawerItemConfig[] = [
  { label: 'My Profile', href: '/(app)/profile', icon: UserIcon },
  { label: 'SRC Executives', href: '/(app)/executives', icon: Users },
  { label: 'About KsTU SRC', href: '/(app)/about', icon: Info },
];

const EXTERNAL_LINKS = [
  { label: 'KsTU vClass', url: 'https://vclass.kstu.edu.gh' },
  { label: 'Student Portal', url: 'https://student.kstu.edu.gh/login' },
  { label: 'KsTU Website', url: 'https://kstu.edu.gh' },
];

export function DrawerContent(props: DrawerContentProps) {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const logoutMutation = useLogout();

  const drawerBg = isDark ? '#141518' : '#FFFFFF';
  const activeRowBg = isDark ? '#22242A' : '#F1F5F9';

  const photoUrl = userImageUrl(user?.user_img);
  const initials = (user?.name ?? 'S').trim().charAt(0).toUpperCase();
  const metaParts = [
    formatIndexNumber(user?.index_no) || user?.email,
    user?.current_level ? `L${user.current_level}` : null,
  ].filter(Boolean);

  const navigateTo = (href: string) => {
    props.navigation.dispatch(DrawerActions.closeDrawer());
    router.push(href as never);
  };

  const openExternal = async (url: string) => {
    props.navigation.dispatch(DrawerActions.closeDrawer());
    await WebBrowser.openBrowserAsync(url);
  };

  const isRouteActive = (href: string) => {
    const normalized = href.replace('/(app)', '').replace('/index', '');
    if (normalized === '/(hub)') {
      return (
        pathname === '/' ||
        pathname === '/(hub)' ||
        pathname === '/clips' ||
        pathname === '/notices' ||
        pathname === '/trending'
      );
    }
    if (normalized === '/(resources)') {
      return (
        pathname === '/(resources)' ||
        pathname.startsWith('/(resources)/') ||
        pathname === '/past-questions' ||
        pathname === '/legal' ||
        pathname === '/library'
      );
    }
    if (normalized === '/welfare') {
      return pathname === '/welfare' || pathname.startsWith('/welfare/');
    }
    const cleanTarget = normalized
      .replace('/(hub)', '')
      .replace('/(resources)', '');
    return pathname === cleanTarget || pathname === normalized;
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
              onPress={() => navigateTo(item.href)}
              style={({ pressed }) => [
                styles.navRow,
                active && { backgroundColor: activeRowBg },
                pressed && styles.pressed,
              ]}>
              <Icon
                size={18}
                color={active ? theme.primaryText : theme.secondary}
                strokeWidth={active ? 2.1 : 1.75}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.navLabel,
                  {
                    color: active ? theme.foreground : theme.secondary,
                    fontFamily: active
                      ? roofiTypography.fontFamily.bodyBold
                      : roofiTypography.fontFamily.body,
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
        onPress={() => navigateTo('/(app)/profile')}
        style={({ pressed }) => [
          styles.profileHeader,
          { borderBottomColor: theme.divider },
          pressed && styles.pressed,
        ]}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={styles.avatar} />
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
                onPress={() => void openExternal(link.url)}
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
          onPress={() => {
            props.navigation.dispatch(DrawerActions.closeDrawer());
            logoutMutation.mutate();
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
    fontFamily: roofiTypography.fontFamily.display,
  },
  studentMeta: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.body,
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
    fontSize: 12,
    paddingHorizontal: 10,
    marginBottom: 2,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  sectionItems: {
    gap: 2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: 12,
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: 12,
  },
  logoutText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: {
    opacity: 0.72,
  },
});
