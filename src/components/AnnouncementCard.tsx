import { router } from 'expo-router';
import { Eye, Heart } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Announcement } from '@/api/types';
import { AutoHeightImage } from '@/components/ui/AutoHeightImage';
import { brandPalette, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';
import { announcementImageUrl } from '@/lib/format';

export function AnnouncementCard({ item }: { item: Announcement }) {
  const theme = useTheme();
  const imgUrl = announcementImageUrl(item.featured_image ?? item.featured_image_min);
  const isLiked = Boolean(item.liked_by_auth_user);

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: '/announcement/[id]',
          params: { id: String(item.id) },
        })
      }
      style={({ pressed }) => [
        styles.post,
        {
          backgroundColor: theme.background,
          borderBottomColor: theme.divider,
        },
        pressed && styles.pressed,
      ]}>
      {/* Instagram-style compact post header */}
      <View style={styles.postHeader}>
        <View
          style={[
            styles.avatarDot,
            { backgroundColor: brandPalette.chineseBlack },
          ]}>
          <Text
            style={[
              styles.avatarText,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
            SRC
          </Text>
        </View>
        <View style={styles.headerMeta}>
          <Text
            style={[
              styles.author,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            KsTU SRC
          </Text>
          <Text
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
      </View>

      {/* Full-bleed device-width dynamic image */}
      {imgUrl ? (
        <AutoHeightImage
          uri={imgUrl}
          style={{ backgroundColor: theme.surfaceSubtle }}
        />
      ) : null}

      {/* Actions & Title */}
      <View style={styles.footer}>
        <View style={styles.metaRow}>
          <View style={styles.metaChip}>
            <Heart
              size={19}
              color={isLiked ? theme.error : theme.foreground}
              fill={isLiked ? theme.error : 'transparent'}
              strokeWidth={1.8}
            />
            <Text
              style={[
                styles.metaText,
                {
                  color: isLiked ? theme.error : theme.foreground,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              {item.likes_count_formatted}
            </Text>
          </View>
          <View style={styles.metaChip}>
            <Eye size={19} color={theme.secondary} strokeWidth={1.8} />
            <Text
              style={[
                styles.metaText,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              {item.views_count_formatted}
            </Text>
          </View>
        </View>

        <Text
          numberOfLines={2}
          style={[
            styles.title,
            {
              color: theme.foreground,
              fontFamily: roofiTypography.fontFamily.display,
            },
          ]}>
          {item.title}
        </Text>
      </View>
    </Pressable>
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
  avatarDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: brandPalette.golden,
    fontSize: 9,
    letterSpacing: 0.4,
  },
  headerMeta: {
    flex: 1,
    gap: 1,
  },
  author: {
    fontSize: 13,
  },
  date: {
    fontSize: 11,
  },
  footer: {
    paddingHorizontal: roofiSpacing[4],
    paddingTop: roofiSpacing[3],
    paddingBottom: roofiSpacing[4],
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[4],
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 13,
  },
  title: {
    fontSize: 18,
    lineHeight: 23,
  },
  pressed: {
    opacity: 0.9,
  },
});
