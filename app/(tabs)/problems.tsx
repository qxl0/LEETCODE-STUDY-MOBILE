import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ProblemRow } from '@/src/components/ProblemRow';
import { fetchCategories, fetchProblems, fetchProgress } from '@/src/lib/api';
import { DIFFICULTIES } from '@/src/lib/helpers';
import { useSettings } from '@/src/lib/settings';

export default function ProblemsScreen() {
  const { apiBaseUrl, hydrated } = useSettings();
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<string>('All');
  const [category, setCategory] = useState('all');
  const ready = hydrated && Boolean(apiBaseUrl);

  const categoriesQuery = useQuery({
    queryKey: ['categories', apiBaseUrl],
    queryFn: () => fetchCategories(apiBaseUrl),
    enabled: ready,
  });

  const problemsQuery = useQuery({
    queryKey: ['problems', apiBaseUrl, category, difficulty, search],
    queryFn: () => fetchProblems(apiBaseUrl, { category, difficulty, search }),
    enabled: ready,
  });

  const progressQuery = useQuery({
    queryKey: ['progress', apiBaseUrl],
    queryFn: () => fetchProgress(apiBaseUrl),
    enabled: ready,
  });

  const enabledCategories = useMemo(() => (
    categoriesQuery.data?.filter(entry => entry.enabled) ?? []
  ), [categoriesQuery.data]);

  return (
    <View style={styles.screen}>
      <FlatList
        contentContainerStyle={styles.content}
        data={problemsQuery.data ?? []}
        keyExtractor={item => item.slug}
        refreshControl={(
          <RefreshControl
            refreshing={problemsQuery.isRefetching || progressQuery.isRefetching}
            onRefresh={() => {
              void problemsQuery.refetch();
              void progressQuery.refetch();
            }}
          />
        )}
        ListHeaderComponent={(
          <View style={styles.header}>
            <Text style={styles.title}>Problems</Text>
            <Text style={styles.subtitle}>Search the synced LeetCode catalog and open any problem detail.</Text>

            {!ready && (
              <View style={styles.banner}>
                <Text style={styles.bannerText}>Set the backend base URL in Settings to start browsing.</Text>
              </View>
            )}

            <TextInput
              placeholder="Search title or problem number"
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Difficulty</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
                {DIFFICULTIES.map(entry => (
                  <Pressable
                    key={entry}
                    onPress={() => setDifficulty(entry)}
                    style={[styles.filterChip, difficulty === entry && styles.filterChipActive]}
                  >
                    <Text style={[styles.filterChipText, difficulty === entry && styles.filterChipTextActive]}>
                      {entry}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
                <Pressable
                  onPress={() => setCategory('all')}
                  style={[styles.filterChip, category === 'all' && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, category === 'all' && styles.filterChipTextActive]}>All</Text>
                </Pressable>
                {enabledCategories.map(entry => (
                  <Pressable
                    key={entry.id}
                    onPress={() => setCategory(entry.id)}
                    style={[styles.filterChip, category === entry.id && styles.filterChipActive]}
                  >
                    <Text style={[styles.filterChipText, category === entry.id && styles.filterChipTextActive]}>
                      {entry.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {problemsQuery.isLoading && ready && <ActivityIndicator color="#2563EB" style={styles.loader} />}
            {problemsQuery.isError && <Text style={styles.error}>{problemsQuery.error.message}</Text>}
          </View>
        )}
        ListEmptyComponent={(
          ready && !problemsQuery.isLoading ? (
            <Text style={styles.empty}>No problems matched your filters.</Text>
          ) : null
        )}
        renderItem={({ item }) => (
          <ProblemRow
            problem={item}
            status={progressQuery.data?.[item.slug] ?? 'none'}
            onPress={() => router.push(`/problem/${item.slug}`)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#F8FAFC',
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    gap: 12,
    marginBottom: 8,
  },
  title: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: '#475569',
    fontSize: 15,
    lineHeight: 22,
  },
  banner: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  bannerText: {
    color: '#92400E',
    fontSize: 14,
    fontWeight: '600',
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    borderWidth: 1,
    color: '#0F172A',
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  filterSection: {
    gap: 8,
  },
  filterLabel: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
  },
  filterRow: {
    gap: 8,
    paddingRight: 16,
  },
  filterChip: {
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterChipActive: {
    backgroundColor: '#2563EB',
  },
  filterChipText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  loader: {
    marginVertical: 8,
  },
  error: {
    color: '#B91C1C',
    fontSize: 14,
    marginTop: 4,
  },
  empty: {
    color: '#64748B',
    fontSize: 15,
    paddingVertical: 24,
    textAlign: 'center',
  },
});
