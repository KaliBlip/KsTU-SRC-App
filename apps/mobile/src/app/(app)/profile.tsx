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

export default function ProfileScreen() {
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const photoMutation = useUpdateProfilePhoto();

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
      iconBg: '#EEF2FF',
      iconColor: '#1E45FB',
    },
    {
      label: 'Department',
      value: user?.dept_name || 'Not assigned',
      icon: BookOpen,
      iconBg: '#ECFDF5',
      iconColor: '#059669',
    },
    {
      label: 'Index Number',
      value: indexFormatted || 'Not set',
      icon: Hash,
      iconBg: '#F1F5F9',
      iconColor: '#475569',
      mono: true,
    },
    ...(user?.phone
      ? [
          {
            label: 'Phone',
            value: user.phone,
            icon: Phone,
            iconBg: '#FEF3C7',
            iconColor: '#B45309',
          },
        ]
      : []),
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" />

      {/* Calm Top Navigation Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.topBtn, pressed && styles.pressed]}>
          <ChevronLeft size={20} color="#0F172A" strokeWidth={2.2} />
        </Pressable>

        <Text style={styles.topTitle}>Profile</Text>

        <Pressable
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          style={({ pressed }) => [styles.topBtn, pressed && styles.pressed]}>
          <Menu size={20} color="#0F172A" strokeWidth={2} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Identity Card */}
        <View style={styles.identityCard}>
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
                  style={styles.avatar}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>{initials}</Text>
                </View>
              )}

              <View style={styles.cameraBadge}>
                {photoMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Camera size={13} color="#FFFFFF" strokeWidth={2.4} />
                )}
              </View>
            </Pressable>

            <View style={styles.identityInfo}>
              <View style={styles.nameRow}>
                <Text numberOfLines={1} style={styles.nameText}>
                  {user?.name?.trim() || 'KsTU Student'}
                </Text>
              </View>

              {user?.email ? (
                <Text numberOfLines={1} style={styles.emailText}>
                  {user.email}
                </Text>
              ) : null}

              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: isActive ? '#ECFDF5' : '#FEF2F2' },
                  ]}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: isActive ? '#059669' : '#DC2626' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: isActive ? '#047857' : '#B91C1C' },
                    ]}>
                    {isActive ? 'Active student' : 'Inactive'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Compact 3-Column Metric Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>
                {user?.current_level ? `L${user.current_level}` : '—'}
              </Text>
              <Text style={styles.statLabel}>Level</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statValue}>
                {user?.current_sem ? `Sem ${user.current_sem}` : '—'}
              </Text>
              <Text style={styles.statLabel}>Semester</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statValue}>
                {user?.yr_of_completion || 'KsTU'}
              </Text>
              <Text style={styles.statLabel}>
                {user?.yr_of_completion ? 'Class of' : 'Campus'}
              </Text>
            </View>
          </View>
        </View>

        {/* Dark Editorial Programme Card */}
        <View style={styles.programmeCard}>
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
          <Text style={styles.sectionTitle}>Academic details</Text>
          <View style={styles.detailsCard}>
            {detailRows.map((row, idx) => {
              const Icon = row.icon;
              const isLast = idx === detailRows.length - 1;
              return (
                <View
                  key={row.label}
                  style={[
                    styles.detailRow,
                    !isLast && styles.detailRowDivider,
                  ]}>
                  <View
                    style={[
                      styles.detailIcon,
                      { backgroundColor: row.iconBg },
                    ]}>
                    <Icon size={17} color={row.iconColor} strokeWidth={1.9} />
                  </View>
                  <View style={styles.detailCopy}>
                    <Text style={styles.detailLabel}>{row.label}</Text>
                    <Text
                      style={[
                        styles.detailValue,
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
    backgroundColor: '#F8F9FA',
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
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...CARD_SHADOW,
  },
  topTitle: {
    fontSize: 17,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: 6,
    paddingBottom: roofiSpacing[10],
    gap: roofiSpacing[5],
  },
  identityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    gap: 18,
    ...CARD_SHADOW,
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
    backgroundColor: '#EEF2FF',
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
    backgroundColor: '#141416',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameText: {
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.4,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  emailText: {
    fontSize: 13,
    color: '#64748B',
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
    borderTopColor: '#E2E8F0',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
    backgroundColor: '#E2E8F0',
  },
  statValue: {
    fontSize: 16,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  statLabel: {
    fontSize: 11,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.body,
  },
  programmeCard: {
    backgroundColor: '#141416',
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
    color: '#0F172A',
    paddingHorizontal: 2,
    fontFamily: roofiTypography.fontFamily.display,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  detailRowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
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
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  detailValue: {
    fontSize: 15,
    color: '#0F172A',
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
