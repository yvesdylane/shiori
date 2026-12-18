import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

type Native = {
  start(): Promise<boolean>;
  stop(): Promise<boolean>;
  isLocked(): boolean;
  isDeviceOwner(): boolean;
  openHomeSettings(): void;
};

const native = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('FocusLock') : null;

/**
 * Android lock task mode.
 * - Normal install: screen pinning. Android asks once to confirm, and the phone stays on Shiori.
 * - Device owner install (one adb command, see README): true kiosk, no way out, no prompt.
 */
export const FocusLock = {
  available: !!native,
  async start(): Promise<boolean> {
    try { return native ? await native.start() : false; } catch { return false; }
  },
  async stop(): Promise<boolean> {
    try { return native ? await native.stop() : false; } catch { return false; }
  },
  isLocked(): boolean {
    try { return native ? native.isLocked() : false; } catch { return false; }
  },
  isStrictCapable(): boolean {
    try { return native ? native.isDeviceOwner() : false; } catch { return false; }
  },
};
