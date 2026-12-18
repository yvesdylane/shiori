import { MoodId } from '../theme';

export type Moment =
  | { screen: 'home'; minutesToday: number; goal: number; missedYesterday: boolean; hour: number }
  | { screen: 'discover' }
  | { screen: 'stats' }
  | { screen: 'session-setup' }
  | { screen: 'reading'; locked: boolean; strict: boolean }
  | { screen: 'listening'; hour: number }
  | { screen: 'missed' };

/** The app picks its mood from the moment, like a scene change in an anime. */
export function moodFor(m: Moment): MoodId {
  switch (m.screen) {
    case 'discover':
      return 'mysterious';
    case 'stats':
      return 'cyber';
    case 'session-setup':
      return 'angry';
    case 'reading':
      return m.locked && m.strict ? 'angry' : 'calm';
    case 'listening':
      return 'focused';
    case 'missed':
      return 'crying';
    case 'home': {
      if (m.minutesToday >= m.goal) return 'calm';
      if (m.missedYesterday && m.minutesToday === 0) return 'crying';
      if (m.hour >= 21 || m.hour < 6) return 'tired';
      if (m.minutesToday > 0) return 'focused';
      return 'calm';
    }
  }
}

export function lineFor(mood: MoodId, left: number): string {
  switch (mood) {
    case 'tired':
      return left > 0 ? `Long day? Even ${Math.min(left, 10)} minutes counts. Or just listen.` : 'Done for today. Rest well.';
    case 'crying':
      return 'Yesterday slipped. Read a little today and keep going.';
    case 'angry':
      return 'No escape until the goal is met. Let’s go.';
    case 'focused':
      return left > 0 ? `Good pace. ${left} minutes to go.` : 'Goal met. Anything more is a bonus.';
    case 'mysterious':
      return 'What shall we uncover today?';
    case 'cyber':
      return 'Your reading, as data.';
    case 'calm':
    default:
      return left > 0 ? `${left} minutes left today. One page at a time.` : 'Goal met. Your phone is free.';
  }
}
