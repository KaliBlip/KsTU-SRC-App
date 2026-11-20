import { Image } from 'expo-image';
import {
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { CampusType } from '@/api/campus-map';
import type { CampusLandmark } from '@/api/types';
import { CampusMapView } from '@/components/CampusMapView';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useCampusLandmarks, useLandmarkPlaces } from '@/hooks/use-campus-map';
import { landmarkImageUrl } from '@/lib/format';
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
  const nativeUrl = Platform.select({
    ios: `maps:0,0?q=${label}@${lat},${lng}`,
    android: `geo:0,0?q=${lat},${lng}(${label})`,
  });
  const webUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  if (nativeUrl) {
    Linking.canOpenURL(nativeUrl)
      .then((supported) => Linking.openURL(supported ? nativeUrl : webUrl))
      .catch(() => Linking.openURL(webUrl));
  } else {
    void Linking.openURL(webUrl);
  }
}

function LandmarkCard({
  item,
  expanded,
  onToggle,
  onShowOnMap,
}: {
  item: CampusLandmark;
  expanded: boolean;
  onToggle: () => void;
  onShowOnMap: () => void;
}) {
  const theme = useTheme();
  const imgUrl = landmarkImageUrl(item.img);
  const placesQuery = useLandmarkPlaces(expanded ? item.id : null);

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.cardTop}>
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
            <MapPin size={22} color={theme.primary} strokeWidth={1.8} />
          </View>
        )}

        <View style={styles.cardInfo}>
          <Text
            style={[
              styles.campusTag,
              {
                color: theme.primary,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            {item.campus.toUpperCase()}
          </Text>
          <Text
            numberOfLines={2}
            style={[
              styles.landmarkName,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            {item.name}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={onToggle}
          style={({ pressed }) => [
            styles.actionPill,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
            pressed && styles.pressed,
          ]}>
          {expanded ? (
            <ChevronUp size={15} color={theme.foreground} strokeWidth={1.8} />
          ) : (
            <ChevronDown size={15} color={theme.foreground} strokeWidth={1.8} />
          )}
          <Text
            style={[
              styles.actionPillText,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            Places Inside
          </Text>
        </Pressable>

        <Pressable
          onPress={onShowOnMap}
          style={({ pressed }) => [
            styles.actionPill,
            {
              backgroundColor: theme.primary,
              borderColor: theme.primary,
            },
            pressed && styles.pressed,
          ]}>
          <Navigation size={14} color="#FFFFFF" strokeWidth={2} />
          <Text
            style={[
              styles.actionPillText,
              {
                color: '#FFFFFF',
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            Directions
          </Text>
        </Pressable>
      </View>

      {expanded ? (
        <View
          style={[
            styles.placesBox,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
          ]}>
          {placesQuery.isLoading ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : placesQuery.isError ? (
            <Text
              style={[
                styles.placeEmpty,
                {
                  color: theme.error,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              Could not load places.
            </Text>
          ) : (placesQuery.data?.length ?? 0) === 0 ? (
            <Text
              style={[
                styles.placeEmpty,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              No sub-places listed for this landmark.
            </Text>
          ) : (
            placesQuery.data?.map((place) => (
              <View key={place.id} style={styles.placeRow}>
                <View
                  style={[styles.dot, { backgroundColor: theme.primary }]}
                />
                <Text
                  style={[
                    styles.placeName,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  {place.name}
                </Text>
              </View>
            ))
          )}
        </View>
      ) : null}
    </SurfaceCard>
  );
}

export default function CampusMapScreen() {
  const theme = useTheme();
  const [campus, setCampus] = useState<CampusType>('main');
  const [viewMode, setViewMode] = useState<'map' | 'grid'>('map');
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const landmarksQuery = useCampusLandmarks(campus);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = landmarksQuery.data ?? [];
    if (!q) return list;
    return list.filter((l) => l.name.toLowerCase().includes(q));
  }, [landmarksQuery.data, search]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      <TopHeader
        title="Campus Map"
        subtitle="Main & Adako Landmarks"
        rightSlot={
          <View
            style={[
              styles.viewToggle,
              {
                backgroundColor: theme.surfaceSubtle,
                borderColor: theme.border,
              },
            ]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Map view"
              onPress={() => setViewMode('map')}
              style={[
                styles.viewToggleBtn,
                viewMode === 'map' && { backgroundColor: theme.primary },
              ]}>
              <MapIcon
                size={16}
                color={viewMode === 'map' ? '#FFFFFF' : theme.secondary}
                strokeWidth={1.9}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Grid view"
              onPress={() => setViewMode('grid')}
              style={[
                styles.viewToggleBtn,
                viewMode === 'grid' && { backgroundColor: theme.primary },
              ]}>
              <LayoutGrid
                size={16}
                color={viewMode === 'grid' ? '#FFFFFF' : theme.secondary}
                strokeWidth={1.9}
              />
            </Pressable>
          </View>
        }
      />

      {/* Campus switcher & search */}
      <View style={styles.controls}>
        <View
          style={[
            styles.segmentWrap,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
          ]}>
          {(['main', 'adako'] as const).map((key) => {
            const active = campus === key;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  setCampus(key);
                  setExpandedId(null);
                  setSelectedLandmarkId(null);
                }}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: theme.primary },
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: active ? '#FFFFFF' : theme.secondary,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  {key === 'main' ? 'Main Campus' : 'Adako Campus'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[
            styles.searchPill,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
          ]}>
          <Search size={17} color={theme.secondary} strokeWidth={1.8} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search buildings, halls, offices..."
            placeholderTextColor={theme.mutedText}
            style={[
              styles.searchInput,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {viewMode === 'map' ? (
        landmarksQuery.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : (
          <CampusMapView
            landmarks={filtered}
            selectedId={selectedLandmarkId}
            onSelectLandmark={setSelectedLandmarkId}
            onOpenDirections={openDirections}
          />
        )
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <LandmarkCard
              item={item}
              expanded={expandedId === item.id}
              onToggle={() =>
                setExpandedId((prev) => (prev === item.id ? null : item.id))
              }
              onShowOnMap={() => {
                setSelectedLandmarkId(item.id);
                setViewMode('map');
              }}
            />
          )}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: BottomTabInset + 24 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={landmarksQuery.isRefetching}
              onRefresh={() => void landmarksQuery.refetch()}
              tintColor={theme.primary}
            />
          }
          ListEmptyComponent={
            landmarksQuery.isLoading ? (
              <View style={styles.center}>
                <ActivityIndicator size="large" color={theme.primary} />
              </View>
            ) : (
              <View style={styles.center}>
                <Text
                  style={[
                    styles.emptyText,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  No landmarks match your search.
                </Text>
              </View>
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  viewToggle: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    gap: 2,
  },
  viewToggleBtn: {
    width: 34,
    height: 32,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    paddingHorizontal: roofiSpacing[5],
    paddingBottom: roofiSpacing[3],
    gap: roofiSpacing[3],
  },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
  },
  segmentText: { fontSize: 13 },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[3],
  },
  card: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: roofiRadii.xl,
  },
  thumbPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  campusTag: {
    fontSize: 11,
    letterSpacing: 0.6,
  },
  landmarkName: {
    fontSize: 17,
    lineHeight: 22,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: roofiSpacing[2],
  },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  actionPillText: { fontSize: 13 },
  placesBox: {
    padding: roofiSpacing[3],
    borderRadius: roofiRadii.xl,
    borderWidth: 1,
    gap: roofiSpacing[2],
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  placeName: { fontSize: 13 },
  placeEmpty: { fontSize: 13 },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyText: { fontSize: 14 },
  pressed: { opacity: 0.78 },
});
