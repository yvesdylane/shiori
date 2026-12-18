import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ink } from '../theme';

export type IconName = 'home' | 'search' | 'lock' | 'headphones' | 'plus' | 'back' | 'play' | 'pause' | 'rew' | 'fwd' | 'flame' | 'gear' | 'trash' | 'doc' | 'globe' | 'check';

export function Icon({ name, size = 22, color = ink, stroke = 2 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const p = { fill: 'none', stroke: color, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' && <Path {...p} d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />}
      {name === 'search' && (<><Circle {...p} cx={11} cy={11} r={7} /><Path {...p} d="M20 20l-4-4" /></>)}
      {name === 'lock' && (<><Rect {...p} x={5} y={11} width={14} height={10} rx={2} /><Path {...p} d="M8 11V7a4 4 0 0 1 8 0v4" /></>)}
      {name === 'headphones' && (<><Path {...p} d="M4 14v-2a8 8 0 0 1 16 0v2" /><Rect {...p} x={3} y={14} width={4} height={6} rx={1.5} /><Rect {...p} x={17} y={14} width={4} height={6} rx={1.5} /></>)}
      {name === 'plus' && <Path {...p} d="M12 5v14M5 12h14" />}
      {name === 'back' && <Path {...p} d="M15 6l-6 6 6 6" />}
      {name === 'play' && <Path d="M8 5v14l11-7z" fill={color} />}
      {name === 'pause' && <Path d="M7 5h4v14H7zM13 5h4v14h-4z" fill={color} />}
      {name === 'rew' && <Path {...p} d="M11 7l-5 5 5 5M18 7l-5 5 5 5" />}
      {name === 'fwd' && <Path {...p} d="M13 7l5 5-5 5M6 7l5 5-5 5" />}
      {name === 'flame' && <Path {...p} d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 3 1 0-2-1-3 0-5z" />}
      {name === 'gear' && (<><Circle {...p} cx={12} cy={12} r={3} /><Path {...p} d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>)}
      {name === 'trash' && <Path {...p} d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />}
      {name === 'doc' && <Path {...p} d="M6 3h8l4 4v14H6zM14 3v4h4" />}
      {name === 'globe' && (<><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>)}
      {name === 'check' && <Path {...p} d="M5 12l5 5 9-10" />}
    </Svg>
  );
}
