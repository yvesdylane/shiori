import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { fonts, ink, muted, paper, white } from '../theme';

/** Screentone dots, used to tint one panel per screen. */
export function Screentone({ color, dot = 'rgba(27,26,23,0.16)' }: { color: string; dot?: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <Pattern id="tone" width={6} height={6} patternUnits="userSpaceOnUse">
          <Circle cx={3} cy={3} r={1.2} fill={dot} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={color} />
      <Rect width="100%" height="100%" fill="url(#tone)" />
    </Svg>
  );
}

/** A manga panel: 2px ink border with a hard offset shadow. */
export function Panel({ children, style, shadow = 4, tint }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; shadow?: number; tint?: string }) {
  return (
    <View style={{ marginRight: shadow, marginBottom: shadow }}>
      <View style={[StyleSheet.absoluteFill, { top: shadow, left: shadow, right: -shadow, bottom: -shadow, backgroundColor: ink, borderRadius: 4 }]} />
      <View style={[styles.panel, style]}>
        {tint ? <Screentone color={tint} /> : null}
        {children}
      </View>
    </View>
  );
}

export function T({ style, children, variant = 'body', ...rest }: { style?: StyleProp<TextStyle>; children: React.ReactNode; variant?: 'title' | 'h2' | 'body' | 'label' | 'small' | 'jp'; numberOfLines?: number }) {
  return (
    <Text style={[styles[variant], style]} {...rest}>
      {children}
    </Text>
  );
}

export function InkButton({ label, onPress, disabled, kind = 'ink', style, icon, accessibilityLabel }: { label: string; onPress: () => void; disabled?: boolean; kind?: 'ink' | 'paper'; style?: StyleProp<ViewStyle>; icon?: React.ReactNode; accessibilityLabel?: string }) {
  const isInk = kind === 'ink';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        isInk ? { backgroundColor: ink, borderColor: ink } : { backgroundColor: white, borderColor: ink },
        pressed && { transform: [{ translateX: 2 }, { translateY: 2 }] },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.btnText, { color: isInk ? paper : ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[styles.chip, on ? { backgroundColor: ink } : { backgroundColor: white }]}
    >
      <Text style={[styles.chipText, { color: on ? paper : ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Bubble({ text }: { text: string }) {
  return (
    <View style={styles.bubble}>
      <Text style={styles.bubbleText}>{text}</Text>
      <View style={styles.bubbleTail} />
    </View>
  );
}

export function ProgressBar({ value, color = ink }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={styles.track}>
      <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: color }} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: white, borderWidth: 2, borderColor: ink, borderRadius: 4, overflow: 'hidden' },
  title: { fontFamily: fonts.title, fontSize: 30, color: ink, lineHeight: 36 },
  h2: { fontFamily: fonts.title, fontSize: 19, color: ink, lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 15, color: ink, lineHeight: 22 },
  label: { fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 2, color: ink },
  small: { fontFamily: fonts.body, fontSize: 13, color: muted, lineHeight: 18 },
  jp: { fontFamily: fonts.title, fontSize: 22, color: ink, letterSpacing: 4 },
  btn: { minHeight: 52, paddingHorizontal: 20, borderWidth: 2, borderRadius: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { fontFamily: fonts.bodyBold, fontSize: 15 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderWidth: 2, borderColor: ink, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 14 },
  bubble: { backgroundColor: white, borderWidth: 2, borderColor: ink, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 10 },
  bubbleText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: ink, lineHeight: 20 },
  bubbleTail: { position: 'absolute', left: 26, bottom: -9, width: 14, height: 14, backgroundColor: white, borderRightWidth: 2, borderBottomWidth: 2, borderColor: ink, transform: [{ rotate: '45deg' }] },
  track: { height: 10, borderWidth: 2, borderColor: ink, backgroundColor: white, borderRadius: 2, overflow: 'hidden' },
});
