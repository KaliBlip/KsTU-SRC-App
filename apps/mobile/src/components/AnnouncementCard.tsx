/* eslint react-hooks/immutability: off -- Reanimated SharedValue writes in event handlers and worklets are intentional animation state. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Eye, Heart, Share2 } from '@/components/ui/icons';
import { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { Announcement } from '@/api/types';
import { SHARE_BASE_URL } from '@/config/env';
import { roofiMotion, roofiTypography } from '@/constants/theme';
import { useToggleLike } from '@/hooks/use-announcements';
import { announcementImageUrl, momentImageUrl } from '@/lib/format';
import { hapticLight } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

const SRC_AVATAR = require('@/assets/images/src-avatar.jpg');
const MIN_FEED_ASPECT_RATIO = 3 / 4;
const MAX_FEED_ASPECT_RATIO = 1.91;

function ImagePaginationDot({ active, activeColor, inactiveColor }: {
  active: boolean;
  activeColor: string;
  inactiveColor: string;
}) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(active ? 1.25 : 1);
  const opacity = useSharedValue(active ? 1 : 0.45);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  useEffect(() => {
    const targetScale = active ? 1.25 : 1;
    const targetOpacity = active ? 1 : 0.45;
    if (reduceMotion) {
      scale.value = targetScale;
      opacity.value = targetOpacity;
    } else {
      scale.value = withTiming(targetScale, {
        duration: 160,
        easing: roofiMotion.easeOut,
      });
      opacity.value = withTiming(targetOpacity, {
        duration: 160,
        easing: roofiMotion.easeOut,
      });
    }
  }, [active, opacity, reduceMotion, scale]);

  return (
    <Animated.View
      style={[styles.dot, animatedStyle, { backgroundColor: active ? activeColor : inactiveColor }]}
    />
  );
}

export function AnnouncementCard({ item }: { item: Announcement }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { width: screenWidth } = useWindowDimensions();
  const [activeImage, setActiveImage] = useState(0);
  const [imageAspectRatio, setImageAspectRatio] = useState(4 / 5);
  const [likedOverride, setLikedOverride] = useState<boolean | null>(null);
  const heartScale = useSharedValue(1);
  const isLiked = likedOverride ?? Boolean(item.liked_by_auth_user);
  const likeMutation = useToggleLike(item.id);
  const images = useMemo(() => {
    const featured =
      announcementImageUrl(item.featured_image) ?? announcementImageUrl(item.featured_image_min);
    const moments = (item.get_announcement_key_moments ?? [])
      .map((moment) => momentImageUrl(moment.image))
      .filter((url): url is string => Boolean(url));
    return [...new Set([featured, ...moments].filter((url): url is string => Boolean(url)))];
  }, [item.featured_image, item.featured_image_min, item.get_announcement_key_moments]);

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const openDetail = () => {
    router.push({ pathname: '/announcement/[id]', params: { id: String(item.id) } });
  };

  const handleLike = () => {
    if (likeMutation.isPending) return;
    const nextLiked = !isLiked;
    setLikedOverride(nextLiked);
    hapticLight();
    if (nextLiked && !reduceMotion) {
      heartScale.value = withSequence(
        withTiming(1.18, { duration: 100, easing: roofiMotion.easeOut }),
        withTiming(1, { duration: 160, easing: roofiMotion.easeOut }),
      );
    }
    likeMutation.mutate(nextLiked, {
      onSuccess: () => setLikedOverride(null),
      onError: (err) => {
        setLikedOverride(null);
        toast.error('Could not update like', err.message);
      },
    });
  };

  const handleShare = async () => {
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

  const handleImageScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const width = event.nativeEvent.layoutMeasurement.width;
    if (width > 0) setActiveImage(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const isDark = theme.isDark;
  const mediaWidth = Math.max(0, screenWidth - 32 - 12);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
          borderColor: theme.border,
        },
        !isDark && styles.cardShadow,
      ]}>
      {/* Concentric Inset Media Carousel */}
      {images.length > 0 ? (
        <View style={styles.mediaShell}>
          <View
            style={[
              styles.mediaFrame,
              { backgroundColor: theme.surfaceSubtle },
            ]}>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleImageScroll}
              accessibilityLabel={`${images.length} announcement images`}>
              {images.map((uri, index) => (
                <Pressable
                  key={`${item.id}-${uri}`}
                  onPress={openDetail}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={`Open announcement, image ${index + 1} of ${images.length}`}
                  style={({ pressed }) => [
                    styles.imagePage,
                    { width: mediaWidth },
                    pressed && styles.pressed,
                  ]}>
                  <Image
                    source={{ uri }}
                    contentFit="cover"
                    transition={160}
                    onLoad={(event) => {
                      if (index !== 0 || event.source.width <= 0 || event.source.height <= 0) return;
                      const sourceRatio = event.source.width / event.source.height;
                      setImageAspectRatio(
                        Math.min(MAX_FEED_ASPECT_RATIO, Math.max(MIN_FEED_ASPECT_RATIO, sourceRatio)),
                      );
                    }}
                    style={{
                      width: mediaWidth,
                      aspectRatio: imageAspectRatio,
                      backgroundColor: theme.surfaceSubtle,
                    }}
                  />
                </Pressable>
              ))}
            </ScrollView>

            {images.length > 1 ? (
              <>
                <View style={styles.imageCount} pointerEvents="none">
                  <Text style={styles.imageCountText}>
                    {activeImage + 1} / {images.length}
                  </Text>
                </View>
                <View
                  style={styles.paginationOverlay}
                  pointerEvents="none"
                  accessibilityLabel={`Image ${activeImage + 1} of ${images.length}`}>
                  {images.map((uri, index) => (
                    <ImagePaginationDot
                      key={`${item.id}-dot-${uri}`}
                      active={index === activeImage}
                      activeColor="#FFFFFF"
                      inactiveColor="rgba(255,255,255,0.45)"
                    />
                  ))}
                </View>
              </>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Editorial Body */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.title}
        onPress={openDetail}
        style={({ pressed }) => [
          styles.body,
          images.length === 0 && styles.bodyNoMedia,
          pressed && styles.pressed,
        ]}>
        <View style={styles.metaRow}>
          <Image source={SRC_AVATAR} style={styles.avatar} contentFit="cover" />
          <Text
            style={[
              styles.author,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.ui,
              },
            ]}>
            KsTU SRC
          </Text>
          <Text style={[styles.metaDot, { color: theme.mutedText }]}>·</Text>
          <Text
            numberOfLines={1}
            style={[
              styles.date,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {item.created_at_formatted}
          </Text>
        </View>

        <Text
          numberOfLines={3}
          style={[
            styles.title,
            {
              color: theme.foreground,
              fontFamily: roofiTypography.fontFamily.display,
            },
          ]}>
          {item.title}
        </Text>
      </Pressable>

      {/* Quiet Action Bar */}
      <View
        style={[
          styles.actionRow,
          { borderTopColor: theme.divider },
        ]}>
        <View style={styles.actionGroup}>
          <Pressable
            onPress={handleLike}
            disabled={likeMutation.isPending}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={isLiked ? 'Unlike announcement' : 'Like announcement'}
            accessibilityState={{ selected: isLiked, busy: likeMutation.isPending }}
            style={({ pressed }) => [
              styles.likePill,
              {
                backgroundColor: isLiked
                  ? theme.errorSurface
                  : theme.surfaceSubtle,
              },
              pressed && styles.pressed,
            ]}>
            <Animated.View style={heartStyle}>
              <Heart
                size={17}
                color={isLiked ? theme.error : theme.foreground}
                fill={isLiked ? theme.error : 'transparent'}
                strokeWidth={1.9}
              />
            </Animated.View>
            <Text
              style={[
                styles.metaText,
                { color: isLiked ? theme.error : theme.foreground },
              ]}>
              {item.likes_count_formatted}
            </Text>
          </Pressable>

          <View
            style={styles.statBadge}
            accessibilityLabel={`${item.views_count_formatted} views`}>
            <Eye size={16} color={theme.mutedText} strokeWidth={1.8} />
            <Text style={[styles.statText, { color: theme.mutedText }]}>
              {item.views_count_formatted}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => void handleShare()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Share announcement"
          style={({ pressed }) => [
            styles.shareBtn,
            { backgroundColor: theme.surfaceSubtle },
            pressed && styles.pressed,
          ]}>
          <Share2 size={17} color={theme.foreground} strokeWidth={1.9} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  cardShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.06,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 5 },
      },
      android: { elevation: 2 },
    }),
  },
  mediaShell: {
    paddingTop: 6,
    paddingHorizontal: 6,
  },
  mediaFrame: {
    borderRadius: 18,
    borderCurve: 'continuous',
    overflow: 'hidden',
    position: 'relative',
  },
  imagePage: {
    flexGrow: 0,
    flexShrink: 0,
  },
  imageCount: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 17, 21, 0.68)',
    alignItems: 'center',
  },
  imageCountText: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 15,
    fontFamily: roofiTypography.fontFamily.display,
    fontVariant: ['tabular-nums'],
  },
  paginationOverlay: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 17, 21, 0.48)',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 8,
  },
  bodyNoMedia: {
    paddingTop: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  author: {
    fontSize: 13,
    lineHeight: 17,
  },
  metaDot: {
    fontSize: 13,
    lineHeight: 17,
  },
  date: {
    fontSize: 13,
    lineHeight: 17,
    flexShrink: 1,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  likePill: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statBadge: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 13,
    lineHeight: 17,
    fontFamily: roofiTypography.fontFamily.display,
    fontVariant: ['tabular-nums'],
  },
  statText: {
    fontSize: 13,
    lineHeight: 17,
    fontFamily: roofiTypography.fontFamily.body,
    fontVariant: ['tabular-nums'],
  },
  shareBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
