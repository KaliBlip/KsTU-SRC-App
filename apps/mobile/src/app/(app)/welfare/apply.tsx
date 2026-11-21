import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ChevronsRight,
  GraduationCap,
  HeartHandshake,
  Inbox,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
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
import {
  BottomTabInset,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useClaimTypes, useScholarshipTypes } from '@/hooks/use-services';

type ApplySegment = 'scholarship' | 'claim';

export default function WelfareApplyScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();

  const [segment, setSegment] = useState<ApplySegment>(
    params.tab === 'claim' ? 'claim' : 'scholarship',
  );
  const [selectedScholarship, setSelectedScholarship] =
    useState<ApplicationType | null>(null);
  const [selectedClaim, setSelectedClaim] = useState<ApplicationType | null>(
    null,
  );

  useEffect(() => {
    if (params.tab === 'claim') setSegment('claim');
    else if (params.tab === 'scholarship') setSegment('scholarship');
  }, [params.tab]);

  const scholarshipQuery = useScholarshipTypes();
  const claimQuery = useClaimTypes();

  const activeQuery = segment === 'scholarship' ? scholarshipQuery : claimQuery;
  const { refreshing, onRefresh } = useManualRefresh(() =>
    activeQuery.refetch(),
  );

  const isScholarship = segment === 'scholarship';

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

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
            tintColor="#1E45FB"
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>Scholarships &amp; Claims</Text>
              <Text style={styles.title}>Start an Application</Text>
            </View>

            <View style={styles.segmented}>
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
                      active && styles.segmentBtnActive,
                    ]}>
                    <Text
                      style={[
                        styles.segmentLabel,
                        active && styles.segmentLabelActive,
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
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: isScholarship ? '#EEF2FF' : '#ECFDF5' },
                ]}>
                {isScholarship ? (
                  <GraduationCap size={20} color="#1E45FB" strokeWidth={1.9} />
                ) : (
                  <HeartHandshake size={20} color="#059669" strokeWidth={1.9} />
                )}
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                {item.description ? (
                  <Text style={styles.cardDesc}>{item.description}</Text>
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
                { backgroundColor: isScholarship ? '#1E45FB' : '#141416' },
                pressed && styles.pressed,
              ]}>
              <Text style={styles.applyText}>
                {isScholarship ? 'Apply Now' : 'File Claim'}
              </Text>
              <ChevronsRight size={18} color="#FFFFFF" strokeWidth={2.2} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          activeQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#1E45FB" />
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Inbox size={20} color="#64748B" strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>Nothing open right now</Text>
              <Text style={styles.emptyText}>
                {isScholarship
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
  root: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    gap: 14,
  },
  headerBlock: {
    gap: 16,
    marginBottom: 4,
  },
  header: {
    gap: 4,
  },
  eyebrow: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#FFFFFF',
    gap: 4,
    ...CARD_SHADOW,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#141416',
  },
  segmentLabel: {
    fontSize: 13,
    color: '#475569',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  segmentLabelActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    gap: 16,
    ...CARD_SHADOW,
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
  cardInfo: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 22,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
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
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  center: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
    ...CARD_SHADOW,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  pressed: {
    opacity: 0.84,
  },
});
