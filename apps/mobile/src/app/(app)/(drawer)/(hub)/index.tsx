import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  Flame,
  GraduationCap,
  HeartHandshake,
  MapPin,
} from 'lucide-react-native';
import { useCallback, useRef } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { AnnouncementCard } from '@/components/AnnouncementCard';
import { ExecutivesCarousel } from '@/components/ExecutivesCarousel';
import { NoticeStoriesStrip } from '@/components/NoticeStoriesStrip';
import { SeeAllButton } from '@/components/ui/SeeAllButton';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useNoticeBoard, useTrendingNews } from '@/hooks/use-announcements';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useScrollHeader } from '@/hooks/use-scroll-header';
import { firstName, userImageUrl } from '@/lib/format';
import { hapticSelection } from '@/lib/haptics';
import { useTabScrollToTop } from '@/lib/tab-scroll-top';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const QUICK_ACTIONS = [
  {
    label: 'Campus Map',
    href: '/map',
    icon: MapPin,
    tone: 'sage' as const,
  },
  {
    label: 'Scholarships',
    href: '/welfare/apply?tab=scholarship',
    icon: GraduationCap,
    tone: 'personal' as const,
  },
  {
    label: 'Claims',
    href: '/welfare/apply?tab=claim',
    icon: HeartHandshake,
    tone: 'company' as const,
  },
  {
    label: 'Library',
    href: '/library',
    icon: BookOpen,
    tone: 'personal' as const,
  },
];

export default function HubHomeScreen() {
  const theme = useTheme();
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

  const { topInset, animatedStyle: headerAnimatedStyle } = useScrollHeader();
  const scrollRef = useRef<{ scrollTo: (opts: { y: number; animated?: boolean }) => void } | null>(null);
  const transitionedRef = useRef(false);

  useTabScrollToTop(
    'index',
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      transitionedRef.current = false;
    }, []),
  );

  const triggerTrendingTransition = useCallback(() => {
    if (transitionedRef.current) return;
    if (trendingQuery.isLoading || latestTrending.length === 0) return;
    transitionedRef.current = true;
    hapticSelection();
    router.navigate('/trending');
  }, [latestTrending.length, trendingQuery.isLoading]);

  const checkBottomTransition = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
      if (contentSize.height <= layoutMeasurement.height + 120) return;
      const distanceFromBottom =
        contentSize.height - (contentOffset.y + layoutMeasurement.height);

      // Apple HIG: require a deliberate pull past the bottom edge (56pt) so
      // casually reading the last card never hijacks the screen.
      if (Platform.OS === 'ios' && distanceFromBottom <= -56) {
        triggerTrendingTransition();
      }
    },
    [triggerTrendingTransition],
  );

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        leftMode="none"
        animatedStyle={headerAnimatedStyle}
        title={`Hi, ${firstName(user?.name) || 'Student'}`}
        rightSlot={
          <Pressable
            onPress={() => router.navigate('/profile')}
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
        ref={(node) => {
          scrollRef.current = node;
        }}
        onScroll={checkBottomTransition}
        scrollEventThrottle={16}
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
            <SeeAllButton
              onPress={() => router.navigate('/trending')}
              accessibilityLabel="See all trending news"
            />
          </View>

          {trendingQuery.isLoading ? (
            <ActivityIndicator color={theme.primary} />
          ) : (
            <>
              {latestTrending.map((item) => (
                <AnnouncementCard key={item.id} item={item} />
              ))}
              {latestTrending.length > 0 ? (
                <Pressable
                  onPress={triggerTrendingTransition}
                  accessibilityRole="button"
                  accessibilityLabel="Continue to Trending News"
                  style={({ pressed }) => [
                    styles.endCue,
                    { backgroundColor: theme.surfaceSubtle },
                    pressed && styles.pressed,
                  ]}>
                  <Flame size={16} color={theme.primary} strokeWidth={2} />
                  <Text
                    style={[
                      styles.endCueText,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
                      },
                    ]}>
                    Continue to Trending News
                  </Text>
                  <ArrowRight size={15} color={theme.mutedText} strokeWidth={2} />
                </Pressable>
              ) : null}
            </>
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
  endCue: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: roofiSpacing[5],
    marginTop: roofiSpacing[3],
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: roofiRadii.pill,
  },
  endCueText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  pressed: { opacity: 0.78 },
});
