#!/usr/bin/env python3
"""Make stand-in audio clips for a Listening Companion book (macOS only).

Speech comes from the macOS `say` voices; music cues are synthesised
(tanpura drone, a sung-style melody in raga Mohanam, cassette hiss).
These are placeholders to design and review the page against, not real
recordings. Each segment below becomes one transcript cue; the script prints
the start time of every cue so book.js can be updated to match.

Usage:  python3 tools/make_placeholder_clips.py "<media folder>"
Needs:  numpy, ffmpeg, macOS `say`
"""
import json, os, subprocess, sys, tempfile
import numpy as np

SR = 44100
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
TMP = tempfile.mkdtemp()
rng = np.random.default_rng(7)

# ── building blocks ──────────────────────────────────────────────────────
def say(text, voice='Rishi', rate=160):
    f = os.path.join(TMP, 'seg.aiff')
    subprocess.run(['say', '-v', voice, '-r', str(rate), '-o', f, text], check=True)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)

def silence(sec):
    return np.zeros(int(sec * SR))

def tanpura(sec, sa=130.81, level=0.22):
    """Four strings (Pa, Sa, Sa, low Sa) plucked in a slow cycle, with a buzzy jivari."""
    n = int(sec * SR); out = np.zeros(n); t = np.arange(n) / SR
    strings = [sa * 1.5 / 2, sa, sa, sa / 2]
    cycle = 3.2
    for k in range(int(sec / cycle) + 2):
        for j, f in enumerate(strings):
            start = int((k * cycle + j * cycle / 4) * SR)
            if start >= n: continue
            m = min(n - start, int(6 * SR)); tt = t[:m]
            note = np.zeros(m)
            for h in range(1, 16):
                amp = (1 / h) * (1 + 0.6 * np.sin(2 * np.pi * 0.35 * tt + h))  # shimmer
                note += amp * np.sin(2 * np.pi * f * h * tt * (1 + 0.0004 * h))
            note *= np.exp(-tt / 2.6) * (1 - np.exp(-tt * 60))
            out[start:start + m] += note
    out /= np.max(np.abs(out)) + 1e-9
    return out * level

MOHANAM = {'S': 0, 'R': 2, 'G': 4, 'P': 7, 'D': 9, "S'": 12, "R'": 14, "G'": 16, 'd': -3, 'p': -5}

def sing(phrases, sa=130.81, octave=0, bpm=66, vowel='aa', vib=0.006):
    """Additive 'voice': harmonics shaped by vowel formants, vibrato, glides, breaths."""
    beat = 60 / bpm
    f0s, amps = [], []
    for phrase in phrases:
        for sym, beats in phrase:
            m = int(beats * beat * SR)
            f0s.append(np.full(m, sa * 2 ** (octave + MOHANAM[sym] / 12))); amps.append(np.ones(m))
        m = int(0.6 * beat * SR); f0s.append(np.full(m, f0s[-1][-1])); amps.append(np.zeros(m))  # breath
    f0 = np.concatenate(f0s); a = np.concatenate(amps)
    k = int(0.07 * SR); win = np.ones(k) / k
    f0 = np.convolve(f0, win, mode='same'); a = np.convolve(a, np.ones(int(0.12 * SR)) / int(0.12 * SR), mode='same')
    t = np.arange(len(f0)) / SR
    f0 = f0 * (1 + vib * np.sin(2 * np.pi * 5.6 * t) * np.clip(t % 3, 0, 1))
    phase = 2 * np.pi * np.cumsum(f0) / SR
    formants = {'aa': [(730, 90), (1090, 110), (2440, 160)], 'oo': [(400, 80), (900, 100), (2400, 160)]}[vowel]
    out = np.zeros(len(f0))
    for h in range(1, 24):
        fh = f0 * h
        g = sum(np.exp(-((fh - F) / (B * 2.2)) ** 2) * w for (F, B), w in zip(formants, (1, .7, .35)))
        out += (0.15 / h + g) * np.sin(h * phase)
    out *= a
    return out / (np.max(np.abs(out)) + 1e-9)

def ching(sec, bpm=66, every=2, level=0.08):
    n = int(sec * SR); out = np.zeros(n); beat = 60 / bpm
    for k in range(int(sec / (beat * every)) + 1):
        s = int(k * beat * every * SR); m = min(n - s, int(0.5 * SR))
        if m <= 0: continue
        tt = np.arange(m) / SR
        tone = sum(np.sin(2 * np.pi * f * tt) for f in (3150, 4720, 6300)) * np.exp(-tt / 0.18)
        out[s:s + m] += tone
    return out / (np.max(np.abs(out)) + 1e-9) * level

def bell(level=0.35):
    m = int(2.5 * SR); tt = np.arange(m) / SR
    tone = sum(w * np.sin(2 * np.pi * f * tt) * np.exp(-tt / d) for f, w, d in
               ((880, 1, .9), (1760 * 1.19, .5, .5), (2640 * 1.07, .3, .3), (440, .4, 1.4)))
    return tone / np.max(np.abs(tone)) * level

def cassette(x):
    t = np.arange(len(x)) / SR
    hiss = rng.normal(0, 1, len(x)); hiss = hiss - np.convolve(hiss, np.ones(6) / 6, mode='same')
    y = np.convolve(x, np.ones(5) / 5, mode='same')  # dull the top end
    y = np.tanh(y * 1.4) / 1.2 * (1 + 0.02 * np.sin(2 * np.pi * 0.9 * t))
    return y + hiss * 0.012

def mix(*layers):
    n = max(len(l) for l in layers); out = np.zeros(n)
    for l in layers: out[:len(l)] += l
    return out

def write(name, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.89
    fade = int(0.04 * SR); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    path = os.path.join(OUT, name)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-b:a', '128k', path], input=x.astype(np.float32).tobytes(), check=True)
    return len(x) / SR

def sequence(segs, lead=0.5, gap=0.55):
    """segs: list of arrays (one per cue). Returns audio and each cue's start time."""
    parts, times, pos = [silence(lead)], [], lead
    for s in segs:
        times.append(round(pos, 2)); parts.append(s); parts.append(silence(gap)); pos += (len(s) / SR) + gap
    return np.concatenate(parts), times

# ── the six pieces ───────────────────────────────────────────────────────
timings = {}
NARAYANI, ANAND = 'Lekha', 'Rishi'

# 1 · Darjeeling (Narayani)
x, t = sequence([
    say('Those twenty kilometres from home to college became our drive.', NARAYANI, 165),
    say('Forty-five minutes, sometimes an hour, just the two of us.', NARAYANI, 165),
    say('The jeep was where the stories happened.', NARAYANI, 160),
    say('There was a stretch of trees, where the air would turn cooler...', NARAYANI, 155),
    say('[[emph +]]Now we are travelling through Darjeeling!', ANAND, 175),
    say('And we were. Every day was an experience.', NARAYANI, 160),
])
timings['01-darjeeling.mp3'] = (t, write('01-darjeeling.mp3', x))

# 2 · God and Guard (Anand)
x, t = sequence([
    say('My father was a very strict man. In his presence, I was like a mouse.', ANAND, 155),
    say('But he was my hero. A fearless man, very strong, very straightforward, honest.', ANAND, 155),
    say('A perfect human being. A perfect gentleman.', ANAND, 150),
    say('My mother is a God. G. O. D.', ANAND, 140),
    say('My father is my God. G. U. A. R. D. Guard.', ANAND, 135),
    say('He still watches over me.', ANAND, 140),
], gap=0.8)
timings['02-god-and-guard.mp3'] = (t, write('02-god-and-guard.mp3', x))

# 3 · The cheetah (Anand), with a held pause for the note cue
x, t = sequence([
    say('The moment it stood up, all of them vanished!', ANAND, 165),
    say('They ran away. My father was now alone.', ANAND, 155),
    say('If he ran, he would be the first one to be attacked.', ANAND, 155),
    silence(3.2),
    say('He lost all his blood, and it lost all its energy, so it went away.', ANAND, 150),
    say('The moment it went away, my father fell down.', ANAND, 145),
], gap=0.7)
timings['03-cheetah.mp3'] = (t, write('03-cheetah.mp3', x))

# 4 · Mani adikidhu (Anand over tanpura; opens with the school bell)
lines = ['Mani adikidhu, mani adikidhu, veedu sellave', 'Maalai neram koodi vilaiyaadi magizhave',
         'Amma veetil enakkaana aaval kondume', 'Summa dhinamum theruvil vandhu kaathu nirkiraal',
         'Iniya pandam kanivudane kondu vandhume', 'Indhaa kanne, thinnu, endru enakku tharugiraal']
segs = [say(l, ANAND, 125) for l in lines] + [say('It is not recorded anywhere. But it is recorded in my heart.', ANAND, 140)]
voice, t = sequence(segs, lead=2.2, gap=0.9)
drone = tanpura(len(voice) / SR + 1.5, level=0.16)
tail = int(8 * SR)
drone[-tail:] *= np.linspace(1, 0, tail)
x = mix(bell(), drone, voice)
timings['04-mani-adikidhu.mp3'] = (t, write('04-mani-adikidhu.mp3', x))

# 5 · Tuesday bhajan: a sung phrase over tanpura and cymbals, then Anand explains
phr = [[('S', 1), ('R', 1), ('G', 2), ('P', 1), ('G', 1), ('R', 2)],
       [('G', 1), ('P', 1), ('D', 2), ("S'", 1), ('D', 1), ('P', 2)],
       [('G', 1), ('R', 1), ('S', 2), ('R', 1), ('S', 1), ('d', 1), ('S', 3)]]
song = sing(phr, octave=0, bpm=72)
dur = len(song) / SR + 1.5
music = mix(tanpura(dur, level=0.3), np.r_[silence(0.8), song * 0.55], ching(dur, bpm=72, level=0.06))
music *= np.r_[np.ones(len(music) - int(1.8 * SR)), np.linspace(1, 0, int(1.8 * SR))]
speech = [say('The first song was always the same.', ANAND, 150),
          say('Anbe vazhavu. Life is only where there is anbu.', ANAND, 140),
          say('But anbu is not equal to love.', ANAND, 145),
          say('Love is a part of anbu. Affection is a part of anbu. Respect is a part of anbu.', ANAND, 145)]
x, t = sequence([music] + speech, lead=0.3, gap=0.8)
timings['05-tuesday-bhajan.mp3'] = (t, write('05-tuesday-bhajan.mp3', x))

# 6 · Kamalambal's cassette: a higher, older-tape voice, then the two lines
phr = [[('P', 2), ('D', 1), ("S'", 1), ("R'", 2), ("S'", 2)],
       [('D', 1), ("S'", 1), ('D', 1), ('P', 1), ('G', 2), ('P', 2)],
       [('G', 1), ('R', 1), ('G', 1), ('P', 1), ('D', 2), ('P', 2)],
       [('G', 1), ('R', 1), ('S', 2), ('R', 1), ('G', 1), ('S', 4)]]
song = sing(phr, sa=146.83, octave=1, bpm=60, vowel='oo', vib=0.009)
dur = len(song) / SR + 1.2
music = cassette(mix(tanpura(dur, sa=146.83, level=0.25), np.r_[silence(0.6), song * 0.6]))
music *= np.r_[np.ones(len(music) - int(2.2 * SR)), np.linspace(1, 0, int(2.2 * SR))]
x, t = sequence([music,
                 say('What a beautiful, meaningful, unimaginable voice.', 'Grandpa (English (UK))', 150),
                 say('I made a mistake of not recording a lot more of her songs.', ANAND, 145)], lead=0.3, gap=0.9)
timings['06-kamalambal-1982.mp3'] = (t, write('06-kamalambal-1982.mp3', x))

print(json.dumps({k: {'cues': v[0], 'duration': round(v[1], 1)} for k, v in timings.items()}, indent=1))
