import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { difficultyColors, statusColors } from '@/src/lib/helpers';
import type { Difficulty, ProblemStatus } from '@/src/types/api';

interface StatusBadgeProps {
  label: string;
  variant: 'difficulty' | 'status' | 'plain';
  difficulty?: Difficulty;
  status?: ProblemStatus;
}

export function StatusBadge({ label, variant, difficulty, status }: StatusBadgeProps) {
  const palette = variant === 'difficulty'
    ? difficultyColors(difficulty ?? 'Unknown')
    : variant === 'status'
      ? statusColors(status ?? 'none')
      : { backgroundColor: '#EEF2FF', color: '#4338CA' };

  return (
    <View style={[styles.badge, { backgroundColor: palette.backgroundColor }]}>
      <Text style={[styles.label, { color: palette.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
});
