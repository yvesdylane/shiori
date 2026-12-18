import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Text, TextInput, View } from 'react-native';
import { Icon } from '../components/Icon';
import { MoodPanel } from '../components/MoodPanel';
import { Chip, InkButton, Panel, T } from '../components/ui';
import { downloadPdf } from '../lib/files';
import { searchTopic, SearchFilter, SearchResult } from '../lib/search';
import { useStore } from '../lib/store';
import { fonts, ink, muted, paper, white } from '../theme';

const ideas = ['transformers', 'sleep and memory', 'climate tipping points', 'reinforcement learning', 'CRISPR'];

export function DiscoverScreen({ openDoc }: { openDoc: (id: string) => void }) {
  const store = useStore();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState<Record<string, 'saving' | 'error' | undefined>>({});

  const run = async (topic = q, f = filter) => {
    if (!topic.trim()) return;
    setQ(topic);
    setBusy(true);
    setErrors([]);
    const r = await searchTopic(topic, f);
    setResults(r.results);
    setErrors(r.errors);
    setBusy(false);
  };

  const save = async (r: SearchResult) => {
    if (store.docs.some((d) => d.id === r.id)) return openDoc(r.id);
    if (r.pdfUrl) {
      setSaving((s) => ({ ...s, [r.id]: 'saving' }));
      try {
        const uri = await downloadPdf(r.id, r.pdfUrl);
        store.addDoc({ id: r.id, title: r.title, authors: r.authors, year: r.year, source: r.source, kind: 'pdf', uri, pageUrl: r.pageUrl });
        setSaving((s) => ({ ...s, [r.id]: undefined }));
        return;
      } catch {
        setSaving((s) => ({ ...s, [r.id]: 'error' }));
        if (!r.pageUrl) return;
      }
    }
    if (r.pageUrl) {
      store.addDoc({ id: r.id, title: r.title, authors: r.authors, year: r.year, source: r.source, kind: 'web', uri: r.pageUrl, pageUrl: r.pageUrl });
    }
  };

  const header = (
    <View style={{ gap: 16, paddingBottom: 8 }}>
      <T variant="title">Discover</T>
      <MoodPanel mood="mysterious" line="Give me a topic. I’ll find free papers and articles." size={80} />
      <Panel style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 12 }}>
        <Icon name="search" size={20} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => run()}
          placeholder="A topic, e.g. attention in transformers"
          placeholderTextColor={muted}
          returnKeyType="search"
          accessibilityLabel="Topic"
          style={{ flex: 1, minHeight: 52, paddingHorizontal: 10, fontFamily: fonts.body, fontSize: 15, color: ink }}
        />
        <InkButton label="Find" onPress={() => run()} style={{ borderRadius: 0, borderWidth: 0, minHeight: 52 }} />
      </Panel>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['all', 'papers', 'articles'] as SearchFilter[]).map((f) => (
          <Chip key={f} label={f === 'all' ? 'All' : f === 'papers' ? 'Papers' : 'Journal articles'} on={filter === f} onPress={() => { setFilter(f); if (results) run(q, f); }} />
        ))}
      </View>
      {!results && !busy ? (
        <View style={{ gap: 8 }}>
          <T variant="label">TRY</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ideas.map((i) => <Chip key={i} label={i} on={false} onPress={() => run(i)} />)}
          </View>
          <T variant="small">Sources: arXiv and OpenAlex. Only open-access results are shown, so everything here is free to read.</T>
        </View>
      ) : null}
      {busy ? <ActivityIndicator color={ink} size="large" /> : null}
      {errors.length ? <T variant="small">Some sources did not answer: {errors.join('; ')}</T> : null}
      {results && !busy ? <T variant="label">{results.length} RESULTS</T> : null}
    </View>
  );

  return (
    <FlatList
      data={busy ? [] : results ?? []}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={header}
      contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 14 }}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item: r }) => {
        const saved = store.docs.some((d) => d.id === r.id);
        const st = saving[r.id];
        return (
          <Panel style={{ padding: 14, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <View style={{ backgroundColor: ink, paddingHorizontal: 6, paddingVertical: 2 }}>
                <Text style={{ color: paper, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1 }}>{r.source.toUpperCase()}</Text>
              </View>
              <T variant="small">{r.kind}{r.year ? ` · ${r.year}` : ''}{r.citations ? ` · ${r.citations} citations` : ''}</T>
            </View>
            <T variant="h2">{r.title}</T>
            <T variant="small">{r.authors}</T>
            {r.abstract ? <T variant="small" numberOfLines={4} style={{ color: ink }}>{r.abstract}</T> : null}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <InkButton
                style={{ flex: 1 }}
                label={saved ? 'Open' : st === 'saving' ? 'Saving…' : r.pdfUrl ? 'Save PDF' : 'Save article'}
                disabled={st === 'saving'}
                icon={saved ? <Icon name="check" size={16} color={paper} /> : undefined}
                onPress={() => save(r)}
              />
              {r.pageUrl ? <InkButton kind="paper" label="Web page" onPress={() => Linking.openURL(r.pageUrl!)} /> : null}
            </View>
            {st === 'error' ? <T variant="small">The PDF could not be downloaded, so it was saved as a web article.</T> : null}
          </Panel>
        );
      }}
      style={{ backgroundColor: 'transparent' }}
      ListEmptyComponent={results && !busy ? <T>No open-access results. Try a broader topic.</T> : undefined}
    />
  );
}
