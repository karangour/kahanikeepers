#!/usr/bin/env python3
"""Make stand-in background music, sound effects and a road ambience for the
Listening Companion template. All synthesised; replace with real files of the
same names when you have them.

Usage:  python3 tools/make_placeholder_sounds.py "<companion folder>"
Writes: <companion>/sound/bed-1.mp3, bed-2.mp3, bed-3.mp3
        <companion>/sound/sfx/{begin,page,chapter,card,unfold,tick,end}.mp3
        <companion>/kta-sarma/media/road.mp3
Needs:  numpy, ffmpeg
"""
import os, subprocess, sys
import numpy as np

SR = 44100
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(11)
os.makedirs(os.path.join(ROOT, 'sound', 'sfx'), exist_ok=True)

def T(sec): return np.arange(int(sec * SR)) / SR

def write(path, x, peak=0.89, bitrate='128k'):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', bitrate, path],
                   input=x.astype(np.float32).tobytes(), check=True)

def lowpass(x, k):  # crude moving-average low-pass
    return np.convolve(x, np.ones(k) / k, mode='same')

def env(n, a, r):
    e = np.ones(n); ai, ri = int(a * SR), int(r * SR)
    if ai: e[:ai] = np.linspace(0, 1, ai)
    if ri: e[-ri:] *= np.linspace(1, 0, ri)
    return e

def loopify(x, xf=3.0):
    """Crossfade the tail into the head so the file loops without a bump."""
    n = int(xf * SR)
    head, tail = x[:n], x[-n:]
    w = np.linspace(0, 1, n)
    x = x[:-n].copy()
    x[:n] = head * w + tail * (1 - w)
    return x

def tanpura(sec, sa, level=1.0, cycle=3.4):
    n = int(sec * SR); out = np.zeros(n); t = T(6)
    for k in range(int(sec / cycle) + 2):
        for j, f in enumerate([sa * 0.75, sa, sa, sa / 2]):
            s = int((k * cycle + j * cycle / 4) * SR)
            if s >= n: continue
            m = min(n - s, len(t)); tt = t[:m]
            note = sum((1 / h) * (1 + .5 * np.sin(2 * np.pi * .3 * tt + h)) * np.sin(2 * np.pi * f * h * tt) for h in range(1, 12))
            out[s:s + m] += note * np.exp(-tt / 2.8) * (1 - np.exp(-tt * 50))
    return out / (np.max(np.abs(out)) + 1e-9) * level

def pad(sec, freqs, level=1.0, swell=6.0):
    t = T(sec); out = np.zeros(len(t))
    for i, f in enumerate(freqs):
        lfo = 1 + 0.3 * np.sin(2 * np.pi * (0.05 + 0.02 * i) * t + i)
        for d in (-0.6, 0.6):  # gentle chorus
            out += lfo * (np.sin(2 * np.pi * (f + d) * t) + 0.3 * np.sin(4 * np.pi * (f + d) * t))
    out *= 0.6 + 0.4 * np.sin(2 * np.pi * t / swell) ** 2
    return out / (np.max(np.abs(out)) + 1e-9) * level

def flute(notes, sa, bpm=50):
    beat = 60 / bpm; parts = []
    for semi, beats in notes:
        tt = T(beats * beat)
        if semi is None: parts.append(np.zeros(len(tt))); continue
        f = sa * 2 ** (semi / 12) * (1 + 0.005 * np.sin(2 * np.pi * 5 * tt) * np.clip(tt * 2, 0, 1))
        ph = 2 * np.pi * np.cumsum(f) / SR
        tone = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
        breath = lowpass(rng.normal(0, 1, len(tt)), 8) * 0.08
        parts.append((tone + breath) * env(len(tt), 0.18, 0.35))
    return np.concatenate(parts)

def pluck(f, sec=2.5, damp=0.996):
    n = int(sec * SR); p = int(SR / f)
    buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = damp * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out

def bell(f=880, sec=3.0):
    t = T(sec)
    return sum(w * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, w, d in
               ((1, 1, 1.4), (2.0, .5, .8), (2.76, .35, .5), (5.4, .15, .25), (.5, .4, 2.0)))

def place(dst, src, at):
    s = int(at * SR); e = min(len(dst), s + len(src)); dst[s:e] += src[:e - s]

MOH = [0, 2, 4, 7, 9, 12, 14]

# ── Background beds (≈70 s loops, gentle so speech sits on top) ──────────
# 1 · Morning: tanpura in C, warm pad, a sparse bansuri-like line
L = 74; sa = 261.63
x = tanpura(L, sa / 2, .5) + pad(L, [sa / 2, sa * 0.75, sa], .35)
phrases = [[(7, 2), (9, 1), (12, 3), (None, 2)], [(9, 1), (7, 1), (4, 2), (2, 2), (None, 3)],
           [(4, 1), (7, 1), (9, 2), (7, 2), (None, 2)], [(4, 1), (2, 1), (0, 4), (None, 4)]]
line = np.concatenate([flute(p, sa) for p in phrases])
place(x, line * .3, 8); place(x, line * .26, 8 + len(line) / SR + 4)
write(os.path.join(ROOT, 'sound', 'bed-1.mp3'), loopify(x * env(len(x), 2, 0)))

# 2 · Evening: lower, darker pad (Sa–Ma–Pa) and a soft bell now and then
L = 76; sa = 220.0
x = tanpura(L, sa / 2, .45, cycle=4.0) + pad(L, [sa / 2, sa * 2 ** (5 / 12) / 2, sa * .75, sa], .45, swell=9)
for at in (6, 27, 49):
    place(x, bell(sa * 2, 4) * .12, at)
write(os.path.join(ROOT, 'sound', 'bed-2.mp3'), loopify(x * env(len(x), 2, 0)))

# 3 · Memory: veena-like plucked arpeggios over a drone
L = 72; sa = 196.0
x = tanpura(L, sa / 2, .4) + pad(L, [sa / 2, sa], .2)
pattern = [0, 4, 7, 12, 7, 4, 2, 7, 9, 7, 4, 2]
beat = 0.75; k = 0; at = 2.0
while at < L - 4:
    if (k // 12) % 3 != 2:  # rest every third bar
        place(x, pluck(sa * 2 ** (pattern[k % 12] / 12)) * .35, at)
    at += beat; k += 1
write(os.path.join(ROOT, 'sound', 'bed-3.mp3'), loopify(x * env(len(x), 2, 0)))

# ── Sound effects ────────────────────────────────────────────────────────
sfx = os.path.join(ROOT, 'sound', 'sfx')
# page: a soft paper whoosh
n = int(0.75 * SR); t = T(0.75)
w = rng.normal(0, 1, n); w = lowpass(w, 3) - lowpass(w, 40)
write(os.path.join(sfx, 'page.mp3'), w * np.sin(np.pi * np.clip(t / 0.75, 0, 1)) ** 2.5, peak=.5)
# card: a very soft slide
n = int(0.5 * SR); t = T(0.5)
w = lowpass(rng.normal(0, 1, n), 12)
write(os.path.join(sfx, 'card.mp3'), w * np.sin(np.pi * t / 0.5) ** 3, peak=.25)
# chapter: a small temple bell over a tanpura pluck
x = bell(1046.5, 3.5) * .6 + tanpura(3.5, 130.81, .4, cycle=10)
write(os.path.join(sfx, 'chapter.mp3'), x * env(len(x), 0.005, 0.8), peak=.6)
# unfold: paper crinkles
x = np.zeros(int(1.1 * SR))
for at in (0.0, 0.12, 0.3, 0.45, 0.62, 0.8):
    m = int(rng.uniform(0.05, 0.12) * SR); b = rng.normal(0, 1, m); b = b - lowpass(b, 6)
    place(x, b * np.exp(-np.arange(m) / (0.03 * SR)) * rng.uniform(.4, 1), at)
write(os.path.join(sfx, 'unfold.mp3'), x, peak=.45)
# begin: a warm swell resolving into a chime
x = pad(2.6, [261.63 / 2, 261.63 * .75, 261.63], 1) * env(int(2.6 * SR), 1.4, 1.0)
place(x, bell(784, 2.5) * .5, 1.2)
write(os.path.join(sfx, 'begin.mp3'), x, peak=.6)
# tick: a tiny wooden click
t = T(0.06)
x = np.sin(2 * np.pi * 1800 * t) * np.exp(-t / 0.008) + rng.normal(0, .3, len(t)) * np.exp(-t / 0.003)
write(os.path.join(sfx, 'tick.mp3'), x, peak=.4)
# end: two soft chimes
x = np.zeros(int(4 * SR)); place(x, bell(784, 3), 0); place(x, bell(1046.5, 3) * .8, 0.45)
write(os.path.join(sfx, 'end.mp3'), x, peak=.55)

# ── Scene ambience: road and jeep for the preface ────────────────────────
L = 16; t = T(L)
brown = np.cumsum(rng.normal(0, 1, len(t))); brown -= lowpass(brown, 4000); brown /= np.max(np.abs(brown))
rpm = 1 + 0.04 * np.sin(2 * np.pi * 0.23 * t) + 0.02 * np.sin(2 * np.pi * 0.9 * t)
ph = 2 * np.pi * np.cumsum(46 * rpm) / SR
engine = sum(np.sin(h * ph) / h for h in range(1, 7)) * (1 + 0.15 * np.sin(2 * np.pi * 11 * t))
x = brown * .7 + engine * .25
media = os.path.join(ROOT, 'kta-sarma', 'media')
write(os.path.join(media, 'road.mp3'), loopify(lowpass(x, 6)), peak=.7)
print('done')
