import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  Flame,
  GraduationCap,
  HeartHandshake,
  MapPin,
} from '@/components/ui/icons';
import { useCallback, useRef, useState } from 'react';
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
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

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

function buildNotchedCardPath(width: number, height: number): string {
  const top = 10;
  const bot = height;
  const r = 15;
  const cx = width / 2;
  const nw = Math.min(25, Math.max(18, (width - r * 2) * 0.54));
  const nd = 17;
  return [
    `M ${r} ${top}`,
    `L ${cx - nw} ${top}`,
    `C ${cx - nw * 0.42} ${top}, ${cx - nw * 0.56} ${top + nd}, ${cx} ${top + nd}`,
    `C ${cx + nw * 0.56} ${top + nd}, ${cx + nw * 0.42} ${top}, ${cx + nw} ${top}`,
    `L ${width - r} ${top}`,
    `Q ${width} ${top} ${width} ${top + r}`,
    `L ${width} ${bot - r}`,
    `Q ${width} ${bot} ${width - r} ${bot}`,
    `L ${r} ${bot}`,
    `Q 0 ${bot} 0 ${bot - r}`,
    `L 0 ${top + r}`,
    `Q 0 ${top} ${r} ${top}`,
    'Z',
  ].join(' ');
}

function NotchedQuickTile({
  action,
  isDark,
  foreground,
  onPress,
}: {
  action: (typeof QUICK_ACTIONS)[number];
  isDark: boolean;
  foreground: string;
  onPress: () => void;
}) {
  const [tileWidth, setTileWidth] = useState(0);
  const Icon = action.icon;
  const tileHeight = 76;
  const gradId = `quick-grad-${action.label.toLowerCase()}`;
  const pathD = tileWidth > 0 ? buildNotchedCardPath(tileWidth, tileHeight) : '';

  return (
    <PressableScale
      pressedScale={0.95}
      accessibilityRole="button"
      accessibilityLabel={action.accessibilityLabel}
      onPress={onPress}
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        if (w > 0 && w !== tileWidth) setTileWidth(w);
      }}
      style={[styles.quickTile, !isDark && styles.quickTileShadow]}>
      {tileWidth > 0 ? (
        <Svg
          width={tileWidth}
          height={tileHeight}
          style={StyleSheet.absoluteFill}
          pointerEvents="none">
          <Defs>
            <SvgLinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop
                offset="0"
                stopColor={isDark ? '#242426' : '#FFFFFF'}
              />
              <Stop
                offset="1"
                stopColor={isDark ? '#1C1C1E' : '#F8F8FA'}
              />
            </SvgLinearGradient>
          </Defs>
          <Path
            d={pathD}
            fill={`url(#${gradId})`}
            stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.05)'}
            strokeWidth={StyleSheet.hairlineWidth}
          />
        </Svg>
      ) : null}

      {/* Floating icon nestled in the top concave scoop */}
      <View style={styles.quickIconNotch} pointerEvents="none">
        <Icon
          size={19}
          color={isDark ? action.darkTint : action.tint}
          strokeWidth={2}
        />
      </View>

      {/* Centered label equidistant between scoop floor (y=27) and card bottom (y=76) */}
      <View style={styles.quickLabelBand} pointerEvents="none">
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          style={[
            styles.quickLabel,
            {
              color: foreground,
              fontFamily: roofiTypography.fontFamily.ui,
            },
          ]}>
          {action.label}
        </Text>
      </View>
    </PressableScale>
  );
}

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
          {QUICK_ACTIONS.map((action) => (
            <NotchedQuickTile
              key={action.href}
              action={action}
              isDark={theme.isDark}
              foreground={theme.foreground}
              onPress={() => {
                hapticSelection();
                router.push(action.href as never);
              }}
            />
          ))}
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
    width: 44,
    height: 44,
    borderRadius: 22,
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
    gap: 8,
  },
  quickTile: {
    flex: 1,
    height: 76,
    position: 'relative',
  },
  quickTileShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.08,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 3 },
    }),
  },
  quickIconNotch: {
    position: 'absolute',
    top: 4,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabelBand: {
    position: 'absolute',
    top: 27,
    bottom: 0,
    left: 6,
    right: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 12,
    lineHeight: 16,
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
