// Shiori design system: manga-panel paper and ink, with one mood colour per moment.
export const ink = '#1B1A17';
export const paper = '#F4F1EA';
export const white = '#FFFFFF';
export const muted = '#5A564E';
export const line = '#9B958A';

export const fonts = {
  title: 'ShipporiMinchoB1_800ExtraBold',
  titleSemi: 'ShipporiMinchoB1_800ExtraBold',
  body: 'ZenKakuGothicNew_400Regular',
  bodyMedium: 'ZenKakuGothicNew_400Regular',
  bodyBold: 'ZenKakuGothicNew_700Bold',
};

export type MoodId = 'tired' | 'angry' | 'crying' | 'calm' | 'focused' | 'mysterious' | 'cyber';

export type Mood = {
  id: MoodId;
  jp: string;
  romaji: string;
  name: string;
  color: string;
  tint: string;
};

export const moods: Record<MoodId, Mood> = {
  tired: { id: 'tired', jp: '大丈夫', romaji: 'daijōbu', name: 'Tired, but okay', color: '#F2B8C6', tint: '#FBE3EA' },
  angry: { id: 'angry', jp: '本気', romaji: 'honki', name: 'Fired up', color: '#E0483D', tint: '#F6C9C4' },
  crying: { id: 'crying', jp: 'また明日', romaji: 'mata ashita', name: 'Sad, not beaten', color: '#F5D347', tint: '#FBEDB0' },
  calm: { id: 'calm', jp: '静か', romaji: 'shizuka', name: 'Calm and cool', color: '#7CCBE3', tint: '#D6EEF6' },
  focused: { id: 'focused', jp: '集中', romaji: 'shūchū', name: 'Calm and focused', color: '#4C6FD1', tint: '#CBD6F3' },
  mysterious: { id: 'mysterious', jp: '謎', romaji: 'nazo', name: 'Mysterious, playful', color: '#9B6CC4', tint: '#E3D5F0' },
  cyber: { id: 'cyber', jp: '記録', romaji: 'kiroku', name: 'System mode', color: '#FFC700', tint: '#FFEB99' },
};

/** Hard offset shadow, the manga panel look. Android uses elevation poorly for this, so we draw it as a View behind. */
export const panel = {
  backgroundColor: white,
  borderWidth: 2,
  borderColor: ink,
  borderRadius: 4,
} as const;
