"""Generates the original sound assets in assets/sounds (no third-party audio).

Usage: python3 scripts/generate-sounds.py assets/sounds   (requires numpy)
"""
import sys, wave
import numpy as np

out = sys.argv[1]
SR = 22050
rng = np.random.default_rng(7)

def save(name, x, sr=SR):
    x = np.clip(x, -1, 1)
    data = (x * 32767 * 0.9).astype('<i2').tobytes()
    with wave.open(f'{out}/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(data)

def env(n, attack=0.005, decay=1.0):
    t = np.arange(n) / SR
    a = np.minimum(1, t / attack)
    return a * np.exp(-t / decay)

# Chime: two soft bell-like sine notes (C6, then E6 + G6).
def note(freqs, dur, decay):
    n = int(SR * dur); t = np.arange(n) / SR
    s = sum(np.sin(2*np.pi*f*t) * g for f, g in freqs)
    return s * env(n, decay=decay)
chime = np.zeros(int(SR * 1.8))
a = note([(1046.5, .6), (2093, .15)], 1.2, .35); chime[:len(a)] += a
b = note([(1318.5, .5), (1568, .3), (2637, .1)], 1.5, .45); off = int(SR*.25); chime[off:off+len(b)] += b
save('chime', chime / np.abs(chime).max() * 0.8)

# Bell: inharmonic partials with long decay.
n = int(SR * 3); t = np.arange(n) / SR
f0 = 523.25
partials = [(0.56, .3, 1.6), (0.92, .2, 1.2), (1.0, 1.0, 1.4), (1.19, .4, .9), (1.71, .3, .7), (2.0, .25, .6), (2.74, .15, .4), (3.0, .1, .35)]
bell = sum(g * np.sin(2*np.pi*f0*r*t) * np.exp(-t/d) for r, g, d in partials) * np.minimum(1, t/0.003)
save('bell', bell / np.abs(bell).max() * 0.8)

# Digital: three short square-ish beeps.
beep_n = int(SR * .12); tt = np.arange(beep_n) / SR
beep = np.tanh(3*np.sin(2*np.pi*880*tt)) * np.minimum(1, np.minimum(tt, tt[::-1]) / .005) * .5
gap = np.zeros(int(SR * .1))
save('digital', np.concatenate([beep, gap, beep, gap, beep, np.zeros(int(SR*.2))]))

# Background loops (12 s), made seamless by cross-fading the tail into the head.
L = SR * 12; F = SR // 2
def loopify(x):
    x = x[:L + F].copy()
    fade = np.linspace(0, 1, F)
    x[:F] = x[:F] * fade + x[L:L+F] * (1 - fade)
    return x[:L]

def norm(x, peak=.6): return x / np.abs(x).max() * peak

white = rng.normal(0, 1, L + F)
# Gentle low-pass so it is less harsh than raw white noise.
k = np.ones(3) / 3
save('bg_white', norm(loopify(np.convolve(white, k, 'same')), .35))

brown = np.cumsum(rng.normal(0, 1, L + F))
brown = brown - np.convolve(brown, np.ones(SR // 2) / (SR // 2), 'same')  # remove drift
save('bg_brown', norm(loopify(brown), .55))

# Rain: soft filtered noise bed plus random droplets.
bed = np.convolve(rng.normal(0, 1, L + F), np.ones(6) / 6, 'same') * .25
drops = np.zeros(L + F)
for _ in range(int(12 * 90)):
    pos = rng.integers(0, L + F - 400); amp = rng.uniform(.05, .35); f = rng.uniform(2500, 6000)
    tt = np.arange(400) / SR
    drops[pos:pos+400] += amp * np.sin(2*np.pi*f*tt) * np.exp(-tt / rng.uniform(.002, .008))
save('bg_rain', norm(loopify(bed + drops), .5))
print('ok')
