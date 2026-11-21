import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { Announcement } from '@/api/types';
import { brandPalette, roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { announcementImageUrl } from '@/lib/format';
import { useTheme } from '@/theme/useTheme';

const SRC_AVATAR = require('@/assets/images/src-avatar.jpg');

export function NoticeStoriesStrip({
  notices,
  isLoading,
}: {
  notices: Announcement[];
  isLoading: boolean;
}) {
  const theme = useTheme();

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text
          style={[
            styles.heading,
            {
              color: theme.foreground,
              fontFamily: roofiTypography.fontFamily.display,
            },
          ]}>
          Notices
        </Text>
        <Pressable
          onPress={() => router.push('/(app)/(hub)/notices')}
          accessibilityRole="button"
          accessibilityLabel="See all notices"
          hitSlop={6}
          style={({ pressed }) => [
            styles.seeAllPill,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
            pressed && styles.pressed,
          ]}>
          <Text
            style={[
              styles.seeAll,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            See All
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={theme.primary} />
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.strip}>
          {notices.map((item, idx) => {
            const imgUrl = announcementImageUrl(
              item.featured_image ?? item.featured_image_min,
            );
            const ringColor =
              idx === 0 ? brandPalette.golden : brandPalette.ultramarineBlue;

            return (
              <Pressable
                key={item.id}
                onPress={() =>
                  router.push({
                    pathname: '/announcement/[id]',
                    params: { id: String(item.id) },
                  })
                }
                style={({ pressed }) => [
                  styles.storyCard,
                  { backgroundColor: brandPalette.chineseBlack },
                  pressed && styles.pressed,
                ]}>
                {imgUrl ? (
                  <Image
                    source={{ uri: imgUrl }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    transition={200}
                  />
                ) : (
                  <LinearGradient
                    colors={[brandPalette.ultramarineBlue, '#0F172A']}
                    style={StyleSheet.absoluteFill}
                  />
                )}

                {/* Bottom scrim for legible title */}
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.82)']}
                  locations={[0.42, 1]}
                  style={StyleSheet.absoluteFill}
                />

                {/* Top-left ringed SRC avatar */}
                <View style={[styles.avatarRing, { borderColor: ringColor }]}>
                  <Image
                    source={SRC_AVATAR}
                    style={styles.avatar}
                    contentFit="cover"
                  />
                </View>

                {/* Bottom title */}
                <Text
                  numberOfLines={2}
                  style={[
                    styles.storyTitle,
                    { fontFamily: roofiTypography.fontFamily.body },
                  ]}>
                  {item.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: roofiSpacing[3],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
  },
  heading: {
    fontSize: 20,
  },
  seeAllPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seeAll: {
    fontSize: 12,
  },
  loadingWrap: {
    height: 186,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strip: {
    paddingHorizontal: roofiSpacing[5],
    gap: 10,
  },
  storyCard: {
    width: 112,
    height: 186,
    borderRadius: roofiRadii.xl,
    overflow: 'hidden',
    padding: 10,
    justifyContent: 'space-between',
  },
  avatarRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    padding: 2,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  storyTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 16,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  pressed: {
    opacity: 0.85,
  },
});
