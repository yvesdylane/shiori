import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { ink, MoodId, moods } from '../theme';

const labels: Record<MoodId, string> = {
  tired: 'tired but okay',
  angry: 'fired up',
  crying: 'crying',
  calm: 'calm',
  focused: 'focused',
  mysterious: 'mysterious and playful',
  cyber: 'in system mode',
};

/** Shiori, the bookmark companion. Original character, seven faces. */
export function Mascot({ mood, size = 120 }: { mood: MoodId; size?: number }) {
  const w = size;
  const h = Math.round(size * 1.25);
  const s = { fill: 'none', stroke: ink, strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={w} height={h} viewBox="0 0 120 150" accessibilityLabel={`Shiori the bookmark, ${labels[mood]}`}>
      {mood === 'focused' && (
        <G>
          <Ellipse cx={60} cy={9} rx={26} ry={6} fill="none" stroke="#9CC8FF" strokeWidth={6} opacity={0.6} />
          <Ellipse cx={60} cy={9} rx={26} ry={6} fill="none" stroke="#FFFFFF" strokeWidth={2.5} />
        </G>
      )}
      <G transform="translate(0 14)">
        <Path d="M20 22 Q20 8 34 8 H86 Q100 8 100 22 V128 L60 106 L20 128 Z" fill={moods[mood].color} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M28 22 Q28 16 34 16 H50" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.55} />
        {mood === 'tired' && (
          <G>
            <Path {...s} d="M35 50 H51 M69 50 H85" />
            <Path {...s} fill={ink} d="M37 50 Q43 58 49 50 Z M71 50 Q77 58 83 50 Z" />
            <Path {...s} strokeWidth={1.5} opacity={0.6} d="M37 62 Q43 65 49 62 M71 62 Q77 65 83 62" />
            <Path {...s} d="M50 78 Q55 74 60 78 Q65 82 70 78" />
            <Path {...s} strokeWidth={2} fill="#CFEAF6" d="M95 26 Q102 37 95 42 Q88 37 95 26 Z" />
          </G>
        )}
        {mood === 'angry' && (
          <G>
            <Path {...s} strokeWidth={4.5} d="M32 40 L51 48 M88 40 L69 48" />
            <Circle cx={43} cy={56} r={4.5} fill={ink} />
            <Circle cx={77} cy={56} r={4.5} fill={ink} />
            <Circle cx={44.5} cy={54.5} r={1.4} fill="#FF5A4E" />
            <Circle cx={78.5} cy={54.5} r={1.4} fill="#FF5A4E" />
            <Rect x={47} y={70} width={26} height={11} rx={2} fill="#FFFFFF" stroke={ink} strokeWidth={3} />
            <Path {...s} strokeWidth={1.5} d="M47 75.5 H73 M54 70 V81 M60 70 V81 M66 70 V81" />
            <Path {...s} stroke="#C8322B" d="M82 13 Q85 18 79 19 M92 13 Q89 18 95 19 M79 27 Q85 28 82 33 M95 27 Q89 28 92 33" />
          </G>
        )}
        {mood === 'crying' && (
          <G>
            <Path {...s} d="M36 47 L47 53 L36 59 M84 47 L73 53 L84 59" />
            <Path {...s} stroke="#6EC3E8" strokeWidth={6} opacity={0.9} d="M42 61 Q38 82 43 102 M78 61 Q82 82 77 102" />
            <Ellipse cx={60} cy={80} rx={9} ry={11} fill={ink} />
            <Ellipse cx={60} cy={86} rx={5.5} ry={3.5} fill="#E58A8A" />
          </G>
        )}
        {mood === 'calm' && (
          <G>
            <Path {...s} d="M35 52 Q43 58 51 52 M69 52 Q77 58 85 52" />
            <Path {...s} d="M53 72 Q60 77 67 72" />
            <Circle cx={35} cy={65} r={5} fill="#F4A7B9" opacity={0.55} />
            <Circle cx={85} cy={65} r={5} fill="#F4A7B9" opacity={0.55} />
            <Path {...s} strokeWidth={1.5} fill="#FFFFFF" d="M94 16 L96.5 23.5 L104 26 L96.5 28.5 L94 36 L91.5 28.5 L84 26 L91.5 23.5 Z" />
          </G>
        )}
        {mood === 'focused' && (
          <G>
            <Path {...s} d="M34 41 H52 M68 41 H86" />
            <Ellipse cx={43} cy={54} rx={6.5} ry={7.5} fill="#FFFFFF" stroke={ink} strokeWidth={3} />
            <Ellipse cx={77} cy={54} rx={6.5} ry={7.5} fill="#FFFFFF" stroke={ink} strokeWidth={3} />
            <Circle cx={44} cy={55} r={3.2} fill={ink} />
            <Circle cx={78} cy={55} r={3.2} fill={ink} />
            <Path {...s} d="M53 76 H67" />
          </G>
        )}
        {mood === 'mysterious' && (
          <G>
            <Path {...s} d="M35 54 Q43 48 51 54" />
            <Path {...s} d="M68 51 Q77 46 86 51" />
            <Circle cx={77} cy={55} r={3.4} fill="#C8322B" />
            <Path {...s} fill={ink} d="M42 70 Q60 88 78 70 Q60 77 42 70 Z" />
            <Path d="M89 62 L93 68 L89 74 L85 68 Z" fill="#C8322B" />
            <Path d="M31 62 L32.5 66 L36.5 66.5 L33.5 69 L34.5 73 L31 71 L27.5 73 L28.5 69 L25.5 66.5 L29.5 66 Z" fill={ink} />
          </G>
        )}
        {mood === 'cyber' && (
          <G>
            <Rect x={29} y={44} width={62} height={20} rx={10} fill={ink} />
            <Circle cx={45} cy={54} r={4.5} fill="#FFC700" />
            <Circle cx={75} cy={54} r={4.5} fill="#FFC700" />
            <Path {...s} d="M54 78 H66" />
            <Path {...s} strokeWidth={2} d="M26 94 H38 V102 M94 88 H84 V96" />
            <Circle cx={38} cy={104} r={2.5} fill={ink} />
            <Circle cx={84} cy={98} r={2.5} fill={ink} />
          </G>
        )}
      </G>
    </Svg>
  );
}
