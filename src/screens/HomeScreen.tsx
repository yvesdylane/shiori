import React from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import { MoodPanel } from '../components/MoodPanel';
import { InkButton, Panel, ProgressBar, T } from '../components/ui';
import { pickPdf, deleteDocFiles } from '../lib/files';
import { lineFor, moodFor } from '../lib/mood';
import { dayKey, Doc, minutesOn, useStore, useToday } from '../lib/store';
import { fonts, ink, moods, muted, paper, white } from '../theme';

export function HomeScreen({ go }: { go: (to: { name: 'reader' | 'listen'; docId: string } | { name: 'tab'; tab: 'focus' | 'discover' } | { name: 'settings' }) => void }) {
  const store = useStore();
  const t = useToday();
  const mood = moodFor({ screen: 'home', minutesToday: t.minutes, goal: t.goal, missedYesterday: t.missedYesterday, hour: new Date().getHours() });
  const current = store.docs.find((d) => d.id === store.currentDocId) ?? store.docs[0];
  const now = new Date();
  const dateLabel = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();

  const add = async () => {
    const f = await pickPdf();
    if (!f) return;
    store.addDoc({ id: f.id, title: f.title, authors: 'My file', source: 'My files', kind: 'pdf', uri: f.uri });
    store.setCurrent(f.id);
  };
  const remove = (d: Doc) =>
    Alert.alert('Remove from shelf?', d.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => { store.removeDoc(d.id); deleteDocFiles(d.id, d.kind === 'pdf' ? d.uri : ''); } },
    ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 18 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View>
          <T variant="label">{dateLabel}</T>
          <T variant="title">Today's reading</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => go({ name: 'settings' })} style={{ width: 44, height: 44, borderWidth: 2, borderColor: ink, borderRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: white }}>
          <Icon name="gear" size={20} />
        </Pressable>
      </View>

      <MoodPanel mood={mood} line={lineFor(mood, t.left)} />

      <Panel style={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 40, color: ink }}>
            {t.minutes}
            <Text style={{ fontSize: 18, color: muted }}> / {t.goal} min</Text>
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="flame" size={16} />
            <T variant="small" style={{ color: ink }}>{t.streak}-day streak</T>
          </View>
        </View>
        <ProgressBar value={t.minutes / t.goal} color={moods[mood].color} />
        <T variant="small">{t.left > 0 ? 'Your phone stays locked in a session until the time is up.' : 'Goal met. Your phone is free.'}</T>
        <InkButton label="Start focus session" icon={<Icon name="lock" size={18} color={paper} />} onPress={() => go({ name: 'tab', tab: 'focus' })} />
      </Panel>

      {current ? (
        <View style={{ gap: 10 }}>
          <T variant="h2">Continue reading</T>
          <Panel style={{ padding: 14, gap: 10 }}>
            <T variant="label" style={{ color: muted }}>{current.source.toUpperCase()}</T>
            <T variant="h2" numberOfLines={3}>{current.title}</T>
            <T variant="small">{current.authors}{current.year ? ` · ${current.year}` : ''}</T>
            {current.numPages ? (
              <View style={{ gap: 4 }}>
                <ProgressBar value={current.page / current.numPages} />
                <T variant="small">Page {current.page} of {current.numPages}</T>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <InkButton style={{ flex: 1 }} label="Read" icon={<Icon name="doc" size={18} color={paper} />} onPress={() => go({ name: 'reader', docId: current.id })} />
              <InkButton style={{ flex: 1 }} kind="paper" label="Listen" icon={<Icon name="headphones" size={18} />} onPress={() => go({ name: 'listen', docId: current.id })} />
            </View>
          </Panel>
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T variant="h2">Your shelf</T>
          <InkButton kind="paper" label="Add PDF" icon={<Icon name="plus" size={16} />} onPress={add} style={{ minHeight: 44, paddingHorizontal: 12 }} />
        </View>
        {store.docs.length === 0 ? (
          <Panel style={{ padding: 16, gap: 10 }}>
            <T>Your shelf is empty. Add a PDF from your phone, or find papers on a topic.</T>
            <InkButton kind="paper" label="Find papers" icon={<Icon name="search" size={16} />} onPress={() => go({ name: 'tab', tab: 'discover' })} />
          </Panel>
        ) : (
          store.docs.map((d) => (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              accessibilityHint="Opens the reader. Long press to remove."
              onPress={() => { store.setCurrent(d.id); go({ name: 'reader', docId: d.id }); }}
              onLongPress={() => remove(d)}
            >
              <Panel shadow={3} style={{ padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Icon name={d.kind === 'pdf' ? 'doc' : 'globe'} size={22} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: ink }}>{d.title}</Text>
                  <T variant="small" numberOfLines={1}>{d.authors} · {d.source}{d.textReady ? '' : d.kind === 'pdf' ? ' · preparing audio…' : ''}</T>
                </View>
                {d.numPages ? <T variant="small">p. {d.page}/{d.numPages}</T> : null}
              </Panel>
            </Pressable>
          ))
        )}
      </View>

      <WeekStrip />
    </ScrollView>
  );
}

function WeekStrip() {
  const { days, settings } = useStore();
  const items = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const m = minutesOn(days, dayKey(d), settings.countListening);
    return { label: d.toLocaleDateString('en-GB', { weekday: 'narrow' }), m, met: m >= settings.goalMin };
  });
  return (
    <View style={{ gap: 10 }}>
      <T variant="h2">This week</T>
      <Panel tint={moods.cyber.tint} style={{ padding: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
        {items.map((it, i) => (
          <View key={i} style={{ alignItems: 'center', gap: 4 }} accessibilityLabel={`${it.m} minutes`}>
            <View style={{ width: 30, height: 30, borderWidth: 2, borderColor: ink, backgroundColor: it.met ? ink : white, alignItems: 'center', justifyContent: 'center' }}>
              {it.met ? <Icon name="check" size={16} color={moods.cyber.color} stroke={3} /> : <Text style={{ fontFamily: fonts.bodyBold, fontSize: 10, color: ink }}>{it.m}</Text>}
            </View>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: ink }}>{it.label}</Text>
          </View>
        ))}
      </Panel>
    </View>
  );
}
