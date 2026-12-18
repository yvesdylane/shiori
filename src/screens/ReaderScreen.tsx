import React, { useCallback } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '../components/Icon';
import { ArticleView, PdfView } from '../components/PdfView';
import { InkButton, T } from '../components/ui';
import { saveText } from '../lib/files';
import { useStore } from '../lib/store';
import { useTicker } from '../lib/useTicker';
import { ink, paper, white } from '../theme';

export function ReaderScreen({ docId, onBack, onListen, onTick }: { docId: string; onBack?: () => void; onListen?: () => void; onTick: (sec: number) => void }) {
  const store = useStore();
  const doc = store.docs.find((d) => d.id === docId);
  useTicker(!!doc, onTick);
  const onPage = useCallback((p: number) => store.updateDoc(docId, { page: p }), [docId]);
  const onMeta = useCallback((n: number) => store.updateDoc(docId, { numPages: n }), [docId]);
  if (!doc) return <T style={{ padding: 20 }}>This document is no longer on your shelf.</T>;

  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 2, borderColor: ink, backgroundColor: white }}>
        {onBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="back" />
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>
          <T numberOfLines={1} style={{ fontFamily: 'ShipporiMinchoB1_800ExtraBold' }}>{doc.title}</T>
          <T variant="small">{doc.numPages ? `Page ${doc.page} of ${doc.numPages}` : doc.source}</T>
        </View>
        {onListen ? <InkButton kind="paper" label="Listen" icon={<Icon name="headphones" size={16} />} onPress={onListen} style={{ minHeight: 44, paddingHorizontal: 12 }} /> : null}
      </View>
      {doc.kind === 'pdf' ? (
        <PdfView uri={doc.uri} startPage={doc.page} onPage={onPage} onMeta={onMeta} />
      ) : (
        <ArticleView
          url={doc.uri}
          onText={(t) => {
            if (!doc.textReady) saveText(doc.id, [t]).then(() => store.updateDoc(doc.id, { textReady: true }));
          }}
        />
      )}
    </View>
  );
}
