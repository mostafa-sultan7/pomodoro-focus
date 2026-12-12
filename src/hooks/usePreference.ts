import { useCallback, useEffect, useState } from 'react';

import { readJSON, writeJSON } from '@/lib/storage';

type Listener = (value: unknown) => void;
const listeners = new Map<string, Set<Listener>>();

/**
 * A persisted preference shared across every screen that uses the same key.
 * Returns [value, setValue, ready].
 */
export function usePreference<T>(key: string, fallback: T): [T, (v: T) => void, boolean] {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    readJSON<T>(key, fallback).then((v) => {
      if (alive) {
        setValue(v);
        setReady(true);
      }
    });
    const set = listeners.get(key) ?? new Set<Listener>();
    const l: Listener = (v) => setValue(v as T);
    set.add(l);
    listeners.set(key, set);
    return () => {
      alive = false;
      set.delete(l);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (v: T) => {
      void writeJSON(key, v);
      listeners.get(key)?.forEach((l) => l(v));
    },
    [key],
  );

  return [value, update, ready];
}
