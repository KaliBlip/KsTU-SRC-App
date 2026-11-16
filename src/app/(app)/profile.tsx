import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Camera, Lock } from 'lucide-react-native';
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
import { TopHeader } from '@/components/ui/TopHeader';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useUpdateProfilePhoto } from '@/hooks/use-auth';
import { formatIndexNumber, userImageUrl } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

export default function ProfileScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const photoMutation = useUpdateProfilePhoto();

  const photoUrl = userImageUrl(user?.user_img);
  const initials = (user?.name ?? 'S').trim().charAt(0).toUpperCase();

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.warning('Permission Needed', 'Allow photo library access to update your photo.');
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

  const rows = [
    { label: 'Full Name', value: user?.name?.trim() || '—' },
    { label: 'Index Number', value: formatIndexNumber(user?.index_no) || '—' },
    { label: 'Student Email', value: user?.email || '—' },
    { label: 'Phone', value: user?.phone || '—' },
    { label: 'Faculty', value: user?.faculty_name || '—' },
    { label: 'Department', value: user?.dept_name || '—' },
    { label: 'Programme', value: user?.program_name || '—' },
    { label: 'Level', value: user?.current_level || '—' },
  ];

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      <TopHeader title="My Profile" subtitle="Account · Student Record" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.avatarSection}>
          <Pressable
            onPress={() => void handlePickPhoto()}
            disabled={photoMutation.isPending}
            style={({ pressed }) => [styles.avatarWrap, pressed && styles.pressed]}>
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
                styles.cameraBadge,
                {
                  backgroundColor: brandPalette.golden,
                  borderColor: theme.background,
                },
              ]}>
              {photoMutation.isPending ? (
                <ActivityIndicator size="small" color={brandPalette.chineseBlack} />
              ) : (
                <Camera size={15} color={brandPalette.chineseBlack} strokeWidth={2.2} />
              )}
            </View>
          </Pressable>

          <Text
            style={[
              styles.tapHint,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            Tap photo to update
          </Text>
        </View>

        <SurfaceCard style={styles.card}>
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

        <Pressable
          onPress={() => router.push('/(app)/update-password')}
          style={({ pressed }) => [
            styles.passwordBtn,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
            pressed && styles.pressed,
          ]}>
          <Lock size={17} color={theme.primary} strokeWidth={1.9} />
          <Text
            style={[
              styles.passwordBtnText,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            Change Password
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
    paddingBottom: roofiSpacing[8],
  },
  avatarSection: {
    alignItems: 'center',
    gap: roofiSpacing[2],
    marginBottom: roofiSpacing[1],
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 36,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapHint: { fontSize: 12 },
  card: { gap: roofiSpacing[3] },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: roofiSpacing[3],
  },
  label: { fontSize: 13 },
  value: { fontSize: 13, flexShrink: 1, textAlign: 'right' },
  passwordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: roofiSpacing[2],
    paddingVertical: 14,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  passwordBtnText: { fontSize: 14 },
  pressed: { opacity: 0.78 },
});
