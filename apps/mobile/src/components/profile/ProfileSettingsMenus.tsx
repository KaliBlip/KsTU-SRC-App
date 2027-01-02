import { Image } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  Ban,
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
} from '@/components/ui/icons';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WEB_BASE_URL } from '@/config/env';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useDeleteAccount, useLogout } from '@/hooks/use-auth';
import { useBlockedUsers, useUnblockUserMutation } from '@/hooks/use-chat';
import { clearAnnouncementCache } from '@/lib/announcement-cache';
import { clearCampusMapCache } from '@/lib/campus-map-cache';
import { hapticSelection } from '@/lib/haptics';
import { queryClient } from '@/lib/query-client';
import { toast } from '@/lib/toast';
import { requestPushPermission, setPushOptIn } from '@/services/push';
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
          fontFamily: roofiTypography.fontFamily.ui,
        },
      ]}>
      {title}
    </Text>
  );
}

function GroupedCard({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const isDark = theme.isDark;
  return (
    <View
      style={[
        styles.list,
        {
          backgroundColor: theme.surface,
          borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
          borderColor: theme.border,
        },
        !isDark && GROUP_SHADOW,
      ]}>
      {children}
    </View>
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
      accessibilityRole={disabled ? 'text' : 'button'}
      accessibilityLabel={subtitle ? `${label}, ${subtitle}` : label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.row,
        !disabled && pressed && styles.pressed,
      ]}>
      <MenuIconBadge icon={icon} tone={tone} destructive={destructive} />
      <View
        style={[
          styles.rowBodyWrap,
          showDivider && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: theme.divider,
          },
        ]}>
        <View style={styles.rowTextWrap}>
          <Text
            style={[
              styles.rowLabel,
              {
                color: destructive ? theme.error : theme.foreground,
                fontFamily: roofiTypography.fontFamily.ui,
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
              { backgroundColor: theme.surfaceSubtle },
            ]}>
            <Text
              style={[
                styles.valuePillText,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.mono,
                },
              ]}>
              {rightText}
            </Text>
          </View>
        ) : null}

        {!disabled ? (
          <ChevronRight
            size={17}
            color={destructive ? theme.error : theme.mutedText}
            strokeWidth={1.9}
          />
        ) : null}
      </View>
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
    <View style={styles.row}>
      <MenuIconBadge icon={icon} tone={tone} />
      <View
        style={[
          styles.rowBodyWrap,
          showDivider && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: theme.divider,
          },
        ]}>
        <View style={styles.rowTextWrap}>
          <Text
            style={[
              styles.rowLabel,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.ui,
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
          accessibilityLabel={label}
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
    </View>
  );
}

export function ProfileSettingsMenus() {
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const appearancePanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 56) setAppearanceOpen(false);
        },
      }),
    [],
  );
  const theme = useTheme();
  const logoutMutation = useLogout();
  const deleteAccountMutation = useDeleteAccount();
  const [blockedModalOpen, setBlockedModalOpen] = useState(false);
  const blockedUsersQuery = useBlockedUsers(blockedModalOpen);
  const unblockUserMutation = useUnblockUserMutation();
  const {
    pushEnabled,
    noticeAlerts,
    newsAlerts,
    passkeyEnabled,
    themePreference,
    setSetting,
  } = useSettingsStore();

  const handleTogglePush = (next: boolean) => {
    setSetting('pushEnabled', next);
    setPushOptIn(next);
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
        <MenuSectionHeader title="Account" />
        <GroupedCard>
          <MenuActionRow
            icon={Edit}
            tone="personal"
            label="Edit Profile"
            subtitle="Update your name, faculty, programme & level"
            showDivider={false}
            onPress={() => router.push('/edit-profile')}
          />
        </GroupedCard>
      </View>

      {/* Notifications */}
      <View style={styles.group}>
        <MenuSectionHeader title="Notifications" />
        <GroupedCard>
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
        </GroupedCard>
      </View>

      {/* Security */}
      <View style={styles.group}>
        <MenuSectionHeader title="Security" />
        <GroupedCard>
          <MenuToggleRow
            icon={KeyRound}
            tone="sage"
            label="Biometric app lock"
            subtitle="Verify with Face ID or Touch ID when you return to the app"
            value={passkeyEnabled}
            onValueChange={(v) => void handleTogglePasskey(v)}
          />
          <MenuActionRow
            icon={Ban}
            tone="gold"
            label="Blocked users"
            subtitle="Manage users you blocked in group chats"
            onPress={() => setBlockedModalOpen(true)}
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
              void WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/privacy`)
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
        </GroupedCard>
      </View>

      {/* General */}
      <View style={styles.group}>
        <MenuSectionHeader title="General" />
        <GroupedCard>
          <MenuActionRow
            icon={theme.scheme === 'dark' ? Moon : Sun}
            tone="gold"
            label="Appearance"
            subtitle="Switch between System, Light & Dark"
            rightText={themeLabel}
            onPress={() => setAppearanceOpen(true)}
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
            onPress={() => router.navigate('/about')}
          />
          <MenuActionRow
            icon={LogOut}
            destructive
            label={logoutMutation.isPending ? 'Signing Out…' : 'Sign Out'}
            subtitle="Sign out of your student session"
            showDivider={false}
            disabled={logoutMutation.isPending}
            onPress={() => {
              Alert.alert(
                'Sign out?',
                'You will need to sign in again to access your student account.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: () => logoutMutation.mutate(),
                  },
                ],
              );
            }}
          />
        </GroupedCard>
      </View>
      <Modal
        visible={blockedModalOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setBlockedModalOpen(false)}>
        <View style={styles.appearanceModal}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close blocked users"
            style={styles.appearanceScrim}
            onPress={() => setBlockedModalOpen(false)}
          />
          <View
            style={[
              styles.appearanceSheet,
              {
                backgroundColor: theme.background,
                paddingBottom: 24 + insets.bottom,
              },
            ]}>
            <View style={styles.sheetHandleTouchTarget}>
              <View style={[styles.sheetHandle, { backgroundColor: theme.border }]} />
            </View>
            <Text style={[styles.appearanceTitle, { color: theme.foreground }]}>
              Blocked Users
            </Text>
            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 340 }}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
              {blockedUsersQuery.isLoading ? (
                <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                  <ActivityIndicator color={theme.primary} />
                </View>
              ) : blockedUsersQuery.isError ? (
                <View style={{ paddingVertical: 12, gap: 10, alignItems: 'center' }}>
                  <Text
                    style={[
                      styles.blockedEmptyText,
                      { color: theme.secondary, fontFamily: roofiTypography.fontFamily.body },
                    ]}>
                    Could not load blocked users.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Retry loading blocked users"
                    onPress={() => void blockedUsersQuery.refetch()}
                    style={({ pressed }) => [
                      styles.unblockBtn,
                      { backgroundColor: theme.personal.surface },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.unblockBtnText, { color: theme.personal.ink }]}>
                      Try Again
                    </Text>
                  </Pressable>
                </View>
              ) : (blockedUsersQuery.data?.length ?? 0) === 0 ? (
                <Text
                  style={[
                    styles.blockedEmptyText,
                    { color: theme.secondary, fontFamily: roofiTypography.fontFamily.body },
                  ]}>
                  You have not blocked anyone. Long-press any message in a group chat to block a user.
                </Text>
              ) : (
                blockedUsersQuery.data?.map((item) => (
                  <View
                    key={item.blocked_user_id}
                    style={[
                      styles.blockedRow,
                      { backgroundColor: theme.surface },
                    ]}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rowLabel,
                          {
                            color: theme.foreground,
                            fontFamily: roofiTypography.fontFamily.ui,
                          },
                        ]}>
                        {item.name}
                      </Text>
                      {item.reason ? (
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.rowSubtitle,
                            {
                              color: theme.mutedText,
                              fontFamily: roofiTypography.fontFamily.body,
                            },
                          ]}>
                          {item.reason}
                        </Text>
                      ) : null}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Unblock ${item.name}`}
                      disabled={unblockUserMutation.isPending}
                      onPress={() => {
                        hapticSelection();
                        void unblockUserMutation
                          .mutateAsync(item.blocked_user_id)
                          .then(() =>
                            toast.success(`${item.name} has been unblocked.`),
                          )
                          .catch(() => {});
                      }}
                      style={({ pressed }) => [
                        styles.unblockBtn,
                        { backgroundColor: theme.personal.surface },
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[
                          styles.unblockBtnText,
                          {
                            color: theme.personal.ink,
                            fontFamily: roofiTypography.fontFamily.ui,
                          },
                        ]}>
                        Unblock
                      </Text>
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={appearanceOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setAppearanceOpen(false)}>
        <View style={styles.appearanceModal}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close appearance settings"
            style={styles.appearanceScrim}
            onPress={() => setAppearanceOpen(false)}
          />
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            style={[
              styles.appearanceSheet,
              { backgroundColor: theme.background },
            ]}
            contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}>
            <View
              {...appearancePanResponder.panHandlers}
              accessibilityLabel="Swipe down to dismiss appearance settings"
              style={styles.sheetHandleTouchTarget}>
              <View style={[styles.sheetHandle, { backgroundColor: theme.border }]} />
            </View>
            <Text style={[styles.appearanceTitle, { color: theme.foreground }]}>
              Appearance
            </Text>
            <View style={styles.themeChoices}>
              {(['system', 'light', 'dark'] as const).map((option) => {
                const selected = themePreference === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={`${option[0].toUpperCase()}${option.slice(1)} appearance`}
                    onPress={() => {
                      setSetting('themePreference', option);
                      hapticSelection();
                      toast.info(
                        'Theme Updated',
                        `Appearance set to ${option[0].toUpperCase()}${option.slice(1)}.`,
                      );
                      setAppearanceOpen(false);
                    }}
                    style={styles.themeChoice}>
                    <View
                      style={[
                        styles.themePreviewFrame,
                        { backgroundColor: theme.surfaceSubtle },
                        selected && { borderColor: theme.primary, borderWidth: 3 },
                      ]}>
                      <ThemePreview mode={option} />
                    </View>
                    <Text style={[styles.themeChoiceLabel, { color: theme.foreground }]}>
                      {option[0].toUpperCase()}{option.slice(1)}
                    </Text>
                    <View
                      style={[
                        styles.themeRadio,
                        { borderColor: selected ? theme.primary : theme.border },
                        selected && { backgroundColor: theme.primary },
                      ]}>
                      {selected ? <View style={styles.themeRadioCenter} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function ThemePreview({ mode }: { mode: 'system' | 'light' | 'dark' }) {
  const split = mode === 'system';
  const background = mode === 'dark' ? '#1D1D1D' : '#FFFFFF';
  const block = mode === 'dark' ? '#606060' : '#E5E5E5';
  return (
    <View style={[styles.previewPhone, { backgroundColor: background }]}>
      <View style={styles.previewTopRow}>
        <View style={[styles.previewDot, { backgroundColor: block }]} />
        <View style={styles.previewLines}>
          <View style={[styles.previewLine, { backgroundColor: block }]} />
          <View style={[styles.previewLine, styles.previewLineShort, { backgroundColor: block }]} />
        </View>
        <View style={[styles.previewDot, { backgroundColor: block }]} />
      </View>
      {[0, 1].map((item) => (
        <View key={item} style={[styles.previewBlock, { backgroundColor: block }]} />
      ))}
      <View style={styles.previewFooter}>
        <View style={[styles.previewFooterLine, { backgroundColor: block }]} />
        <View style={[styles.previewFooterLine, styles.previewLineShort, { backgroundColor: block }]} />
      </View>
      {split ? <View style={styles.previewSplit} /> : null}
    </View>
  );
}

const GROUP_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  android: {
    elevation: 1,
  },
  default: {},
});

const styles = StyleSheet.create({
  container: {
    gap: roofiSpacing[5],
  },
  group: {
    gap: roofiSpacing[2],
  },
  sectionTitle: {
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 4,
  },
  list: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
  },
  rowBodyWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    paddingVertical: 13,
    paddingRight: 16,
    marginLeft: 12,
  },
  iconBadge: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 15,
    lineHeight: 20,
  },
  rowSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  valuePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  valuePillText: {
    fontSize: 12,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.72,
  },
  appearanceModal: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  appearanceScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.50)',
  },
  appearanceSheet: {
    maxHeight: '92%',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingTop: 16,
    paddingHorizontal: 20,
  },
  sheetHandle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    opacity: 0.45,
    marginBottom: 20,
  },
  sheetHandleTouchTarget: {
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 10,
  },
  appearanceTitle: {
    fontFamily: roofiTypography.fontFamily.display,
    fontSize: 26,
    lineHeight: 32,
    textAlign: 'center',
    marginBottom: 27,
  },
  themeChoices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  themeChoice: {
    flex: 1,
    alignItems: 'center',
  },
  themePreviewFrame: {
    width: '100%',
    height: 205,
    borderRadius: 27,
    borderColor: 'transparent',
    borderWidth: 0,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewPhone: {
    width: '100%',
    height: 144,
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingTop: 15,
    paddingBottom: 10,
    overflow: 'hidden',
    gap: 10,
  },
  previewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  previewDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  previewLines: {
    flex: 1,
    gap: 3,
  },
  previewLine: {
    height: 5,
    width: '55%',
    borderRadius: 4,
  },
  previewLineShort: {
    width: '35%',
  },
  previewBlock: {
    width: '100%',
    flex: 1,
    borderRadius: 8,
  },
  previewFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 1,
  },
  previewFooterLine: {
    width: 30,
    height: 6,
    borderRadius: 3,
  },
  previewSplit: {
    ...StyleSheet.absoluteFill,
    width: '50%',
    backgroundColor: 'rgba(0,0,0,0.14)',
  },
  themeChoiceLabel: {
    fontFamily: roofiTypography.fontFamily.ui,
    fontSize: 16,
    lineHeight: 22,
    marginTop: 17,
    marginBottom: 19,
  },
  themeRadio: {
    width: 34,
    height: 34,
    borderRadius: 18,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeRadioCenter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  blockedEmptyText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingVertical: 20,
  },
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
  },
  unblockBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unblockBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
