import { Image } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  Bell,
  ChevronRight,
  Edit,
  ExternalLink,
  Flame,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Megaphone,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  User,
} from 'lucide-react-native';
import React from 'react';
import { Alert, Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { SHARE_BASE_URL } from '@/config/env';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useDeleteAccount, useLogout } from '@/hooks/use-auth';
import { clearAnnouncementCache } from '@/lib/announcement-cache';
import { clearCampusMapCache } from '@/lib/campus-map-cache';
import { formatIndexNumber } from '@/lib/format';
import { hapticSelection } from '@/lib/haptics';
import { queryClient } from '@/lib/query-client';
import { toast } from '@/lib/toast';
import { requestPushPermission } from '@/services/push';
import { useAuthStore } from '@/stores/auth-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useTheme } from '@/theme/useTheme';

type ToneKey = 'personal' | 'sage' | 'gold' | 'company';

type IconComponent = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

function MenuSectionHeader({ title }: { title: string }) {
  const theme = useTheme();
  return (
    <Text
      style={[
        styles.sectionTitle,
        {
          color: theme.mutedText,
          fontFamily: roofiTypography.fontFamily.body,
        },
      ]}>
      {title}
    </Text>
  );
}

function MenuIconBadge({
  icon: Icon,
  destructive,
}: {
  icon: IconComponent;
  tone?: ToneKey;
  destructive?: boolean;
}) {
  const theme = useTheme();
  const fg = destructive ? theme.error : theme.secondary;

  return (
    <View style={styles.iconBadge}>
      <Icon size={19} color={fg} strokeWidth={1.85} />
    </View>
  );
}

function MenuActionRow({
  icon,
  tone,
  label,
  subtitle,
  rightText,
  destructive,
  showDivider = true,
  disabled,
  onPress,
}: {
  icon: IconComponent;
  tone?: ToneKey;
  label: string;
  subtitle?: string;
  rightText?: string;
  destructive?: boolean;
  showDivider?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.row,
        showDivider && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.divider,
        },
        pressed && styles.pressed,
      ]}>
      <MenuIconBadge icon={icon} tone={tone} destructive={destructive} />
      <View style={styles.rowTextWrap}>
        <Text
          style={[
            styles.rowLabel,
            {
              color: destructive ? theme.error : theme.foreground,
              fontFamily: roofiTypography.fontFamily.body,
            },
          ]}>
          {label}
        </Text>
        {subtitle ? (
          <Text
            style={[
              styles.rowSubtitle,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightText ? (
        <View
          style={[
            styles.valuePill,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
          ]}>
          <Text
            style={[
              styles.valuePillText,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {rightText}
          </Text>
        </View>
      ) : null}

      <ChevronRight
        size={17}
        color={destructive ? theme.error : theme.mutedText}
        strokeWidth={1.9}
      />
    </Pressable>
  );
}

function MenuToggleRow({
  icon,
  tone,
  label,
  subtitle,
  value,
  showDivider = true,
  onValueChange,
}: {
  icon: IconComponent;
  tone?: ToneKey;
  label: string;
  subtitle?: string;
  value: boolean;
  showDivider?: boolean;
  onValueChange: (next: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.row,
        showDivider && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.divider,
        },
      ]}>
      <MenuIconBadge icon={icon} tone={tone} />
      <View style={styles.rowTextWrap}>
        <Text
          style={[
            styles.rowLabel,
            {
              color: theme.foreground,
              fontFamily: roofiTypography.fontFamily.body,
            },
          ]}>
          {label}
        </Text>
        {subtitle ? (
          <Text
            style={[
              styles.rowSubtitle,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={(next) => {
          hapticSelection();
          onValueChange(next);
        }}
        trackColor={{
          false: theme.border,
          true: brandPalette.ultramarineBlue,
        }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

export function ProfileSettingsMenus() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const logoutMutation = useLogout();
  const deleteAccountMutation = useDeleteAccount();
  const {
    pushEnabled,
    noticeAlerts,
    newsAlerts,
    passkeyEnabled,
    themePreference,
    setSetting,
    cycleThemePreference,
  } = useSettingsStore();

  const handleTogglePush = (next: boolean) => {
    setSetting('pushEnabled', next);
    if (next) {
      requestPushPermission();
      toast.success('Notifications Enabled', 'You will receive campus push alerts.');
    } else {
      toast.info('Notifications Muted', 'Push alerts are paused on this device.');
    }
  };

  const handleTogglePasskey = async (next: boolean) => {
    if (!next) {
      setSetting('passkeyEnabled', false);
      toast.info('Biometric lock disabled', 'The app will no longer lock on return.');
      return;
    }

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        toast.warning('Biometrics unavailable', 'Set up Face ID or Touch ID first.');
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verify your identity to enable the app lock',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use Passcode',
      });

      if (result.success) {
        setSetting('passkeyEnabled', true);
        toast.success('Biometric lock enabled', 'Verify to unlock the app after it goes to the background.');
      } else {
        toast.info('Verification cancelled', 'Biometric lock was not enabled.');
      }
    } catch {
      toast.error('Passkey Error', 'Could not verify device biometrics.');
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your account, profile, applications, claims, and uploaded documents. You will be signed out.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: () =>
            deleteAccountMutation.mutate(undefined, {
              onError: (error) => toast.error('Could not delete account', error.message),
            }),
        },
      ],
    );
  };

  const handleClearCache = async () => {
    queryClient.clear();
    clearAnnouncementCache();
    clearCampusMapCache();
    await Image.clearMemoryCache();
    await Image.clearDiskCache();
    toast.success('Cache Cleared', 'Feed, map, and image caches have been refreshed.');
  };

  const themeLabel =
    themePreference === 'system'
      ? 'System'
      : themePreference === 'dark'
        ? 'Dark'
        : 'Light';

  return (
    <View style={styles.container}>
      {/* Account */}
      <View style={styles.group}>
        <MenuSectionHeader title="ACCOUNT" />
        <View style={styles.list}>
          <MenuActionRow
            icon={Edit}
            tone="personal"
            label="Edit Profile"
            subtitle="Update your name, faculty, programme & level"
            onPress={() => router.push('/(app)/edit-profile')}
          />
          <MenuActionRow
            icon={User}
            tone="sage"
            label="Index Number"
            subtitle={user?.index_no ? formatIndexNumber(user.index_no) : 'Not set'}
            showDivider={false}
            disabled
            onPress={() => {}}
          />
        </View>
      </View>

      {/* Notifications */}
      <View style={styles.group}>
        <MenuSectionHeader title="NOTIFICATIONS" />
        <View style={styles.list}>
          <MenuToggleRow
            icon={Bell}
            tone="personal"
            label="Push Notifications"
            subtitle="Important SRC & university updates"
            value={pushEnabled}
            onValueChange={handleTogglePush}
          />
          <MenuToggleRow
            icon={Megaphone}
            tone="gold"
            label="Notice Board Alerts"
            subtitle="Instant circulars and deadline reminders"
            value={noticeAlerts}
            onValueChange={(v) => setSetting('noticeAlerts', v)}
          />
          <MenuToggleRow
            icon={Flame}
            tone="company"
            label="Trending & Events"
            subtitle="Campus stories, highlights & activities"
            value={newsAlerts}
            showDivider={false}
            onValueChange={(v) => setSetting('newsAlerts', v)}
          />
        </View>
      </View>

      {/* Security */}
      <View style={styles.group}>
        <MenuSectionHeader title="SECURITY" />
        <View style={styles.list}>
          <MenuToggleRow
            icon={KeyRound}
            tone="sage"
            label="Biometric app lock"
            subtitle="Verify with Face ID or Touch ID when you return to the app"
            value={passkeyEnabled}
            onValueChange={(v) => void handleTogglePasskey(v)}
          />
          <MenuActionRow
            icon={Trash2}
            tone="personal"
            label="Delete account"
            subtitle="Permanently delete your profile and account data"
            destructive
            disabled={deleteAccountMutation.isPending}
            onPress={handleDeleteAccount}
          />
          <MenuActionRow
            icon={Lock}
            tone="personal"
            label="Privacy policy"
            subtitle="Read how your account data is used"
            onPress={() =>
              void WebBrowser.openBrowserAsync(`${SHARE_BASE_URL}/privacy`)
            }
          />
          <MenuActionRow
            icon={ShieldCheck}
            tone="sage"
            label="App Permissions"
            subtitle="Manage location, photos & notifications"
            showDivider={false}
            onPress={() => void Linking.openSettings()}
          />
        </View>
      </View>

      {/* Others */}
      <View style={styles.group}>
        <MenuSectionHeader title="OTHERS" />
        <View style={styles.list}>
          <MenuActionRow
            icon={theme.scheme === 'dark' ? Moon : Sun}
            tone="gold"
            label="Appearance"
            subtitle="Switch between System, Light & Dark"
            rightText={themeLabel}
            onPress={() => {
              const next = cycleThemePreference();
              toast.info(
                'Theme Updated',
                `Appearance set to ${next.charAt(0).toUpperCase() + next.slice(1)}.`,
              );
            }}
          />
          <MenuActionRow
            icon={ExternalLink}
            tone="personal"
            label="Student Portal"
            subtitle="Open student.kstu.edu.gh"
            onPress={() =>
              void WebBrowser.openBrowserAsync('https://student.kstu.edu.gh/login')
            }
          />
          <MenuActionRow
            icon={Trash2}
            tone="company"
            label="Clear Cached Data"
            subtitle="Refresh stored announcements & images"
            onPress={() => void handleClearCache()}
          />
          <MenuActionRow
            icon={Info}
            tone="sage"
            label="About KsTU SRC"
            subtitle="App version, team & SRC info"
            onPress={() => router.push('/(app)/about')}
          />
          <MenuActionRow
            icon={LogOut}
            destructive
            label={logoutMutation.isPending ? 'Signing Out…' : 'Sign Out'}
            subtitle="Sign out of your student session"
            showDivider={false}
            disabled={logoutMutation.isPending}
            onPress={() => logoutMutation.mutate()}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: roofiSpacing[5],
  },
  group: {
    gap: roofiSpacing[2],
  },
  sectionTitle: {
    fontSize: 11,
    letterSpacing: 0.9,
    paddingHorizontal: 2,
  },
  list: {
    paddingVertical: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    paddingVertical: 14,
    paddingHorizontal: 2,
  },
  iconBadge: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
    gap: 1,
  },
  rowLabel: {
    fontSize: 14,
  },
  rowSubtitle: {
    fontSize: 12,
  },
  valuePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  valuePillText: {
    fontSize: 11,
  },
  pressed: {
    opacity: 0.72,
  },
});
