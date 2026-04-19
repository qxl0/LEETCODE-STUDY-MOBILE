import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SectionCard } from '@/src/components/SectionCard';
import { fetchReviewQueue, fetchReviewStats, rateReview } from '@/src/lib/api';
import { timeAgo } from '@/src/lib/helpers';
import { useSettings } from '@/src/lib/settings';
import type { ReviewQueueItem, ReviewRating } from '@/src/types/api';

const RATINGS: ReviewRating[] = ['again', 'hard', 'good', 'easy'];

export default function ReviewScreen() {
  const { apiBaseUrl, hydrated } = useSettings();
  const ready = hydrated && Boolean(apiBaseUrl);
  const queryClient = useQueryClient();
  const [pendingRatings, setPendingRatings] = useState<Record<string, true>>({});

  const statsQuery = useQuery({
    queryKey: ['review-stats', apiBaseUrl],
    queryFn: () => fetchReviewStats(apiBaseUrl),
    enabled: ready,
  });

  const queueQuery = useQuery({
    queryKey: ['review-queue', apiBaseUrl],
    queryFn: () => fetchReviewQueue(apiBaseUrl),
    enabled: ready,
  });

  const rateMutation = useMutation({
    mutationFn: ({ slug, rating }: { slug: string; rating: ReviewRating }) => rateReview(apiBaseUrl, slug, rating),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['review-queue', apiBaseUrl] }),
        queryClient.invalidateQueries({ queryKey: ['review-stats', apiBaseUrl] }),
        queryClient.invalidateQueries({ queryKey: ['study-log', apiBaseUrl] }),
      ]);
    },
    onSettled: (_data, _error, variables) => {
      setPendingRatings(current => {
        const next = { ...current };
        delete next[variables.slug];
        return next;
      });
    },
  });

  function renderItem({ item }: { item: ReviewQueueItem }) {
    return (
      <SectionCard style={styles.itemCard}>
        <Pressable onPress={() => router.push(`/problem/${item.slug}`)}>
          <Text style={styles.itemTitle}>
            {item.number != null ? `${item.number}. ` : ''}
            {item.title}
          </Text>
        </Pressable>
        <Text style={styles.itemMeta}>Due {timeAgo(item.due_date)} • {item.category.replace(/_/g, ' ')}</Text>
        <View style={styles.ratingRow}>
          {RATINGS.map(rating => (
            <Pressable
              key={rating}
              disabled={pendingRatings[item.slug] === true}
              style={[styles.ratingButton, pendingRatings[item.slug] === true && styles.ratingButtonDisabled]}
              onPress={() => {
                setPendingRatings(current => ({ ...current, [item.slug]: true }));
                rateMutation.mutate({ slug: item.slug, rating });
              }}
            >
              <Text style={styles.ratingButtonText}>{rating}</Text>
            </Pressable>
          ))}
        </View>
      </SectionCard>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        contentContainerStyle={styles.content}
        data={queueQuery.data ?? []}
        keyExtractor={item => item.slug}
        refreshControl={(
          <RefreshControl
            refreshing={statsQuery.isRefetching || queueQuery.isRefetching}
            onRefresh={() => {
              void statsQuery.refetch();
              void queueQuery.refetch();
            }}
          />
        )}
        ListHeaderComponent={(
          <View style={styles.header}>
            <Text style={styles.title}>Review</Text>
            <Text style={styles.subtitle}>See what is due today and submit spaced-repetition ratings from mobile.</Text>

            {!ready && (
              <SectionCard>
                <Text style={styles.caption}>Set the backend base URL in Settings to use review mode.</Text>
              </SectionCard>
            )}

            {ready && (
              <SectionCard>
                <Text style={styles.sectionTitle}>Today</Text>
                {statsQuery.isLoading ? (
                  <ActivityIndicator color="#2563EB" />
                ) : statsQuery.isError ? (
                  <Text style={styles.error}>{statsQuery.error.message}</Text>
                ) : (
                  <View style={styles.statsRow}>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{statsQuery.data?.dueToday ?? 0}</Text>
                      <Text style={styles.statLabel}>Due</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{statsQuery.data?.reviewedToday ?? 0}</Text>
                      <Text style={styles.statLabel}>Reviewed</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{statsQuery.data?.totalEnrolled ?? 0}</Text>
                      <Text style={styles.statLabel}>Tracked</Text>
                    </View>
                  </View>
                )}
              </SectionCard>
            )}

            {rateMutation.isError && <Text style={styles.error}>{rateMutation.error.message}</Text>}
            {queueQuery.isLoading && ready && <ActivityIndicator color="#2563EB" style={styles.loader} />}
            {queueQuery.isError && <Text style={styles.error}>{queueQuery.error.message}</Text>}
          </View>
        )}
        ListEmptyComponent={(
          ready && !queueQuery.isLoading ? (
            <Text style={styles.empty}>No review items are due right now.</Text>
          ) : null
        )}
        renderItem={renderItem}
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
    gap: 12,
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
  caption: {
    color: '#475569',
    fontSize: 14,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statBox: {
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
  itemCard: {
    gap: 10,
    marginBottom: 12,
  },
  itemTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
  itemMeta: {
    color: '#64748B',
    fontSize: 13,
  },
  ratingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ratingButton: {
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  ratingButtonDisabled: {
    opacity: 0.5,
  },
  ratingButtonText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  loader: {
    marginVertical: 8,
  },
  error: {
    color: '#B91C1C',
    fontSize: 14,
  },
  empty: {
    color: '#64748B',
    fontSize: 15,
    paddingVertical: 24,
    textAlign: 'center',
  },
});
