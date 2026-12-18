import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../components/Icon';
import { MoodPanel } from '../components/MoodPanel';
import { Chip, InkButton, Panel, ProgressBar, T } from '../components/ui';
import { loadText } from '../lib/files';
import { useStore } from '../lib/store';
import { Narrator } from '../lib/tts';
import { useTicker } from '../lib/useTicker';
import { fonts, ink, moods, paper, white } from '../theme';

export function ListenScreen({ docId, onBack, onTick, goShelf }: { docId?: string; onBack?: () => void; onTick: (sec: number) => void; goShelf?: () => void }) {
  const store = useStore();
  const doc = store.docs.find((d) => d.id === docId);
  const [, force] = useState(0);
  const narrator = useRef<Narrator | null>(null);
  if (!narrator.current) narrator.current = new Narrator(() => force((n) => n + 1));
  const n = narrator.current;
  const [hasText, setHasText] = useState(false);

  useEffect(() => {
    n.rate = store.settings.voiceRate;
    return () => n.stop();
  }, []);

  useEffect(() => {
    setHasText(false);
    if (!doc || !doc.textReady) return;
    loadText(doc.id).then((pages) => {
      if (pages) {
        n.load(pages, doc.listenChunk ?? 0);
        setHasText(true);
      }
    });
  }, [doc?.id, doc?.textReady]);

  // Remember where we stopped.
  useEffect(() => {
    if (doc && hasText && n.index !== doc.listenChunk) store.updateDoc(doc.id, { listenChunk: n.index });
  }, [n.index, hasText]);

  useTicker(n.playing, onTick);

  const night = new Date().getHours() >= 21;
  const mood = night ? 'focused' : 'focused';

  if (!doc) {
    return (
      <ScrollView contentContainerStyle={{ padding: 18, gap: 16 }}>
        <T variant="title">Listen</T>
        <MoodPanel mood="focused" line="Pick a paper and I’ll read it to you." size={80} />
        <InkButton label="Go to your shelf" onPress={() => goShelf?.()} />
      </ScrollView>
    );
  }

  const total = n.chunks.length;
  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {onBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => { n.stop(); onBack(); }} style={{ width: 44, height: 44, borderWidth: 2, borderColor: ink, borderRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: white }}>
            <Icon name="back" />
          </Pressable>
        ) : null}
        <T variant="title">Listen</T>
      </View>

      <MoodPanel mood={mood} line={n.playing ? 'Eyes closed is fine. I’ve got the reading.' : 'Ready when you are.'} size={96} />

      <Panel style={{ padding: 14, gap: 10 }}>
        <T variant="label" style={{ color: '#5A564E' }}>{doc.source.toUpperCase()}</T>
        <T variant="h2" numberOfLines={3}>{doc.title}</T>
        {hasText ? (
          <>
            <ProgressBar value={total ? (n.index + 1) / total : 0} color={moods.focused.color} />
            <T variant="small">Part {n.index + 1} of {total}</T>
          </>
        ) : (
          <T variant="small">{doc.textReady ? 'Loading text…' : doc.kind === 'web' ? 'Open this article in the reader once, then come back to listen.' : 'Preparing the text for reading aloud…'}</T>
        )}
      </Panel>

      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 22 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back one part" onPress={() => n.seek(-1)} disabled={!hasText} style={roundBtn(56, white)}>
          <Icon name="rew" />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={n.playing ? 'Pause' : 'Play'} onPress={() => (n.playing ? n.pause() : n.play())} disabled={!hasText} style={[roundBtn(80, ink), !hasText && { opacity: 0.4 }]}>
          <Icon name={n.playing ? 'pause' : 'play'} size={32} color={paper} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Forward one part" onPress={() => n.seek(1)} disabled={!hasText} style={roundBtn(56, white)}>
          <Icon name="fwd" />
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
        {[0.8, 1, 1.25, 1.5].map((r) => (
          <Chip key={r} label={`${r}×`} on={n.rate === r} onPress={() => { n.setRate(r); store.setSettings({ voiceRate: r }); }} />
        ))}
      </View>

      {hasText ? (
        <Panel tint={moods.focused.tint} style={{ padding: 14 }}>
          <T variant="label">NOW READING</T>
          <T style={{ marginTop: 6, fontFamily: fonts.body }} numberOfLines={10}>{n.chunks[n.index]}</T>
        </Panel>
      ) : null}
    </ScrollView>
  );
}

const roundBtn = (size: number, bg: string) => ({
  width: size,
  height: size,
  borderRadius: size / 2,
  borderWidth: 2,
  borderColor: ink,
  backgroundColor: bg,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
});
