import { DrawerActions } from '@react-navigation/native';
import { router, usePathname } from 'expo-router';
import type { Drawer } from 'expo-router/drawer';

type DrawerContentProps = Parameters<
  NonNullable<React.ComponentProps<typeof Drawer>['drawerContent']>
>[0];
import * as WebBrowser from 'expo-web-browser';
import {
  Award,
  ExternalLink,
  FileText,
  Flame,
  GraduationCap,
  HeartHandshake,
  Home,
  Info,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  ShieldCheck,
  User as UserIcon,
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

import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useLogout } from '@/hooks/use-auth';
import { formatIndexNumber, userImageUrl } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

type DrawerItemConfig = {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  matchPrefix?: string;
};

const CAMPUS_HUB_ITEMS: DrawerItemConfig[] = [
  { label: 'Dashboard', href: '/(app)/(hub)', icon: Home },
  { label: 'Notice Board', href: '/(app)/(hub)/notices', icon: Megaphone },
  { label: 'Trending News', href: '/(app)/(hub)/trending', icon: Flame },
  { label: 'Campus Map', href: '/(app)/(hub)/map', icon: MapPin },
];

const SCHOLARSHIP_ITEMS: DrawerItemConfig[] = [
  { label: 'Apply for Scholarship', href: '/(app)/scholarships', icon: GraduationCap },
  { label: 'Scholarship Status', href: '/(app)/scholarships/status', icon: Award },
  { label: 'Scholarship Forms', href: '/(app)/scholarships/forms', icon: FileText },
];

const CLAIMS_ITEMS: DrawerItemConfig[] = [
  { label: 'Apply for Claim', href: '/(app)/claims', icon: HeartHandshake },
  { label: 'Claim Status', href: '/(app)/claims/status', icon: ShieldCheck },
  { label: 'Claim Forms', href: '/(app)/claims/forms', icon: FileText },
];

const ACCOUNT_ITEMS: DrawerItemConfig[] = [
  { label: 'My Profile', href: '/(app)/profile', icon: UserIcon },
  { label: 'Update Password', href: '/(app)/update-password', icon: Lock },
  { label: 'About KsTU SRC', href: '/(app)/about', icon: Info },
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
  const user = useAuthStore((s) => s.user);
  const logoutMutation = useLogout();

  const photoUrl = userImageUrl(user?.user_img);
  const initials = (user?.name ?? 'S').trim().charAt(0).toUpperCase();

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
      return pathname === '/' || pathname === '/(hub)';
    }
    const cleanTarget = normalized
      .replace('/(hub)', '')
      .replace('/(scholarships)', '/scholarships')
      .replace('/(claims)', '/claims');
    return pathname === cleanTarget || pathname === normalized;
  };

  const renderGroup = (title: string, items: DrawerItemConfig[]) => (
    <View style={styles.section}>
      <Text
        style={[
          styles.sectionTitle,
          {
            color: theme.mutedText,
            fontFamily: roofiTypography.fontFamily.bodyBold,
          },
        ]}>
        {title.toUpperCase()}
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
                active && {
                  backgroundColor: theme.personal.surface,
                },
                pressed && styles.pressed,
              ]}>
              <Icon
                size={18}
                color={active ? theme.primary : theme.secondary}
                strokeWidth={active ? 2.1 : 1.7}
              />
              <Text
                style={[
                  styles.navLabel,
                  {
                    color: active ? theme.primaryText : theme.foreground,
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
          backgroundColor: theme.background,
          paddingTop: insets.top + roofiSpacing[3],
          paddingBottom: Math.max(insets.bottom, roofiSpacing[4]),
        },
      ]}>
      {/* Student Profile Banner */}
      <View
        style={[
          styles.profileCard,
          {
            backgroundColor:
              theme.scheme === 'dark'
                ? brandPalette.ultramarineBlue
                : brandPalette.chineseBlack,
          },
        ]}>
        <View style={styles.profileRow}>
          {photoUrl ? (
            <Image source={{ uri: photoUrl }} style={styles.avatar} />
          ) : (
            <View
              style={[
                styles.avatarPlaceholder,
                { backgroundColor: brandPalette.ultramarineBlue },
              ]}>
              <Text
                style={[
                  styles.avatarInitial,
                  { fontFamily: roofiTypography.fontFamily.display },
                ]}>
                {initials}
              </Text>
            </View>
          )}
          <View style={styles.profileInfo}>
            <Text
              numberOfLines={1}
              style={[
                styles.studentName,
                { fontFamily: roofiTypography.fontFamily.display },
              ]}>
              {user?.name?.trim() || 'KsTU Student'}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.studentMeta,
                { fontFamily: roofiTypography.fontFamily.mono },
              ]}>
              {formatIndexNumber(user?.index_no) || user?.email || ''}
            </Text>
            {user?.current_level ? (
              <View style={styles.levelBadge}>
                <Text
                  style={[
                    styles.levelText,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  LEVEL {user.current_level}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {renderGroup('Campus Hub', CAMPUS_HUB_ITEMS)}
        {renderGroup('Scholarships', SCHOLARSHIP_ITEMS)}
        {renderGroup('Insurance Claims', CLAIMS_ITEMS)}
        {renderGroup('Account & Info', ACCOUNT_ITEMS)}

        {/* External Portals */}
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            KSTU PORTALS
          </Text>
          <View style={styles.sectionItems}>
            {EXTERNAL_LINKS.map((link) => (
              <Pressable
                key={link.url}
                onPress={() => void openExternal(link.url)}
                style={({ pressed }) => [styles.navRow, pressed && styles.pressed]}>
                <ExternalLink
                  size={18}
                  color={theme.secondary}
                  strokeWidth={1.7}
                />
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  {link.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Sign Out */}
      <View style={[styles.footer, { borderTopColor: theme.divider }]}>
        <Pressable
          onPress={() => {
            props.navigation.dispatch(DrawerActions.closeDrawer());
            logoutMutation.mutate();
          }}
          style={({ pressed }) => [
            styles.logoutBtn,
            { backgroundColor: theme.errorSurface },
            pressed && styles.pressed,
          ]}>
          <LogOut size={18} color={theme.error} strokeWidth={1.9} />
          <Text
            style={[
              styles.logoutText,
              {
                color: theme.error,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            Sign Out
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
  profileCard: {
    marginHorizontal: roofiSpacing[4],
    marginBottom: roofiSpacing[3],
    padding: roofiSpacing[4],
    borderRadius: roofiRadii['2xl'],
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 20,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  studentName: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  studentMeta: {
    color: '#B4B6BE',
    fontSize: 12,
  },
  levelBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: brandPalette.golden,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: roofiRadii.pill,
  },
  levelText: {
    color: brandPalette.chineseBlack,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: roofiSpacing[4],
    paddingBottom: roofiSpacing[4],
    gap: roofiSpacing[4],
  },
  section: {
    gap: roofiSpacing[1],
  },
  sectionTitle: {
    fontSize: 11,
    letterSpacing: 0.9,
    paddingHorizontal: roofiSpacing[3],
    marginBottom: 2,
  },
  sectionItems: {
    gap: 2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 10,
    borderRadius: roofiRadii.xl,
  },
  navLabel: {
    fontSize: 14,
  },
  footer: {
    paddingHorizontal: roofiSpacing[4],
    paddingTop: roofiSpacing[3],
    borderTopWidth: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: roofiSpacing[2],
    paddingVertical: 12,
    borderRadius: roofiRadii.pill,
  },
  logoutText: {
    fontSize: 14,
  },
  pressed: {
    opacity: 0.72,
  },
});
