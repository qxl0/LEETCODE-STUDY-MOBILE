import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import RenderHtml from 'react-native-render-html';

import { SectionCard } from '@/src/components/SectionCard';
import { StatusBadge } from '@/src/components/StatusBadge';
import {
  createNote,
  fetchNotes,
  fetchProblemDetail,
  fetchProgress,
  fetchStudyLog,
  rateReview,
  removeNote,
  saveNote,
  updateProgress,
} from '@/src/lib/api';
import { categoryLabel, timeAgo } from '@/src/lib/helpers';
import { useSettings } from '@/src/lib/settings';
import type { ProblemStatus, ReviewRating } from '@/src/types/api';

const REVIEW_RATINGS: ReviewRating[] = ['again', 'hard', 'good', 'easy'];

export default function ProblemDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { apiBaseUrl, hydrated } = useSettings();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [savingNoteId, setSavingNoteId] = useState<number | null>(null);
  const [deletingNoteIds, setDeletingNoteIds] = useState<Record<number, true>>({});
  const ready = hydrated && Boolean(apiBaseUrl) && Boolean(slug);

  const detailQuery = useQuery({
    queryKey: ['problem', apiBaseUrl, slug],
    queryFn: () => fetchProblemDetail(apiBaseUrl, slug),
    enabled: ready,
  });

  const progressQuery = useQuery({
    queryKey: ['progress', apiBaseUrl],
    queryFn: () => fetchProgress(apiBaseUrl),
    enabled: ready,
  });

  const notesQuery = useQuery({
    queryKey: ['notes', apiBaseUrl, slug],
    queryFn: () => fetchNotes(apiBaseUrl, slug),
    enabled: ready,
  });

  const historyQuery = useQuery({
    queryKey: ['study-log', apiBaseUrl, slug],
    queryFn: () => fetchStudyLog(apiBaseUrl, slug),
    enabled: ready,
  });

  const progressMutation = useMutation({
    mutationFn: (status: ProblemStatus) => updateProgress(apiBaseUrl, slug, status),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['progress', apiBaseUrl] }),
        queryClient.invalidateQueries({ queryKey: ['study-log', apiBaseUrl, slug] }),
      ]);
    },
  });

  const createNoteMutation = useMutation({
    mutationFn: (content: string) => createNote(apiBaseUrl, slug, content),
    onSuccess: async () => {
      setNewNote('');
      await queryClient.invalidateQueries({ queryKey: ['notes', apiBaseUrl, slug] });
    },
  });

  const saveNoteMutation = useMutation({
    mutationFn: ({ id, content }: { id: number; content: string }) => saveNote(apiBaseUrl, slug, id, content),
    onMutate: async ({ id }) => {
      setSavingNoteId(id);
    },
    onSuccess: async (_data, variables) => {
      if (editingId === variables.id) {
        setEditingId(null);
        setEditingContent('');
      }
      await queryClient.invalidateQueries({ queryKey: ['notes', apiBaseUrl, slug] });
    },
    onSettled: () => {
      setSavingNoteId(null);
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (id: number) => removeNote(apiBaseUrl, slug, id),
    onMutate: async (id: number) => {
      setDeletingNoteIds(current => ({ ...current, [id]: true }));
    },
    onSuccess: async (_data, id) => {
      if (editingId === id) {
        setEditingId(null);
        setEditingContent('');
      }
      await queryClient.invalidateQueries({ queryKey: ['notes', apiBaseUrl, slug] });
    },
    onSettled: (_data, _error, id) => {
      setDeletingNoteIds(current => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (rating: ReviewRating) => rateReview(apiBaseUrl, slug, rating),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['review-queue', apiBaseUrl] }),
        queryClient.invalidateQueries({ queryKey: ['review-stats', apiBaseUrl] }),
        queryClient.invalidateQueries({ queryKey: ['study-log', apiBaseUrl, slug] }),
      ]);
    },
  });

  const currentStatus = progressQuery.data?.[slug] ?? 'none';
  const descriptionSource = useMemo(() => (
    detailQuery.data?.html ? { html: detailQuery.data.html } : null
  ), [detailQuery.data?.html]);
  const noteMutationError = createNoteMutation.error?.message
    ?? saveNoteMutation.error?.message
    ?? deleteNoteMutation.error?.message
    ?? null;

  if (!ready) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>Set the backend base URL in Settings to view problem details.</Text>
      </View>
    );
  }

  if (detailQuery.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#2563EB" />
      </View>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>{detailQuery.error?.message ?? 'Problem not found.'}</Text>
      </View>
    );
  }

  const detail = detailQuery.data;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {detail.number != null ? `${detail.number}. ` : ''}
          {detail.title}
        </Text>
        <View style={styles.metaRow}>
          <StatusBadge label={detail.difficulty} variant="difficulty" difficulty={detail.difficulty} />
          <StatusBadge label={categoryLabel(detail.category)} variant="plain" />
          {detail.hasLocalFile && <StatusBadge label="Local solution" variant="plain" />}
        </View>
      </View>

      <SectionCard>
        <Text style={styles.sectionTitle}>Status</Text>
        <View style={styles.actionRow}>
          {(['none', 'review', 'done'] as ProblemStatus[]).map(status => (
            <Pressable
              key={status}
              disabled={progressMutation.isPending || currentStatus === status}
              style={[
                styles.actionChip,
                currentStatus === status && styles.actionChipActive,
                (progressMutation.isPending || currentStatus === status) && styles.disabledChip,
              ]}
              onPress={() => {
                if (status !== currentStatus) {
                  progressMutation.mutate(status);
                }
              }}
            >
              <Text style={[styles.actionChipText, currentStatus === status && styles.actionChipTextActive]}>
                {status === 'none' ? 'Not started' : status === 'review' ? 'Review' : 'Done'}
              </Text>
            </Pressable>
          ))}
        </View>
        {progressMutation.isError && <Text style={styles.error}>{progressMutation.error.message}</Text>}
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Description</Text>
        {descriptionSource ? (
          <RenderHtml
            contentWidth={width - 40}
            source={descriptionSource}
            baseStyle={styles.htmlBase}
            tagsStyles={{
              code: styles.codeInline,
              pre: styles.codeBlock,
              p: styles.htmlParagraph,
            }}
          />
        ) : (
          <Text style={styles.bodyText}>{detail.description || 'No description cached yet.'}</Text>
        )}
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Tags</Text>
        <View style={styles.tagRow}>
          {(detail.topicTags.length > 0 ? detail.topicTags : ['no-tags']).map(tag => (
            <StatusBadge key={tag} label={tag} variant="plain" />
          ))}
        </View>
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Review rating</Text>
        <View style={styles.actionRow}>
          {REVIEW_RATINGS.map(rating => (
            <Pressable
              key={rating}
              disabled={reviewMutation.isPending}
              style={[styles.actionChip, reviewMutation.isPending && styles.disabledChip]}
              onPress={() => reviewMutation.mutate(rating)}
            >
              <Text style={styles.actionChipText}>{rating}</Text>
            </Pressable>
          ))}
        </View>
        {reviewMutation.isError && <Text style={styles.error}>{reviewMutation.error.message}</Text>}
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Notes</Text>
        <TextInput
          multiline
          placeholder="Add a note for this problem"
          placeholderTextColor="#94A3B8"
          style={styles.noteInput}
          value={newNote}
          onChangeText={setNewNote}
        />
        <Pressable
          style={[styles.primaryButton, (!newNote.trim() || createNoteMutation.isPending) && styles.disabledButton]}
          onPress={() => createNoteMutation.mutate(newNote.trim())}
          disabled={!newNote.trim() || createNoteMutation.isPending}
        >
          <Text style={styles.primaryButtonText}>{createNoteMutation.isPending ? 'Saving...' : 'Add note'}</Text>
        </Pressable>
        {noteMutationError && <Text style={styles.error}>{noteMutationError}</Text>}

        <View style={styles.listSection}>
          {notesQuery.isLoading ? (
            <ActivityIndicator color="#2563EB" />
          ) : notesQuery.isError ? (
            <Text style={styles.error}>{notesQuery.error.message}</Text>
          ) : notesQuery.data?.length ? (
            notesQuery.data.map(note => (
              <View key={note.id} style={styles.noteCard}>
                {editingId === note.id ? (
                  <>
                    <TextInput
                      multiline
                      style={styles.noteInput}
                      value={editingContent}
                      onChangeText={setEditingContent}
                    />
                    <View style={styles.inlineActions}>
                      <Pressable
                        style={styles.inlineButton}
                        disabled={savingNoteId === note.id}
                        onPress={() => {
                          setEditingId(null);
                          setEditingContent('');
                        }}
                      >
                        <Text style={styles.inlineButtonText}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        style={styles.inlineButtonPrimary}
                        disabled={savingNoteId === note.id}
                        onPress={() => saveNoteMutation.mutate({ id: note.id, content: editingContent.trim() })}
                      >
                        <Text style={styles.inlineButtonPrimaryText}>{savingNoteId === note.id ? 'Saving...' : 'Save'}</Text>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={styles.bodyText}>{note.content}</Text>
                    <Text style={styles.noteMeta}>Updated {timeAgo(note.updated_at)}</Text>
                    <View style={styles.inlineActions}>
                      <Pressable
                        style={styles.inlineButton}
                        disabled={deletingNoteIds[note.id] === true}
                        onPress={() => {
                          setEditingId(note.id);
                          setEditingContent(note.content);
                        }}
                      >
                        <Text style={styles.inlineButtonText}>Edit</Text>
                      </Pressable>
                      <Pressable
                        style={styles.inlineButton}
                        disabled={deletingNoteIds[note.id] === true}
                        onPress={() => deleteNoteMutation.mutate(note.id)}
                      >
                        <Text style={styles.inlineButtonText}>{deletingNoteIds[note.id] === true ? 'Deleting...' : 'Delete'}</Text>
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            ))
          ) : (
            <Text style={styles.message}>No notes yet.</Text>
          )}
        </View>
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Study history</Text>
        {historyQuery.isLoading ? (
          <ActivityIndicator color="#2563EB" />
        ) : historyQuery.isError ? (
          <Text style={styles.error}>{historyQuery.error.message}</Text>
        ) : historyQuery.data?.length ? (
          historyQuery.data.map(entry => (
            <View key={entry.id} style={styles.historyRow}>
              <Text style={styles.historyEvent}>{entry.event}</Text>
              <Text style={styles.historyMeta}>
                {entry.note ? `${entry.note} • ` : ''}
                {timeAgo(entry.logged_at)}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.message}>No activity recorded yet.</Text>
        )}
      </SectionCard>

      {detail.code && (
        <SectionCard>
          <Text style={styles.sectionTitle}>Local solution</Text>
          <ScrollView horizontal>
            <Text style={styles.codeText}>{detail.code}</Text>
          </ScrollView>
        </SectionCard>
      )}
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
  centered: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    gap: 10,
  },
  title: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionChip: {
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  actionChipActive: {
    backgroundColor: '#2563EB',
  },
  disabledChip: {
    opacity: 0.5,
  },
  actionChipText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  actionChipTextActive: {
    color: '#FFFFFF',
  },
  htmlBase: {
    color: '#334155',
    fontSize: 15,
    lineHeight: 24,
  },
  htmlParagraph: {
    color: '#334155',
    lineHeight: 24,
    marginBottom: 12,
  },
  bodyText: {
    color: '#334155',
    fontSize: 15,
    lineHeight: 24,
  },
  codeInline: {
    backgroundColor: '#E2E8F0',
    borderRadius: 6,
    color: '#0F172A',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  codeBlock: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    color: '#E2E8F0',
    marginVertical: 12,
    overflow: 'hidden',
    padding: 12,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  noteInput: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    borderWidth: 1,
    color: '#0F172A',
    fontSize: 15,
    minHeight: 96,
    padding: 12,
    textAlignVertical: 'top',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 12,
    marginTop: 12,
    paddingVertical: 14,
  },
  disabledButton: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  listSection: {
    gap: 12,
    marginTop: 16,
  },
  noteCard: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    padding: 12,
  },
  noteMeta: {
    color: '#64748B',
    fontSize: 12,
  },
  inlineActions: {
    flexDirection: 'row',
    gap: 8,
  },
  inlineButton: {
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inlineButtonText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
  },
  inlineButtonPrimary: {
    backgroundColor: '#2563EB',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inlineButtonPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  historyRow: {
    borderBottomColor: '#E2E8F0',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
    paddingVertical: 10,
  },
  historyEvent: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
  },
  historyMeta: {
    color: '#64748B',
    fontSize: 13,
  },
  message: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 20,
  },
  error: {
    color: '#B91C1C',
    fontSize: 14,
    marginTop: 10,
  },
  codeText: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    color: '#E2E8F0',
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 18,
    overflow: 'hidden',
    padding: 12,
  },
});
