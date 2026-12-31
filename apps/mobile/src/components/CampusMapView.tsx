import { Image } from 'expo-image';
import * as Location from 'expo-location';
import {
  ChevronDown,
  ChevronUp,
  LocateFixed,
  MapPin,
  Navigation,
  User as UserIcon,
  X,
} from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  LinearTransition,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CampusLandmark } from '@/api/types';
import {
  brandPalette,
  roofiMotion,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useLandmarkPlaces } from '@/hooks/use-campus-map';
import { landmarkImageUrl, userImageUrl } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

type LatLng = { latitude: number; longitude: number };

function parseCoords(item: CampusLandmark): LatLng | null {
  const latitude =
    typeof item.latitude === 'number'
      ? item.latitude
      : parseFloat(String(item.latitude).trim());
  const longitude =
    typeof item.longitude === 'number'
      ? item.longitude
      : parseFloat(String(item.longitude).trim());
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinLon * sinLon;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Smooth sharp polyline corners via Chaikin corner-cutting while pinning endpoints. */
function smoothRouteCoords(coords: LatLng[], iterations = 2): LatLng[] {
  if (coords.length < 3) return coords;
  let pts = coords;
  for (let iter = 0; iter < iterations; iter++) {
    const next: LatLng[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      next.push(
        {
          latitude: a.latitude * 0.75 + b.latitude * 0.25,
          longitude: a.longitude * 0.75 + b.longitude * 0.25,
        },
        {
          latitude: a.latitude * 0.25 + b.latitude * 0.75,
          longitude: a.longitude * 0.25 + b.longitude * 0.75,
        },
      );
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

export function CampusMapView({
  landmarks,
  selectedId,
  onSelectLandmark,
  onOpenDirections,
}: {
  landmarks: CampusLandmark[];
  selectedId: number | null;
  onSelectLandmark: (id: number | null) => void;
  onOpenDirections: (item: CampusLandmark) => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const isDark = theme.scheme === 'dark';
  const user = useAuthStore((s) => s.user);
  const userPhoto = userImageUrl(user?.user_img);
  const mapRef = useRef<MapView | null>(null);

  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = FLOATING_SHADOW;

  const [showPlaces, setShowPlaces] = useState(false);
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [routeCoords, setRouteCoords] = useState<LatLng[]>([]);
  const [routeSummary, setRouteSummary] = useState<string | null>(null);
  const [isFallbackLine, setIsFallbackLine] = useState(false);

  const validPoints = useMemo(
    () =>
      landmarks
        .map((item) => ({ item, coord: parseCoords(item) }))
        .filter(
          (entry): entry is { item: CampusLandmark; coord: LatLng } =>
            entry.coord !== null,
        ),
    [landmarks],
  );

  const selected = useMemo(
    () =>
      validPoints.find((p) => p.item.id === selectedId) ??
      validPoints[0] ??
      null,
    [validPoints, selectedId],
  );

  const placesQuery = useLandmarkPlaces(
    (showPlaces || detailSheetOpen) && selected ? selected.item.id : null,
  );

  // Track user location for the human avatar pin
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let active = true;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || !active) return;

        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (active) {
          setUserLocation({
            latitude: current.coords.latitude,
            longitude: current.coords.longitude,
          });
        }

        sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 10,
          },
          (loc) => {
            if (active) {
              setUserLocation({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
              });
            }
          },
        );
      } catch {
        // Location unavailable
      }
    })();

    return () => {
      active = false;
      sub?.remove();
    };
  }, []);

  // Fetch walking route when user taps a landmark pin
  useEffect(() => {
    if (!selectedId || !userLocation || !selected) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Clear route presentation when map selection inputs become unavailable.
      setRouteCoords([]);
      setRouteSummary(null);
      setIsFallbackLine(false);
      return;
    }

    const dest = selected.coord;
    let cancelled = false;

    (async () => {
      try {
        const url = `https://router.project-osrm.org/route/v1/foot/${userLocation.longitude},${userLocation.latitude};${dest.longitude},${dest.latitude}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        const json = (await res.json()) as {
          code?: string;
          routes?: {
            distance: number;
            duration: number;
            geometry?: { coordinates: [number, number][] };
          }[];
        };

        const route = json.routes?.[0];
        if (!cancelled && route?.geometry?.coordinates?.length) {
          const rawCoords = route.geometry.coordinates.map(([lng, lat]) => ({
            latitude: lat,
            longitude: lng,
          }));
          const coords = smoothRouteCoords(rawCoords);
          const mins = Math.max(1, Math.round(route.duration / 60));
          setRouteCoords(coords);
          setRouteSummary(`${formatDistance(route.distance)} · ${mins} min walk`);
          setIsFallbackLine(false);
          mapRef.current?.fitToCoordinates([userLocation, ...coords, dest], {
            edgePadding: { top: 150, right: 45, bottom: 250, left: 45 },
            animated: true,
          });
          return;
        }
      } catch {
        // Fallback to direct line
      }

      if (!cancelled) {
        const dist = haversineMeters(userLocation, dest);
        const mins = Math.max(1, Math.round(dist / 80));
        setRouteCoords([userLocation, dest]);
        setRouteSummary(`${formatDistance(dist)} · ~${mins} min`);
        setIsFallbackLine(true);
        mapRef.current?.fitToCoordinates([userLocation, dest], {
          edgePadding: { top: 150, right: 45, bottom: 250, left: 45 },
          animated: true,
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedId, selected, userLocation]);

  // Fit all landmarks when switching campuses (and no active route selected)
  useEffect(() => {
    if (selectedId !== null || validPoints.length === 0) return;
    const coords = validPoints.map((p) => p.coord);
    if (userLocation) coords.push(userLocation);
    const timer = setTimeout(() => {
      mapRef.current?.fitToCoordinates(coords, {
        edgePadding: { top: 145, right: 40, bottom: 240, left: 40 },
        animated: true,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [validPoints, selectedId, userLocation]);

  const handleRecenter = () => {
    if (userLocation) {
      mapRef.current?.animateToRegion(
        {
          ...userLocation,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        },
        350,
      );
      return;
    }
    if (validPoints.length > 0) {
      mapRef.current?.fitToCoordinates(
        validPoints.map((p) => p.coord),
        {
          edgePadding: { top: 145, right: 40, bottom: 240, left: 40 },
          animated: true,
        },
      );
    }
  };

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
        showsUserLocation={false}
        userInterfaceStyle={isDark ? 'dark' : 'light'}>
        {/* Route from user to selected landmark */}
        {routeCoords.length >= 2 ? (
          <>
            {/* Muted connector from exact user position to route entry */}
            {userLocation &&
            haversineMeters(userLocation, routeCoords[0]) > 8 ? (
              <Polyline
                coordinates={[userLocation, routeCoords[0]]}
                strokeColor={isDark ? '#A1A1AA' : '#64748B'}
                strokeWidth={5.5}
                lineCap="round"
                lineJoin="round"
                zIndex={1}
              />
            ) : null}

            {/* Route casing for contrast on light and dark maps */}
            <Polyline
              coordinates={routeCoords}
              strokeColor={
                isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.92)'
              }
              strokeWidth={10}
              lineCap="round"
              lineJoin="round"
              lineDashPattern={isFallbackLine ? [8, 8] : undefined}
              zIndex={2}
            />

            {/* Primary vibrant blue route path */}
            <Polyline
              coordinates={routeCoords}
              strokeColor="#3B82F6"
              strokeWidth={6}
              lineCap="round"
              lineJoin="round"
              lineDashPattern={isFallbackLine ? [8, 8] : undefined}
              zIndex={3}
            />

            {/* Route entry ring node */}
            <Marker
              coordinate={routeCoords[0]}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
              zIndex={4}>
              <View
                style={[
                  styles.routeNodeRing,
                  {
                    backgroundColor: isDark ? '#141416' : '#FFFFFF',
                    borderColor: '#3B82F6',
                  },
                ]}
              />
            </Marker>
          </>
        ) : null}

        {/* User avatar marker */}
        {userLocation ? (
          <Marker
            coordinate={userLocation}
            title={user?.name?.trim() || 'You'}
            description="Your current location"
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={10}>
            <View
              style={[
                styles.userPinOuter,
                {
                  backgroundColor: brandPalette.golden,
                  borderColor: '#FFFFFF',
                },
              ]}>
              {userPhoto ? (
                <Image
                  source={{ uri: userPhoto }}
                  style={styles.userPinPhoto}
                  contentFit="cover"
                />
              ) : (
                <View
                  style={[
                    styles.userPinInner,
                    { backgroundColor: brandPalette.ultramarineBlue },
                  ]}>
                  <UserIcon size={18} color="#FFFFFF" strokeWidth={2.2} />
                </View>
              )}
            </View>
          </Marker>
        ) : null}

        {/* Campus landmark pins */}
        {validPoints.map(({ item, coord }) => {
          const isSelected = selected?.item.id === item.id;
          return (
            <Marker
              key={`${item.id}-${isSelected ? 'selected' : 'point'}`}
              coordinate={coord}
              title={item.name}
              description={item.campus}
              anchor={isSelected ? { x: 0.5, y: 1 } : { x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
              zIndex={isSelected ? 8 : 5}
              onPress={() => {
                onSelectLandmark(item.id);
                setShowPlaces(false);
              }}>
              {isSelected ? (
                <View style={styles.pinWrap}>
                  <View style={styles.pinHead}>
                    <View style={styles.pinInnerDot} />
                  </View>
                  <View style={styles.pinStem} />
                  <View style={styles.pinAnchorDot} />
                </View>
              ) : (
                <View
                  style={[
                    styles.landmarkNodeRing,
                    {
                      backgroundColor: isDark ? '#141416' : '#FFFFFF',
                      borderColor: '#3B82F6',
                    },
                  ]}
                />
              )}
            </Marker>
          );
        })}
      </MapView>

      {/* Floating Bottom Area: Recenter Button + Landmark Card */}
      <View
        pointerEvents="box-none"
        style={[
          styles.floatingWrap,
          { bottom: Math.max(insets.bottom, 16) + 8 },
        ]}>
        <Animated.View
          layout={
            reduceMotion
              ? undefined
              : LinearTransition.duration(220).easing(roofiMotion.easeOut)
          }
          style={styles.recenterRow}
          pointerEvents="box-none">
          <Pressable
            onPress={handleRecenter}
            accessibilityRole="button"
            accessibilityLabel="Recenter map"
            style={({ pressed }) => [
              styles.recenterBtn,
              { backgroundColor: cardBg },
              cardBorder,
              pressed && styles.pressed,
            ]}>
            <LocateFixed size={19} color={theme.foreground} strokeWidth={2} />
          </Pressable>
        </Animated.View>

        {selected ? (
          <Animated.View
            entering={
              reduceMotion
                ? FadeIn.duration(160)
                : FadeInDown.duration(220).easing(roofiMotion.easeOut)
            }
            exiting={
              reduceMotion ? FadeOut.duration(140) : FadeOutDown.duration(160)
            }
            style={[
              styles.floatingCard,
              { backgroundColor: cardBg },
              cardBorder,
            ]}>
            <View style={styles.cardTop}>
              <Pressable
                onPress={() => setDetailSheetOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={`View full details for ${selected.item.name}`}
                style={({ pressed }) => [
                  styles.cardTopPressable,
                  pressed && styles.pressed,
                ]}>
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
                    <MapPin
                      size={20}
                      color={theme.personal.ink}
                      strokeWidth={1.9}
                    />
                  </View>
                )}

                <View style={styles.cardInfo}>
                  <View style={styles.tagRow}>
                    <Text style={[styles.campusTag, { color: theme.mutedText }]}>
                      {selected.item.campus === 'adako'
                        ? 'Adako Jachie'
                        : 'Main Campus'}
                    </Text>
                    {routeSummary ? (
                      <View
                        style={[
                          styles.routeBadge,
                          { backgroundColor: theme.personal.surface },
                        ]}>
                        <Text
                          style={[
                            styles.routeBadgeText,
                            { color: theme.personal.ink },
                          ]}>
                          {routeSummary}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    numberOfLines={2}
                    style={[styles.landmarkName, { color: theme.foreground }]}>
                    {selected.item.name}
                  </Text>
                </View>
              </Pressable>

              {selectedId !== null ? (
                <Pressable
                  onPress={() => {
                    onSelectLandmark(null);
                    setShowPlaces(false);
                  }}
                  hitSlop={8}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}>
                  <X size={15} color={theme.secondary} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => setShowPlaces((prev) => !prev)}
                style={({ pressed }) => [
                  styles.actionPill,
                  { backgroundColor: theme.surfaceSubtle },
                  pressed && styles.pressed,
                ]}>
                {showPlaces ? (
                  <ChevronUp size={15} color={theme.foreground} strokeWidth={2} />
                ) : (
                  <ChevronDown
                    size={15}
                    color={theme.foreground}
                    strokeWidth={2}
                  />
                )}
                <Text style={[styles.actionText, { color: theme.foreground }]}>
                  Places inside
                </Text>
              </Pressable>

              <Pressable
                onPress={() => onOpenDirections(selected.item)}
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
                    styles.actionText,
                    { color: isDark ? '#111111' : '#FFFFFF' },
                  ]}>
                  {Platform.OS === 'ios' ? 'Apple Maps' : 'Google Maps'}
                </Text>
              </Pressable>
            </View>

            {showPlaces ? (
              <View
                style={[
                  styles.placesBox,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                {placesQuery.isLoading ? (
                  <View style={styles.placesLoader}>
                    <ActivityIndicator size="small" color={theme.primary} />
                  </View>
                ) : (placesQuery.data?.length ?? 0) === 0 ? (
                  <Text style={[styles.placeEmpty, { color: theme.secondary }]}>
                    No sub-places listed.
                  </Text>
                ) : (
                  <ScrollView
                    nestedScrollEnabled
                    showsVerticalScrollIndicator
                    style={styles.placesScroll}
                    contentContainerStyle={styles.placesScrollContent}>
                    {placesQuery.data?.map((place) => (
                      <View key={place.id} style={styles.placeRow}>
                        <View
                          style={[styles.dot, { backgroundColor: theme.primary }]}
                        />
                        <Text
                          style={[
                            styles.placeName,
                            { color: theme.foreground },
                          ]}>
                          {place.name}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>
            ) : null}
          </Animated.View>
        ) : null}
      </View>

      {/* Full Landmark Detail Sheet Modal */}
      <Modal
        visible={detailSheetOpen && Boolean(selected)}
        animationType="slide"
        presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined}
        transparent={Platform.OS !== 'ios'}
        onRequestClose={() => setDetailSheetOpen(false)}>
        {selected ? (
          <View
            style={[
              styles.sheetBackdrop,
              Platform.OS === 'ios' && { backgroundColor: theme.background },
            ]}>
            {Platform.OS !== 'ios' ? (
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setDetailSheetOpen(false)}
                accessibilityLabel="Dismiss place details"
              />
            ) : null}

            <View
              style={[
                styles.sheetContainer,
                {
                  backgroundColor: theme.background,
                },
                Platform.OS !== 'ios' && styles.sheetContainerAndroid,
              ]}>
              {/* Grabber + Close Bar */}
              <View style={styles.sheetTopBar}>
                <View
                  style={[styles.sheetGrabber, { backgroundColor: theme.border }]}
                />
                <Pressable
                  onPress={() => setDetailSheetOpen(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Close place details"
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.sheetCloseBtn,
                    { backgroundColor: theme.surfaceSubtle },
                    pressed && styles.pressed,
                  ]}>
                  <X size={18} color={theme.foreground} strokeWidth={2} />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                  styles.sheetScrollContent,
                  { paddingBottom: Math.max(insets.bottom, 20) + 16 },
                ]}>
                {/* Full-bleed Hero Image */}
                <View
                  style={[
                    styles.sheetHeroWrap,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}>
                  {selectedImg ? (
                    <Image
                      source={{ uri: selectedImg }}
                      style={styles.sheetHeroImage}
                      contentFit="cover"
                      transition={200}
                    />
                  ) : (
                    <View
                      style={[
                        styles.sheetHeroFallback,
                        { backgroundColor: theme.personal.surface },
                      ]}>
                      <MapPin
                        size={42}
                        color={theme.personal.ink}
                        strokeWidth={1.7}
                      />
                    </View>
                  )}
                </View>

                {/* Title & Campus / Route Metadata */}
                <View style={styles.sheetMetaBlock}>
                  <View style={styles.sheetPillRow}>
                    <View
                      style={[
                        styles.sheetCampusPill,
                        { backgroundColor: theme.surfaceSubtle },
                      ]}>
                      <MapPin
                        size={12}
                        color={theme.secondary}
                        strokeWidth={2}
                      />
                      <Text
                        style={[
                          styles.sheetCampusPillText,
                          { color: theme.secondary },
                        ]}>
                        {selected.item.campus === 'adako'
                          ? 'Adako Jachie Campus'
                          : 'Main Campus'}
                      </Text>
                    </View>
                    {routeSummary ? (
                      <View
                        style={[
                          styles.routeBadge,
                          { backgroundColor: theme.personal.surface },
                        ]}>
                        <Text
                          style={[
                            styles.routeBadgeText,
                            { color: theme.personal.ink },
                          ]}>
                          {routeSummary}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text
                    style={[
                      styles.sheetTitle,
                      { color: theme.foreground },
                    ]}>
                    {selected.item.name}
                  </Text>

                  <Text
                    style={[
                      styles.sheetCoords,
                      { color: theme.mutedText },
                    ]}>
                    {selected.coord.latitude.toFixed(5)},{' '}
                    {selected.coord.longitude.toFixed(5)}
                  </Text>
                </View>

                {/* Places Inside */}
                <View style={styles.sheetSection}>
                  <Text
                    style={[
                      styles.sheetSectionLabel,
                      { color: theme.mutedText },
                    ]}>
                    PLACES INSIDE
                  </Text>
                  <View
                    style={[
                      styles.sheetGroupedCard,
                      { backgroundColor: cardBg },
                    ]}>
                    {placesQuery.isLoading ? (
                      <View style={styles.placesLoader}>
                        <ActivityIndicator size="small" color={theme.primary} />
                      </View>
                    ) : (placesQuery.data?.length ?? 0) === 0 ? (
                      <Text
                        style={[
                          styles.sheetEmptyPlaces,
                          { color: theme.secondary },
                        ]}>
                        No sub-places or offices listed for this landmark yet.
                      </Text>
                    ) : (
                      placesQuery.data?.map((place, idx) => (
                        <View
                          key={place.id}
                          style={[
                            styles.sheetPlaceRow,
                            idx > 0 && {
                              borderTopWidth: StyleSheet.hairlineWidth,
                              borderTopColor: theme.divider,
                            },
                          ]}>
                          <View
                            style={[
                              styles.dot,
                              { backgroundColor: brandPalette.ultramarineBlue },
                            ]}
                          />
                          <Text
                            style={[
                              styles.sheetPlaceName,
                              { color: theme.foreground },
                            ]}>
                            {place.name}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                </View>

                {/* Primary Directions Action */}
                <Pressable
                  onPress={() => {
                    setDetailSheetOpen(false);
                    onOpenDirections(selected.item);
                  }}
                  style={({ pressed }) => [
                    styles.sheetPrimaryBtn,
                    { backgroundColor: isDark ? '#FFFFFF' : '#141416' },
                    pressed && styles.pressed,
                  ]}>
                  <Navigation
                    size={16}
                    color={isDark ? '#111111' : '#FFFFFF'}
                    strokeWidth={2}
                  />
                  <Text
                    style={[
                      styles.sheetPrimaryBtnText,
                      { color: isDark ? '#111111' : '#FFFFFF' },
                    ]}>
                    {Platform.OS === 'ios'
                      ? 'Get Directions in Apple Maps'
                      : 'Get Directions in Google Maps'}
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const FLOATING_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  android: { elevation: 5 },
  default: {},
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  userPinOuter: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#171717',
    shadowOpacity: 0.28,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  userPinPhoto: {
    width: 31,
    height: 31,
    borderRadius: 15.5,
  },
  userPinInner: {
    width: 31,
    height: 31,
    borderRadius: 15.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeNodeRing: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3.5,
    shadowColor: '#0F172A',
    shadowOpacity: 0.28,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  landmarkNodeRing: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    borderWidth: 3.5,
    shadowColor: '#0F172A',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  pinWrap: {
    alignItems: 'center',
  },
  pinHead: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    shadowColor: '#0F172A',
    shadowOpacity: 0.28,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  pinInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: '#141416',
  },
  pinStem: {
    width: 4,
    height: 9,
    marginTop: -1,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.2,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  pinAnchorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: -2,
    backgroundColor: '#3B82F6',
  },
  floatingWrap: {
    position: 'absolute',
    left: roofiSpacing[4],
    right: roofiSpacing[4],
    gap: 10,
  },
  recenterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  recenterBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingCard: {
    borderRadius: 24,
    padding: 16,
    gap: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: 14,
  },
  thumbPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1, gap: 2 },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  campusTag: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  routeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: roofiRadii.pill,
  },
  routeBadgeText: {
    fontSize: 11,
    lineHeight: 15,
    fontFamily: roofiTypography.fontFamily.mono,
  },
  landmarkName: {
    fontSize: 16,
    lineHeight: 21,
    fontFamily: roofiTypography.fontFamily.display,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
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
    minHeight: 44,
    borderRadius: roofiRadii.pill,
  },
  actionText: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  placesBox: {
    borderRadius: 14,
    maxHeight: 160,
    overflow: 'hidden',
  },
  placesLoader: {
    padding: 12,
    alignItems: 'center',
  },
  placesScroll: {
    maxHeight: 158,
  },
  placesScrollContent: {
    padding: 12,
    gap: 8,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  placeName: {
    fontSize: 13,
    flex: 1,
    fontFamily: roofiTypography.fontFamily.body,
  },
  placeEmpty: {
    fontSize: 12,
    padding: 12,
    fontFamily: roofiTypography.fontFamily.body,
  },
  cardTopPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: { opacity: 0.8 },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  sheetContainerAndroid: {
    flex: 0,
    maxHeight: '88%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  sheetTopBar: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 20,
    minHeight: 48,
  },
  sheetGrabber: {
    width: 36,
    height: 5,
    borderRadius: 3,
  },
  sheetCloseBtn: {
    position: 'absolute',
    right: 16,
    top: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScrollContent: {
    paddingHorizontal: 20,
    gap: 20,
  },
  sheetHeroWrap: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: 22,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  sheetHeroImage: {
    width: '100%',
    height: '100%',
  },
  sheetHeroFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetMetaBlock: {
    gap: 8,
  },
  sheetPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  sheetCampusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: roofiRadii.pill,
  },
  sheetCampusPillText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.ui,
  },
  sheetTitle: {
    fontSize: 26,
    lineHeight: 31,
    letterSpacing: -0.5,
    fontFamily: roofiTypography.fontFamily.display,
  },
  sheetCoords: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.mono,
  },
  sheetSection: {
    gap: 8,
  },
  sheetSectionLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.9,
    paddingHorizontal: 4,
    fontFamily: roofiTypography.fontFamily.mono,
  },
  sheetGroupedCard: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  sheetPlaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  sheetPlaceName: {
    fontSize: 14.5,
    lineHeight: 20,
    flex: 1,
    fontFamily: roofiTypography.fontFamily.body,
  },
  sheetEmptyPlaces: {
    fontSize: 13.5,
    lineHeight: 19,
    padding: 16,
    fontFamily: roofiTypography.fontFamily.body,
  },
  sheetPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    borderRadius: roofiRadii.pill,
    marginTop: 4,
  },
  sheetPrimaryBtnText: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
});
