import type { Difficulty, ProblemStatus } from '@/src/types/api';

export const DIFFICULTIES: ('All' | Difficulty)[] = ['All', 'Easy', 'Medium', 'Hard'];

export function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function categoryLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
}

export function difficultyColors(difficulty: Difficulty): { backgroundColor: string; color: string } {
  switch (difficulty) {
    case 'Easy':
      return { backgroundColor: '#DCFCE7', color: '#166534' };
    case 'Medium':
      return { backgroundColor: '#FFEDD5', color: '#C2410C' };
    case 'Hard':
      return { backgroundColor: '#FEE2E2', color: '#B91C1C' };
    default:
      return { backgroundColor: '#E5E7EB', color: '#4B5563' };
  }
}

export function statusColors(status: ProblemStatus): { backgroundColor: string; color: string } {
  switch (status) {
    case 'done':
      return { backgroundColor: '#DCFCE7', color: '#166534' };
    case 'review':
      return { backgroundColor: '#FEF3C7', color: '#92400E' };
    default:
      return { backgroundColor: '#E5E7EB', color: '#4B5563' };
  }
}

export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}
