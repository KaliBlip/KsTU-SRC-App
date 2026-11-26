import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, Eye, Heart, Share2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AutoHeightImage } from '@/components/ui/AutoHeightImage';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import {
  ImageGalleryModal,
  type GalleryImageItem,
} from '@/components/ui/ImageGalleryModal';
import { SHARE_BASE_URL } from '@/config/env';
import {
  roofiMotion,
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
  const isDark = theme.scheme === 'dark';
  const reduceMotion = useReducedMotion();
  const heartScale = useSharedValue(1);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const numericId = Number(id);

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = isDark
    ? { borderWidth: 1, borderColor: '#2A2C33' }
    : CARD_SHADOW;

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

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const handleLike = () => {
    if (!item || likeMutation.isPending) return;
    hapticLight();
    if (!isLiked && !reduceMotion) {
      heartScale.value = withSequence(
        withTiming(1.18, { duration: 120, easing: roofiMotion.easeOut }),
        withSpring(1, roofiMotion.spring),
      );
    }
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

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: canvasBg }]} edges={['top']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Minimal Top Bar */}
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

        <Text style={[styles.topTitle, { color: theme.foreground }]}>
          Notice
        </Text>

        {item ? (
          <Pressable
            onPress={() => void handleShare()}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Share announcement"
            style={({ pressed }) => [
              styles.topBtn,
              { backgroundColor: cardBg },
              cardBorder,
              pressed && styles.pressed,
            ]}>
            <Share2 size={18} color={theme.foreground} strokeWidth={2} />
          </Pressable>
        ) : (
          <View style={styles.topBtnSpacer} />
        )}
      </View>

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
            { paddingBottom: Math.max(insets.bottom, 24) + 20 },
          ]}
          showsVerticalScrollIndicator={false}>
          {/* Rounded Editorial Hero Poster */}
          {heroUrl ? (
            <Pressable
              onPress={() => openImageAt(heroUrl)}
              accessibilityRole="button"
              accessibilityLabel="View full screen image"
              style={({ pressed }) => [
                styles.heroFrame,
                { backgroundColor: cardBg },
                cardBorder,
                pressed && styles.pressed,
              ]}>
              <AutoHeightImage
                uri={heroUrl}
                style={[
                  styles.heroImage,
                  { backgroundColor: theme.surfaceSubtle },
                ]}
              />
            </Pressable>
          ) : null}

          {/* Editorial Title + Engagement Header */}
          <View style={styles.headerBlock}>
            <View style={styles.metaRow}>
              <Text style={[styles.metaText, { color: theme.mutedText }]}>
                {item.created_at_formatted}
              </Text>
              <Text style={[styles.metaDot, { color: theme.mutedText }]}>·</Text>
              <View style={styles.viewsInline}>
                <Eye size={14} color={theme.mutedText} strokeWidth={1.9} />
                <Text style={[styles.metaText, { color: theme.mutedText }]}>
                  {item.views_count_formatted} views
                </Text>
              </View>
            </View>

            <Text style={[styles.title, { color: theme.foreground }]}>
              {item.title}
            </Text>

            <View style={styles.engagementRow}>
              <Pressable
                onPress={handleLike}
                disabled={likeMutation.isPending}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={
                  isLiked ? 'Unlike announcement' : 'Like announcement'
                }
                style={({ pressed }) => [
                  styles.actionPill,
                  {
                    backgroundColor: isLiked ? theme.errorSurface : cardBg,
                  },
                  !isLiked && cardBorder,
                  pressed && styles.pressed,
                ]}>
                <Animated.View style={heartStyle}>
                  <Heart
                    size={16}
                    color={isLiked ? theme.error : theme.foreground}
                    fill={isLiked ? theme.error : 'transparent'}
                    strokeWidth={2}
                  />
                </Animated.View>
                <Text
                  style={[
                    styles.actionText,
                    { color: isLiked ? theme.error : theme.foreground },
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
                  styles.actionPill,
                  { backgroundColor: cardBg },
                  cardBorder,
                  pressed && styles.pressed,
                ]}>
                <Share2 size={15} color={theme.foreground} strokeWidth={2} />
                <Text style={[styles.actionText, { color: theme.foreground }]}>
                  Share
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Key Details & Moments */}
          {moments.length > 0 ? (
            <View style={styles.momentsSection}>
              <Text style={[styles.sectionHeading, { color: theme.mutedText }]}>
                Key details
              </Text>

              {moments.map((moment, idx) => {
                const mImg = momentImageUrl(moment.image);
                return (
                  <View
                    key={moment.id}
                    style={[
                      styles.momentCard,
                      { backgroundColor: cardBg },
                      cardBorder,
                    ]}>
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
                              { color: theme.personal.ink },
                            ]}>
                            {idx + 1}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.momentTitle,
                            { color: theme.foreground },
                          ]}>
                          {moment.image_sub_title}
                        </Text>
                      </View>
                    ) : null}

                    {moment.image_description ? (
                      <Text
                        style={[styles.momentBody, { color: theme.secondary }]}>
                        {moment.image_description}
                      </Text>
                    ) : null}
                  </View>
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
  android: { elevation: 2 },
  default: {},
});

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
  topBtnSpacer: {
    width: 40,
    height: 40,
  },
  topTitle: {
    fontSize: 17,
    fontFamily: roofiTypography.fontFamily.display,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: roofiSpacing[6],
  },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: 6,
    gap: roofiSpacing[5],
  },
  heroFrame: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
  },
  headerBlock: {
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  metaDot: {
    fontSize: 12,
  },
  viewsInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.5,
    fontFamily: roofiTypography.fontFamily.display,
  },
  engagementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: roofiRadii.pill,
  },
  actionText: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  momentsSection: {
    gap: 12,
  },
  sectionHeading: {
    fontSize: 13,
    paddingHorizontal: 2,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  momentCard: {
    borderRadius: 22,
    padding: 18,
    gap: 12,
  },
  momentImage: {
    borderRadius: 16,
  },
  momentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  momentIndex: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  momentIndexText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  momentTitle: {
    flex: 1,
    fontSize: 17,
    lineHeight: 22,
    fontFamily: roofiTypography.fontFamily.display,
  },
  momentBody: {
    fontSize: 15,
    lineHeight: 23,
    fontFamily: roofiTypography.fontFamily.body,
  },
  pressed: { opacity: 0.8 },
});
