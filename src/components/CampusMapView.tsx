import { Image } from 'expo-image';
import { ChevronDown, ChevronUp, MapPin, Navigation, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import type { CampusLandmark } from '@/api/types';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  BottomTabInset,
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useLandmarkPlaces } from '@/hooks/use-campus-map';
import { landmarkImageUrl } from '@/lib/format';
import { useTheme } from '@/theme/useTheme';

function parseCoords(item: CampusLandmark) {
  const latitude = parseFloat(item.latitude.trim());
  const longitude = parseFloat(item.longitude.trim());
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

export function CampusMapView({
  landmarks,
  onOpenDirections,
}: {
  landmarks: CampusLandmark[];
  onOpenDirections: (item: CampusLandmark) => void;
}) {
  const theme = useTheme();
  const mapRef = useRef<MapView | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showPlaces, setShowPlaces] = useState(false);

  const validPoints = useMemo(
    () =>
      landmarks
        .map((item) => ({ item, coord: parseCoords(item) }))
        .filter(
          (entry): entry is { item: CampusLandmark; coord: { latitude: number; longitude: number } } =>
            entry.coord !== null,
        ),
    [landmarks],
  );

  const selected = useMemo(
    () => validPoints.find((p) => p.item.id === selectedId) ?? validPoints[0] ?? null,
    [validPoints, selectedId],
  );

  const placesQuery = useLandmarkPlaces(
    showPlaces && selected ? selected.item.id : null,
  );

  useEffect(() => {
    if (validPoints.length === 0) return;
    const coords = validPoints.map((p) => p.coord);
    const timer = setTimeout(() => {
      mapRef.current?.fitToCoordinates(coords, {
        edgePadding: { top: 60, right: 40, bottom: 220, left: 40 },
        animated: true,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [validPoints]);

  const initialRegion = validPoints[0]?.coord
    ? {
        ...validPoints[0].coord,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      }
    : {
        latitude: 6.691185,
        longitude: -1.610891,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      };

  const selectedImg = selected ? landmarkImageUrl(selected.item.img) : null;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation
        showsMyLocationButton>
        {validPoints.map(({ item, coord }) => {
          const isSelected = selected?.item.id === item.id;
          return (
            <Marker
              key={item.id}
              coordinate={coord}
              title={item.name}
              description={item.campus}
              pinColor={
                isSelected
                  ? brandPalette.ultramarineBlue
                  : brandPalette.chineseBlack
              }
              onPress={() => {
                setSelectedId(item.id);
                setShowPlaces(false);
              }}
            />
          );
        })}
      </MapView>

      {selected ? (
        <View
          style={[
            styles.floatingWrap,
            { bottom: BottomTabInset + roofiSpacing[3] },
          ]}>
          <SurfaceCard style={styles.floatingCard}>
            <View style={styles.cardTop}>
              {selectedImg ? (
                <Image
                  source={{ uri: selectedImg }}
                  style={[styles.thumb, { backgroundColor: theme.surfaceSubtle }]}
                  contentFit="cover"
                />
              ) : (
                <View
                  style={[
                    styles.thumbPlaceholder,
                    { backgroundColor: theme.personal.surface },
                  ]}>
                  <MapPin size={20} color={theme.primary} strokeWidth={1.8} />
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
                  {selected.item.campus.toUpperCase()}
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
                  {selected.item.name}
                </Text>
              </View>

              {selectedId !== null ? (
                <Pressable
                  onPress={() => {
                    setSelectedId(null);
                    setShowPlaces(false);
                  }}
                  hitSlop={8}
                  style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}>
                  <X size={16} color={theme.secondary} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => setShowPlaces((prev) => !prev)}
                style={({ pressed }) => [
                  styles.actionPill,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    borderColor: theme.border,
                  },
                  pressed && styles.pressed,
                ]}>
                {showPlaces ? (
                  <ChevronUp size={15} color={theme.foreground} strokeWidth={1.8} />
                ) : (
                  <ChevronDown size={15} color={theme.foreground} strokeWidth={1.8} />
                )}
                <Text
                  style={[
                    styles.actionText,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Places Inside
                </Text>
              </Pressable>

              <Pressable
                onPress={() => onOpenDirections(selected.item)}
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
                    styles.actionText,
                    {
                      color: '#FFFFFF',
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Directions
                </Text>
              </Pressable>
            </View>

            {showPlaces ? (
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
                ) : (placesQuery.data?.length ?? 0) === 0 ? (
                  <Text
                    style={[
                      styles.placeEmpty,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    No sub-places listed.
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
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  floatingWrap: {
    position: 'absolute',
    left: roofiSpacing[4],
    right: roofiSpacing[4],
  },
  floatingCard: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: roofiRadii.lg,
  },
  thumbPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: roofiRadii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1, gap: 2 },
  campusTag: { fontSize: 10, letterSpacing: 0.6 },
  landmarkName: { fontSize: 16, lineHeight: 20 },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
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
  actionText: { fontSize: 13 },
  placesBox: {
    padding: roofiSpacing[3],
    borderRadius: roofiRadii.lg,
    borderWidth: 1,
    gap: 6,
    maxHeight: 120,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  placeName: { fontSize: 13 },
  placeEmpty: { fontSize: 12 },
  pressed: { opacity: 0.78 },
});
