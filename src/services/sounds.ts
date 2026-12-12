import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import type { BackgroundSound, TimerSound } from '@/features/timer';

/* All sounds are original, generated for this app (see README). */
const TIMER_SOURCES: Record<Exclude<TimerSound, 'none'>, number> = {
  chime: require('../../assets/sounds/chime.wav'),
  bell: require('../../assets/sounds/bell.wav'),
  digital: require('../../assets/sounds/digital.wav'),
};

const BACKGROUND_SOURCES: Record<Exclude<BackgroundSound, 'none'>, number> = {
  rain: require('../../assets/sounds/bg_rain.wav'),
  white: require('../../assets/sounds/bg_white.wav'),
  brown: require('../../assets/sounds/bg_brown.wav'),
};

export const TIMER_SOUND_OPTIONS: readonly { value: TimerSound; label: string }[] = [
  { value: 'chime', label: 'Chime' },
  { value: 'bell', label: 'Bell' },
  { value: 'digital', label: 'Digital' },
  { value: 'none', label: 'None' },
];

export const BACKGROUND_SOUND_OPTIONS: readonly { value: BackgroundSound; label: string }[] = [
  { value: 'none', label: 'Off' },
  { value: 'rain', label: 'Rain' },
  { value: 'white', label: 'White noise' },
  { value: 'brown', label: 'Brown noise' },
];

let modeSet = false;
async function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  try {
    // Mix with other audio (e.g. the user's music) rather than stopping it.
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' });
  } catch {
    // Not supported on this platform.
  }
}

let effect: AudioPlayer | null = null;

export async function playTimerSound(sound: TimerSound): Promise<void> {
  if (sound === 'none') return;
  try {
    await ensureMode();
    effect?.remove();
    effect = createAudioPlayer(TIMER_SOURCES[sound]);
    effect.play();
  } catch {
    // Audio unavailable; the notification still alerts the user.
  }
}

let ambient: { player: AudioPlayer; sound: BackgroundSound } | null = null;

/** Starts, switches or stops the looping background sound. */
export async function setBackgroundSound(sound: BackgroundSound, volume: number): Promise<void> {
  try {
    if (sound === 'none') {
      ambient?.player.remove();
      ambient = null;
      return;
    }
    await ensureMode();
    if (!ambient || ambient.sound !== sound) {
      ambient?.player.remove();
      const player = createAudioPlayer(BACKGROUND_SOURCES[sound]);
      player.loop = true;
      ambient = { player, sound };
    }
    ambient.player.volume = Math.max(0, Math.min(1, volume));
    if (!ambient.player.playing) ambient.player.play();
  } catch {
    ambient = null;
  }
}
