import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { normalizeBaseUrl } from '@/src/lib/helpers';

const STORAGE_KEY = 'leetcode-study-mobile:api-base-url';
const DEFAULT_API_BASE_URL = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL ?? '');

interface SettingsContextValue {
  apiBaseUrl: string;
  hydrated: boolean;
  setApiBaseUrl: (value: string) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: React.PropsWithChildren) {
  const [apiBaseUrl, setApiBaseUrlState] = useState(DEFAULT_API_BASE_URL);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!cancelled && stored !== null) {
          setApiBaseUrlState(normalizeBaseUrl(stored));
        }
      } finally {
        if (!cancelled) {
          setHydrated(true);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  async function setApiBaseUrl(value: string) {
    const normalized = normalizeBaseUrl(value);
    await AsyncStorage.setItem(STORAGE_KEY, normalized);
    setApiBaseUrlState(normalized);
  }

  const contextValue = useMemo<SettingsContextValue>(() => ({
    apiBaseUrl,
    hydrated,
    setApiBaseUrl,
  }), [apiBaseUrl, hydrated]);

  return (
    <SettingsContext.Provider value={contextValue}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return value;
}
