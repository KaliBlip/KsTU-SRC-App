import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Eye, Heart } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Announcement } from '@/api/types';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { announcementImageUrl } from '@/lib/format';
import { useTheme } from '@/theme/useTheme';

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
      style={({ pressed }) => [pressed && styles.pressed]}>
      <SurfaceCard style={styles.card}>
        {imgUrl ? (
          <Image
            source={{ uri: imgUrl }}
            style={[styles.image, { backgroundColor: theme.surfaceSubtle }]}
            contentFit="cover"
            transition={200}
          />
        ) : null}

        <View style={styles.body}>
          <Text
            style={[
              styles.date,
              {
                color: theme.primary,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            {item.created_at_formatted}
          </Text>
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

          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Eye size={14} color={theme.secondary} strokeWidth={1.7} />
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
            <View style={styles.metaChip}>
              <Heart
                size={14}
                color={isLiked ? theme.error : theme.secondary}
                fill={isLiked ? theme.error : 'transparent'}
                strokeWidth={1.7}
              />
              <Text
                style={[
                  styles.metaText,
                  {
                    color: isLiked ? theme.error : theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                {item.likes_count_formatted}
              </Text>
            </View>
          </View>
        </View>
      </SurfaceCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 170,
  },
  body: {
    padding: roofiSpacing[4],
    gap: 6,
  },
  date: {
    fontSize: 11,
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[4],
    marginTop: roofiSpacing[1],
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: roofiRadii.pill,
  },
  metaText: {
    fontSize: 12,
  },
  pressed: {
    opacity: 0.82,
  },
});
