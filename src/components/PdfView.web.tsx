// Web preview stand-ins. The real app uses react-native-webview on Android.
import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { fonts, ink, muted, paper } from '../theme';

export function PdfView({ startPage, onPage, onMeta }: { uri: string; startPage: number; onPage: (p: number) => void; onMeta?: (n: number) => void; onError?: (m: string) => void }) {
  useEffect(() => { onMeta?.(15); onPage(startPage); }, []);
  return (
    <View style={{ flex: 1, backgroundColor: paper, alignItems: 'center', padding: 14 }}>
      <View style={{ width: '100%', flex: 1, backgroundColor: '#fff', borderWidth: 2, borderColor: ink, padding: 22, gap: 10 }}>
        <Text style={{ fontFamily: fonts.title, fontSize: 20, color: ink }}>3 Model Architecture</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 13, color: ink, lineHeight: 20 }}>
          Most competitive neural sequence transduction models have an encoder-decoder structure. Here, the encoder maps an input sequence of symbol representations to a sequence of continuous representations…
        </Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: muted }}>(PDF pages render here on the phone)</Text>
      </View>
    </View>
  );
}

export function PdfTextExtractor({ onDone }: { uri: string; onDone: (pages: string[]) => void; onError: (m: string) => void }) {
  useEffect(() => { onDone(['Preview text. On the phone, the PDF text is read aloud here.']); }, []);
  return null;
}

export function ArticleView({ url }: { url: string; onText: (t: string) => void }) {
  return <Text style={{ padding: 20 }}>Article: {url}</Text>;
}
