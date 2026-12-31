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
import { PressableScale } from '@/components/ui/PressableScale';
import { SeeAllButton } from '@/components/ui/SeeAllButton';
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
    label: 'Map',
    accessibilityLabel: 'Campus Map',
    href: '/map',
    icon: MapPin,
    lightBg: '#ECFDF5',
    darkBg: 'rgba(16, 185, 129, 0.16)',
    tint: '#059669',
    darkTint: '#34D399',
  },
  {
    label: 'Scholarships',
    accessibilityLabel: 'Scholarships',
    href: '/welfare/apply?tab=scholarship',
    icon: GraduationCap,
    lightBg: '#EEF2FF',
    darkBg: 'rgba(30, 69, 251, 0.2)',
    tint: brandPalette.ultramarineBlue,
    darkTint: '#818CF8',
  },
  {
    label: 'Claims',
    accessibilityLabel: 'Welfare Claims',
    href: '/welfare/apply?tab=claim',
    icon: HeartHandshake,
    lightBg: '#FEF3C7',
    darkBg: 'rgba(245, 158, 11, 0.18)',
    tint: '#B45309',
    darkTint: '#FBBF24',
  },
  {
    label: 'Library',
    accessibilityLabel: 'Campus Library',
    href: '/library',
    icon: BookOpen,
    lightBg: '#F3E8FF',
    darkBg: 'rgba(168, 85, 247, 0.18)',
    tint: '#7E22CE',
    darkTint: '#C084FC',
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

        {/* 4-Column Quick Access Grid */}
        <View style={styles.quickGrid}>
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            const isDark = theme.scheme === 'dark';
            return (
              <PressableScale
                key={action.href}
                pressedScale={0.95}
                accessibilityRole="button"
                accessibilityLabel={action.accessibilityLabel}
                onPress={() => {
                  hapticSelection();
                  router.push(action.href as never);
                }}
                style={[
                  styles.quickTile,
                  {
                    backgroundColor: theme.surface,
                    borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
                    borderColor: 'rgba(255,255,255,0.08)',
                  },
                  !isDark && styles.quickTileShadow,
                ]}>
                <View
                  style={[
                    styles.quickIconBox,
                    { backgroundColor: isDark ? action.darkBg : action.lightBg },
                  ]}>
                  <Icon
                    size={20}
                    color={isDark ? action.darkTint : action.tint}
                    strokeWidth={1.9}
                  />
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  style={[
                    styles.quickLabel,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.ui,
                    },
                  ]}>
                  {action.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>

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
  quickGrid: {
    flexDirection: 'row',
    paddingHorizontal: roofiSpacing[5],
    gap: 10,
  },
  quickTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 18,
    borderCurve: 'continuous',
  },
  quickTileShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.05,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
      },
      android: { elevation: 2 },
    }),
  },
  quickIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 11.5,
    letterSpacing: -0.1,
    textAlign: 'center',
  },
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
