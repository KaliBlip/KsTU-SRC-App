import { useLocalSearchParams } from 'expo-router';
import { ArrowRight, GraduationCap, HeartHandshake } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ApplicationType } from '@/api/types';
import { ClaimApplyModal } from '@/components/ClaimApplyModal';
import { ScholarshipApplyModal } from '@/components/ScholarshipApplyModal';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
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
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();

  const [segment, setSegment] = useState<ApplySegment>(
    params.tab === 'claim' ? 'claim' : 'scholarship',
  );
  const [selectedScholarship, setSelectedScholarship] =
    useState<ApplicationType | null>(null);
  const [selectedClaim, setSelectedClaim] = useState<ApplicationType | null>(null);

  useEffect(() => {
    if (params.tab === 'claim') setSegment('claim');
    else if (params.tab === 'scholarship') setSegment('scholarship');
  }, [params.tab]);

  const scholarshipQuery = useScholarshipTypes();
  const claimQuery = useClaimTypes();

  const activeQuery = segment === 'scholarship' ? scholarshipQuery : claimQuery;
  const { refreshing, onRefresh } = useManualRefresh(() => activeQuery.refetch());

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title="Apply"
        subtitle="Scholarships & Insurance Claims"
      />

      <FlatList
        data={activeQuery.data ?? []}
        keyExtractor={(item) => `${segment}-${item.id}`}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: topInset, paddingBottom: BottomTabInset + insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            progressViewOffset={topInset}
            tintColor={theme.primary}
          />
        }
        ListHeaderComponent={
          <View
            style={[
              styles.segmented,
              { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
            ]}>
            {(
              [
                { key: 'scholarship', label: 'Scholarships' },
                { key: 'claim', label: 'Insurance Claims' },
              ] as const
            ).map((opt) => {
              const active = segment === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setSegment(opt.key)}
                  style={[
                    styles.segmentBtn,
                    active && { backgroundColor: theme.primary },
                  ]}>
                  <Text
                    style={[
                      styles.segmentLabel,
                      {
                        color: active ? '#FFFFFF' : theme.foreground,
                        fontFamily: active
                          ? roofiTypography.fontFamily.bodyBold
                          : roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        }
        renderItem={({ item }) => (
          <SurfaceCard style={styles.card}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor:
                      segment === 'scholarship'
                        ? theme.personal.surface
                        : theme.company.surface,
                  },
                ]}>
                {segment === 'scholarship' ? (
                  <GraduationCap size={20} color={theme.primary} strokeWidth={1.9} />
                ) : (
                  <HeartHandshake size={20} color={theme.company.ink} strokeWidth={1.9} />
                )}
              </View>
              <View style={styles.cardInfo}>
                <Text
                  style={[
                    styles.cardTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  {item.name}
                </Text>
                {item.description ? (
                  <Text
                    style={[
                      styles.cardDesc,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {item.description}
                  </Text>
                ) : null}
              </View>
            </View>

            <Pressable
              onPress={() =>
                segment === 'scholarship'
                  ? setSelectedScholarship(item)
                  : setSelectedClaim(item)
              }
              style={({ pressed }) => [
                styles.applyBtn,
                { backgroundColor: theme.primary },
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.applyText,
                  { fontFamily: roofiTypography.fontFamily.bodyBold },
                ]}>
                {segment === 'scholarship' ? 'Apply Now' : 'File Claim'}
              </Text>
              <ArrowRight size={16} color="#FFFFFF" strokeWidth={2} />
            </Pressable>
          </SurfaceCard>
        )}
        ListEmptyComponent={
          activeQuery.isLoading ? (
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
                {segment === 'scholarship'
                  ? 'No active scholarship programmes at the moment.'
                  : 'No active insurance claim programmes at the moment.'}
              </Text>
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

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    gap: 4,
    marginBottom: roofiSpacing[1],
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
  },
  segmentLabel: { fontSize: 13 },
  card: { gap: roofiSpacing[4], padding: roofiSpacing[4] },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: roofiSpacing[3],
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 17, lineHeight: 22 },
  cardDesc: { fontSize: 13, lineHeight: 19 },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: roofiRadii.pill,
  },
  applyText: { color: '#FFFFFF', fontSize: 14 },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
  pressed: { opacity: 0.78 },
});
