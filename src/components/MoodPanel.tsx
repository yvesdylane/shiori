import React from 'react';
import { Text, View } from 'react-native';
import { fonts, ink, MoodId, moods } from '../theme';
import { Mascot } from './Mascot';
import { Bubble, Panel } from './ui';

/** The one tinted panel per screen: Shiori, a line, and the mood's word. */
export function MoodPanel({ mood, line, size = 92, children }: { mood: MoodId; line: string; size?: number; children?: React.ReactNode }) {
  const m = moods[mood];
  return (
    <Panel tint={m.tint} style={{ padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Mascot mood={mood} size={size} />
        <View style={{ flex: 1, gap: 6 }}>
          <Bubble text={line} />
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 2, color: ink }}>{m.name.toUpperCase()}</Text>
          {children}
        </View>
        <VerticalWord text={m.jp} />
      </View>
    </Panel>
  );
}

/** Vertical Japanese word, stacked one character per line (RN has no writing-mode). */
export function VerticalWord({ text, size = 22 }: { text: string; size?: number }) {
  return (
    <View style={{ alignItems: 'center', alignSelf: 'stretch', justifyContent: 'flex-start', borderLeftWidth: 2, borderColor: ink, paddingLeft: 8 }}>
      {[...text].map((c, i) => (
        <Text key={i} accessible={false} style={{ fontFamily: fonts.title, fontSize: size, lineHeight: size * 1.2, color: ink }}>
          {c}
        </Text>
      ))}
    </View>
  );
}
