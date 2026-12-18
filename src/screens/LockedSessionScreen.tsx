import React, { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, Text, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { Mascot } from '../components/Mascot';
import { MoodPanel } from '../components/MoodPanel';
import { InkButton, T } from '../components/ui';
import { FocusLock } from '../lib/focusLock';
import { FocusSession, useSession } from '../lib/session';
import { useStore } from '../lib/store';
import { fonts, ink, moods, paper } from '../theme';
import { ListenScreen } from './ListenScreen';
import { ReaderScreen } from './ReaderScreen';

const HOLD_MS = 10_000;

export function LockedSessionScreen({ session }: { session: FocusSession }) {
  useKeepAwake();
  const { earn, end } = useSession();
  const store = useStore();
  const [now, setNow] = useState(Date.now());
  const [mode, setMode] = useState(session.mode);
  const [done, setDone] = useState<null | 'complete' | 'left'>(null);
  const [hold, setHold] = useState(0);
  const holdTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const left = Math.max(0, session.endsAt - now);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Block the back button for the whole session.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  // Strict: if the pin was broken, pin again as soon as Shiori is back in front.
  useEffect(() => {
    if (done) return;
    const relock = () => {
      if (!FocusLock.isLocked()) FocusLock.start();
    };
    relock();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && session.strict) relock();
    });
    const id = setInterval(() => { if (session.strict && AppState.currentState === 'active') relock(); }, 3000);
    return () => { sub.remove(); clearInterval(id); };
  }, [done, session.strict]);

  const finish = async (how: 'complete' | 'left') => {
    if (done) return;
    setDone(how);
    const s = end();
    await FocusLock.stop();
    if (how === 'complete' && s) {
      const sec = s.earnedSec;
      // Time counts as reading or listening depending on how it was spent.
      store.addTime(s.mode === 'listen' ? 'listen' : 'read', Math.max(sec, 0));
    }
  };

  useEffect(() => {
    if (left === 0 && !done) finish('complete');
  }, [left, done]);

  if (done) {
    return (
      <View style={{ flex: 1, padding: 18, justifyContent: 'center', gap: 18, backgroundColor: paper }}>
        <MoodPanel
          mood={done === 'complete' ? 'calm' : 'crying'}
          line={done === 'complete' ? `Session done: ${session.minutes} minutes. Your phone is free.` : 'You left early, so this one does not count. Mata ashita.'}
          size={110}
        />
        <T variant="small">The session screen will close by itself.</T>
      </View>
    );
  }

  const mm = Math.floor(left / 60000);
  const ss = Math.floor((left % 60000) / 1000);
  const startHold = () => {
    const t0 = Date.now();
    holdTimer.current = setInterval(() => {
      const p = (Date.now() - t0) / HOLD_MS;
      setHold(Math.min(1, p));
      if (p >= 1) { stopHold(); finish('left'); }
    }, 100);
  };
  const stopHold = () => {
    if (holdTimer.current) clearInterval(holdTimer.current);
    holdTimer.current = null;
    setHold(0);
  };

  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View style={{ backgroundColor: ink, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 50, alignItems: 'center', justifyContent: 'center' }}>
          <Mascot mood={session.strict ? 'angry' : 'calm'} size={40} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 2, color: moods.angry.tint }}>{session.strict ? '本気 · STRICT LOCK' : '静か · GENTLE LOCK'}</Text>
          <Text accessibilityLabel={`${mm} minutes ${ss} seconds left`} style={{ fontFamily: fonts.title, fontSize: 28, color: paper }}>
            {String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={mode === 'read' ? 'Switch to listening' : 'Switch to reading'} onPress={() => setMode(mode === 'read' ? 'listen' : 'read')} style={{ minHeight: 44, paddingHorizontal: 12, borderWidth: 2, borderColor: paper, borderRadius: 4, justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bodyBold, color: paper }}>{mode === 'read' ? 'Listen' : 'Read'}</Text>
        </Pressable>
        {!session.strict ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hold for 10 seconds to leave"
            onPressIn={startHold}
            onPressOut={stopHold}
            style={{ minHeight: 44, paddingHorizontal: 12, borderWidth: 2, borderColor: paper, borderRadius: 4, justifyContent: 'center', overflow: 'hidden' }}
          >
            <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${hold * 100}%`, backgroundColor: moods.angry.color }} />
            <Text style={{ fontFamily: fonts.bodyBold, color: paper }}>{hold > 0 ? `${Math.ceil((1 - hold) * 10)}s` : 'Exit'}</Text>
          </Pressable>
        ) : null}
      </View>
      {mode === 'read' ? (
        <ReaderScreen docId={session.docId} onTick={earn} />
      ) : (
        <ListenScreen docId={session.docId} onTick={earn} />
      )}
      {session.strict ? <T variant="small" style={{ textAlign: 'center', paddingVertical: 6, backgroundColor: paper }}>Phone calls still work.</T> : null}
    </View>
  );
}
