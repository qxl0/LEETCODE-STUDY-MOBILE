import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { categoryLabel } from '@/src/lib/helpers';
import type { Problem, ProblemStatus } from '@/src/types/api';
import { StatusBadge } from '@/src/components/StatusBadge';

interface ProblemRowProps {
  problem: Problem;
  status: ProblemStatus;
  onPress: () => void;
}

export function ProblemRow({ problem, status, onPress }: ProblemRowProps) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>
          {problem.number != null ? `${problem.number}. ` : ''}
          {problem.title}
        </Text>
        <StatusBadge label={problem.difficulty} variant="difficulty" difficulty={problem.difficulty} />
      </View>

      <Text style={styles.meta}>
        {categoryLabel(problem.category)}
        {problem.frequency != null ? ` • ${Math.round(problem.frequency <= 1 ? problem.frequency * 100 : problem.frequency)}%` : ''}
      </Text>

      <View style={styles.badgeRow}>
        <StatusBadge label={status === 'none' ? 'Not started' : status === 'done' ? 'Done' : 'Review'} variant="status" status={status} />
        {problem.hasLocalFile && <StatusBadge label="Local file" variant="plain" />}
        {problem.paidOnly && <StatusBadge label="Premium" variant="plain" />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    marginBottom: 12,
    padding: 16,
  },
  pressed: {
    opacity: 0.8,
  },
  headerRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  title: {
    color: '#0F172A',
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: '#64748B',
    fontSize: 13,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
