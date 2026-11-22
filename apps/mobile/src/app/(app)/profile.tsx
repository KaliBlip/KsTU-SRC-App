import { DrawerActions } from '@react-navigation/native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useNavigation } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  BookOpen,
  Building2,
  Camera,
  ChevronLeft,
  GraduationCap,
  Hash,
  Menu,
  Phone,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileSettingsMenus } from '@/components/profile/ProfileSettingsMenus';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useUpdateProfilePhoto } from '@/hooks/use-auth';
import { formatIndexNumber, userImageUrl } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

export default function ProfileScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const photoMutation = useUpdateProfilePhoto();

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = isDark ? { borderWidth: 1, borderColor: '#2A2C33' } : CARD_SHADOW;

  const photoUrl = userImageUrl(user?.user_img);
  const initials = (user?.name ?? 'S').trim().charAt(0).toUpperCase();
  const indexFormatted = formatIndexNumber(user?.index_no);
  const isActive = user?.status === 1;

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.warning(
        'Permission Needed',
        'Allow photo library access to update your photo.',
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];

    photoMutation.mutate(
      {
        uri: asset.uri,
        name: asset.fileName ?? `profile_${Date.now()}.jpg`,
        mimeType: asset.mimeType ?? 'image/jpeg',
      },
      {
        onSuccess: (res) => {
          toast.success('Photo Updated', res.message || 'Profile photo saved.');
        },
        onError: (err) => {
          toast.error('Upload Failed', err.message);
        },
      },
    );
  };

  const hasTimeline = Boolean(user?.yr_of_admission || user?.yr_of_completion);

  const detailRows = [
    {
      label: 'Faculty',
      value: user?.faculty_name || 'Not assigned',
      icon: Building2,
      iconBg: theme.personal.surface,
      iconColor: theme.personal.ink,
    },
    {
      label: 'Department',
      value: user?.dept_name || 'Not assigned',
      icon: BookOpen,
      iconBg: theme.sage.surface,
      iconColor: theme.sage.ink,
    },
    {
      label: 'Index Number',
      value: indexFormatted || 'Not set',
      icon: Hash,
      iconBg: theme.surfaceSubtle,
      iconColor: theme.secondary,
      mono: true,
    },
    ...(user?.phone
      ? [
          {
            label: 'Phone',
            value: user.phone,
            icon: Phone,
            iconBg: theme.gold.surface,
            iconColor: theme.gold.ink,
          },
        ]
      : []),
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: canvasBg }]} edges={['top']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Calm Top Navigation Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.topBtn,
            { backgroundColor: cardBg },
            cardBorder,
            pressed && styles.pressed,
          ]}>
          <ChevronLeft size={20} color={theme.foreground} strokeWidth={2.2} />
        </Pressable>

        <Text style={[styles.topTitle, { color: theme.foreground }]}>Profile</Text>

        <Pressable
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          style={({ pressed }) => [
            styles.topBtn,
            { backgroundColor: cardBg },
            cardBorder,
            pressed && styles.pressed,
          ]}>
          <Menu size={20} color={theme.foreground} strokeWidth={2} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Identity Card */}
        <View style={[styles.identityCard, { backgroundColor: cardBg }, cardBorder]}>
          <View style={styles.identityTop}>
            <Pressable
              onPress={() => void handlePickPhoto()}
              disabled={photoMutation.isPending}
              style={({ pressed }) => [
                styles.avatarWrap,
                pressed && styles.pressed,
              ]}>
              {photoUrl ? (
                <Image
                  source={{ uri: photoUrl }}
                  style={[styles.avatar, { backgroundColor: theme.personal.surface }]}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>{initials}</Text>
                </View>
              )}

              <View
                style={[
                  styles.cameraBadge,
                  {
                    backgroundColor: isDark ? '#3670FF' : '#141416',
                    borderColor: cardBg,
                  },
                ]}>
                {photoMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Camera size={13} color="#FFFFFF" strokeWidth={2.4} />
                )}
              </View>
            </Pressable>

            <View style={styles.identityInfo}>
              <Text
                numberOfLines={1}
                style={[styles.nameText, { color: theme.foreground }]}>
                {user?.name?.trim() || 'KsTU Student'}
              </Text>

              {user?.email ? (
                <Text
                  numberOfLines={1}
                  style={[styles.emailText, { color: theme.secondary }]}>
                  {user.email}
                </Text>
              ) : null}

              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: isActive
                        ? theme.successSurface
                        : theme.errorSurface,
                    },
                  ]}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: isActive ? theme.success : theme.error,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: isActive ? theme.success : theme.error },
                    ]}>
                    {isActive ? 'Active student' : 'Inactive'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Compact 3-Column Metric Strip */}
          <View
            style={[
              styles.statsStrip,
              { borderTopColor: theme.divider },
            ]}>
            <View style={styles.statCell}>
              <Text style={[styles.statValue, { color: theme.foreground }]}>
                {user?.current_level ? `L${user.current_level}` : '—'}
              </Text>
              <Text style={[styles.statLabel, { color: theme.mutedText }]}>
                Level
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.statCell}>
              <Text style={[styles.statValue, { color: theme.foreground }]}>
                {user?.current_sem ? `Sem ${user.current_sem}` : '—'}
              </Text>
              <Text style={[styles.statLabel, { color: theme.mutedText }]}>
                Semester
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.statCell}>
              <Text style={[styles.statValue, { color: theme.foreground }]}>
                {user?.yr_of_completion || 'KsTU'}
              </Text>
              <Text style={[styles.statLabel, { color: theme.mutedText }]}>
                {user?.yr_of_completion ? 'Class of' : 'Campus'}
              </Text>
            </View>
          </View>
        </View>

        {/* Dark Editorial Programme Card */}
        <View
          style={[
            styles.programmeCard,
            { backgroundColor: isDark ? '#252730' : '#141416' },
            isDark && { borderWidth: 1, borderColor: '#343746' },
          ]}>
          <View style={styles.programmeTop}>
            <View style={styles.programmeIconBox}>
              <GraduationCap size={20} color="#F8DF45" strokeWidth={2} />
            </View>
            <View style={styles.programmeCopy}>
              <Text style={styles.programmeEyebrow}>Programme</Text>
              <Text style={styles.programmeTitle}>
                {user?.program_name || 'Kumasi Technical University'}
              </Text>
            </View>
          </View>

          {hasTimeline ? (
            <View style={styles.timelinePill}>
              <Text style={styles.timelineText}>
                Admitted {user?.yr_of_admission || '—'} → Class of{' '}
                {user?.yr_of_completion || '—'}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Grouped Academic Details */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.foreground }]}>
            Academic details
          </Text>
          <View style={[styles.detailsCard, { backgroundColor: cardBg }, cardBorder]}>
            {detailRows.map((row, idx) => {
              const Icon = row.icon;
              const isLast = idx === detailRows.length - 1;
              return (
                <View
                  key={row.label}
                  style={[
                    styles.detailRow,
                    !isLast && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: theme.divider,
                    },
                  ]}>
                  <View
                    style={[
                      styles.detailIcon,
                      { backgroundColor: row.iconBg },
                    ]}>
                    <Icon size={17} color={row.iconColor} strokeWidth={1.9} />
                  </View>
                  <View style={styles.detailCopy}>
                    <Text style={[styles.detailLabel, { color: theme.mutedText }]}>
                      {row.label}
                    </Text>
                    <Text
                      style={[
                        styles.detailValue,
                        { color: theme.foreground },
                        row.mono && styles.monoText,
                      ]}>
                      {row.value}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Settings & Account Menus */}
        <ProfileSettingsMenus />
      </ScrollView>
    </SafeAreaView>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: 10,
  },
  topBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 17,
    fontFamily: roofiTypography.fontFamily.display,
  },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: 6,
    paddingBottom: roofiSpacing[10],
    gap: roofiSpacing[5],
  },
  identityCard: {
    borderRadius: 24,
    padding: 20,
    gap: 18,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#1E45FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 28,
    fontFamily: roofiTypography.fontFamily.display,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityInfo: {
    flex: 1,
    gap: 4,
  },
  nameText: {
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.4,
    fontFamily: roofiTypography.fontFamily.display,
  },
  emailText: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.body,
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  statValue: {
    fontSize: 16,
    fontFamily: roofiTypography.fontFamily.display,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.body,
  },
  programmeCard: {
    borderRadius: 24,
    padding: 20,
    gap: 14,
    ...CARD_SHADOW,
  },
  programmeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  programmeIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  programmeCopy: {
    flex: 1,
    gap: 3,
  },
  programmeEyebrow: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.65)',
    fontFamily: roofiTypography.fontFamily.body,
  },
  programmeTitle: {
    fontSize: 18,
    lineHeight: 23,
    color: '#FFFFFF',
    fontFamily: roofiTypography.fontFamily.display,
  },
  timelinePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  timelineText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    fontFamily: roofiTypography.fontFamily.mono,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    paddingHorizontal: 2,
    fontFamily: roofiTypography.fontFamily.display,
  },
  detailsCard: {
    borderRadius: 22,
    overflow: 'hidden',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  detailIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailCopy: {
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  detailValue: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.body,
  },
  monoText: {
    fontFamily: roofiTypography.fontFamily.mono,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.8,
  },
});
