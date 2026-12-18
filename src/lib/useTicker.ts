import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/** Calls onTick(seconds) every `every` seconds while active and the app is in front. */
export function useTicker(active: boolean, onTick: (seconds: number) => void, every = 5) {
  const cb = useRef(onTick);
  cb.current = onTick;
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      if (AppState.currentState === 'active') cb.current(every);
    }, every * 1000);
    return () => clearInterval(id);
  }, [active, every]);
}
