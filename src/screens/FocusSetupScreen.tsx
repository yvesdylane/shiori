import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../components/Icon';
import { MoodPanel } from '../components/MoodPanel';
import { Chip, InkButton, Panel, T } from '../components/ui';
import { FocusLock } from '../lib/focusLock';
import { useSession } from '../lib/session';
import { useStore, useToday } from '../lib/store';
import { fonts, ink, muted, paper, white } from '../theme';

export function FocusSetupScreen({ goDiscover }: { goDiscover: () => void }) {
  const store = useStore();
  const t = useToday();
  const { begin } = useSession();
  const [min, setMin] = useState(t.left > 0 ? Math.min(60, Math.max(15, Math.ceil(t.left / 15) * 15)) : 30);
  const [mode, setMode] = useState<'read' | 'listen'>('read');
  const [strict, setStrict] = useState(true);
  const [docId, setDocId] = useState(store.currentDocId ?? store.docs[0]?.id);

  const start = async () => {
    if (!docId) return;
    store.setCurrent(docId);
    begin({ minutes: min, strict, mode, docId });
    await FocusLock.start();
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 18 }}>
      <T variant="title">Focus session</T>
      <MoodPanel mood="angry" line={strict ? 'Strict mode. No way out until the time is up.' : 'Gentle mode. Hold the exit for 10 seconds to leave.'} size={80} />

      <View style={{ gap: 8 }}>
        <T variant="label">HOW LONG?</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[15, 30, 45, 60].map((m) => (
            <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: min === m }} onPress={() => setMin(m)} style={{ flex: 1, height: 64, borderWidth: 2, borderColor: ink, borderRadius: 4, backgroundColor: min === m ? ink : white, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontFamily: fonts.title, fontSize: 22, color: min === m ? paper : ink }}>{m}</T>
              <T variant="small" style={{ color: min === m ? paper : muted }}>min</T>
            </Pressable>
          ))}
        </View>
        <T variant="small">Today's goal is {t.goal} min. {t.left > 0 ? `${t.left} min left.` : 'Already met.'}</T>
      </View>

      <View style={{ gap: 8 }}>
        <T variant="label">WHAT WILL YOU READ?</T>
        {store.docs.length === 0 ? (
          <Panel style={{ padding: 14, gap: 10 }}>
            <T>Add something to your shelf first.</T>
            <InkButton kind="paper" label="Find papers" onPress={goDiscover} />
          </Panel>
        ) : (
          store.docs.slice(0, 6).map((d) => (
            <Pressable key={d.id} accessibilityRole="radio" accessibilityState={{ checked: docId === d.id }} onPress={() => setDocId(d.id)}>
              <Panel shadow={docId === d.id ? 4 : 0} style={{ padding: 12, flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: docId === d.id ? '#F6C9C4' : white }}>
                <Icon name={d.kind === 'pdf' ? 'doc' : 'globe'} size={20} />
                <T style={{ flex: 1, fontFamily: fonts.bodyBold }} numberOfLines={1}>{d.title}</T>
                {docId === d.id ? <Icon name="check" size={18} stroke={3} /> : null}
              </Panel>
            </Pressable>
          ))
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Read" on={mode === 'read'} onPress={() => setMode('read')} />
          <Chip label="Listen" on={mode === 'listen'} onPress={() => setMode('listen')} />
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <T variant="label">LOCK STRENGTH</T>
        {[
          { v: true, title: 'Strict', desc: 'The phone stays on Shiori until the time is up. If you escape, it locks again.' },
          { v: false, title: 'Gentle', desc: 'Hold the exit button for 10 seconds to leave early. The session will not count.' },
        ].map((o) => (
          <Pressable key={o.title} accessibilityRole="radio" accessibilityState={{ checked: strict === o.v }} onPress={() => setStrict(o.v)}>
            <Panel shadow={strict === o.v ? 4 : 0} style={{ padding: 14, gap: 4, backgroundColor: strict === o.v ? '#F6C9C4' : white }}>
              <T style={{ fontFamily: fonts.bodyBold, fontSize: 16 }}>{o.title}</T>
              <T variant="small" style={{ color: ink }}>{o.desc}</T>
            </Panel>
          </Pressable>
        ))}
        <T variant="small">
          {FocusLock.isStrictCapable()
            ? 'Kiosk mode is on: Android will not let you leave.'
            : 'Android will ask once to pin Shiori to the screen. Phone calls still work.'}
        </T>
      </View>

      <InkButton label={`Lock phone for ${min} min`} icon={<Icon name="lock" size={18} color={paper} />} onPress={start} disabled={!docId} />
    </ScrollView>
  );
}
