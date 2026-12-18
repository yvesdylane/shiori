import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type FocusSession = {
  startedAt: number;
  endsAt: number;
  minutes: number;
  strict: boolean;
  mode: 'read' | 'listen';
  docId: string;
  earnedSec: number;
};

type Ctx = {
  session: FocusSession | null;
  begin: (s: Omit<FocusSession, 'startedAt' | 'endsAt' | 'earnedSec'>) => void;
  earn: (sec: number) => void;
  end: () => FocusSession | null;
};

const KEY = 'shiori.session.v1';
const SessionCtx = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<FocusSession | null>(null);
  useEffect(() => {
    // A session survives an app restart: the lock comes back until time is up.
    AsyncStorage.getItem(KEY).then((s) => {
      if (s) {
        const v = JSON.parse(s) as FocusSession;
        if (v.endsAt > Date.now()) setSession(v);
      }
    });
  }, []);
  useEffect(() => {
    if (session) AsyncStorage.setItem(KEY, JSON.stringify(session));
    else AsyncStorage.removeItem(KEY);
  }, [session]);

  const begin = useCallback<Ctx['begin']>((s) => {
    const now = Date.now();
    setSession({ ...s, startedAt: now, endsAt: now + s.minutes * 60_000, earnedSec: 0 });
  }, []);
  const earn = useCallback((sec: number) => setSession((s) => (s ? { ...s, earnedSec: s.earnedSec + sec } : s)), []);
  const end = useCallback(() => {
    const prev = session;
    setSession(null);
    return prev;
  }, [session]);
  return <SessionCtx.Provider value={{ session, begin, earn, end }}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('useSession outside provider');
  return c;
}
