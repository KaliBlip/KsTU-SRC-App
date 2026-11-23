import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import {
  Clapperboard,
  ExternalLink,
  Eye,
  RefreshCw,
  Share2,
  UserPlus,
} from 'lucide-react-native';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import {
  incrementClipViews,
  OFFICIAL_TIKTOK_ACCOUNTS,
  type CampusClip,
  type ClipAccountKey,
} from '@/api/clips';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import {
  BottomTabInset,
  brandPalette,
  roofiRadii,
  roofiTypography,
} from '@/constants/theme';
import { useCampusClips } from '@/hooks/use-clips';
import { formatCompactCount, formatRelativeDate } from '@/lib/format';
import { hapticLight, hapticSelection } from '@/lib/haptics';

type FilterKey = 'all' | ClipAccountKey;

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'src', label: 'KsTU SRC' },
  { key: 'kstu', label: 'KsTU' },
];

const INITIAL_HEIGHT = Dimensions.get('window').height;

function buildTikTokEmbedHtml(videoId: string): string {
  const safeId = encodeURIComponent(videoId);
  const src =
    `https://www.tiktok.com/player/v1/${safeId}` +
    `?autoplay=1&loop=1&controls=1&muted=0&rel=0&music_info=0&description=0&native_context_menu=0`;

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: #000;
        overflow: hidden;
      }
      iframe {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        border: 0;
      }
    </style>
  </head>
  <body>
    <iframe
      id="tt-player"
      src="${src}"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
      allowfullscreen
    ></iframe>
    <script>
      // Unmute the TikTok player after the iframe loads.
      // The player v1 API accepts postMessage commands.
      var frame = document.getElementById('tt-player');
      frame.addEventListener('load', function() {
        setTimeout(function() {
          frame.contentWindow.postMessage(
            JSON.stringify({"x-tiktok-player": true, "type": "unMute", "value": ""}),
            "*"
          );
        }, 800);
      });
    </script>
  </body>
</html>`;
}

interface ReelSlideProps {
  item: CampusClip;
  height: number;
  isActive: boolean;
  bottomOffset: number;
  onOpenExternal: (url: string) => void;
  onShare: (item: CampusClip) => void;
}

const ReelSlide = memo(function ReelSlide({
  item,
  height,
  isActive,
  bottomOffset,
  onOpenExternal,
  onShare,
}: ReelSlideProps) {
  const [playerReady, setPlayerReady] = useState(false);
  const [playerFailed, setPlayerFailed] = useState(false);
  const isSrc = item.account_key === 'src';
  const account = OFFICIAL_TIKTOK_ACCOUNTS[item.account_key];

  useEffect(() => {
    if (!isActive) {
      setPlayerReady(false);
      setPlayerFailed(false);
    }
  }, [isActive]);

  return (
    <View style={[styles.slide, { height }]}>
      {/* Instant R2 cover thumbnail backdrop */}
      {item.thumbnail_url ? (
        <Image
          source={{ uri: item.thumbnail_url }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
        />
      ) : (
        <LinearGradient
          colors={
            isSrc
              ? [brandPalette.ultramarineBlue, '#090D16']
              : ['#1E293B', '#090D16']
          }
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Official TikTok embed player mounted ONLY for the active visible reel */}
      {isActive && !playerFailed ? (
        <View style={StyleSheet.absoluteFill}>
          <WebView
            source={{
              html: buildTikTokEmbedHtml(item.tiktok_video_id),
              baseUrl: 'https://src-kstu.com',
            }}
            originWhitelist={['*']}
            style={[
              styles.webview,
              { opacity: playerReady ? 1 : 0.01 },
            ]}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            allowsFullscreenVideo={false}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            nestedScrollEnabled={false}
            onLoadEnd={() => setPlayerReady(true)}
            onError={() => setPlayerFailed(true)}
            onHttpError={() => setPlayerFailed(true)}
          />
        </View>
      ) : null}

      {/* Subtle loading indicator while the active player initializes */}
      {isActive && !playerReady && !playerFailed ? (
        <View style={styles.loaderOverlay} pointerEvents="none">
          <View style={styles.loaderPill}>
            <ActivityIndicator size="small" color="#FFFFFF" />
          </View>
        </View>
      ) : null}

      {/* Top & bottom scrims for crisp legibility */}
      <LinearGradient
        colors={['rgba(0,0,0,0.58)', 'transparent']}
        style={styles.topScrim}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.86)']}
        style={styles.bottomScrim}
        pointerEvents="none"
      />

      {/* Right-hand floating action rail */}
      <View
        style={[styles.rightRail, { bottom: bottomOffset + 12 }]}
        pointerEvents="box-none">
        <Pressable
          onPress={() => onOpenExternal(account.profileUrl)}
          accessibilityRole="button"
          accessibilityLabel={`Follow ${item.author_handle} on TikTok`}
          style={({ pressed }) => [styles.railBtn, pressed && styles.pressed]}>
          <View
            style={[
              styles.railCircle,
              {
                backgroundColor: isSrc
                  ? 'rgba(30, 69, 251, 0.85)'
                  : 'rgba(20, 20, 22, 0.72)',
              },
            ]}>
            <UserPlus size={19} color="#FFFFFF" strokeWidth={2} />
          </View>
          <Text
            style={[
              styles.railLabel,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
            Follow
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onShare(item)}
          accessibilityRole="button"
          accessibilityLabel="Share clip"
          style={({ pressed }) => [styles.railBtn, pressed && styles.pressed]}>
          <View style={styles.railCircle}>
            <Share2 size={19} color="#FFFFFF" strokeWidth={2} />
          </View>
          <Text
            style={[
              styles.railLabel,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
            Share
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onOpenExternal(item.video_url)}
          accessibilityRole="button"
          accessibilityLabel="Open video in TikTok"
          style={({ pressed }) => [styles.railBtn, pressed && styles.pressed]}>
          <View style={styles.railCircle}>
            <ExternalLink size={18} color="#FFFFFF" strokeWidth={2} />
          </View>
          <Text
            style={[
              styles.railLabel,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
            TikTok
          </Text>
        </Pressable>
      </View>

      {/* Bottom-left caption & account info */}
      <View
        style={[styles.captionBlock, { bottom: bottomOffset }]}
        pointerEvents="box-none">
        <Pressable
          onPress={() => onOpenExternal(account.profileUrl)}
          style={({ pressed }) => [
            styles.authorPill,
            {
              backgroundColor: isSrc
                ? 'rgba(30, 69, 251, 0.85)'
                : 'rgba(255, 255, 255, 0.18)',
            },
            pressed && styles.pressed,
          ]}>
          <Text
            numberOfLines={1}
            style={[
              styles.authorHandle,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
            {item.author_handle}
          </Text>
        </Pressable>

        <Text
          numberOfLines={3}
          style={[
            styles.captionText,
            { fontFamily: roofiTypography.fontFamily.body },
          ]}>
          {item.title}
        </Text>

        <View style={styles.metaRow}>
          <Text
            style={[
              styles.metaText,
              { fontFamily: roofiTypography.fontFamily.body },
            ]}>
            {formatRelativeDate(item.published_at)}
          </Text>
          {item.views > 0 ? (
            <View style={styles.viewsWrap}>
              <Eye size={12} color="rgba(255,255,255,0.8)" strokeWidth={2} />
              <Text
                style={[
                  styles.metaText,
                  { fontFamily: roofiTypography.fontFamily.body },
                ]}>
                {formatCompactCount(item.views)}
              </Text>
            </View>
          ) : null}
          {playerFailed ? (
            <Pressable
              onPress={() => onOpenExternal(item.video_url)}
              style={styles.fallbackLink}>
              <Text
                style={[
                  styles.fallbackLinkText,
                  { fontFamily: roofiTypography.fontFamily.bodyBold },
                ]}>
                Watch on TikTok →
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
});

export default function ClipsScreen() {
  const pathname = usePathname();
  const isFocused = pathname === '/clips' || pathname.endsWith('/clips');
  const insets = useSafeAreaInsets();
  const [accountFilter, setAccountFilter] = useState<FilterKey>('all');
  const [viewportHeight, setViewportHeight] = useState(INITIAL_HEIGHT);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList<CampusClip>>(null);
  const viewedIdsRef = useRef<Set<number>>(new Set());

  const query = useCampusClips('all');

  const clips = useMemo(() => {
    const all = query.data ?? [];
    if (accountFilter === 'all') return all;
    return all.filter((c) => c.account_key === accountFilter);
  }, [query.data, accountFilter]);

  // Increment view counter once per session when a clip becomes active
  useEffect(() => {
    if (!isFocused) return;
    const current = clips[activeIndex];
    if (!current || viewedIdsRef.current.has(current.id)) return;
    viewedIdsRef.current.add(current.id);
    incrementClipViews(current.id);
  }, [activeIndex, clips, isFocused]);

  const handleFilterChange = (next: FilterKey) => {
    if (next === accountFilter) return;
    hapticSelection();
    setAccountFilter(next);
    setActiveIndex(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const openExternal = useCallback(async (url: string) => {
    hapticLight();
    await WebBrowser.openBrowserAsync(url, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      controlsColor: brandPalette.ultramarineBlue,
    });
  }, []);

  const shareClip = useCallback(async (item: CampusClip) => {
    hapticLight();
    try {
      await Share.share({
        message: `${item.title}\n${item.video_url}`,
        url: item.video_url,
      });
    } catch {
      // User dismissed share sheet
    }
  }, []);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 65,
  }).current;

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
      const first = viewableItems[0];
      if (first && typeof first.index === 'number') {
        setActiveIndex(first.index);
      }
    },
  ).current;

  const bottomOffset = Math.max(insets.bottom, 12) + BottomTabInset + 10;

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        const h = Math.round(e.nativeEvent.layout.height);
        if (h > 200 && h !== viewportHeight) {
          setViewportHeight(h);
        }
      }}>
      {isFocused ? <StatusBar style="light" /> : null}

      {/* Floating top filter bar (TikTok / Reels style) */}
      <View
        pointerEvents="box-none"
        style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <View style={styles.filterGroup}>
          {FILTERS.map((f) => {
            const active = accountFilter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => handleFilterChange(f.key)}
                style={({ pressed }) => [
                  styles.filterTab,
                  active && styles.filterTabActive,
                  pressed && styles.pressed,
                ]}>
                <Text
                  style={[
                    styles.filterTabText,
                    {
                      color: active ? '#FFFFFF' : 'rgba(255,255,255,0.68)',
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

        <Pressable
          onPress={() => {
            hapticLight();
            void query.refetch();
          }}
          accessibilityRole="button"
          accessibilityLabel="Refresh clips"
          style={({ pressed }) => [
            styles.refreshBtn,
            pressed && styles.pressed,
          ]}>
          <RefreshCw size={16} color="#FFFFFF" strokeWidth={2} />
        </Pressable>
      </View>

      {query.isLoading && clips.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#FFFFFF" />
        </View>
      ) : query.isError && clips.length === 0 ? (
        <View style={styles.centerState}>
          <ErrorRetryState
            message={query.error.message}
            onRetry={() => void query.refetch()}
          />
        </View>
      ) : clips.length === 0 ? (
        <View style={styles.centerState}>
          <Clapperboard size={34} color="rgba(255,255,255,0.6)" strokeWidth={1.6} />
          <Text
            style={[
              styles.emptyTitle,
              { fontFamily: roofiTypography.fontFamily.display },
            ]}>
            No campus clips yet
          </Text>
          <Text
            style={[
              styles.emptySub,
              { fontFamily: roofiTypography.fontFamily.body },
            ]}>
            Official TikTok reels from @src.kstu and @kstu_gh will stream here.
          </Text>
          <View style={styles.emptyRow}>
            {(['src', 'kstu'] as const).map((key) => {
              const acct = OFFICIAL_TIKTOK_ACCOUNTS[key];
              return (
                <Pressable
                  key={acct.key}
                  onPress={() => void openExternal(acct.profileUrl)}
                  style={({ pressed }) => [
                    styles.emptyBtn,
                    pressed && styles.pressed,
                  ]}>
                  <Text
                    style={[
                      styles.emptyBtnText,
                      { fontFamily: roofiTypography.fontFamily.bodyBold },
                    ]}>
                    Open {acct.handle}
                  </Text>
                  <ExternalLink size={13} color="#111111" strokeWidth={2} />
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={clips}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <ReelSlide
              item={item}
              height={viewportHeight}
              isActive={isFocused && index === activeIndex}
              bottomOffset={bottomOffset}
              onOpenExternal={(url) => void openExternal(url)}
              onShare={(clip) => void shareClip(clip)}
            />
          )}
          pagingEnabled
          snapToInterval={viewportHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          getItemLayout={(_data, index) => ({
            length: viewportHeight,
            offset: viewportHeight * index,
            index,
          })}
          windowSize={3}
          maxToRenderPerBatch={2}
          removeClippedSubviews
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.36)',
    borderRadius: roofiRadii.pill,
    padding: 3,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  filterTab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
  },
  filterTabActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  filterTabText: {
    fontSize: 13,
  },
  refreshBtn: {
    position: 'absolute',
    right: 16,
    bottom: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0, 0, 0, 0.36)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    width: '100%',
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loaderOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderPill: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  bottomScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 260,
  },
  rightRail: {
    position: 'absolute',
    right: 12,
    zIndex: 15,
    alignItems: 'center',
    gap: 16,
  },
  railBtn: {
    alignItems: 'center',
    gap: 4,
  },
  railCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(20, 20, 22, 0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  captionBlock: {
    position: 'absolute',
    left: 16,
    right: 76,
    zIndex: 15,
    gap: 8,
  },
  authorPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  authorHandle: {
    color: '#FFFFFF',
    fontSize: 12.5,
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 19,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  viewsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: 12,
  },
  fallbackLink: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  fallbackLinkText: {
    color: '#FFFFFF',
    fontSize: 11.5,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    textAlign: 'center',
  },
  emptySub: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
  },
  emptyBtnText: {
    color: '#111111',
    fontSize: 12.5,
  },
  pressed: {
    opacity: 0.78,
  },
});
