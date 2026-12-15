import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  BookOpen,
  GraduationCap,
  HeartHandshake,
  MapPin,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnnouncementCard } from '@/components/AnnouncementCard';
import { ExecutivesCarousel } from '@/components/ExecutivesCarousel';
import { NoticeStoriesStrip } from '@/components/NoticeStoriesStrip';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useNoticeBoard, useTrendingNews } from '@/hooks/use-announcements';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { firstName, userImageUrl } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const QUICK_ACTIONS = [
  {
    label: 'Campus Map',
    href: '/(app)/(hub)/map',
    icon: MapPin,
    tone: 'sage' as const,
  },
  {
    label: 'Scholarships',
    href: '/(app)/welfare/apply?tab=scholarship',
    icon: GraduationCap,
    tone: 'personal' as const,
  },
  {
    label: 'Claims',
    href: '/(app)/welfare/apply?tab=claim',
    icon: HeartHandshake,
    tone: 'company' as const,
  },
  {
    label: 'Library',
    href: '/(app)/(resources)/library',
    icon: BookOpen,
    tone: 'personal' as const,
  },
];

export default function HubHomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const noticesQuery = useNoticeBoard();
  const trendingQuery = useTrendingNews();

  const noticeStories = noticesQuery.data?.pages[0]?.data ?? [];
  const latestTrending = trendingQuery.data?.pages[0]?.data ?? [];
  const avatarUrl = userImageUrl(user?.user_img);
  const initials = (user?.name ?? 'S').trim().charAt(0).toUpperCase();

  const { refreshing, onRefresh: handleRefresh } = useManualRefresh(() =>
    Promise.all([noticesQuery.refetch(), trendingQuery.refetch()]),
  );

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title={`Hi, ${firstName(user?.name) || 'Student'}`}
        subtitle="KsTU SRC · Campus Social"
        rightSlot={
          <Pressable
            onPress={() => router.push('/(app)/profile')}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            style={({ pressed }) => [
              styles.avatarButton,
              { borderColor: theme.border, backgroundColor: theme.surfaceSubtle },
              pressed && styles.pressed,
            ]}>
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImage}
                contentFit="cover"
              />
            ) : (
              <View
                style={[
                  styles.avatarFallback,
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
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset, paddingBottom: BottomTabInset + 24 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
            progressViewOffset={topInset}
          />
        }
        showsVerticalScrollIndicator={false}>
        {/* WhatsApp Status-style Notices Strip */}
        <NoticeStoriesStrip
          notices={noticeStories}
          isLoading={noticesQuery.isLoading}
        />

        {/* Horizontal Quick Access Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickStrip}>
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            const palette = theme[action.tone];
            return (
              <Pressable
                key={action.href}
                onPress={() => router.push(action.href as never)}
                style={({ pressed }) => [pressed && styles.pressed]}>
                <SurfaceCard style={styles.quickPill}>
                  <View
                    style={[
                      styles.iconWrap,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.edge,
                      },
                    ]}>
                    <Icon size={17} color={palette.ink} strokeWidth={1.8} />
                  </View>
                  <Text
                    style={[
                      styles.quickLabel,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {action.label}
                  </Text>
                </SurfaceCard>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Horizontal Collection of SRC Executives */}
        <ExecutivesCarousel />

        {/* Continuous Instagram-style Trending News Feed */}
        <View style={styles.feedSection}>
          <View style={styles.sectionHeaderRow}>
            <Text
              style={[
                styles.sectionTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.display,
                },
              ]}>
              Trending News
            </Text>
            <Pressable
              onPress={() => router.push('/(app)/(hub)/trending')}
              accessibilityRole="button"
              accessibilityLabel="See all trending news"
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

          {trendingQuery.isLoading ? (
            <ActivityIndicator color={theme.primary} />
          ) : (
            latestTrending.map((item) => (
              <AnnouncementCard key={item.id} item={item} />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingTop: roofiSpacing[2],
    gap: roofiSpacing[4],
  },
  avatarButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  quickStrip: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[2],
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: roofiSpacing[2],
    borderRadius: roofiRadii.pill,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontSize: 13 },
  feedSection: {
    gap: 0,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: roofiSpacing[2],
  },
  sectionTitle: { fontSize: 20 },
  seeAllPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seeAll: { fontSize: 12 },
  pressed: { opacity: 0.78 },
});
