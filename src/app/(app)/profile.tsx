import { DrawerActions } from '@react-navigation/native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useNavigation } from 'expo-router';
import { Lock, LogOut, Menu, Pencil, Plus } from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useLogout, useUpdateProfilePhoto } from '@/hooks/use-auth';
import { formatIndexNumber, userImageUrl } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

export default function ProfileScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const photoMutation = useUpdateProfilePhoto();
  const logoutMutation = useLogout();

  const photoUrl = userImageUrl(user?.user_img);
  const initials = (user?.name ?? 'S').trim().charAt(0).toUpperCase();
  const indexFormatted = formatIndexNumber(user?.index_no);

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

  const stats = [
    { value: user?.current_level || '—', label: 'Level' },
    { value: user?.current_sem ? String(user.current_sem) : '—', label: 'Semester' },
    { value: user?.yr_of_completion || '—', label: 'Grad Year' },
  ];

  const rows = [
    { label: 'Faculty', value: user?.faculty_name || '—' },
    { label: 'Department', value: user?.dept_name || '—' },
    { label: 'Programme', value: user?.program_name || '—' },
    { label: 'Phone', value: user?.phone || '—' },
    { label: 'Admission Year', value: user?.yr_of_admission || '—' },
  ];

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      {/* Top Action Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.push('/(app)/update-password')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Change password"
          style={({ pressed }) => [styles.topIconBtn, pressed && styles.pressed]}>
          <Pencil size={21} color={theme.foreground} strokeWidth={1.8} />
        </Pressable>

        <Pressable
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          style={({ pressed }) => [styles.topIconBtn, pressed && styles.pressed]}>
          <Menu size={23} color={theme.foreground} strokeWidth={1.9} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Asymmetric Profile Header */}
        <View style={styles.heroRow}>
          {/* Left: Name, Handle, Stats, Email */}
          <View style={styles.leftCol}>
            <View style={styles.nameRow}>
              <Text
                style={[
                  styles.nameText,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                {user?.name?.trim() || 'KsTU Student'}
              </Text>
              <View
                style={[styles.statusDot, { backgroundColor: theme.success }]}
              />
            </View>

            <Text
              style={[
                styles.handleText,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              @{indexFormatted || 'student'}
            </Text>

            <View style={styles.statsRow}>
              {stats.map((stat) => (
                <View key={stat.label} style={styles.statItem}>
                  <Text
                    style={[
                      styles.statValue,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {stat.value}
                  </Text>
                  <Text
                    style={[
                      styles.statLabel,
                      {
                        color: theme.mutedText,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {stat.label}
                  </Text>
                </View>
              ))}
            </View>

            {user?.email ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.emailText,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                {user.email}
              </Text>
            ) : null}
          </View>

          {/* Right: Bubble + Avatar with Blue + Badge */}
          <View style={styles.rightCol}>
            <View
              style={[
                styles.bubble,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <Text
                style={[
                  styles.bubbleText,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                {user?.program_name
                  ? user.program_name.split(' ').slice(0, 2).join(' ')
                  : 'KsTU SRC'}
              </Text>
            </View>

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
                  style={[styles.avatar, { backgroundColor: theme.surfaceSubtle }]}
                  contentFit="cover"
                />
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

              <View
                style={[
                  styles.plusBadge,
                  {
                    backgroundColor: brandPalette.ultramarineBlue,
                    borderColor: theme.background,
                  },
                ]}>
                {photoMutation.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Plus size={16} color="#FFFFFF" strokeWidth={2.8} />
                )}
              </View>
            </Pressable>
          </View>
        </View>

        {/* Academic Record Card */}
        <SurfaceCard style={styles.card}>
          <Text
            style={[
              styles.cardHeading,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            Academic Record
          </Text>
          {rows.map((row, idx) => (
            <View
              key={row.label}
              style={[
                styles.row,
                idx < rows.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: theme.divider,
                  paddingBottom: roofiSpacing[3],
                },
              ]}>
              <Text
                style={[
                  styles.label,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                {row.label}
              </Text>
              <Text
                style={[
                  styles.value,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                {row.value}
              </Text>
            </View>
          ))}
        </SurfaceCard>

        {/* Account Actions */}
        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => router.push('/(app)/update-password')}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: theme.surfaceSubtle,
                borderColor: theme.border,
              },
              pressed && styles.pressed,
            ]}>
            <Lock size={16} color={theme.primary} strokeWidth={1.9} />
            <Text
              style={[
                styles.actionBtnText,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              Password
            </Text>
          </Pressable>

          <Pressable
            onPress={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: theme.errorSurface,
                borderColor: theme.errorSurface,
              },
              pressed && styles.pressed,
            ]}>
            <LogOut size={16} color={theme.error} strokeWidth={1.9} />
            <Text
              style={[
                styles.actionBtnText,
                {
                  color: theme.error,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              Sign Out
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: roofiSpacing[3],
  },
  topIconBtn: {
    padding: 4,
  },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[2],
    paddingBottom: roofiSpacing[8],
    gap: roofiSpacing[5],
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: roofiSpacing[4],
  },
  leftCol: {
    flex: 1,
    gap: 6,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  nameText: {
    fontSize: 24,
    lineHeight: 29,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  handleText: {
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[5],
    marginTop: roofiSpacing[2],
  },
  statItem: {
    gap: 1,
  },
  statValue: {
    fontSize: 18,
  },
  statLabel: {
    fontSize: 12,
  },
  emailText: {
    fontSize: 13,
    marginTop: roofiSpacing[2],
  },
  rightCol: {
    alignItems: 'center',
    position: 'relative',
    paddingTop: 18,
  },
  bubble: {
    position: 'absolute',
    top: 0,
    zIndex: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  bubbleText: {
    fontSize: 11,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  avatarPlaceholder: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 34,
  },
  plusBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    gap: roofiSpacing[3],
  },
  cardHeading: {
    fontSize: 17,
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: roofiSpacing[3],
  },
  label: { fontSize: 13 },
  value: { fontSize: 13, flexShrink: 1, textAlign: 'right' },
  actionsRow: {
    flexDirection: 'row',
    gap: roofiSpacing[3],
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  actionBtnText: { fontSize: 14 },
  pressed: { opacity: 0.75 },
});
