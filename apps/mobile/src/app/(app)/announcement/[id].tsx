import { useLocalSearchParams } from 'expo-router';
import { Eye, Heart, Share2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AutoHeightImage } from '@/components/ui/AutoHeightImage';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import {
  ImageGalleryModal,
  type GalleryImageItem,
} from '@/components/ui/ImageGalleryModal';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
import { SHARE_BASE_URL } from '@/config/env';
import {
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useAnnouncementDetail, useToggleLike } from '@/hooks/use-announcements';
import { announcementImageUrl, momentImageUrl } from '@/lib/format';
import { hapticLight } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

export default function AnnouncementDetailScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const numericId = Number(id);

  const detailQuery = useAnnouncementDetail(numericId);
  const likeMutation = useToggleLike(numericId);

  const item = detailQuery.data;
  const heroUrl = announcementImageUrl(item?.featured_image);
  const isLiked = Boolean(item?.liked_by_auth_user);
  const moments = item?.get_announcement_key_moments ?? [];
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);

  const galleryImages = useMemo<GalleryImageItem[]>(() => {
    const list: GalleryImageItem[] = [];
    const seen = new Set<string>();
    if (heroUrl) {
      seen.add(heroUrl);
      list.push({ uri: heroUrl, caption: item?.title });
    }
    for (const moment of moments) {
      const mImg = momentImageUrl(moment.image);
      if (mImg && !seen.has(mImg)) {
        seen.add(mImg);
        list.push({
          uri: mImg,
          caption: moment.image_sub_title || item?.title,
        });
      }
    }
    return list;
  }, [heroUrl, moments, item?.title]);

  const openImageAt = (uri: string) => {
    const idx = galleryImages.findIndex((img) => img.uri === uri);
    setGalleryIndex(idx >= 0 ? idx : 0);
  };

  const handleLike = () => {
    if (!item || likeMutation.isPending) return;
    hapticLight();
    likeMutation.mutate(!isLiked, {
      onError: (err) => {
        toast.error('Action Failed', err.message);
      },
    });
  };

  const handleShare = async () => {
    if (!item) return;
    const shareUrl = `${SHARE_BASE_URL}/a/${item.id}`;
    try {
      await Share.share({
        title: item.title,
        url: shareUrl,
        message: `${item.title}\n\nRead on KsTU SRC Connect: ${shareUrl}`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title="Announcement"
        subtitle="Campus Social · Details"
        leftMode="back"
        rightSlot={
          item ? (
            <Pressable
              onPress={() => void handleShare()}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Share announcement"
              style={({ pressed }) => [
                styles.headerShareBtn,
                {
                  backgroundColor: theme.surfaceSubtle,
                  borderColor: theme.border,
                },
                pressed && styles.pressed,
              ]}>
              <Share2 size={18} color={theme.foreground} strokeWidth={1.8} />
            </Pressable>
          ) : undefined
        }
      />

      {detailQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : detailQuery.isError || !item ? (
        <ErrorRetryState
          message={detailQuery.error?.message ?? 'Could not load announcement.'}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: topInset,
              paddingBottom: Math.max(insets.bottom, roofiSpacing[6]) + 16,
            },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Full-bleed Hero Poster */}
          {heroUrl ? (
            <Pressable
              onPress={() => openImageAt(heroUrl)}
              accessibilityRole="button"
              accessibilityLabel="View full screen image"
              style={({ pressed }) => [pressed && styles.pressed]}>
              <AutoHeightImage
                uri={heroUrl}
                style={{ backgroundColor: theme.surfaceSubtle }}
              />
            </Pressable>
          ) : null}

          {/* Engagement Bar + Title */}
          <View style={styles.bodySection}>
            <View
              style={[
                styles.actionBar,
                { borderBottomColor: theme.divider },
              ]}>
              <View style={styles.actionItem}>
                <Eye size={18} color={theme.secondary} strokeWidth={1.8} />
                <Text
                  style={[
                    styles.actionText,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  {item.views_count_formatted} views
                </Text>
              </View>

              <View style={styles.rightActions}>
                <Pressable
                  onPress={handleLike}
                  disabled={likeMutation.isPending}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isLiked ? 'Unlike announcement' : 'Like announcement'
                  }
                  style={({ pressed }) => [
                    styles.likePill,
                    {
                      backgroundColor: isLiked
                        ? theme.errorSurface
                        : theme.surfaceSubtle,
                      borderColor: isLiked ? theme.error : theme.border,
                    },
                    pressed && styles.pressed,
                  ]}>
                  <Heart
                    size={16}
                    color={isLiked ? theme.error : theme.foreground}
                    fill={isLiked ? theme.error : 'transparent'}
                    strokeWidth={1.8}
                  />
                  <Text
                    style={[
                      styles.actionText,
                      {
                        color: isLiked ? theme.error : theme.foreground,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {item.likes_count_formatted}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleShare()}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Share announcement"
                  style={({ pressed }) => [
                    styles.sharePill,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: theme.border,
                    },
                    pressed && styles.pressed,
                  ]}>
                  <Share2 size={16} color={theme.foreground} strokeWidth={1.8} />
                </Pressable>
              </View>
            </View>

            <Text
              style={[
                styles.dateText,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              {item.created_at_formatted}
            </Text>

            <Text
              style={[
                styles.title,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.displayMedium,
                },
              ]}>
              {item.title}
            </Text>
          </View>

          {/* Key Details & Moments */}
          {moments.length > 0 ? (
            <View style={styles.momentsSection}>
              <Text
                style={[
                  styles.sectionHeading,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                KEY DETAILS & MOMENTS
              </Text>

              {moments.map((moment, idx) => {
                const mImg = momentImageUrl(moment.image);
                return (
                  <SurfaceCard key={moment.id} style={styles.momentCard}>
                    {mImg ? (
                      <Pressable
                        onPress={() => openImageAt(mImg)}
                        accessibilityRole="button"
                        accessibilityLabel="View full screen moment image"
                        style={({ pressed }) => [pressed && styles.pressed]}>
                        <AutoHeightImage
                          uri={mImg}
                          style={[
                            styles.momentImage,
                            { backgroundColor: theme.surfaceSubtle },
                          ]}
                        />
                      </Pressable>
                    ) : null}

                    {moment.image_sub_title ? (
                      <View style={styles.momentTitleRow}>
                        <View
                          style={[
                            styles.momentIndex,
                            { backgroundColor: theme.personal.surface },
                          ]}>
                          <Text
                            style={[
                              styles.momentIndexText,
                              {
                                color: theme.personal.ink,
                                fontFamily: roofiTypography.fontFamily.bodyBold,
                              },
                            ]}>
                            {idx + 1}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.momentTitle,
                            {
                              color: theme.foreground,
                              fontFamily: roofiTypography.fontFamily.displayMedium,
                            },
                          ]}>
                          {moment.image_sub_title}
                        </Text>
                      </View>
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

      <ImageGalleryModal
        visible={galleryIndex !== null}
        images={galleryImages}
        initialIndex={galleryIndex ?? 0}
        onClose={() => setGalleryIndex(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerShareBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: roofiSpacing[6],
  },
  errorText: { fontSize: 14, textAlign: 'center' },
  content: {
    paddingBottom: roofiSpacing[8],
    gap: roofiSpacing[4],
  },
  dateText: {
    fontSize: 12,
  },
  bodySection: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[3],
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: roofiSpacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
  },
  likePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  sharePill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { fontSize: 13 },
  title: {
    fontSize: 22,
    lineHeight: 28,
  },
  momentsSection: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[3],
  },
  sectionHeading: {
    fontSize: 11,
    letterSpacing: 0.9,
  },
  momentCard: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  momentImage: {
    borderRadius: roofiRadii.xl,
  },
  momentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
  },
  momentIndex: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  momentIndexText: {
    fontSize: 12,
  },
  momentTitle: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  momentBody: {
    fontSize: 14,
    lineHeight: 22,
  },
  pressed: { opacity: 0.78 },
});
