import AsyncStorage from '@react-native-async-storage/async-storage';

import { APP_CONFIG } from '@/constants/app';

const key = (name: string) => `${APP_CONFIG.storagePrefix}:${name}`;

/** Reads a JSON value; returns the fallback on a missing key or corrupt data. */
export async function readJSON<T>(name: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key(name));
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJSON<T>(name: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key(name), JSON.stringify(value));
}

export async function removeKey(name: string): Promise<void> {
  await AsyncStorage.removeItem(key(name));
}

export async function clearAppStorage(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const mine = keys.filter((k) => k.startsWith(`${APP_CONFIG.storagePrefix}:`));
  if (mine.length) await AsyncStorage.multiRemove(mine);
}
