import { StatusBar } from 'expo-status-bar';
import { Scale, Search, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ResourceCard } from '@/components/ResourceCard';
import {
  BottomTabInset,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import {
  useCampusResources,
  useIncrementResourceDownload,
  useOfflineResources,
} from '@/hooks/use-resources';

export default function LegalDocumentsScreen() {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  const resourcesQuery = useCampusResources({
    category: 'legal',
    search: search.trim() || undefined,
  });
  const offline = useOfflineResources();
  const incrementDownload = useIncrementResourceDownload();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([resourcesQuery.refetch(), offline.refetch()]),
  );

  const items = resourcesQuery.data ?? [];
  const offlineMap = useMemo(
    () => new Map(offline.items.map((item) => [item.id, item])),
    [offline.items],
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.content,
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
              <Text style={styles.eyebrow}>
                SRC Constitution, Handbooks &amp; Policies
              </Text>
              <Text style={styles.title}>Legal Documents</Text>
            </View>

            <View style={styles.searchBox}>
              <Search size={18} color="#94A3B8" strokeWidth={1.9} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search constitution, student handbook, policy..."
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
                returnKeyType="search"
              />
              {search ? (
                <Pressable onPress={() => setSearch('')} hitSlop={8}>
                  <X size={16} color="#94A3B8" />
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <ResourceCard
            resource={item}
            offlineEntry={offlineMap.get(item.id)}
            isSaving={offline.savingId === item.id}
            onSaveOffline={offline.saveResource}
            onRemoveOffline={offline.removeResource}
            onOpened={(id) => incrementDownload.mutate(id)}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          resourcesQuery.isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator color="#1E45FB" />
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Scale size={20} color="#64748B" strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>No legal documents yet</Text>
              <Text style={styles.emptyBody}>
                Official SRC constitutions, judicial board rulings, and student
                handbooks will appear here.
              </Text>
            </View>
          )
        }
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
  content: {
    paddingHorizontal: roofiSpacing[5],
  },
  headerBlock: {
    gap: 14,
    marginBottom: 16,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    ...CARD_SHADOW,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  separator: {
    height: 12,
  },
  centered: {
    paddingVertical: 48,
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
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
});
