import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Eye, Heart } from 'lucide-react-native';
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
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useAnnouncementDetail, useToggleLike } from '@/hooks/use-announcements';
import { announcementImageUrl, momentImageUrl } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

export default function AnnouncementDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const numericId = Number(id);

  const detailQuery = useAnnouncementDetail(numericId);
  const likeMutation = useToggleLike(numericId);

  const item = detailQuery.data;
  const heroUrl = announcementImageUrl(item?.featured_image);
  const isLiked = Boolean(item?.liked_by_auth_user);
  const moments = item?.get_announcement_key_moments ?? [];

  const handleLike = () => {
    if (!item || likeMutation.isPending) return;
    likeMutation.mutate(!isLiked, {
      onError: (err) => {
        toast.error('Action Failed', err.message);
      },
    });
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}>
      <TopHeader
        title="Announcement"
        subtitle="Campus Hub · Details"
        leftMode="back"
      />

      {detailQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : detailQuery.isError || !item ? (
        <View style={styles.center}>
          <Text
            style={[
              styles.errorText,
              {
                color: theme.error,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            {detailQuery.error?.message ?? 'Could not load announcement.'}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          {heroUrl ? (
            <Image
              source={{ uri: heroUrl }}
              style={[styles.heroImage, { backgroundColor: theme.surfaceSubtle }]}
              contentFit="cover"
              transition={200}
            />
          ) : null}

          <View style={styles.headerBlock}>
            <Text
              style={[
                styles.dateText,
                {
                  color: theme.primary,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              {item.created_at_formatted}
            </Text>
            <Text
              style={[
                styles.title,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.display,
                },
              ]}>
              {item.title}
            </Text>

            <View style={styles.statsRow}>
              <View
                style={[
                  styles.statPill,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    borderColor: theme.border,
                  },
                ]}>
                <Eye size={15} color={theme.secondary} strokeWidth={1.8} />
                <Text
                  style={[
                    styles.statText,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  {item.views_count_formatted} views
                </Text>
              </View>

              <Pressable
                onPress={handleLike}
                disabled={likeMutation.isPending}
                style={({ pressed }) => [
                  styles.statPill,
                  {
                    backgroundColor: isLiked
                      ? theme.errorSurface
                      : theme.surfaceSubtle,
                    borderColor: isLiked ? theme.error : theme.border,
                  },
                  pressed && styles.pressed,
                ]}>
                <Heart
                  size={15}
                  color={isLiked ? theme.error : theme.secondary}
                  fill={isLiked ? theme.error : 'transparent'}
                  strokeWidth={1.8}
                />
                <Text
                  style={[
                    styles.statText,
                    {
                      color: isLiked ? theme.error : theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  {item.likes_count_formatted} likes
                </Text>
              </Pressable>
            </View>
          </View>

          {moments.length > 0 ? (
            <View style={styles.momentsSection}>
              <Text
                style={[
                  styles.sectionHeading,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                Key Details & Moments
              </Text>
              {moments.map((moment) => {
                const mImg = momentImageUrl(moment.image);
                return (
                  <SurfaceCard key={moment.id} style={styles.momentCard}>
                    {mImg ? (
                      <Image
                        source={{ uri: mImg }}
                        style={[
                          styles.momentImage,
                          { backgroundColor: theme.surfaceSubtle },
                        ]}
                        contentFit="cover"
                      />
                    ) : null}
                    {moment.image_sub_title ? (
                      <Text
                        style={[
                          styles.momentTitle,
                          {
                            color: theme.foreground,
                            fontFamily: roofiTypography.fontFamily.bodyBold,
                          },
                        ]}>
                        {moment.image_sub_title}
                      </Text>
                    ) : null}
                    {moment.image_description ? (
                      <Text
                        style={[
                          styles.momentBody,
                          {
                            color: theme.secondary,
                            fontFamily: roofiTypography.fontFamily.body,
                          },
                        ]}>
                        {moment.image_description}
                      </Text>
                    ) : null}
                  </SurfaceCard>
                );
              })}
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: roofiSpacing[6],
  },
  errorText: { fontSize: 14, textAlign: 'center' },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingBottom: roofiSpacing[8],
    gap: roofiSpacing[5],
  },
  heroImage: {
    width: '100%',
    height: 230,
    borderRadius: roofiRadii['2xl'],
  },
  headerBlock: {
    gap: roofiSpacing[2],
  },
  dateText: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    marginTop: roofiSpacing[2],
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  statText: { fontSize: 13 },
  momentsSection: {
    gap: roofiSpacing[3],
  },
  sectionHeading: {
    fontSize: 18,
  },
  momentCard: {
    gap: roofiSpacing[2],
  },
  momentImage: {
    width: '100%',
    height: 190,
    borderRadius: roofiRadii.xl,
    marginBottom: roofiSpacing[1],
  },
  momentTitle: {
    fontSize: 16,
  },
  momentBody: {
    fontSize: 14,
    lineHeight: 21,
  },
  pressed: { opacity: 0.78 },
});
