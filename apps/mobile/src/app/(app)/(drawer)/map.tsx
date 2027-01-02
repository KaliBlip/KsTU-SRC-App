import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  LayoutList,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  X,
} from '@/components/ui/icons';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CampusType } from '@/api/campus-map';
import type { CampusLandmark } from '@/api/types';
import { CampusMapView } from '@/components/CampusMapView';
import { LandmarkDetailSheet } from '@/components/LandmarkDetailSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { LiquidGlassSurface } from '@/components/ui/LiquidGlassSurface';
import { TopScrollEdgeBlur } from '@/components/ui/TopScrollEdgeBlur';
import {
  roofiMotion,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useCampusLandmarks, useLandmarkPlaces } from '@/hooks/use-campus-map';
import { landmarkImageUrl } from '@/lib/format';
import { safeBack } from '@/lib/navigation';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

function openDirections(landmark: CampusLandmark) {
  const lat =
    typeof landmark.latitude === 'number'
      ? landmark.latitude
      : parseFloat(String(landmark.latitude).trim());
  const lng =
    typeof landmark.longitude === 'number'
      ? landmark.longitude
      : parseFloat(String(landmark.longitude).trim());
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    toast.error('Invalid Coordinates', 'Location coordinates are unavailable.');
    return;
  }

  const label = encodeURIComponent(landmark.name);
  const webUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  if (Platform.OS === 'ios') {
    const appleMapsUrl = `https://maps.apple.com/?q=${label}&ll=${lat},${lng}`;
    void Linking.openURL(appleMapsUrl).catch(() => Linking.openURL(webUrl));
  } else if (Platform.OS === 'android') {
    const geoUrl = `geo:0,0?q=${lat},${lng}(${label})`;
    void Linking.openURL(geoUrl).catch(() => Linking.openURL(webUrl));
  } else {
    void Linking.openURL(webUrl);
  }
}

function LandmarkCard({
  item,
  expanded,
  onToggle,
  onOpenDetail,
  onShowOnMap,
}: {
  item: CampusLandmark;
  expanded: boolean;
  onToggle: () => void;
  onOpenDetail: () => void;
  onShowOnMap: () => void;
}) {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = CARD_SHADOW;

  const imgUrl = landmarkImageUrl(item.img);
  const placesQuery = useLandmarkPlaces(expanded ? item.id : null);

  return (
    <View style={[styles.card, { backgroundColor: cardBg }, cardBorder]}>
      <Pressable
        onPress={onOpenDetail}
        accessibilityRole="button"
        accessibilityLabel={`View full details for ${item.name}`}
        style={({ pressed }) => [styles.cardTop, pressed && styles.pressed]}>
        {imgUrl ? (
          <Image
            source={{ uri: imgUrl }}
            style={[styles.thumb, { backgroundColor: theme.surfaceSubtle }]}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View
            style={[
              styles.thumbPlaceholder,
              { backgroundColor: theme.personal.surface },
            ]}>
            <MapPin size={20} color={theme.personal.ink} strokeWidth={1.9} />
          </View>
        )}

        <View style={styles.cardInfo}>
          <Text style={[styles.campusTag, { color: theme.mutedText }]}>
            {item.campus === 'adako' ? 'Adako Jachie' : 'Main Campus'}
          </Text>
          <Text
            numberOfLines={2}
            style={[styles.landmarkName, { color: theme.foreground }]}>
            {item.name}
          </Text>
        </View>
      </Pressable>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={onToggle}
          style={({ pressed }) => [
            styles.actionPill,
            { backgroundColor: theme.surfaceSubtle },
            pressed && styles.pressed,
          ]}>
          {expanded ? (
            <ChevronUp size={15} color={theme.foreground} strokeWidth={2} />
          ) : (
            <ChevronDown size={15} color={theme.foreground} strokeWidth={2} />
          )}
          <Text style={[styles.actionPillText, { color: theme.foreground }]}>
            Places inside
          </Text>
        </Pressable>

        <Pressable
          onPress={onShowOnMap}
          style={({ pressed }) => [
            styles.actionPill,
            { backgroundColor: isDark ? '#FFFFFF' : '#141416' },
            pressed && styles.pressed,
          ]}>
          <Navigation
            size={14}
            color={isDark ? '#111111' : '#FFFFFF'}
            strokeWidth={2}
          />
          <Text
            style={[
              styles.actionPillText,
              { color: isDark ? '#111111' : '#FFFFFF' },
            ]}>
            View on map
          </Text>
        </Pressable>
      </View>

      {expanded ? (
        <View
          style={[
            styles.placesBox,
            { backgroundColor: theme.surfaceSubtle },
          ]}>
          {placesQuery.isLoading ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : placesQuery.isError ? (
            <Text style={[styles.placeEmpty, { color: theme.error }]}>
              Could not load places.
            </Text>
          ) : (placesQuery.data?.length ?? 0) === 0 ? (
            <Text style={[styles.placeEmpty, { color: theme.secondary }]}>
              No sub-places listed for this landmark.
            </Text>
          ) : (
            placesQuery.data?.map((place) => (
              <View key={place.id} style={styles.placeRow}>
                <View
                  style={[styles.dot, { backgroundColor: theme.primary }]}
                />
                <Text style={[styles.placeName, { color: theme.foreground }]}>
                  {place.name}
                </Text>
              </View>
            ))
          )}
        </View>
      ) : null}
      {/* Full Landmark Detail Sheet Modal */}
    </View>
  );
}

export default function CampusMapScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();

  const [campus, setCampus] = useState<CampusType>('main');
  const [viewMode, setViewMode] = useState<'map' | 'grid'>('map');
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<number | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [detailLandmark, setDetailLandmark] = useState<CampusLandmark | null>(
    null,
  );

  const reduceMotion = useReducedMotion();
  const campusLayoutsRef = useRef<
    Record<string, { x: number; width: number; height: number }>
  >({});
  const campusInitRef = useRef(false);
  const campusX = useSharedValue(0);
  const campusWidth = useSharedValue(0);
  const campusHeight = useSharedValue(0);
  const campusOpacity = useSharedValue(0);
  const campusPillAnimStyle = useAnimatedStyle(() => ({
    opacity: campusOpacity.value,
    width: campusWidth.value,
    height: campusHeight.value,
    transform: [{ translateX: campusX.value }],
  }));

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const surfaceBg = isDark ? '#1C1D21' : '#FFFFFF';
  const surfaceBorder = FLOATING_SHADOW;

  const landmarksQuery = useCampusLandmarks(campus);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = landmarksQuery.data ?? [];
    if (!q) return list;
    return list.filter((l) => l.name.toLowerCase().includes(q));
  }, [landmarksQuery.data, search]);

  const topOverlay = (
    <View style={styles.controlsStack}>
      {/* Back Orb + Search + Map/List Toggle */}
      <View style={styles.searchRow}>
        <LiquidGlassSurface
          borderRadius={22}
          intensity={68}
          tint={theme.scheme}
          glassStyle="regular"
          interactive
          style={styles.backOrb}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => safeBack('/')}
            hitSlop={8}
            style={({ pressed }) => [styles.backOrbInner, pressed && styles.pressed]}>
            <ChevronLeft size={20} color={theme.foreground} strokeWidth={2.1} />
          </Pressable>
        </LiquidGlassSurface>

        <View
          style={[
            styles.searchPill,
            { backgroundColor: surfaceBg },
            surfaceBorder,
          ]}>
          <Search size={17} color={theme.mutedText} strokeWidth={1.9} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search buildings, halls, offices..."
            placeholderTextColor={theme.mutedText}
            style={[styles.searchInput, { color: theme.foreground }]}
            returnKeyType="search"
          />
          {search ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setSearch('')}
              hitSlop={14}>
              <X size={16} color={theme.mutedText} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            viewMode === 'map' ? 'Switch to list view' : 'Switch to map view'
          }
          onPress={() =>
            setViewMode((prev) => (prev === 'map' ? 'grid' : 'map'))
          }
          style={({ pressed }) => [
            styles.modeBtn,
            { backgroundColor: surfaceBg },
            surfaceBorder,
            pressed && styles.pressed,
          ]}>
          {viewMode === 'map' ? (
            <LayoutList size={19} color={theme.foreground} strokeWidth={2} />
          ) : (
            <MapIcon size={19} color={theme.foreground} strokeWidth={2} />
          )}
        </Pressable>
      </View>

      {/* Campus Switcher Pills */}
      <View style={styles.campusRow}>
        <View
          style={[
            styles.campusSegmented,
            { backgroundColor: surfaceBg },
            surfaceBorder,
          ]}>
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                left: 0,
                top: 3,
                borderRadius: roofiRadii.pill,
                backgroundColor: isDark ? '#FFFFFF' : '#141416',
              },
              campusPillAnimStyle,
            ]}
          />
          {(['main', 'adako'] as const).map((key) => {
            const active = campus === key;
            const handleCampusLayout = (e: LayoutChangeEvent) => {
              const { x, width, height } = e.nativeEvent.layout;
              campusLayoutsRef.current[key] = { x, width, height };
              if (active) {
                if (!campusInitRef.current || reduceMotion) {
                  campusX.value = x;
                  campusWidth.value = width;
                  campusHeight.value = height;
                  campusInitRef.current = true;
                } else {
                  campusX.value = withTiming(x, {
                    duration: 180,
                    easing: roofiMotion.easeInOut,
                  });
                  campusWidth.value = width;
                  campusHeight.value = height;
                }
                campusOpacity.value = 1;
              }
            };
            return (
              <Pressable
                key={key}
                accessibilityRole="tab"
                accessibilityLabel={key === 'main' ? 'Main Campus' : 'Adako Jachie'}
                accessibilityState={{ selected: active }}
                hitSlop={{ top: 8, bottom: 8 }}
                onLayout={handleCampusLayout}
                onPress={() => {
                  setCampus(key);
                  setExpandedId(null);
                  setSelectedLandmarkId(null);
                  const frame = campusLayoutsRef.current[key];
                  if (frame) {
                    if (reduceMotion) {
                      campusX.value = frame.x;
                    } else {
                      campusX.value = withTiming(frame.x, {
                        duration: 180,
                        easing: roofiMotion.easeInOut,
                      });
                    }
                    campusWidth.value = frame.width;
                    campusHeight.value = frame.height;
                    campusOpacity.value = 1;
                  }
                }}
                style={styles.campusPill}>
                <Text
                  style={[
                    styles.campusPillText,
                    {
                      color: active
                        ? isDark
                          ? '#111111'
                          : '#FFFFFF'
                        : theme.secondary,
                    },
                  ]}>
                  {key === 'main' ? 'Main Campus' : 'Adako Jachie'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[
            styles.countPill,
            { backgroundColor: surfaceBg },
            surfaceBorder,
          ]}>
          <Text style={[styles.countText, { color: theme.mutedText }]}>
            {filtered.length} places
          </Text>
        </View>
      </View>
    </View>
  );

  if (viewMode === 'map') {
    return (
      <View style={[styles.root, { backgroundColor: canvasBg }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />

        {/* Full-bleed Map Canvas */}
        {landmarksQuery.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : landmarksQuery.isError && filtered.length === 0 ? (
          <View style={styles.center}>
            <ErrorRetryState
              message="Could not load campus map landmarks."
              onRetry={() => void landmarksQuery.refetch()}
            />
          </View>
        ) : (
          <CampusMapView
            landmarks={filtered}
            selectedId={selectedLandmarkId}
            onSelectLandmark={setSelectedLandmarkId}
            onOpenDirections={openDirections}
          />
        )}

        {/* Floating Top Search & Campus Switcher */}
        <View
          pointerEvents="box-none"
          style={[
            styles.floatingTop,
            { top: Math.max(insets.top, 14) + 6 },
          ]}>
          {topOverlay}
        </View>
      </View>
    );
  }

  const fixedListHeaderHeight = Math.max(insets.top, 16) + 158;

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <LandmarkCard
            item={item}
            expanded={expandedId === item.id}
            onToggle={() =>
              setExpandedId((prev) => (prev === item.id ? null : item.id))
            }
            onOpenDetail={() => setDetailLandmark(item)}
            onShowOnMap={() => {
              setSelectedLandmarkId(item.id);
              setViewMode('map');
            }}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: fixedListHeaderHeight + 12,
            paddingBottom: insets.bottom + 28,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={landmarksQuery.isRefetching}
            onRefresh={() => void landmarksQuery.refetch()}
            tintColor={theme.primary}
            progressViewOffset={fixedListHeaderHeight}
          />
        }
        ListEmptyComponent={
          landmarksQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : landmarksQuery.isError ? (
            <ErrorRetryState
              message="Could not load campus landmarks."
              onRetry={() => void landmarksQuery.refetch()}
            />
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: surfaceBg },
                surfaceBorder,
              ]}>
              <EmptyState
                compact
                title="No landmarks found"
                description="No campus locations match your search. Try a different building or faculty name."
              />
            </View>
          )
        }
      />

      {/* Sticky Top Header + Search + Campus Switcher */}
      <View
        pointerEvents="box-none"
        style={[
          styles.fixedListHeader,
          { paddingTop: Math.max(insets.top, 16) + 8 },
        ]}>
        <TopScrollEdgeBlur height={fixedListHeaderHeight + 24} zIndex={0} />
        <View style={styles.listHeader}>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: theme.foreground }]}>
              Campus Map
            </Text>
          </View>
          {topOverlay}
        </View>
      </View>
      {/* Full Landmark Detail Sheet Modal */}
      <LandmarkDetailSheet
        landmark={detailLandmark}
        visible={Boolean(detailLandmark)}
        onClose={() => setDetailLandmark(null)}
        onOpenDirections={openDirections}
        onShowOnMap={(item) => {
          setSelectedLandmarkId(item.id);
          setViewMode('map');
        }}
      />
    </View>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  android: { elevation: 2 },
  default: {},
});

const FLOATING_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  android: { elevation: 4 },
  default: {},
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  floatingTop: {
    position: 'absolute',
    left: roofiSpacing[4],
    right: roofiSpacing[4],
    zIndex: 20,
  },
  controlsStack: {
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backOrb: {
    width: 44,
    height: 44,
  },
  backOrbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  modeBtn: {
    width: 46,
    height: 46,
    borderRadius: 16,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  campusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  campusSegmented: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: roofiRadii.pill,
    gap: 2,
  },
  campusPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: roofiRadii.pill,
  },
  campusPillText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  countPill: {
    marginLeft: 'auto',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: roofiRadii.pill,
  },
  countText: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  fixedListHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: roofiSpacing[4],
    paddingBottom: 12,
    zIndex: 20,
  },
  listHeader: {
    gap: 14,
    zIndex: 2,
  },
  headerText: {
    gap: 4,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    fontFamily: roofiTypography.fontFamily.display,
  },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    gap: 12,
  },
  card: {
    borderRadius: 22,
    borderCurve: 'continuous',
    padding: 16,
    gap: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 58,
    height: 58,
    borderRadius: 16,
  },
  thumbPlaceholder: {
    width: 58,
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  campusTag: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  landmarkName: {
    fontSize: 16,
    lineHeight: 21,
    fontFamily: roofiTypography.fontFamily.display,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: roofiRadii.pill,
  },
  actionPillText: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  placesBox: {
    padding: 12,
    borderRadius: 14,
    gap: 8,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  placeName: {
    fontSize: 13,
    flex: 1,
    fontFamily: roofiTypography.fontFamily.body,
  },
  placeEmpty: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.body,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyCard: {
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
  },
  pressed: { opacity: 0.82 },
});
