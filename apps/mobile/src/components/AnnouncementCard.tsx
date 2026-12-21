/* eslint react-hooks/immutability: off -- Reanimated SharedValue writes in event handlers and worklets are intentional animation state. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Eye, Heart, Share2 } from 'lucide-react-native';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { Announcement } from '@/api/types';
import { AutoHeightImage } from '@/components/ui/AutoHeightImage';
import { SHARE_BASE_URL } from '@/config/env';
import { roofiMotion, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useToggleLike } from '@/hooks/use-announcements';
import { announcementImageUrl } from '@/lib/format';
import { hapticLight } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

const SRC_AVATAR = require('@/assets/images/src-avatar.jpg');

export function AnnouncementCard({ item }: { item: Announcement }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const heartScale = useSharedValue(1);
  const imgUrl = announcementImageUrl(item.featured_image ?? item.featured_image_min);
  const isLiked = Boolean(item.liked_by_auth_user);
  const likeMutation = useToggleLike(item.id);

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const openDetail = () => {
    router.push({
      pathname: '/announcement/[id]',
      params: { id: String(item.id) },
    });
  };

  const handleLike = () => {
    if (likeMutation.isPending) return;
    hapticLight();
    if (!isLiked && !reduceMotion) {
      heartScale.value = withSequence(
        withTiming(1.18, { duration: 120, easing: roofiMotion.easeOut }),
        withSpring(1, roofiMotion.spring),
      );
    }
    likeMutation.mutate(!isLiked, {
      onError: (err) => {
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

  return (
    <View
      style={[
        styles.post,
        {
          backgroundColor: theme.background,
          borderBottomColor: theme.divider,
        },
      ]}>
      {/* Post Header */}
      <Pressable
        onPress={openDetail}
        style={({ pressed }) => [styles.postHeader, pressed && styles.pressed]}>
        <Image
          source={SRC_AVATAR}
          style={[styles.avatar, { borderColor: theme.border }]}
          contentFit="cover"
        />
        <View style={styles.headerMeta}>
          <Text
            style={[
              styles.author,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            KsTU SRC
          </Text>
          <Text
            style={[
              styles.date,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            {item.created_at_formatted}
          </Text>
        </View>
      </Pressable>

      {/* Full-bleed device-width dynamic image */}
      {imgUrl ? (
        <Pressable
          onPress={openDetail}
          style={({ pressed }) => [pressed && styles.pressed]}>
          <AutoHeightImage
            uri={imgUrl}
            style={{ backgroundColor: theme.surfaceSubtle }}
          />
        </Pressable>
      ) : null}

      {/* Interactive Action Bar & Title */}
      <View style={styles.footer}>
        <View style={styles.metaRow}>
          <View style={styles.actionBtn}>
            <Eye size={18} color={theme.secondary} strokeWidth={1.8} />
            <Text
              style={[
                styles.metaText,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.mono,
                },
              ]}>
              {item.views_count_formatted}
            </Text>
          </View>

          <View style={styles.rightActions}>
            <Pressable
              onPress={handleLike}
              disabled={likeMutation.isPending}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={isLiked ? 'Unlike announcement' : 'Like announcement'}
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && styles.pressed,
              ]}>
              <Animated.View style={heartStyle}>
                <Heart
                  size={21}
                  color={theme.error}
                  fill={isLiked ? theme.error : 'transparent'}
                  strokeWidth={1.8}
                />
              </Animated.View>
              <Text
                style={[
                  styles.metaText,
                  {
                    color: isLiked ? theme.error : theme.foreground,
                    fontFamily: roofiTypography.fontFamily.mono,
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
                styles.actionBtn,
                pressed && styles.pressed,
              ]}>
              <Share2 size={20} color={theme.foreground} strokeWidth={1.8} />
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={openDetail}
          style={({ pressed }) => [pressed && styles.pressed]}>
          <Text
            numberOfLines={2}
            style={[
              styles.title,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.displayMedium,
              },
            ]}>
            {item.title}
          </Text>
        </Pressable>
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
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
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
  footer: {
    paddingHorizontal: roofiSpacing[4],
    paddingTop: roofiSpacing[2],
    paddingBottom: roofiSpacing[4],
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  actionBtn: {
    minHeight: 44,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  pressed: {
    opacity: 0.72,
  },
});
