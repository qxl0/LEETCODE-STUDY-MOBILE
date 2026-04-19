import { useQuery } from '@tanstack/react-query';
import { Link } from 'expo-router';
import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SectionCard } from '@/src/components/SectionCard';
import { fetchReviewStats } from '@/src/lib/api';
import { useSettings } from '@/src/lib/settings';

export default function HomeScreen() {
  const { apiBaseUrl, hydrated } = useSettings();
  const ready = hydrated && Boolean(apiBaseUrl);
  const reviewStatsQuery = useQuery({
    queryKey: ['review-stats', apiBaseUrl],
    queryFn: () => fetchReviewStats(apiBaseUrl),
    enabled: ready,
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>LeetCode Study Mobile</Text>
        <Text style={styles.title}>Your repo, your backend, now on iPhone and iPad.</Text>
        <Text style={styles.subtitle}>
          Browse the same problem catalog, update status, manage notes, and work through review items
          without touching the backend architecture.
        </Text>
      </View>

      <SectionCard>
        <Text style={styles.sectionTitle}>Backend connection</Text>
        <Text style={styles.value}>{apiBaseUrl || 'Not configured yet'}</Text>
        <Text style={styles.caption}>
          Set your `leetcode-study-ui` base URL in the Settings tab. Example:
          {'\n'}http://192.168.x.x:3000
        </Text>
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Review snapshot</Text>
        {!ready ? (
          <Text style={styles.caption}>Configure the backend URL to load review stats.</Text>
        ) : reviewStatsQuery.isLoading ? (
          <ActivityIndicator color="#2563EB" />
        ) : reviewStatsQuery.isError ? (
          <Text style={styles.error}>{reviewStatsQuery.error.message}</Text>
        ) : (
          <View style={styles.statGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{reviewStatsQuery.data?.dueToday ?? 0}</Text>
              <Text style={styles.statLabel}>Due now</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{reviewStatsQuery.data?.reviewedToday ?? 0}</Text>
              <Text style={styles.statLabel}>Reviewed today</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{reviewStatsQuery.data?.totalEnrolled ?? 0}</Text>
              <Text style={styles.statLabel}>Tracked</Text>
            </View>
          </View>
        )}
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Quick actions</Text>
        <Link href="/(tabs)/problems" style={styles.linkButton}>
          Browse all problems
        </Link>
        <Link href="/(tabs)/review" style={styles.linkButtonSecondary}>
          Open review queue
        </Link>
        <Link href="/(tabs)/settings" style={styles.linkButtonSecondary}>
          Configure backend
        </Link>
      </SectionCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8FAFC',
    gap: 16,
    padding: 20,
    paddingBottom: 32,
  },
  hero: {
    gap: 8,
    marginTop: 8,
  },
  eyebrow: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  title: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
  },
  subtitle: {
    color: '#475569',
    fontSize: 15,
    lineHeight: 22,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  value: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '600',
  },
  caption: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  error: {
    color: '#B91C1C',
    fontSize: 14,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    flex: 1,
    minWidth: 90,
    padding: 12,
  },
  statValue: {
    color: '#1D4ED8',
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    color: '#475569',
    fontSize: 13,
    marginTop: 4,
  },
  linkButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 14,
    textAlign: 'center',
  },
  linkButtonSecondary: {
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    color: '#312E81',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 14,
    textAlign: 'center',
  },
});
