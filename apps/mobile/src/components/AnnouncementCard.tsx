/* eslint react-hooks/immutability: off -- Reanimated SharedValue writes in event handlers and worklets are intentional animation state. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Eye, Heart, Share2 } from '@/components/ui/icons';
import { useEffect, useMemo, useState } from 'react';
import {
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
import { roofiMotion, roofiSpacing, roofiTypography } from '@/constants/theme';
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

  return (
    <View style={[styles.post, { backgroundColor: theme.background, borderBottomColor: theme.divider }]}>
      <Pressable
        onPress={openDetail}
        style={({ pressed }) => [styles.postHeader, pressed && styles.pressed]}>
        <Image source={SRC_AVATAR} style={styles.avatar} contentFit="cover" />
        <View style={styles.headerMeta}>
          <Text style={[styles.author, { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display }]}>
            KsTU SRC
          </Text>
        </View>
      </Pressable>

      {images.length > 0 ? (
        <View>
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
                style={({ pressed }) => [styles.imagePage, { width: screenWidth }, pressed && styles.pressed]}>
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
                    width: screenWidth,
                    aspectRatio: imageAspectRatio,
                    backgroundColor: theme.surfaceSubtle,
                  }}
                />
              </Pressable>
            ))}
          </ScrollView>
          {images.length > 1 ? (
            <View style={styles.imageCount} pointerEvents="none">
              <Text style={styles.imageCountText}>{activeImage + 1}/{images.length}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {images.length > 1 ? (
        <View style={styles.pagination} accessibilityLabel={`Image ${activeImage + 1} of ${images.length}`}>
          {images.map((uri, index) => (
            <ImagePaginationDot
              key={`${item.id}-dot-${uri}`}
              active={index === activeImage}
              activeColor={theme.primary}
              inactiveColor={theme.divider}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.actionRow}>
          <View style={styles.actionGroup}>
            <Pressable
              onPress={handleLike}
              disabled={likeMutation.isPending}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={isLiked ? 'Unlike announcement' : 'Like announcement'}
              accessibilityState={{ selected: isLiked, busy: likeMutation.isPending }}
              style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
              <Animated.View style={heartStyle}>
                <Heart
                  size={25}
                  color={isLiked ? theme.error : theme.foreground}
                  fill={isLiked ? theme.error : 'transparent'}
                  strokeWidth={1.8}
                />
              </Animated.View>
              <Text style={[styles.metaText, { color: isLiked ? theme.error : theme.foreground }]}>
                {item.likes_count_formatted}
              </Text>
            </Pressable>
            <View style={styles.actionBtn} accessibilityLabel={`${item.views_count_formatted} views`}>
              <Eye size={23} color={theme.foreground} strokeWidth={1.8} />
              <Text style={[styles.metaText, { color: theme.foreground }]}>{item.views_count_formatted}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => void handleShare()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Share announcement"
            style={({ pressed }) => [styles.shareBtn, pressed && styles.pressed]}>
            <Share2 size={24} color={theme.foreground} strokeWidth={1.8} />
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.title}
          onPress={openDetail}
          style={({ pressed }) => [styles.caption, pressed && styles.pressed]}>
          <Text numberOfLines={2} style={[styles.captionText, { color: theme.foreground }]}>
            <Text style={{ fontFamily: roofiTypography.fontFamily.display }}>KsTU SRC </Text>
            {item.title}
          </Text>
        </Pressable>
        <Text style={[styles.date, styles.timestamp, { color: theme.mutedText }]}>{item.created_at_formatted}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  post: {
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: roofiSpacing[3],
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  headerMeta: {
    flex: 1,
    gap: 1,
  },
  author: {
    fontSize: 14,
    lineHeight: 18,
  },
  date: {
    fontSize: 12,
    lineHeight: 16,
  },
  imagePage: {
    flexGrow: 0,
    flexShrink: 0,
  },
  imageCount: {
    position: 'absolute',
    top: 12,
    right: 12,
    minWidth: 36,
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: 'rgba(20, 20, 22, 0.72)',
    alignItems: 'center',
  },
  imageCountText: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 16,
    fontFamily: roofiTypography.fontFamily.display,
    fontVariant: ['tabular-nums'],
  },
  pagination: {
    minHeight: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  footer: {
    paddingHorizontal: roofiSpacing[4],
    paddingTop: 0,
    paddingBottom: roofiSpacing[4],
    gap: 6,
  },
  actionRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  actionBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  shareBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  metaText: {
    fontSize: 14,
    lineHeight: 18,
    fontFamily: roofiTypography.fontFamily.display,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    paddingVertical: 2,
  },
  captionText: {
    fontSize: 15,
    lineHeight: 21,
  },
  timestamp: {
    marginTop: 2,
  },
  pressed: {
    opacity: 0.72,
  },
});
