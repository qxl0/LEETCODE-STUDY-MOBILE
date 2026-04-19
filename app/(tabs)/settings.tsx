import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { SectionCard } from '@/src/components/SectionCard';
import { testConnection } from '@/src/lib/api';
import { normalizeBaseUrl } from '@/src/lib/helpers';
import { useSettings } from '@/src/lib/settings';

export default function SettingsScreen() {
  const { apiBaseUrl, hydrated, setApiBaseUrl } = useSettings();
  const [draft, setDraft] = useState(apiBaseUrl);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    setDraft(apiBaseUrl);
  }, [apiBaseUrl]);

  async function handleSave() {
    try {
      await setApiBaseUrl(draft);
      Alert.alert('Saved', 'Backend base URL updated.');
    } catch (error) {
      Alert.alert('Save failed', error instanceof Error ? error.message : 'Could not persist the backend URL.');
    }
  }

  async function handleTest() {
    const target = normalizeBaseUrl(draft);
    if (!target) {
      Alert.alert('Missing URL', 'Enter a backend base URL first.');
      return;
    }

    setTesting(true);
    try {
      await testConnection(target);
      await setApiBaseUrl(target);
      Alert.alert('Connected', 'The mobile app can reach your backend.');
    } catch (error) {
      Alert.alert('Connection failed', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setTesting(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Point the app at the existing `leetcode-study-ui` backend.</Text>

      <SectionCard>
        <Text style={styles.sectionTitle}>Backend base URL</Text>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          editable={hydrated && !testing}
          keyboardType="url"
          placeholder="http://192.168.1.20:3000"
          placeholderTextColor="#94A3B8"
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
        />
        <Text style={styles.caption}>
          Use your LAN IP for a physical iPhone/iPad, or simulator-accessible host for local development.
          {'\n\n'}
          If you see an offline/network error on a real device, do not use `localhost` here. Expo Go on iOS may also require HTTPS even with a LAN IP.
        </Text>

        <TouchableOpacity
          style={[styles.primaryButton, (!hydrated || testing) && styles.buttonDisabled]}
          onPress={() => void handleSave()}
          disabled={!hydrated || testing}
        >
          <Text style={styles.primaryButtonText}>Save URL</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryButton, (!hydrated || testing) && styles.buttonDisabled]}
          onPress={() => void handleTest()}
          disabled={!hydrated || testing}
        >
          {testing ? <ActivityIndicator color="#312E81" /> : <Text style={styles.secondaryButtonText}>Test connection</Text>}
        </TouchableOpacity>
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Current value</Text>
        <Text style={styles.currentValue}>{hydrated ? (apiBaseUrl || 'Not configured') : 'Loading...'}</Text>
      </SectionCard>

      <SectionCard>
        <Text style={styles.sectionTitle}>Notes</Text>
        <View style={styles.list}>
          <Text style={styles.listItem}>• Native app flows work without changing the backend shape.</Text>
          <Text style={styles.listItem}>• Read-heavy study flows are included in this mobile MVP.</Text>
          <Text style={styles.listItem}>• Local code run/submit flows stay on the web app for now.</Text>
        </View>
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
  sectionTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    borderWidth: 1,
    color: '#0F172A',
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  caption: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    marginTop: 16,
    paddingVertical: 14,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    marginTop: 10,
    paddingVertical: 14,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  secondaryButtonText: {
    color: '#312E81',
    fontSize: 15,
    fontWeight: '700',
  },
  currentValue: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    gap: 8,
  },
  listItem: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 20,
  },
});
