import type {
  DbCategory,
  Problem,
  ProblemDetail,
  ProblemNote,
  ProblemStatus,
  Progress,
  ReviewQueueItem,
  ReviewRating,
  ReviewStats,
  StudyLogEntry,
} from '@/src/types/api';

interface ApiErrorPayload {
  error?: string;
  message?: string;
}

interface ProblemFilters {
  category: string;
  difficulty: string;
  search: string;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const raw = await response.text();
  let payload: unknown = null;

  if (raw) {
    try {
      payload = JSON.parse(raw) as unknown;
    } catch {
      payload = raw;
    }
  }

  if (!response.ok) {
    const errorPayload = typeof payload === 'object' && payload !== null
      ? payload as ApiErrorPayload
      : null;
    const message = errorPayload?.error
      ?? errorPayload?.message
      ?? (typeof payload === 'string' && payload.trim() ? payload.trim() : null)
      ?? `HTTP ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

async function request<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  if (!baseUrl) {
    throw new Error('Set the backend API base URL first in Settings.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
      signal: controller.signal,
    });
    return await parseResponse<T>(response);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out.');
    }
    if (error instanceof TypeError) {
      throw new Error(
        'Cannot reach the backend. On a physical iPhone or iPad, use your computer LAN IP instead of localhost. If you are using Expo Go on iOS, plain HTTP LAN URLs can still fail, so use an HTTPS tunnel or a custom dev build. Also make sure the Next.js backend is running and both devices are on the same network.'
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function fetchCategories(baseUrl: string): Promise<DbCategory[]> {
  return request<DbCategory[]>(baseUrl, '/api/categories');
}

export function fetchProblems(baseUrl: string, filters: ProblemFilters): Promise<Problem[]> {
  const params = new URLSearchParams({
    category: filters.category,
    difficulty: filters.difficulty,
    search: filters.search,
    company: 'all',
    sort: 'number',
  });
  return request<Problem[]>(baseUrl, `/api/lc-problems?${params.toString()}`);
}

export function fetchProblemDetail(baseUrl: string, slug: string): Promise<ProblemDetail> {
  return request<ProblemDetail>(baseUrl, `/api/problem/${encodeURIComponent(slug)}`);
}

export function fetchProgress(baseUrl: string): Promise<Progress> {
  return request<Progress>(baseUrl, '/api/progress');
}

export function updateProgress(baseUrl: string, slug: string, status: ProblemStatus): Promise<{ ok: true }> {
  return request<{ ok: true }>(baseUrl, `/api/progress/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
}

export async function fetchNotes(baseUrl: string, slug: string): Promise<ProblemNote[]> {
  const payload = await request<{ notes: ProblemNote[] }>(baseUrl, `/api/notes/${encodeURIComponent(slug)}`);
  return payload.notes ?? [];
}

export function createNote(baseUrl: string, slug: string, content: string): Promise<ProblemNote> {
  return request<ProblemNote>(baseUrl, `/api/notes/${encodeURIComponent(slug)}`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export function saveNote(baseUrl: string, slug: string, id: number, content: string): Promise<ProblemNote> {
  return request<ProblemNote>(baseUrl, `/api/notes/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    body: JSON.stringify({ id, content }),
  });
}

export function removeNote(baseUrl: string, slug: string, id: number): Promise<{ deleted: true; id: number }> {
  return request<{ deleted: true; id: number }>(baseUrl, `/api/notes/${encodeURIComponent(slug)}`, {
    method: 'DELETE',
    body: JSON.stringify({ id }),
  });
}

export function fetchReviewStats(baseUrl: string): Promise<ReviewStats> {
  return request<ReviewStats>(baseUrl, '/api/review/stats');
}

export function fetchReviewQueue(baseUrl: string): Promise<ReviewQueueItem[]> {
  return request<ReviewQueueItem[]>(baseUrl, '/api/review/queue');
}

export function rateReview(baseUrl: string, slug: string, rating: ReviewRating): Promise<{ nextDue: string }> {
  return request<{ nextDue: string }>(baseUrl, `/api/review/${encodeURIComponent(slug)}/rate`, {
    method: 'POST',
    body: JSON.stringify({ rating }),
  });
}

export function fetchStudyLog(baseUrl: string, slug: string): Promise<StudyLogEntry[]> {
  return request<StudyLogEntry[]>(baseUrl, `/api/study-log/${encodeURIComponent(slug)}`);
}

export async function testConnection(baseUrl: string): Promise<void> {
  await request<DbCategory[]>(baseUrl, '/api/categories');
}
