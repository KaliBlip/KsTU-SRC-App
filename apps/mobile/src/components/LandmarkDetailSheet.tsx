import { Image } from 'expo-image';
import { Map, MapPin, Navigation, X } from '@/components/ui/icons';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CampusLandmark } from '@/api/types';
import {
  brandPalette,
  roofiRadii,
  roofiTypography,
} from '@/constants/theme';
import { useLandmarkPlaces } from '@/hooks/use-campus-map';
import { landmarkImageUrl } from '@/lib/format';
import { hapticSelection } from '@/lib/haptics';
import { useTheme } from '@/theme/useTheme';

interface LandmarkDetailSheetProps {
  landmark: CampusLandmark | null;
  visible: boolean;
  onClose: () => void;
  onOpenDirections: (item: CampusLandmark) => void;
  onShowOnMap?: (item: CampusLandmark) => void;
  routeSummary?: string | null;
}

function parseDisplayCoords(item: CampusLandmark): { lat: number; lng: number } | null {
  const lat =
    typeof item.latitude === 'number'
      ? item.latitude
      : parseFloat(String(item.latitude).trim());
  const lng =
    typeof item.longitude === 'number'
      ? item.longitude
      : parseFloat(String(item.longitude).trim());
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function LandmarkDetailSheet({
  landmark,
  visible,
  onClose,
  onOpenDirections,
  onShowOnMap,
  routeSummary,
}: LandmarkDetailSheetProps) {
  const theme = useTheme();
  const isDark = theme.isDark;
  const insets = useSafeAreaInsets();
  const cardBg = theme.surface;

  const placesQuery = useLandmarkPlaces(visible && landmark ? landmark.id : null);
  const imgUrl = landmark ? landmarkImageUrl(landmark.img) : null;
  const coords = landmark ? parseDisplayCoords(landmark) : null;

  return (
    <Modal
      visible={visible && Boolean(landmark)}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : undefined}
      transparent={Platform.OS !== 'ios'}
      onRequestClose={onClose}>
      {landmark ? (
        <View
          style={[
            styles.sheetBackdrop,
            Platform.OS === 'ios' && { backgroundColor: theme.background },
          ]}>
          {Platform.OS !== 'ios' ? (
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={onClose}
              accessibilityLabel="Dismiss place details"
            />
          ) : null}

          <View
            style={[
              styles.sheetContainer,
              { backgroundColor: theme.background },
              Platform.OS !== 'ios' && styles.sheetContainerAndroid,
            ]}>
            {/* Grabber + Close Bar */}
            <View style={styles.sheetTopBar}>
              <View
                style={[styles.sheetGrabber, { backgroundColor: theme.border }]}
              />
              <Pressable
                onPress={onClose}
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
              {/* Full-width Hero Image */}
              <View
                style={[
                  styles.sheetHeroWrap,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                {imgUrl ? (
                  <Image
                    source={{ uri: imgUrl }}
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
                      {landmark.campus === 'adako'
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
                  accessibilityRole="header"
                  style={[styles.sheetTitle, { color: theme.foreground }]}>
                  {landmark.name}
                </Text>

                {coords ? (
                  <Text
                    style={[styles.sheetCoords, { color: theme.mutedText }]}>
                    {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                  </Text>
                ) : null}
              </View>

              {/* Places Inside */}
              <View style={styles.sheetSection}>
                <Text
                  style={[
                    styles.sheetSectionLabel,
                    { color: theme.mutedText },
                  ]}>
                  Places inside
                </Text>
                <View
                  style={[
                    styles.sheetGroupedCard,
                    {
                      backgroundColor: cardBg,
                      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
                      borderColor: theme.border,
                    },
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

              {/* Actions */}
              <View style={styles.sheetActionsStack}>
                {onShowOnMap ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View on Campus Map"
                    onPress={() => {
                      hapticSelection();
                      onClose();
                      onShowOnMap(landmark);
                    }}
                    style={({ pressed }) => [
                      styles.sheetSecondaryBtn,
                      { backgroundColor: theme.surfaceSubtle },
                      pressed && styles.pressed,
                    ]}>
                    <Map size={16} color={theme.foreground} strokeWidth={2} />
                    <Text
                      style={[
                        styles.sheetSecondaryBtnText,
                        { color: theme.foreground },
                      ]}>
                      View on Campus Map
                    </Text>
                  </Pressable>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    Platform.OS === 'ios'
                      ? 'Get Directions in Apple Maps'
                      : 'Get Directions in Google Maps'
                  }
                  onPress={() => {
                    hapticSelection();
                    onClose();
                    onOpenDirections(landmark);
                  }}
                  style={({ pressed }) => [
                    styles.sheetPrimaryBtn,
                    { backgroundColor: theme.primary },
                    pressed && styles.pressed,
                  ]}>
                  <Navigation
                    size={16}
                    color={theme.onPrimary}
                    strokeWidth={2}
                  />
                  <Text
                    style={[
                      styles.sheetPrimaryBtnText,
                      { color: theme.onPrimary },
                    ]}>
                    {Platform.OS === 'ios'
                      ? 'Get Directions in Apple Maps'
                      : 'Get Directions in Google Maps'}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    borderCurve: 'continuous',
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
  routeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: roofiRadii.pill,
  },
  routeBadgeText: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.mono,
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
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 4,
    fontFamily: roofiTypography.fontFamily.ui,
  },
  sheetGroupedCard: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  placesLoader: {
    padding: 16,
    alignItems: 'center',
  },
  sheetPlaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  dot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  sheetPlaceName: {
    fontSize: 15,
    lineHeight: 20,
    flex: 1,
    fontFamily: roofiTypography.fontFamily.body,
  },
  sheetEmptyPlaces: {
    fontSize: 14,
    lineHeight: 20,
    padding: 16,
    fontFamily: roofiTypography.fontFamily.body,
  },
  sheetActionsStack: {
    gap: 10,
    marginTop: 4,
  },
  sheetSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    borderRadius: roofiRadii.pill,
  },
  sheetSecondaryBtnText: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
  sheetPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    borderRadius: roofiRadii.pill,
  },
  sheetPrimaryBtnText: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
  pressed: { opacity: 0.8 },
});
