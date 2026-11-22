import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import { Clapperboard, ExternalLink, Eye, Pin, Play } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  incrementClipViews,
  OFFICIAL_TIKTOK_ACCOUNTS,
  type CampusClip,
  type ClipAccountKey,
} from '@/api/clips';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useCampusClips } from '@/hooks/use-clips';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { formatCompactCount, formatRelativeDate } from '@/lib/format';
import { hapticLight, hapticSelection } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';

type FilterKey = 'all' | ClipAccountKey;

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'src', label: 'KsTU SRC' },
  { key: 'kstu', label: 'KsTU' },
];

const HIDE_SCROLL_THRESHOLD = 18;
const SHOW_SCROLL_THRESHOLD = 12;

const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_PADDING = roofiSpacing[4];
const GRID_GAP = 12;
const CARD_WIDTH = (SCREEN_WIDTH - GRID_PADDING * 2 - GRID_GAP) / 2;
const CARD_HEIGHT = Math.round(CARD_WIDTH * 1.48);

export default function ClipsScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();
  const [accountFilter, setAccountFilter] = useState<FilterKey>('all');

  const query = useCampusClips('all');
  const { refreshing, onRefresh } = useManualRefresh(() => query.refetch());

  const clips = useMemo(() => {
    const all = query.data ?? [];
    if (accountFilter === 'all') return all;
    return all.filter((c) => c.account_key === accountFilter);
  }, [query.data, accountFilter]);

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;
  const headerHideOffset = topInset + 16;

  const lastScrollY = useSharedValue(0);
  const accumulatedDy = useSharedValue(0);
  const isHeaderHidden = useSharedValue(0);
  const headerProgress = useSharedValue(1);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const currentY = Math.max(0, event.contentOffset.y);
      const dy = currentY - lastScrollY.value;
      lastScrollY.value = currentY;

      if (currentY <= 20) {
        accumulatedDy.value = 0;
        if (isHeaderHidden.value === 1) {
          isHeaderHidden.value = 0;
          headerProgress.value = withTiming(1, {
            duration: 220,
            easing: Easing.out(Easing.cubic),
          });
        }
        return;
      }

      const maxScrollY = Math.max(
        0,
        event.contentSize.height - event.layoutMeasurement.height,
      );
      if (maxScrollY > 0 && currentY >= maxScrollY - 4) {
        return;
      }

      if (
        (dy > 0 && accumulatedDy.value < 0) ||
        (dy < 0 && accumulatedDy.value > 0)
      ) {
        accumulatedDy.value = dy;
      } else {
        accumulatedDy.value += dy;
      }

      if (
        accumulatedDy.value > HIDE_SCROLL_THRESHOLD &&
        isHeaderHidden.value === 0
      ) {
        isHeaderHidden.value = 1;
        accumulatedDy.value = 0;
        headerProgress.value = withTiming(0, {
          duration: 240,
          easing: Easing.out(Easing.cubic),
        });
      } else if (
        accumulatedDy.value < -SHOW_SCROLL_THRESHOLD &&
        isHeaderHidden.value === 1
      ) {
        isHeaderHidden.value = 0;
        accumulatedDy.value = 0;
        headerProgress.value = withTiming(1, {
          duration: 220,
          easing: Easing.out(Easing.cubic),
        });
      }
    },
  });

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          headerProgress.value,
          [0, 1],
          [-headerHideOffset, 0],
        ),
      },
    ],
    opacity: interpolate(headerProgress.value, [0, 0.35, 1], [0, 0.25, 1]),
  }));

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const surfaceBg = isDark ? '#1C1D21' : '#FFFFFF';
  const borderCol = isDark ? '#2A2C33' : '#E5E7EB';
  const activeBg = isDark ? '#FFFFFF' : '#141416';
  const activeFg = isDark ? '#111111' : '#FFFFFF';
  const mutedFg = isDark ? '#9CA3AF' : '#6B7280';

  const openTikTokUrl = async (url: string, clipId?: number) => {
    hapticLight();
    if (clipId) {
      incrementClipViews(clipId);
    }
    await WebBrowser.openBrowserAsync(url, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      controlsColor: brandPalette.ultramarineBlue,
    });
  };

  const renderHeader = () => (
    <View style={styles.controlsWrap}>
      {/* Account filter pills */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = accountFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => {
                hapticSelection();
                setAccountFilter(f.key);
              }}
              style={({ pressed }) => [
                styles.filterPill,
                {
                  backgroundColor: active ? activeBg : surfaceBg,
                  borderColor: active ? activeBg : borderCol,
                },
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.filterText,
                  {
                    color: active ? activeFg : theme.foreground,
                    fontFamily: active
                      ? roofiTypography.fontFamily.bodyBold
                      : roofiTypography.fontFamily.body,
                  },
                ]}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Quick links to official TikTok profiles */}
      <View style={styles.handlesRow}>
        {(['src', 'kstu'] as const).map((key) => {
          const acct = OFFICIAL_TIKTOK_ACCOUNTS[key];
          return (
            <Pressable
              key={acct.key}
              onPress={() => void openTikTokUrl(acct.profileUrl)}
              style={({ pressed }) => [
                styles.handleChip,
                {
                  backgroundColor: surfaceBg,
                  borderColor: borderCol,
                },
                pressed && styles.pressed,
              ]}>
              <Text
                numberOfLines={1}
                style={[
                  styles.handleText,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                {acct.handle}
              </Text>
              <ExternalLink size={12} color={mutedFg} strokeWidth={2} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const renderClipCard = ({ item }: { item: CampusClip }) => {
    const isSrc = item.account_key === 'src';
    return (
      <Pressable
        onPress={() => void openTikTokUrl(item.video_url, item.id)}
        accessibilityRole="button"
        accessibilityLabel={`Watch ${item.title} by ${item.author_handle}`}
        style={({ pressed }) => [
          styles.clipCard,
          {
            width: CARD_WIDTH,
            height: CARD_HEIGHT,
            backgroundColor: isDark ? '#1C1D21' : '#141416',
            borderColor: isDark ? '#2A2C33' : 'rgba(17,17,17,0.08)',
          },
          pressed && styles.pressed,
        ]}>
        {item.thumbnail_url ? (
          <Image
            source={{ uri: item.thumbnail_url }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={220}
          />
        ) : (
          <LinearGradient
            colors={
              isSrc
                ? [brandPalette.ultramarineBlue, '#0F172A']
                : ['#1F2937', '#090D16']
            }
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* Top & bottom readability gradients */}
        <LinearGradient
          colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(0,0,0,0.88)']}
          locations={[0, 0.36, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Top badges */}
        <View style={styles.cardTopRow}>
          <View
            style={[
              styles.accountBadge,
              {
                backgroundColor: isSrc
                  ? 'rgba(30, 69, 251, 0.88)'
                  : 'rgba(20, 20, 22, 0.72)',
              },
            ]}>
            <Text
              numberOfLines={1}
              style={[
                styles.accountBadgeText,
                { fontFamily: roofiTypography.fontFamily.bodyBold },
              ]}>
              {item.author_handle}
            </Text>
          </View>

          {item.is_pinned ? (
            <View style={styles.pinBadge}>
              <Pin size={11} color="#111111" strokeWidth={2.2} />
            </View>
          ) : null}
        </View>

        {/* Center play pill */}
        <View style={styles.playCenter} pointerEvents="none">
          <View style={styles.playCircle}>
            <Play
              size={20}
              color="#FFFFFF"
              fill="#FFFFFF"
              strokeWidth={1.8}
              style={{ marginLeft: 2 }}
            />
          </View>
        </View>

        {/* Bottom title + meta */}
        <View style={styles.cardBottom}>
          <Text
            numberOfLines={2}
            style={[
              styles.clipTitle,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
            {item.title}
          </Text>
          <View style={styles.metaRow}>
            <Text
              numberOfLines={1}
              style={[
                styles.metaText,
                { fontFamily: roofiTypography.fontFamily.body },
              ]}>
              {formatRelativeDate(item.published_at)}
            </Text>
            {item.views > 0 ? (
              <View style={styles.viewsWrap}>
                <Eye size={11} color="rgba(255,255,255,0.78)" strokeWidth={2} />
                <Text
                  style={[
                    styles.metaText,
                    { fontFamily: roofiTypography.fontFamily.body },
                  ]}>
                  {formatCompactCount(item.views)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.safe, { backgroundColor: canvasBg }]}>
      <TopHeader
        floating
        title="Clips"
        subtitle="Official Campus TikTok"
        animatedStyle={headerAnimatedStyle}
      />

      <Animated.FlatList
        data={clips}
        numColumns={2}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderClipCard}
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={renderHeader}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: topInset, paddingBottom: BottomTabInset + 28 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            progressViewOffset={topInset}
          />
        }
        ListEmptyComponent={
          query.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : query.isError ? (
            <ErrorRetryState
              message={query.error.message}
              onRetry={() => void query.refetch()}
            />
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: surfaceBg, borderColor: borderCol },
              ]}>
              <Clapperboard size={28} color={mutedFg} strokeWidth={1.6} />
              <Text
                style={[
                  styles.emptyTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                Campus clips coming soon
              </Text>
              <Text
                style={[
                  styles.emptyBody,
                  {
                    color: mutedFg,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Official short videos from KsTU SRC and Kumasi Technical
                University will appear here. Meanwhile, you can watch directly
                on TikTok.
              </Text>
              <View style={styles.emptyActions}>
                {(['src', 'kstu'] as const).map((key) => {
                  const acct = OFFICIAL_TIKTOK_ACCOUNTS[key];
                  return (
                    <Pressable
                      key={acct.key}
                      onPress={() => void openTikTokUrl(acct.profileUrl)}
                      style={({ pressed }) => [
                        styles.emptyBtn,
                        { backgroundColor: activeBg },
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[
                          styles.emptyBtnText,
                          {
                            color: activeFg,
                            fontFamily: roofiTypography.fontFamily.bodyBold,
                          },
                        ]}>
                        Open {acct.handle}
                      </Text>
                      <ExternalLink size={13} color={activeFg} strokeWidth={2} />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: GRID_PADDING,
    gap: GRID_GAP,
  },
  columnWrapper: {
    gap: GRID_GAP,
  },
  controlsWrap: {
    gap: 10,
    marginBottom: 4,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
  },
  handlesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  handleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  handleText: {
    fontSize: 12,
  },
  clipCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    justifyContent: 'space-between',
    padding: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  accountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
    maxWidth: '80%',
  },
  accountBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
  },
  pinBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: brandPalette.golden,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.44)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBottom: {
    gap: 4,
  },
  clipTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  viewsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: 11,
  },
  center: {
    paddingVertical: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    marginTop: 12,
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 300,
  },
  emptyActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
  },
  emptyBtnText: {
    fontSize: 12.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
