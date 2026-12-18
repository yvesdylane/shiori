import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type Doc = {
  id: string;
  title: string;
  authors: string;
  year?: number;
  source: string; // arXiv, OpenAlex, My files, Web
  kind: 'pdf' | 'web';
  uri: string; // local file uri for pdf, url for web
  pageUrl?: string;
  page: number;
  numPages?: number;
  textReady: boolean;
  listenChunk?: number;
  addedAt: number;
};

export type Day = { readSec: number; listenSec: number };

export type Settings = { goalMin: number; countListening: boolean; voiceRate: number };

type State = {
  docs: Doc[];
  days: Record<string, Day>;
  settings: Settings;
  currentDocId?: string;
};

const KEY = 'shiori.state.v1';
const initial: State = { docs: [], days: {}, settings: { goalMin: 45, countListening: true, voiceRate: 1 } };

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function minutesOn(days: Record<string, Day>, key: string, countListening: boolean): number {
  const d = days[key];
  if (!d) return 0;
  return Math.floor((d.readSec + (countListening ? d.listenSec : 0)) / 60);
}

/** Consecutive days meeting the goal, counting back from today (today counts only once met). */
export function streak(days: Record<string, Day>, goalMin: number, countListening: boolean, today = new Date()): number {
  let n = 0;
  const d = new Date(today);
  if (minutesOn(days, dayKey(d), countListening) < goalMin) d.setDate(d.getDate() - 1);
  for (;;) {
    if (minutesOn(days, dayKey(d), countListening) >= goalMin) {
      n++;
      d.setDate(d.getDate() - 1);
    } else return n;
  }
}

type Ctx = State & {
  loaded: boolean;
  addDoc: (d: Omit<Doc, 'page' | 'textReady' | 'addedAt'> & Partial<Doc>) => void;
  updateDoc: (id: string, patch: Partial<Doc>) => void;
  removeDoc: (id: string) => void;
  addTime: (kind: 'read' | 'listen', seconds: number) => void;
  setSettings: (patch: Partial<Settings>) => void;
  setCurrent: (id: string) => void;
};

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((s) => {
        if (s) {
          const parsed = JSON.parse(s) as State;
          setState({ ...initial, ...parsed, settings: { ...initial.settings, ...parsed.settings } });
        }
      })
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(state)), 400);
  }, [state, loaded]);

  const addDoc = useCallback<Ctx['addDoc']>((d) => {
    setState((s) => {
      if (s.docs.some((x) => x.id === d.id)) return s;
      return { ...s, docs: [{ page: 1, textReady: false, addedAt: Date.now(), ...d }, ...s.docs] };
    });
  }, []);
  const updateDoc = useCallback((id: string, patch: Partial<Doc>) => {
    setState((s) => ({ ...s, docs: s.docs.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  }, []);
  const removeDoc = useCallback((id: string) => {
    setState((s) => ({ ...s, docs: s.docs.filter((x) => x.id !== id) }));
  }, []);
  const addTime = useCallback((kind: 'read' | 'listen', seconds: number) => {
    setState((s) => {
      const k = dayKey();
      const d = s.days[k] ?? { readSec: 0, listenSec: 0 };
      const nd = kind === 'read' ? { ...d, readSec: d.readSec + seconds } : { ...d, listenSec: d.listenSec + seconds };
      return { ...s, days: { ...s.days, [k]: nd } };
    });
  }, []);
  const setSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);
  const setCurrent = useCallback((id: string) => setState((s) => ({ ...s, currentDocId: id })), []);

  const value = useMemo(
    () => ({ ...state, loaded, addDoc, updateDoc, removeDoc, addTime, setSettings, setCurrent }),
    [state, loaded, addDoc, updateDoc, removeDoc, addTime, setSettings, setCurrent],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}

export function useToday() {
  const { days, settings } = useStore();
  const today = minutesOn(days, dayKey(), settings.countListening);
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = minutesOn(days, dayKey(y), settings.countListening);
  return {
    minutes: today,
    goal: settings.goalMin,
    left: Math.max(0, settings.goalMin - today),
    missedYesterday: yesterday > 0 ? yesterday < settings.goalMin : Object.keys(days).length > 0,
    streak: streak(days, settings.goalMin, settings.countListening),
  };
}
