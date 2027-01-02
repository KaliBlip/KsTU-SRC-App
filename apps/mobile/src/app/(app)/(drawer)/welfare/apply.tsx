/* eslint react-hooks/immutability: off -- Reanimated SharedValue writes in event handlers and effects are intentional animation state. */
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ChevronsRight,
  GraduationCap,
  HeartHandshake,
} from '@/components/ui/icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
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

import type { ApplicationType } from '@/api/types';
import { ClaimApplyModal } from '@/components/ClaimApplyModal';
import { ScholarshipApplyModal } from '@/components/ScholarshipApplyModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import {
  BottomTabInset,
  roofiMotion,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useClaimTypes, useScholarshipTypes } from '@/hooks/use-services';
import { useTheme } from '@/theme/useTheme';

type ApplySegment = 'scholarship' | 'claim';

export default function WelfareApplyScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const reduceMotion = useReducedMotion();
  const segmentLayoutsRef = useRef<
    Record<string, { x: number; width: number; height: number }>
  >({});
  const segmentInitRef = useRef(false);
  const segX = useSharedValue(4);
  const segWidth = useSharedValue(0);
  const segHeight = useSharedValue(38);
  const segOpacity = useSharedValue(0);
  const segPillStyle = useAnimatedStyle(() => ({
    opacity: segOpacity.value,
    width: segWidth.value,
    height: segHeight.value,
    transform: [{ translateX: segX.value }],
  }));
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = CARD_SHADOW;

  const segment: ApplySegment = params.tab === 'claim' ? 'claim' : 'scholarship';

  useEffect(() => {
    const frame = segmentLayoutsRef.current[segment];
    if (!frame) return;
    if (!segmentInitRef.current || reduceMotion) {
      segX.value = frame.x;
      segWidth.value = frame.width;
      segHeight.value = frame.height;
      segmentInitRef.current = true;
    } else {
      segX.value = withTiming(frame.x, {
        duration: 180,
        easing: roofiMotion.easeInOut,
      });
      segWidth.value = frame.width;
      segHeight.value = frame.height;
    }
    segOpacity.value = 1;
  }, [reduceMotion, segHeight, segOpacity, segWidth, segX, segment]);
  const [selectedScholarship, setSelectedScholarship] =
    useState<ApplicationType | null>(null);
  const [selectedClaim, setSelectedClaim] = useState<ApplicationType | null>(
    null,
  );

  const scholarshipQuery = useScholarshipTypes();
  const claimQuery = useClaimTypes();

  const activeQuery = segment === 'scholarship' ? scholarshipQuery : claimQuery;
  const { refreshing, onRefresh } = useManualRefresh(() =>
    activeQuery.refetch(),
  );

  const isScholarship = segment === 'scholarship';
  const tone = isScholarship ? theme.personal : theme.sage;

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <FlatList
        data={activeQuery.data ?? []}
        keyExtractor={(item) => `${segment}-${item.id}`}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: Math.max(insets.top, 16) + 12,
            paddingBottom: BottomTabInset + insets.bottom + 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.foreground }]}>
                Start an Application
              </Text>
            </View>

            <View
              style={[
                styles.segmented,
                { backgroundColor: cardBg, position: 'relative' },
                cardBorder,
              ]}>
              <Animated.View
                pointerEvents="none"
                style={[
                  {
                    position: 'absolute',
                    left: 0,
                    top: 4,
                    borderRadius: roofiRadii.pill,
                    backgroundColor: isDark ? '#FFFFFF' : '#141416',
                  },
                  segPillStyle,
                ]}
              />
              {(
                [
                  { key: 'scholarship', label: 'Scholarships' },
                  { key: 'claim', label: 'Insurance Claims' },
                ] as const
              ).map((opt) => {
                const active = segment === opt.key;
                const handleSegLayout = (e: LayoutChangeEvent) => {
                  const { x, width, height } = e.nativeEvent.layout;
                  segmentLayoutsRef.current[opt.key] = { x, width, height };
                  if (active) {
                    if (!segmentInitRef.current || reduceMotion) {
                      segX.value = x;
                      segWidth.value = width;
                      segHeight.value = height;
                      segmentInitRef.current = true;
                    } else {
                      segX.value = withTiming(x, {
                        duration: 180,
                        easing: roofiMotion.easeInOut,
                      });
                      segWidth.value = width;
                      segHeight.value = height;
                    }
                    segOpacity.value = 1;
                  }
                };
                return (
                  <Pressable
                    key={opt.key}
                    onLayout={handleSegLayout}
                    onPress={() => {
                      router.setParams({ tab: opt.key });
                      const frame = segmentLayoutsRef.current[opt.key];
                      if (frame) {
                        if (reduceMotion) {
                          segX.value = frame.x;
                        } else {
                          segX.value = withTiming(frame.x, {
                            duration: 180,
                            easing: roofiMotion.easeInOut,
                          });
                        }
                        segWidth.value = frame.width;
                        segHeight.value = frame.height;
                        segOpacity.value = 1;
                      }
                    }}
                    style={styles.segmentBtn}>
                    <Text
                      style={[
                        styles.segmentLabel,
                        {
                          color: active
                            ? isDark
                              ? '#111111'
                              : '#FFFFFF'
                            : theme.secondary,
                        },
                      ]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, { backgroundColor: cardBg }, cardBorder]}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: tone.surface }]}>
                {isScholarship ? (
                  <GraduationCap size={20} color={tone.ink} strokeWidth={1.9} />
                ) : (
                  <HeartHandshake size={20} color={tone.ink} strokeWidth={1.9} />
                )}
              </View>
              <View style={styles.cardInfo}>
                <Text style={[styles.cardTitle, { color: theme.foreground }]}>
                  {item.name}
                </Text>
                {item.description ? (
                  <Text style={[styles.cardDesc, { color: theme.secondary }]}>
                    {item.description}
                  </Text>
                ) : null}
              </View>
            </View>

            <Pressable
              onPress={() =>
                isScholarship
                  ? setSelectedScholarship(item)
                  : setSelectedClaim(item)
              }
              style={({ pressed }) => [
                styles.applyBtn,
                {
                  backgroundColor: isScholarship
                    ? '#1E45FB'
                    : isDark
                      ? '#FFFFFF'
                      : '#141416',
                },
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.applyText,
                  {
                    color:
                      !isScholarship && isDark ? '#111111' : '#FFFFFF',
                  },
                ]}>
                {isScholarship ? 'Apply Now' : 'File Claim'}
              </Text>
              <ChevronsRight
                size={18}
                color={!isScholarship && isDark ? '#111111' : '#FFFFFF'}
                strokeWidth={2.2}
              />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          activeQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : activeQuery.isError ? (
            <ErrorRetryState
              message={activeQuery.error.message}
              onRetry={() => void activeQuery.refetch()}
            />
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
              <EmptyState
                compact
                title="Nothing open right now"
                description={
                  isScholarship
                    ? 'No active scholarship programmes at the moment.'
                    : 'No active insurance claim programmes at the moment.'
                }
              />
            </View>
          )
        }
      />

      {selectedScholarship ? (
        <ScholarshipApplyModal
          programme={selectedScholarship}
          onClose={() => setSelectedScholarship(null)}
        />
      ) : null}

      {selectedClaim ? (
        <ClaimApplyModal
          claimType={selectedClaim}
          onClose={() => setSelectedClaim(null)}
        />
      ) : null}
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
  android: {
    elevation: 2,
  },
  default: {},
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    gap: 14,
  },
  headerBlock: {
    gap: 16,
    marginBottom: 4,
  },
  header: { gap: 4 },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    fontFamily: roofiTypography.fontFamily.display,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: roofiRadii.pill,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
  },
  segmentLabel: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  card: {
    borderRadius: 22,
    padding: 18,
    gap: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1, gap: 4 },
  cardTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontFamily: roofiTypography.fontFamily.display,
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: roofiTypography.fontFamily.body,
  },
  applyBtn: {
    height: 48,
    borderRadius: roofiRadii.pill,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  applyText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyCard: {
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  pressed: { opacity: 0.84 },
});
