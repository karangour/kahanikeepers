/* Kahani Keepers · Audio-visual companion engine v2
 * Reads window.KK_BOOK (see book.js) and builds a page that moves one step
 * per scroll: each scene fills the screen, story cards rise one at a time,
 * and once a scene's cards are done the next scroll brings the next scene.
 * Each scene's recording fades in when you arrive and out when you leave.
 *
 * Extend per book without touching this file:
 *   KK.registerStage('name', (visualEl, cfg, scene, clip) => ({ update(state) {} }))
 *   KK.registerScene('name', (scene, chapter) => ({ el, steps, update(state) {} }))
 */
(function () {
  'use strict';

  const BOOK = window.KK_BOOK;
  // A chapter marked `draft: true` stays out of the page until it is ready.
  BOOK.chapters = BOOK.chapters.filter((c) => !c.draft);
  const O = window.KKOrnaments;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (v, a, b) => clamp((v - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const setVars = (node, vars) => { for (const k in vars) node.style.setProperty('--' + k, typeof vars[k] === 'number' ? vars[k].toFixed(4) : vars[k]); };

  const S = { muted: false, unlocked: false, scenes: [], listens: [], active: null };
  const STAGES = {};
  const SCENES = {};

  const ICON = {
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    wave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  };

  /* ── Theme ──────────────────────────────────────────────────────────── */
  function applyTheme(t) {
    const map = { paper: 'paper', ink: 'ink', muted: 'muted', band: 'band', ornament: 'ornament', deep: 'deep', onDeep: 'on-deep', accent: 'accent' };
    const r = document.documentElement.style;
    for (const k in map) if (t[k]) r.setProperty('--kk-' + map[k], t[k]);
    r.setProperty('--kk-font-text', `'${t.fontText}', Georgia, serif`);
    r.setProperty('--kk-font-script', `'${t.fontScript}', cursive`);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + t.fontText.replace(/ /g, '+') +
      ':ital,wght@0,300;0,400;0,500;1,300;1,400&family=' + t.fontScript.replace(/ /g, '+') + '&display=swap';
    document.head.append(link);
    if (BOOK.meta.pageTitle) document.title = BOOK.meta.pageTitle;
  }

  /* ── Clip: a real <audio>/<video>; keeps its own clock so captions and
   *    animation still run if the file is missing or sound isn't allowed yet. ── */
  const LOOP_GAP = 2; // seconds of quiet before a clip plays again while you stay on its scene
  class Clip {
    constructor(m) {
      this.m = m; this.dur = m.duration || 30; this.t = 0; this.vol = 0;
      this.want = false; this.playing = false; this.ended = false; this.loaded = false; this.usingEl = false;
      this.el = null;
      if (m.src) {
        const e = document.createElement(m.kind === 'video' ? 'video' : 'audio');
        e.preload = 'auto'; e.playsInline = true; e.setAttribute('playsinline', '');
        e.addEventListener('loadedmetadata', () => {
          if (isFinite(e.duration)) this.dur = e.duration;
          this.loaded = true;
          if (this.playing) this.startEl();
        });
        e.addEventListener('ended', () => this.finish());
        e.src = m.src;
        this.el = e;
      }
    }
    finish() { this.ended = true; this.playing = false; this.usingEl = false; this.t = this.dur; this.endedAt = performance.now(); }
    get live() { return !!(this.el && this.loaded); }
    get time() { return this.t; }
    get progress() { return clamp(this.t / this.dur); }
    startEl() {
      if (!this.live || !S.unlocked || this.usingEl) return;
      const e = this.el;
      try { e.currentTime = Math.min(this.t, this.dur - 0.05); } catch (_) { /* not seekable yet */ }
      if (!this.gain) { e.muted = S.muted; e.volume = clamp(this.vol); }
      const p = e.play();
      this.usingEl = true;
      if (p) p.then(() => { this.primed = true; }).catch(() => { this.usingEl = false; });
    }
    prime() { // iOS: each element must be started once inside a tap
      if (!this.el || this.playing) return;
      const e = this.el; e.muted = true;
      const p = e.play();
      const restore = () => { e.muted = this.gain ? false : S.muted; };
      if (p) p.then(() => { this.primed = true; if (!this.playing) e.pause(); restore(); }).catch(restore);
    }
    restart() {
      this.ended = false; this.t = 0; this.gap = 0;
      if (this.el) { if (this.usingEl) this.el.pause(); this.usingEl = false; this.playing = false; try { this.el.currentTime = 0; } catch (_) {} }
    }
    // Still "on" between the end and the next loop, so the music stays ducked through the pause.
    get holding() { return this.want && (this.playing || this.ended); }
    tick(dt) {
      const now = performance.now();
      // Ended and still on this scene: rest a moment (real time, however slowly frames come), then play it again.
      if (this.ended && this.want && now - (this.endedAt || 0) >= LOOP_GAP * 1000) this.restart();
      // Some phones stop at the very end without saying "ended": treat a stop there as the end.
      if (this.playing && this.usingEl && (this.el.ended || (this.el.paused && !document.hidden && this.t >= this.dur - 0.6))) this.finish();
      // The phone refused to play: keep asking about once a second instead of running on in silence.
      if (this.want && this.playing && !this.usingEl && this.live && S.unlocked && now - (this.retryAt || 0) > 1000) { this.retryAt = now; this.startEl(); }
      this.vol += clamp((this.want ? 1 : 0) - this.vol, -dt / 0.9, dt / 0.12); // in almost at once, out gently
      if (this.want && !this.playing && !this.ended) { this.playing = true; this.startEl(); }
      if (!this.want && this.playing && this.vol <= 0.001) {
        this.playing = false;
        if (this.el && this.usingEl) this.el.pause();
        this.usingEl = false;
      }
      if (this.playing) {
        if (this.usingEl) this.t = this.el.currentTime;
        else {
          this.t += dt;
          if (this.t >= this.dur) this.finish();
        }
      }
      if (this.el) Sound.set(this.gain, this.el, this.vol * Sound.cfg.levels.clip);
    }
  }

  /* ── Sound: background music, ducking, effects, ambience ─────────────────
   * Everything runs through one Web Audio mix so fades work everywhere
   * (iPhones ignore element.volume). Falls back to element volume without it.
   *   bed      one track, picked at random per visit from the pool, always looping.
   *            bedCrossfade: N → instead of a hard loop, the track restarts N seconds
   *            before its end and fades in while the end fades out (equal power).
   *   speech   clip playing → bed dips to levels.duck
   *   music    clip playing → bed fades out, comes back after
   *   sfx      optional short effects: begin, page, chapter, card, unfold, tick, end
   * Plain file names resolve to the shared /companion/sound/ folder; paths that start
   * with media/, ./, ../, / or http stay relative to the book's page.         */
  const AWAY_FADE = 0.3; // seconds: fade out when the tab is hidden, and back in on return
  const SOUND_DEFAULTS = {
    base: '/companion/sound/',
    bed: ['bed-1.mp3', 'bed-2.mp3', 'bed-3.mp3'],
    bedCrossfade: 0, // seconds; 0 = plain loop
    levels: { bed: 0.32, duck: 0.7, clip: 1, ambience: 0.35, sfx: 0.5 }, // duck: music level under speech (0.7 = 30% down)
    fade: { duck: 2, music: 1.4, back: 2.2 }, // seconds
    sfx: {}, // none by default; a book can add e.g. { page: 'media/page.mp3' }
  };
  const Sound = {
    cfg: SOUND_DEFAULTS, ctx: null, master: null, sfxBus: null, bedLevel: 0,
    decks: [], act: 0, xfade: 0, // the bed: one deck, or two that hand over to each other
    raw: {}, buffers: {}, decoding: {}, loops: [],
    url(p) { return /^(media\/|\.\.?\/|\/|https?:)/.test(p) ? p : this.cfg.base + p; },
    init(u = {}) {
      // iPhone: treat this page as media playback (like a video), so the silent switch doesn't mute it.
      // Set before any audio element exists.
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
      const d = SOUND_DEFAULTS;
      this.cfg = { base: u.base || d.base, levels: { ...d.levels, ...u.levels }, fade: { ...d.fade, ...u.fade }, sfx: { ...d.sfx, ...u.sfx } };
      let beds = u.bed === undefined ? d.bed : u.bed;
      if (typeof beds === 'string') beds = [beds];
      if (beds && beds.length) {
        this.xfade = Math.max(0, u.bedCrossfade ?? d.bedCrossfade);
        const src = this.url(beds[Math.floor(Math.random() * beds.length)]);
        const deck = () => {
          const e = new Audio();
          e.loop = !this.xfade; e.preload = 'auto'; e.src = src;
          return { el: e, gain: null, on: false, fadeIn: false };
        };
        this.decks = this.xfade ? [deck(), deck()] : [deck()];
      }
      for (const [k, p] of Object.entries(this.cfg.sfx)) { // fetch now, decode once sound is allowed
        if (p) this.raw[k] = fetch(this.url(p)).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      }
    },
    start() { // must run inside a tap/key press; safe to call again
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {} // iPhone: ignore the silent switch, like video
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !this.ctx) {
        try {
          this.ctx = new AC();
          // master (mute) -> focus (fades out when the tab is hidden) -> speakers
          this.focus = this.ctx.createGain(); this.focus.connect(this.ctx.destination);
          this.master = this.ctx.createGain(); this.master.connect(this.focus);
          this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = this.cfg.levels.sfx; this.sfxBus.connect(this.master);
          this.decks.forEach((k) => { k.gain = this.wire(k.el); });
          for (const k in this.raw) this.decoding[k] = this.raw[k].then((b) => b && this.ctx.decodeAudioData(b)).then((buf) => { if (buf) this.buffers[k] = buf; return buf; }).catch(() => null);
        } catch (_) { this.ctx = null; }
      }
      if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
        this.ctx.resume().catch((e) => { this.lastErr = 'resume: ' + e.message; });
        try { // iPhone: a silent sound started inside the tap switches the audio on for good
          const b = this.ctx.createBuffer(1, 1, 22050), n = this.ctx.createBufferSource();
          n.buffer = b; n.connect(this.ctx.destination); n.start(0);
        } catch (_) {}
      }
      const a = this.decks[this.act];
      if (a && !a.on) a.on = true;
      this.decks.forEach((k) => { if (k.on) k.el.play().catch((e) => { this.lastErr = 'music: ' + e.name + ' ' + e.message; }); });
      this.setMuted(S.muted);
    },
    running() { // sound is really coming out: the mix is live and the music is playing
      const a = this.decks[this.act];
      return (!this.ctx || this.ctx.state === 'running') && (!a || !a.el.paused);
    },
    wire(el) {
      if (!this.ctx || !el) return null;
      try {
        const src = this.ctx.createMediaElementSource(el), g = this.ctx.createGain();
        g.gain.value = 0; src.connect(g); g.connect(this.master);
        el.volume = 1; el.muted = false;
        return g;
      } catch (_) { return null; }
    },
    set(g, el, v) {
      if (g) g.gain.value = Math.max(0, v);
      else if (el) { el.volume = clamp(v); el.muted = S.muted; }
    },
    play(name, vol = 1) {
      if (!this.ctx || S.muted || !this.cfg.sfx[name]) return;
      const go = (buf) => {
        if (!buf) return;
        const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
        src.buffer = buf; g.gain.value = vol; src.connect(g); g.connect(this.sfxBus); src.start();
      };
      if (this.buffers[name]) go(this.buffers[name]);
      else if (this.decoding[name]) this.decoding[name].then(go);
    },
    setMuted(m) {
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.08);
      else this.decks.forEach((k) => { k.el.muted = m; });
    },
    tick(dt, mode) { // mode: 'idle' | 'speech' | 'music'
      const L = this.cfg.levels, F = this.cfg.fade;
      if (!this.decks.length) return;
      const target = mode === 'music' ? 0 : mode === 'speech' ? L.duck : 1;
      if (target !== this.bedTarget) { // a new fade: it takes its full time, however far it goes
        const secs = target < this.bedLevel ? (mode === 'music' ? F.music : F.duck) : F.back;
        this.bedTarget = target;
        this.bedStep = Math.abs(target - this.bedLevel) / Math.max(secs, 0.01);
      }
      const step = (this.bedStep || 1) * dt;
      this.bedLevel += clamp(target - this.bedLevel, -step, step);
      if (this.xfade && S.unlocked) this.handover();
      const X = this.xfadeLen(), ease = (x) => Math.sin(clamp(x) * Math.PI / 2);
      for (const k of this.decks) {
        let env = k.on ? 1 : 0;
        if (k.on && X) {
          const t = k.el.currentTime, left = (k.el.duration || Infinity) - t;
          if (k.fadeIn) { env *= ease(t / X); if (t >= X) k.fadeIn = false; }
          if (left < X) env *= ease(left / X);
        }
        this.set(k.gain, k.el, S.unlocked ? this.bedLevel * L.bed * env : 0);
      }
    },
    xfadeLen() { // the crossfade, capped so a short track can still loop
      const d = this.decks[this.act] && this.decks[this.act].el.duration;
      return this.xfade && isFinite(d) ? Math.min(this.xfade, d / 2) : 0;
    },
    handover() { // start the next pass xfade seconds before this one ends
      const a = this.decks[this.act], b = this.decks[1 - this.act], X = this.xfadeLen();
      if (!a.on || !X) return;
      const left = a.el.duration - a.el.currentTime;
      if (left <= X && !b.on) {
        b.on = true; b.fadeIn = true; b.el.currentTime = 0; b.el.play().catch(() => {});
      }
      if (a.el.ended || left <= 0.05) {
        a.on = false; a.el.pause(); a.el.currentTime = 0; this.act = 1 - this.act;
      }
    },
    // Tab hidden (another tab, app minimised, phone locked): fade everything out over AWAY_FADE,
    // then pause. Coming back fades it in again over the same time.
    pauseAll() {
      const token = (this.awayToken = (this.awayToken || 0) + 1);
      const stop = () => {
        if (token !== this.awayToken) return; // came back during the fade
        this.decks.forEach((k) => k.el.pause());
        this.loops.forEach((l) => l.el.pause());
        S.listens.forEach((l) => { const c = l.clip; if (c.usingEl) { c.el.pause(); c.usingEl = false; c.playing = false; } });
        if (this.ctx) this.ctx.suspend();
      };
      if (this.ctx && this.focus && this.ctx.state === 'running') {
        const g = this.focus.gain, now = this.ctx.currentTime;
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + AWAY_FADE);
        setTimeout(stop, AWAY_FADE * 1000 + 30);
      } else stop();
    },
    resumeAll() {
      this.awayToken = (this.awayToken || 0) + 1; // cancel a pause still waiting to happen
      if (!S.unlocked) return;
      if (this.ctx) this.ctx.resume().catch(() => {});
      if (this.focus) {
        const g = this.focus.gain, now = this.ctx.currentTime;
        g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(1, now + AWAY_FADE);
      }
      this.decks.forEach((k) => { if (k.on) k.el.play().catch(() => {}); });
    },
  };

  // A looping sound under one scene (road noise, rain, a crowd): fades with the scene.
  class Loop {
    constructor(spec) {
      const o = typeof spec === 'string' ? { src: spec } : spec;
      this.level = o.level ?? 1; this.vol = 0; this.gain = null;
      this.el = new Audio(); this.el.loop = true; this.el.preload = 'auto'; this.el.src = Sound.url(o.src);
      Sound.loops.push(this);
    }
    tick(dt, want) {
      want = want && S.unlocked;
      this.vol += clamp((want ? 1 : 0) - this.vol, -dt / 1.4, dt / 1.4);
      if (want && this.el.paused) this.el.play().catch(() => {});
      if (!want && this.vol <= 0.001 && !this.el.paused) this.el.pause();
      Sound.set(this.gain, this.el, this.vol * this.level * Sound.cfg.levels.ambience);
    }
  }

  /* ── Captions: the words on tape, lit as they're spoken ─────────────── */
  // Two ways to show the words:
  //  'line': one sentence at a time, sliding in and out.
  //  'full': the whole transcript written out in grey; words darken as they are spoken
  //           and the text glides up to keep the voice in view.
  // A cue's `w` holds each word's start time (seconds); without it the timing is estimated.
  // `fill: true` makes a cue fill with colour, left to right, until the next cue begins.
  function buildCaptions(box, transcript, full) {
    let host = box;
    if (full) { box.classList.add('kk-caption-full'); host = el('p', 'kk-flow'); box.append(host); }
    const cues = (transcript || []).map((c) => {
      const p = el(full ? 'span' : 'p', 'kk-cue' + (c.style ? ' kk-cue-' + c.style : ''));
      p.innerHTML = esc(c.text).split(/\s+/).map((w) => `<span>${w}</span>`).join(' ');
      if (full) host.append(p, ' '); else host.append(p);
      if (c.fill) p.classList.add('kk-cue-fill');
      return { t: c.t, w: c.w, mark: c.mark, fill: !!c.fill, whole: !!c.fill || c.style === 'music' || c.style === 'note', el: p, words: [...p.children], lit: -1, state: '' };
    });
    cues.full = full; cues.box = box; cues.flow = full ? host : null; cues.y = 0;
    return cues;
  }
  function cueIndex(cues, time) {
    let idx = -1;
    for (let i = 0; i < cues.length; i++) if (time >= cues[i].t) idx = i;
    return idx;
  }
  function paintCaptions(cues, idx, time, dur) {
    let last = null;
    cues.forEach((c, i) => {
      const state = i === idx ? 'on' : i < idx ? 'past' : '';
      if (state !== c.state) { c.el.classList.remove('on', 'past'); if (state) c.el.classList.add(state); c.state = state; }
      let lit = i < idx ? c.words.length : i > idx ? 0 : -1;
      if (i === idx) {
        if (c.whole) lit = c.words.length;
        else if (c.w && c.w.length === c.words.length) lit = c.w.filter((t) => t <= time + 0.04).length;
        else {
          const next = cues[i + 1] ? cues[i + 1].t : dur;
          lit = Math.ceil(clamp(((time - c.t) / Math.max(0.5, next - c.t)) * (cues.full ? 1 : 1.3)) * c.words.length);
        }
      }
      if (cues.full && i > idx) lit = 0;
      if (c.fill) { // `fill`: colour pours through the words over the cue's whole length (e.g. a silence)
        const next = cues[i + 1] ? cues[i + 1].t : dur;
        const f = i < idx ? 1 : i > idx ? 0 : clamp((time - c.t) / Math.max(0.5, next - c.t));
        if (Math.abs(f - (c.f ?? -1)) > 0.002) { c.el.style.setProperty('--fill', f.toFixed(4)); c.f = f; }
      }
      if (lit !== c.lit) { c.words.forEach((w, j) => w.classList.toggle('lit', j < lit)); c.lit = lit; }
      if (lit > 0) last = c.words[lit - 1];
    });
    if (cues.full) {
      // Glide, never jump: as the voice moves across a line the text rises by that line's
      // height, so the line being spoken stays about a quarter of the way down the box.
      const box = cues.box, flow = cues.flow;
      // Extra room at the end so the last line can rise above the bottom fade (the last 22% of the box).
      const over = flow.offsetHeight - box.clientHeight, room = over > 0 ? over + box.clientHeight * 0.36 : 0;
      let target = 0;
      if (last && room > 0) {
        const lh = parseFloat(getComputedStyle(box).lineHeight) || 30;
        const across = clamp((last.offsetLeft + last.offsetWidth) / Math.max(1, flow.clientWidth));
        target = clamp(last.offsetTop + lh * across - box.clientHeight * 0.25, 0, room);
      }
      const now = performance.now(), dt = Math.min(0.1, (now - (cues.stamp || now)) / 1000); cues.stamp = now;
      const jump = Math.abs(target - cues.y) > box.clientHeight; // restart or seek: snap
      cues.y = jump ? target : cues.y + (target - cues.y) * Math.min(1, dt * 1.6);
      if (Math.abs(cues.y - (cues.drawn ?? -1)) > 0.2) {
        cues.drawn = cues.y; flow.style.transform = `translateY(${-cues.y.toFixed(1)}px)`;
        box.classList.toggle('is-scrolled', cues.y > 4);
      }
    }
  }

  /* ── Story cards loop on their own while you stay on a scene:
   *    rise quickly from below, slow right down a third of the way up,
   *    drift for 10 s to a third from the top, then leave upward as the
   *    next card rises. Timings are in CARD; all positions are card centres. */
  const CARD = { enter: 1.5, drift: 24, exit: 1.3, from: 0.78, to: 0.22 }; // drift runs from 78% down the screen to 22%
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  function cardPath(h) {
    const vh = window.innerHeight, phone = window.innerWidth < 860;
    // Desktop: the full height of the right-hand column. Phone: the band under the caption.
    const A = phone ? vh - 30 - h / 2 : Math.min(vh * CARD.from, vh - h / 2 - 40);
    const B = phone ? A - vh * 0.14 : Math.max(vh * CARD.to, h / 2 + 70); // clear of the mute button
    return { start: vh + h / 2 + 20, A, B, end: phone ? B - vh * 0.3 : -h / 2 - 20 };
  }
  function placeCard(c, phase, t) { // phase: 'enter' | 'drift' | 'exit' | null
    if (!phase) {
      if (c._vis) {
        c.style.opacity = 0; c.style.visibility = 'hidden'; c._vis = false;
        c._y = undefined; c.style.filter = ''; if (c._blur) c._blur.amt = 0;
      }
      return;
    }
    const h = c.offsetHeight || 240, p = cardPath(h);
    const v = (p.A - p.B) / CARD.drift; // drift speed, px/s
    let y, o = 1;
    if (RM) { y = (p.A + p.B) / 2; o = phase === 'drift' ? 1 : phase === 'enter' ? t : 1 - t; }
    else if (phase === 'enter') {
      // decelerate into exactly the drift speed, so the slow-down has no jolt
      const k = clamp(t), lin = v * CARD.enter;
      y = p.start - (p.start - p.A - lin) * easeOut(k) - lin * k;
      o = seg(k, 0, 0.45);
    } else if (phase === 'drift') y = p.A - (p.A - p.B) * t;
    else { // leave from drift speed, accelerating away
      const k = clamp(t), lin = v * CARD.exit;
      y = p.B - lin * k - (p.B - p.end - lin) * easeIn(k);
      o = 1 - seg(k, 0.3, 1);
    }
    c.style.transform = `translate3d(0, ${(y - h / 2).toFixed(1)}px, 0)`;
    c.style.opacity = o.toFixed(3);
    if (!c._vis) { c.style.visibility = 'visible'; c._vis = true; c._y = y; }
    motionBlur(c, y);
  }
  // Vertical motion blur scaled to the card's speed: strong on the quick rise and exit,
  // gone during the slow drift. Uses one SVG blur filter per card (directional: 0 × N).
  let blurDefs = null, blurN = 0;
  function motionBlur(c, y) {
    const now = performance.now(), dt = Math.max(1, now - (c._t || now - 16)) / 1000;
    const speed = Math.abs(y - (c._y ?? y)) / dt; // px per second
    c._y = y; c._t = now;
    const amt = RM ? 0 : Math.min(16, Math.max(0, (speed - 120) / 90));
    if (!c._blur) {
      if (!blurDefs) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        blurDefs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); svg.append(blurDefs); document.body.append(svg);
      }
      const id = 'kk-mb-' + blurN++;
      blurDefs.insertAdjacentHTML('beforeend', `<filter id="${id}" x="-5%" y="-40%" width="110%" height="180%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"/></filter>`);
      c._blur = { id, node: blurDefs.lastElementChild.firstElementChild, amt: 0 };
    }
    const b = c._blur, a = Math.round(amt * 2) / 2;
    if (a === b.amt) return;
    b.amt = a;
    b.node.setAttribute('stdDeviation', `0 ${a}`);
    c.style.filter = a > 0 ? `url(#${b.id})` : '';
  }
  function moveCards(els, tc) {
    const n = els.length;
    if (!n) return -1;
    if (tc < 0) { els.forEach((c) => placeCard(c, null)); return -1; }
    const P = n > 1 ? CARD.enter + CARD.drift : CARD.enter + CARD.drift + CARD.exit;
    const k = Math.floor(tc / P), local = tc - k * P, cur = k % n;
    const phases = new Array(n).fill(null), ts = new Array(n).fill(0);
    if (local < CARD.enter) { phases[cur] = 'enter'; ts[cur] = local / CARD.enter; }
    else if (local < CARD.enter + CARD.drift) { phases[cur] = 'drift'; ts[cur] = (local - CARD.enter) / CARD.drift; }
    else { phases[cur] = 'exit'; ts[cur] = (local - CARD.enter - CARD.drift) / CARD.exit; } // single card only
    if (n > 1 && k > 0 && local < CARD.exit) { const prev = (k - 1) % n; phases[prev] = 'exit'; ts[prev] = local / CARD.exit; }
    els.forEach((c, i) => placeCard(c, phases[i], ts[i]));
    return cur;
  }

  /* ── Scenes. Each returns { el, steps, update(state) }.
   *    state = { dt, since (s since arrival), step, active, visible }      ── */

  function buildCover(m) {
    const s = el('section', 'kk-scene kk-cover');
    // "\n" in a title or subtitle is a deliberate line break; each line then stays whole.
    const lines = (t) => esc(t || '').split('\n').map((l) => `<span class="kk-line">${l}</span>`).join(' ');
    s.innerHTML = `<div class="kk-sticky">
        <div class="kk-cover-inner">
          <div class="kk-cover-hex">${O.openingHex()}
            <div class="kk-cover-hextext">
              ${m.eyebrow ? `<p class="kk-eyebrow">${lines(m.eyebrow)}</p>` : ''}
              <h1 class="kk-cover-title">${lines(m.title)}</h1>
              ${m.subtitle ? `<p class="kk-cover-script">${lines(m.subtitle)}</p>` : ''}
            </div>
          </div>
          ${m.tagline ? `<p class="kk-cover-tagline">${esc(m.tagline)}</p>` : ''}
          <p class="kk-cover-note">${esc(m.note)}</p>
          <div class="kk-cover-actions">
            <button class="kk-btn kk-btn-primary" data-begin>${ICON.sound}<span>Begin</span></button>
          </div>
          <div class="kk-scroll-hint" aria-hidden="true"><span></span>Scroll</div>
        </div>
      </div>`;
    return { el: s, steps: 1, update() {} };
  }

  // Chapter opener: the gold band drops, the vine draws, the numeral is written, then it settles.
  function buildOpener(ch) {
    const s = el('section', 'kk-scene kk-opener');
    let wi = 0;
    const words = ch.title.split('\n').map((line) =>
      line.split(' ').map((w) => `<span class="kk-w" style="--i:${wi++}">${esc(w)}</span>`).join(' ')).join('<br>');
    s.innerHTML = `<div class="kk-sticky">
        <div class="kk-band">
          <div class="kk-band-orn">${O.vineStrip(10)}</div>
          <div class="kk-band-inner">
            <div class="kk-chapter-line">${ch.number ? '<span class="kk-chapter-word">Chapter</span>' : ''}<span class="kk-numeral">${esc(ch.number || ch.label)}</span></div>
            <h2 class="kk-chapter-title">${words}</h2>
          </div>
        </div>
        <div class="kk-opener-foot">
          <p class="kk-opener-intro">${esc(ch.intro || '')}</p>
          <div class="kk-fleuron">${O.fleuron()}</div>
        </div>
      </div>`;
    return {
      el: s, steps: 1, onArrive: () => Sound.play('chapter'), // only used when a chapter sets opener: true
      update(st) {
        const t = st.since;
        setVars(s, {
          band: ease(seg(t, 0, 0.8)), orn: seg(t, 0.3, 1.5), chap: seg(t, 0.6, 1.0),
          num: seg(t, 0.8, 1.6), title: seg(t, 1.1, 2.0), settle: ease(seg(t, 2.2, 3.1)),
        });
      },
    };
  }

  // The chapter's name at the top of its first scene (instead of a separate title page).
  function chapterHead(sceneEl, ch, sc) {
    const h = el('header', 'kk-chaphead');
    const name = ch.number ? 'Chapter ' + ch.number : ch.label;
    h.innerHTML = `<p class="kk-chaphead-label">${esc(name)}</p>${sc.title ? `<h2 class="kk-chaphead-title">${esc(sc.title)}</h2>` : ''}`;
    sceneEl.classList.add('kk-has-head');
    (sceneEl.querySelector('.kk-sticky') || sceneEl).append(h);
  }

  SCENES.prose = (sc) => {
    const s = el('section', 'kk-scene kk-prose');
    s.innerHTML = `<div class="kk-sticky"><div class="kk-col">
      ${sc.kicker ? `<p class="kk-kicker kk-reveal">${esc(sc.kicker)}</p>` : ''}
      ${sc.body.map((p, i) => `<p class="kk-reveal${i === 0 && sc.dropcap !== false ? ' kk-dropcap' : ''}" style="--d:${i + 1}">${p}</p>`).join('')}
      <div class="kk-fleuron kk-reveal" style="--d:${sc.body.length + 1}">${O.fleuron()}</div></div></div>`;
    return { el: s, steps: 1, update() {} };
  };

  // The heart of it: a stage, the words on tape, and story cards that rise one per scroll.
  SCENES.listen = (sc) => {
    const st = sc.stage || { type: 'frame' };
    const cards = sc.cards || [];
    const full = (sc.captions || BOOK.captions || 'line') === 'full';
    const s = el('section', `kk-scene kk-listen kk-stage-${st.type}${cards.length ? '' : ' kk-no-cards'}${full ? ' kk-captions-full' : ''}`);
    s.id = 'piece-' + sc.piece;
    const m = sc.media;
    s.innerHTML = `<div class="kk-sticky">
        <div class="kk-visual"></div>
        <div class="kk-caption-wrap"${st.captions === false ? ' hidden' : ''}>
          <p class="kk-onTape">${ICON.wave}<span>${esc(m.speaker)} · ${esc(m.source)}</span></p>
          <div class="kk-caption"></div>
        </div>
        <div class="kk-cards">
          ${cards.map((c) => `<article class="kk-card"><div class="kk-card-in">
            ${c.kicker ? `<p class="kk-kicker">${esc(c.kicker)}</p>` : ''}
            ${c.heading ? `<h3>${esc(c.heading)}</h3>` : ''}
            ${(c.body || []).map((p) => `<p>${p}</p>`).join('')}
          </div></article>`).join('')}
        </div>
        ${cards.length > 1 ? `<div class="kk-steps" aria-hidden="true">${cards.map(() => '<i></i>').join('')}</div>` : ''}
      </div>`;
    const visual = s.querySelector('.kk-visual');
    const clip = new Clip(m);
    const cues = buildCaptions(s.querySelector('.kk-caption'), sc.transcript, full);
    const stage = (STAGES[st.type] || STAGES.frame)(visual, st, sc, clip);
    const cardEls = [...s.querySelectorAll('.kk-card')];
    const dots = [...s.querySelectorAll('.kk-steps i')];
    let shown = -1;
    const obj = {
      el: s, sc, clip, isListen: true, steps: 1,
      update(state) {
        const cur = moveCards(cardEls, state.since - 0.5);
        if (cur !== shown) {
          if (cur >= 0 && state.active) Sound.play('card', 0.8);
          shown = cur; dots.forEach((d, i) => d.classList.toggle('on', i === cur));
        }
        const time = clip.time;
        const idx = cueIndex(cues, time);
        paintCaptions(cues, idx, time, clip.dur);
        const mark = (name) => { const c = cues.find((q) => q.mark === name); return c ? time >= c.t : false; };
        stage.update({ dt: state.dt, since: state.since, time, dur: clip.dur, prog: clamp(time / clip.dur), idx, playing: clip.playing, active: state.active, mark });
      },
    };
    // What the bed should do under this clip right now: 'speech' (dip) or 'music' (fade out).
    // media.type: 'speech' | 'music' | 'mixed' (mixed follows the cue styles: style 'music' = music).
    obj.mode = () => {
      const type = m.type || 'speech';
      if (type !== 'mixed') return type;
      const c = (sc.transcript || [])[Math.max(0, cueIndex(cues, clip.time))];
      return c && c.style === 'music' ? 'music' : 'speech';
    };
    if (sc.ambience) obj.amb = new Loop(sc.ambience);
    S.listens.push(obj);
    return obj;
  };

  // Family tree that grows when you arrive.
  SCENES.tree = (sc) => {
    const s = el('section', 'kk-scene kk-tree');
    const byId = Object.fromEntries(sc.nodes.map((n) => [n.id, n]));
    const childOf = {};
    sc.nodes.forEach((n) => (n.parents || []).forEach((p) => (childOf[p] = n.id)));
    const root = sc.nodes.find((n) => !childOf[n.id]);
    const gens = [];
    (function walk(n, g) { (gens[g] = gens[g] || []).push(n); n.gen = g; (n.parents || []).forEach((p) => walk(byId[p], g + 1)); })(root, 0);
    const narrow = window.innerWidth < 860;
    const W = narrow ? 560 : 820, H = narrow ? 700 : 760, Y = (g) => H - 130 - g * ((H - 260) / Math.max(1, gens.length - 1));
    gens.forEach((row, g) => row.forEach((n, i) => {
      const spread = Math.min(W - 252, 280 * (row.length - 1) + (g ? 170 * g : 0));
      n.x = row.length === 1 ? W / 2 : W / 2 - spread / 2 + (spread * i) / (row.length - 1);
      n.y = Y(g);
    }));
    let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const branches = [], leaves = [];
    const bez = (a, b, c, d, t) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
    const addBranch = (x1, y1, x2, y2, w, t0, t1) => {
      const my = (y1 + y2) / 2;
      branches.push({ d: `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`, w, t0, t1 });
      for (let k = 0; k < 7; k++) {
        const t = 0.25 + rnd() * 0.75, x = bez(x1, x1, x2, x2, t), y = bez(y1, my, my, y2, t);
        const side = k % 2 ? 1 : -1;
        leaves.push({ x, y, r: side > 0 ? -20 - rnd() * 50 : 200 + rnd() * 50, s: 0.9 + rnd() * 0.8, d: t0 + (t1 - t0) * t });
      }
    };
    addBranch(W / 2, H, root.x, root.y + 24, 30, 0, 0.18);
    sc.nodes.forEach((n) => (n.parents || []).forEach((pid) => {
      const p = byId[pid], g = n.gen;
      addBranch(n.x, n.y - 24, p.x, p.y + 28, 20 - g * 7, 0.15 + g * 0.3, 0.42 + g * 0.3);
    }));
    const nodeSvg = sc.nodes.map((n) => {
      const parts = n.label.split(' & ');
      const w = Math.max(140, Math.min(250, Math.max(...parts.map((p) => p.length)) * 9.5 + 40)), h = parts.length > 1 ? 62 : 46;
      return `<g transform="translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})"><g class="kk-node" style="--d:${(0.14 + n.gen * 0.3).toFixed(2)}">
        <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6"/>
        <rect class="kk-node-in" x="${-w / 2 + 4}" y="${-h / 2 + 4}" width="${w - 8}" height="${h - 8}" rx="4"/>
        <text text-anchor="middle" y="${parts.length > 1 ? -4 : 6}">${parts.map((p, i) => `<tspan x="0" dy="${i ? 20 : 0}">${i ? '&amp; ' : ''}${esc(p)}</tspan>`).join('')}</text>
      </g></g>`;
    }).join('');
    s.innerHTML = `<div class="kk-sticky">
      <div class="kk-tree-head"><p class="kk-kicker">${esc(sc.kicker)}</p><h3>${esc(sc.heading)}</h3><p>${esc(sc.note || '')}</p></div>
      <svg class="kk-tree-svg" viewBox="0 0 ${W} ${H}" aria-label="Family tree: ${esc(sc.nodes.map((n) => n.label).join(', '))}">
        ${branches.map((b) => `<path class="kk-branch" pathLength="1" d="${b.d}" stroke-width="${b.w}"/>`).join('')}
        ${leaves.map((l) => `<g transform="translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.r.toFixed(0)}) scale(${l.s.toFixed(2)})"><path class="kk-tleaf" style="--d:${l.d.toFixed(3)}" d="${O.leafPath}"/></g>`).join('')}
        ${nodeSvg}
      </svg></div>`;
    const bEls = [...s.querySelectorAll('.kk-branch')];
    let lastG = -1;
    return {
      el: s, steps: 1,
      update(st) {
        const g = seg(st.since, 0.4, 4.4);
        if (g === lastG) return;
        lastG = g;
        setVars(s, { grow: g, head: ease(seg(st.since, 0, 0.8)) });
        bEls.forEach((p, i) => {
          const v = seg(g, branches[i].t0, branches[i].t1);
          p.style.strokeDashoffset = (1 - v).toFixed(4);
          p.style.opacity = v > 0.003 ? 1 : 0; // hide the round-cap dot at zero length
        });
      },
    };
  };

  // Gold panels unfold like the book's fold-out page, then the story card rises.
  SCENES.accordion = (sc) => {
    const s = el('section', 'kk-scene kk-accordion');
    const tile = O.vineTile(BOOK.theme.ornament);
    const panels = Array.from({ length: 6 }, (_, i) => `<div class="kk-panel" style="--i:${i};background-image:${tile}"></div>`).join('');
    s.innerHTML = `<div class="kk-sticky">
      <div class="kk-fold">${panels}</div>
      <article class="kk-fold-card">
        <p class="kk-kicker">${esc(sc.kicker)}</p><h3>${esc(sc.heading)}</h3>
        ${sc.body.map((p) => `<p>${p}</p>`).join('')}
        ${sc.quote ? `<blockquote>${esc(sc.quote)}<cite>${esc(sc.quoteBy || '')}</cite></blockquote>` : ''}
      </article></div>`;
    return { el: s, steps: 1, onArrive: () => setTimeout(() => Sound.play('unfold'), 200), update(st) { setVars(s, { open: ease(seg(st.since, 0.2, 1.9)), card: ease(seg(st.since, 1.6, 2.5)) }); } };
  };

  function buildClosing(c) {
    const s = el('section', 'kk-scene kk-closing');
    s.innerHTML = `<div class="kk-sticky"><div class="kk-closing-inner kk-reveal">
      <div class="kk-closing-frame">${O.hexFrame()}<div class="kk-closing-text">
        <h2>${esc(c.heading)}</h2><p>${esc(c.body)}</p></div></div>
      <p class="kk-credit">${esc(c.credit)}</p></div></div>`;
    return { el: s, steps: 1, onArrive: () => Sound.play('end', 0.8), update() {} };
  }

  /* ── Stages: what fills the screen while a clip plays.
   *    state = { dt, since, time, dur, prog, idx, playing, active, mark(name) } ── */

  // Preface: the jeep keeps driving; trees turn to hill pines at "Darjeeling".
  STAGES.journey = (v, cfg) => {
    const t = BOOK.theme;
    v.innerHTML = `<div class="kk-journey is-moving">
      <div class="kk-sky"></div><div class="kk-sun"></div>
      <div class="kk-layer kk-l-far" style="background-image:${O.treeTile('round', t.band, 3, 900, 220)}"></div>
      <div class="kk-layer kk-l-far kk-cool-only" style="background-image:${O.treeTile('pine', '#9fb3a6', 5, 900, 260)}"></div>
      <div class="kk-layer kk-l-mid" style="background-image:${O.treeTile('round', t.ornament, 11, 900, 260)}"></div>
      <div class="kk-layer kk-l-mid kk-cool-only" style="background-image:${O.treeTile('pine', '#4f6e5d', 13, 900, 300)}"></div>
      <div class="kk-mist"></div>
      <div class="kk-road"><div class="kk-road-line"></div></div>
      <div class="kk-layer kk-l-near" style="background-image:${O.treeTile('grass', t.deep, 17, 900, 60)}"></div> <!-- the far roadside: behind the jeep -->
      <div class="kk-jeep">${O.jeep()}</div>
      <div class="kk-route"><span>${esc(cfg.from)}</span><div class="kk-route-track"><i></i></div><span>${esc(cfg.to)} · ${esc(cfg.distance)}</span></div>
      <p class="kk-darj">Darjeeling</p>
    </div>`;
    const j = v.firstElementChild;
    let drive = 0;
    return {
      update(st) {
        drive += st.dt * 0.45; // always moving
        setVars(j, { drive, route: st.prog });
        j.classList.toggle('is-cool', st.mark('cool'));
      },
    };
  };

  // Ornate hexagon frame; its border fills as the clip plays. Lines appear at their time.
  // Lines appear inside a hexagon at their times. `intro` lines fill the opening seconds and
  // clear away at `introUntil`, before the main lines arrive. `write: true` writes a line in.
  STAGES.frame = (v, cfg) => {
    const line = (l) => `<p class="kk-fl${l.spell ? ' kk-spell' : ''}${l.big ? ' kk-big' : ''}${l.write ? ' kk-write' : ''}">${l.spell ? [...l.text].map((ch, i) => `<span style="--i:${i}">${esc(ch)}</span>`).join('') : esc(l.text)}</p>`;
    const intro = cfg.intro || [];
    v.innerHTML = `<div class="kk-framestage">
      ${O.hexFrame()}
      ${intro.length ? `<div class="kk-frame-lines kk-frame-intro">${intro.map(line).join('')}</div>` : ''}
      <div class="kk-frame-lines">${(cfg.lines || []).map(line).join('')}</div>
    </div>`;
    const f = v.firstElementChild, ls = [...f.querySelectorAll('.kk-frame-lines:not(.kk-frame-intro) .kk-fl')];
    const is = [...f.querySelectorAll('.kk-frame-intro .kk-fl')];
    const until = cfg.introUntil ?? ((cfg.lines && cfg.lines[0] ? cfg.lines[0].at : 0) - 0.4);
    return {
      update(st) {
        setVars(f, { prog: st.prog, in: ease(seg(st.since, 0, 1.4)) });
        is.forEach((p, i) => p.classList.toggle('on', st.time >= intro[i].at && st.time < until));
        ls.forEach((p, i) => p.classList.toggle('on', st.time >= cfg.lines[i].at));
      },
    };
  };

  // Chapter Two: claw marks tear across the father's written account.
  STAGES.claws = (v, cfg) => {
    v.innerHTML = `<div class="kk-clawstage">
      <p class="kk-year">${esc(cfg.year)}</p>
      <figure class="kk-doc"><blockquote>${esc(cfg.document)}</blockquote><figcaption>${esc(cfg.documentBy)}</figcaption></figure>
      <svg class="kk-claws" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M120 40 C220 200 300 380 360 580"/>
        <path pathLength="1" d="M210 20 C300 190 380 360 450 560"/>
        <path pathLength="1" d="M300 30 C380 180 450 330 530 520"/>
      </svg>
    </div>`;
    const c = v.firstElementChild;
    return {
      update(st) {
        setVars(c, { in: ease(seg(st.since, 0, 1.1)) });
        c.classList.toggle('is-torn', st.idx >= cfg.slashAt);
        c.classList.toggle('is-still', st.idx >= 4);
      },
    };
  };

  // Chapter Three: a song's lines, transliteration over translation, a bell that swings.
  STAGES.lyrics = (v, cfg) => {
    v.innerHTML = `<div class="kk-lyricstage">
      <div class="kk-bell">${O.bell()}</div>
      <div class="kk-lyric-win"><div class="kk-lyric-list">${cfg.lines.map((l) => l.quote
        ? `<div class="kk-ly kk-ly-quote"><p class="kk-ta">“${esc(l.quote)}”</p><p class="kk-en">${esc(l.by)}</p></div>`
        : `<div class="kk-ly"><p class="kk-ta">${esc(l.ta)}</p><p class="kk-en">${esc(l.en)}</p></div>`).join('')}</div></div>
    </div>`;
    const root = v.firstElementChild, list = root.querySelector('.kk-lyric-list'), items = [...list.children];
    let cur = -2;
    return {
      update(st) {
        root.classList.toggle('is-ringing', st.since > 0.3 && st.idx < 1);
        const i = Math.min(st.idx, items.length - 1);
        if (i !== cur) {
          cur = i;
          items.forEach((it, k) => { it.classList.toggle('on', k === i); it.classList.toggle('past', k < i); });
          const target = items[Math.max(0, i)];
          list.style.transform = `translateY(${-(target.offsetTop + target.offsetHeight / 2)}px)`;
        }
      },
    };
  };

  // The great green comma, with a counter of every Tuesday.
  STAGES.comma = (v, cfg) => {
    const c = cfg.counter;
    v.innerHTML = `<div class="kk-commastage">
      ${c ? `<div class="kk-counter"><span class="kk-count">0</span><span class="kk-count-label">${esc(c.label)}</span><span class="kk-count-years"><b class="kk-count-year">${c.from}</b> - ${c.to}</span></div>` : ''}
      <div class="kk-comma-wrap">${O.comma()}<div class="kk-comma-quote">
        <p class="kk-cq">${esc(cfg.quote).split(' ').map((w) => `<span>${w}</span>`).join(' ')}</p>
        <p class="kk-cq-sub">${esc(cfg.quoteSub || '')}</p></div></div>
    </div>`;
    const r = v.firstElementChild, n = r.querySelector('.kk-count'), y = r.querySelector('.kk-count-year');
    return {
      update(st) {
        setVars(r, { in: ease(seg(st.since, 0, 1.5)) });
        if (c) {
          const f = ease(seg(st.since, 0.4, 9)); // count up over the first few seconds
          n.textContent = Math.round(f * c.count);
          y.textContent = Math.round(c.from + f * (c.to - c.from));
        }
        r.classList.toggle('is-quote', st.idx >= cfg.quoteAt);
      },
    };
  };

  // Kamalambal's cassettes: reels turn with the clip, tape winds left to right.
  STAGES.cassette = (v, cfg) => {
    v.innerHTML = `<div class="kk-tapestage">
      ${cfg.flower ? `<div class="kk-flower">${O.flower()}</div>` : ''}
      ${cfg.tapes.map((t, i) => `<div class="kk-tape kk-tape-${i}">${O.cassette(esc(t.label), esc(t.sub))}</div>`).join('')}
    </div>`;
    const r = v.firstElementChild, tape = r.querySelector('.kk-tape-0');
    const L = tape.querySelector('.kk-cs-tape-l'), R = tape.querySelector('.kk-cs-tape-r');
    const rl = tape.querySelector('.kk-cs-reel-l'), rr = tape.querySelector('.kk-cs-reel-r');
    return {
      update(st) {
        setVars(r, { in: ease(seg(st.since, 0, 1.4)), fall: seg(st.since, 0.8, 11) });
        L.setAttribute('r', (16 + 15 * (1 - st.prog)).toFixed(1));
        R.setAttribute('r', (16 + 15 * st.prog).toFixed(1));
        const a = (st.time * 140) % 360;
        rl.setAttribute('transform', `rotate(${a.toFixed(1)} 110 110)`);
        rr.setAttribute('transform', `rotate(${a.toFixed(1)} 210 110)`);
      },
    };
  };

  // A real photograph as a print. It drifts slowly closer to `focus` the whole time you're on it
  // (the picture itself is never altered). `petals` names a cue mark: flower petals fall from
  // `petalsFrom` when it is spoken. `tags` point at people: a ring and/or a name appear at a cue
  // mark (or `at` a time in seconds), and a tag's `sub` line can wait for a later mark (`subMark`).
  STAGES.photo = (v, cfg) => {
    const [fx, fy] = cfg.focus || [50, 50];
    const [px, py] = cfg.petalsFrom || [fx, fy];
    let seed = 11; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const petals = cfg.petals ? Array.from({ length: 34 }, (_, i) => {
      const jas = i % 4 === 3; // a few white jasmine buds among the rose petals
      return `<i class="kk-petal${jas ? ' kk-jasmine' : ''}" style="left:${(px + (rnd() - .5) * 16).toFixed(1)}%;top:${(py + (rnd() - .5) * 8).toFixed(1)}%;` +
        `--dx:${((rnd() - .5) * 26).toFixed(1)}cqw;--rot:${Math.round(rnd() * 540 - 270)}deg;--dur:${(4.2 + rnd() * 3.2).toFixed(2)}s;--del:${(rnd() * 3.4).toFixed(2)}s;--s:${(.7 + rnd() * .7).toFixed(2)}"></i>`;
    }).join('') : '';
    // A tag is a ring at (x, y) and/or a name. The name sits at (nameX, nameY) if given (its bottom
    // edge; align: 'right' ends it there), otherwise just above and right of the ring or the point.
    const [aw, ah] = cfg.aspect || [1600, 1112];
    const AR = aw / ah; // the window's width over height: turns ring sizes into heights
    const tags = (cfg.tags || []).map((t) => {
      const r = t.ring || 0;
      const nx = t.nameX ?? (t.x + r * 0.72), ny = t.nameY ?? (t.y - r * AR * 0.72);
      return `<div class="kk-ptag">
        ${r ? `<svg class="kk-pring" viewBox="0 0 100 100" aria-hidden="true" style="left:${t.x}%;top:${t.y}%;--r:${r}"><circle cx="50" cy="50" r="47" pathLength="1"/></svg>` : ''}
        <p class="kk-ptag-name${t.align === 'right' ? ' is-right' : ''}${r ? ' after-ring' : ''}" style="left:${nx}%;top:${ny}%">${esc(t.label)}${t.sub ? `<span class="kk-ptag-sub">${esc(t.sub)}</span>` : ''}</p>
      </div>`;
    }).join('');
    v.innerHTML = `<div class="kk-photostage">
      <figure class="kk-print">
        <div class="kk-print-win" style="--fx:${fx}%;--fy:${fy}%;--ar:${aw} / ${ah};--arn:${AR.toFixed(4)}">
          <div class="kk-print-move">
            ${cfg.video
              ? `<video src="${esc(cfg.video)}"${cfg.poster ? ` poster="${esc(cfg.poster)}"` : ''} muted playsinline preload="auto" disablepictureinpicture aria-label="${esc(cfg.alt || cfg.caption || '')}"></video>`
              : `<img src="${esc(cfg.src)}" alt="${esc(cfg.alt || cfg.caption || '')}" draggable="false">`}
            <div class="kk-print-spot"></div>
            ${tags}
          </div>
          <div class="kk-petals" aria-hidden="true">${petals}</div>
        </div>
        ${cfg.caption ? `<figcaption>${esc(cfg.caption)}</figcaption>` : ''}
      </figure>
    </div>`;
    const r = v.firstElementChild, tagEls = [...r.querySelectorAll('.kk-ptag')];
    const win = r.querySelector('.kk-print-win'), vid = r.querySelector('video');
    const zoom = cfg.video ? 1 : (cfg.zoom || 1.14), over = cfg.zoomOver || 48;
    // A video made with a layered camera move (cfg.move): names and rings ride along with the person they
    // mark. The same sums as the render: things at depth z (0 far, 1 near) grow by far + (near - far) * z
    // around (x, y) and slide left by drift * (z - from), all in % of the picture, eased over the clip.
    const mv = cfg.move;
    const camAt = (time, dur) => {
      if (!mv || RM) return 0;
      const f = clamp(time / dur), sm = f * f * f * (f * (f * 6 - 15) + 10);
      return 0.3 * f + 0.7 * sm;
    };
    const place = (x, y, z, T) => {
      if (!mv) return [x, y, 1];
      const s = 1 + T * (mv.far + mv.near * (z ?? 0.5));
      return [mv.x + (x - mv.x) * s - T * mv.drift * ((z ?? 0.5) - mv.from), mv.y + (y - mv.y) * s, s];
    };
    const rings = tagEls.map((el) => el.querySelector('.kk-pring')), names = tagEls.map((el) => el.querySelector('.kk-ptag-name'));
    return {
      update(st) {
        setVars(r, { in: ease(seg(st.since, 0, 1.4)), z: 1 + (zoom - 1) * ease(seg(st.since, 0, over)) });
        if (vid) { // the film follows the voice: it plays, pauses and seeks with the clip
          const tt = Math.min(st.time, (vid.duration || st.dur) - 0.05);
          if (st.playing && !RM) {
            if (vid.paused) vid.play().catch(() => {});
            if (Math.abs(vid.currentTime - tt) > 0.3) vid.currentTime = tt;
          } else {
            if (!vid.paused) vid.pause();
            if (!RM && vid.readyState > 0 && Math.abs(vid.currentTime - tt) > 0.05) vid.currentTime = tt;
          }
        }
        // A name sits at (nameX, nameY) and, with `slide: [dx, dy]`, glides that far (in %) from the
        // moment it appears (`at`, in seconds) to the end of the clip, slowly crossing its person.
        const T = camAt(st.time, st.dur);
        (cfg.tags || []).forEach((t, i) => {
          const r0 = t.ring || 0;
          let nx = t.nameX ?? (t.x + r0 * 0.72), ny = t.nameY ?? (t.y - r0 * AR * 0.72);
          if (t.slide && !RM) {
            const t0 = t.at ?? 0, p = clamp((st.time - t0) / Math.max(1, (t.slideOver ?? (st.dur - t0))));
            const e = 0.5 - 0.5 * Math.cos(Math.PI * p);
            nx += t.slide[0] * e; ny += (t.slide[1] || 0) * e;
          }
          if (mv) {
            const [x, y, s] = place(t.x, t.y, t.z, T);
            if (rings[i]) { rings[i].style.left = `${x}%`; rings[i].style.top = `${y}%`; rings[i].style.setProperty('--r', r0 * s); }
            [nx, ny] = place(nx, ny, t.z, T);
          }
          names[i].style.left = `${nx}%`; names[i].style.top = `${ny}%`;
        });
        if (mv) {
          const [sx, sy] = place(fx, fy, cfg.focusZ, T);
          win.style.setProperty('--fx', `${sx}%`); win.style.setProperty('--fy', `${sy}%`);
        }
        if (cfg.petals) r.classList.toggle('is-falling', st.mark(cfg.petals));
        (cfg.tags || []).forEach((t, i) => {
          tagEls[i].classList.toggle('on', t.at != null ? st.time >= t.at : (!t.mark || st.mark(t.mark)));
          tagEls[i].classList.toggle('sub-on', !t.subMark || st.mark(t.subMark));
        });
        if (cfg.spot) r.classList.toggle('is-spot', st.mark(cfg.spot));
      },
    };
  };

  // For video pieces (later chapters): the clip plays inside a hexagon mask.
  STAGES.portrait = (v, cfg, sc, clip) => {
    v.innerHTML = `<div class="kk-portrait"><div class="kk-portrait-mask">${cfg.poster ? `<img src="${esc(cfg.poster)}" alt="">` : '<p>Video to come</p>'}</div>${O.hexFrame()}</div>`;
    const p = v.firstElementChild, mask = p.querySelector('.kk-portrait-mask');
    if (clip.el && clip.m.kind === 'video') mask.prepend(clip.el);
    return { update(st) { setVars(p, { prog: st.prog, in: ease(seg(st.since, 0, 1.2)) }); p.classList.toggle('has-video', clip.live); } };
  };

  /* ── Sound: one mute button; the first tap anywhere allows audio ────── */
  function unlock() {
    if (S.unlocked) { // already set up: a later tap just (re)starts anything the browser refused
      Sound.start();
      S.listens.forEach((l) => {
        const c = l.clip;
        if (c.playing && c.el && c.el.paused) { c.usingEl = false; c.startEl(); }
        else if (!c.primed) c.prime(); // iPhone: a voice clip only plays later if a tap started it once
      });
      return;
    }
    S.unlocked = true; S.unlockedAt = performance.now();
    Sound.start();
    S.listens.forEach((l) => { if (!l.clip.gain) l.clip.gain = Sound.wire(l.clip.el); });
    Sound.loops.forEach((l) => { if (!l.gain) l.gain = Sound.wire(l.el); });
    S.listens.forEach((l) => { if (l.clip.playing) l.clip.startEl(); else l.clip.prime(); });
    paintMute();
  }
  function paintMute() {
    // Sound is on by default: the button only shows "off" when the reader mutes it.
    // Phones block sound until the first tap: until sound is really coming out, say so.
    const b = UI.mute, off = S.muted, waiting = !off && !S.live;
    b.querySelector('.kk-mute-icon').innerHTML = off || waiting ? ICON.mute : ICON.sound;
    b.setAttribute('aria-label', off || waiting ? 'Turn sound on' : 'Mute');
    b.querySelector('.kk-mute-label').textContent = waiting ? 'Tap for sound' : off ? 'Sound off' : 'Sound on';
    b.classList.toggle('is-off', off);
    b.classList.toggle('is-waiting', waiting);
  }

  function buildChrome() {
    const bar = el('div', 'kk-progress'); bar.innerHTML = '<i></i>';
    const rail = el('nav', 'kk-rail');
    rail.setAttribute('aria-label', 'Chapters');
    rail.innerHTML = BOOK.chapters.map((c) => `<a href="#${c.id}" data-ch="${c.id}"><b>${esc(c.number ? 'Chapter ' + c.number : c.label)}</b><span></span></a>`).join('');
    const mute = el('button', 'kk-mute');
    mute.innerHTML = '<span class="kk-mute-label"></span><span class="kk-mute-icon"></span><span class="kk-eq" aria-hidden="true"><i></i><i></i><i></i></span>';
    document.body.append(bar, rail, mute);
    // `home`: a logo button in the top-right corner back to the book's landing page (as in the
    // digital book); the sound button then sits just below it.
    if (BOOK.home) {
      const h = el('a', 'kk-home');
      h.href = BOOK.home.href || '../';
      h.innerHTML = BOOK.home.logo ? `<img src="${esc(BOOK.home.logo)}" alt="" draggable="false">` : 'K';
      h.setAttribute('aria-label', BOOK.home.label || 'Back to the home page'); h.title = BOOK.home.label || 'Back to the home page';
      h.addEventListener('click', (e) => e.stopPropagation());
      document.body.append(h); document.documentElement.classList.add('kk-has-home');
    }
    mute.addEventListener('click', (e) => {
      e.stopPropagation();
      // If no sound is actually coming out yet, a tap always turns it on (never off).
      if (!S.unlocked || !Sound.running() || performance.now() - (S.unlockedAt || 0) < 800) { S.muted = false; unlock(); }
      else S.muted = !S.muted;
      Sound.setMuted(S.muted);
      Sound.play('tick');
      paintMute();
    });
    return { bar: bar.firstChild, rail, mute };
  }

  /* ── Loop ───────────────────────────────────────────────────────────── */
  let last = performance.now(), UI, chapters, lastCh;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const vh = window.innerHeight;
    let active = null;
    for (const sc of S.scenes) {
      const r = sc.el.getBoundingClientRect();
      const visible = r.bottom > 0 && r.top < vh;
      const isActive = r.top <= vh * 0.5 && r.bottom > vh * 0.5;
      if (isActive && !sc.arrived) { sc.arrived = true; sc.el.classList.add('is-in'); if (sc.onArrive) sc.onArrive(); }
      if (sc.arrived && visible) sc.since += dt;
      if (sc.isListen && isActive) active = sc;
      if (!visible && !(sc.isListen && sc.clip.playing)) continue;
      const step = clamp(Math.round(-r.top / vh), 0, sc.steps - 1);
      sc.update({ dt: visible ? dt : 0, since: sc.since, step, active: isActive, visible });
    }
    if (active !== S.active) {
      S.active = active;
      if (active) active.clip.restart(); // every arrival plays the clip whole, from the start
    }
    let playing = false;
    for (const l of S.listens) {
      l.clip.want = l === active;
      l.clip.tick(dt);
      if (l.amb) l.amb.tick(dt, l === active);
      if (l.clip.usingEl && l.clip.want) playing = true;
    }
    Sound.tick(dt, active && active.clip.holding && active.clip.vol > 0.05 ? active.mode() : 'idle');
    const live = !!S.unlocked && Sound.running();
    if (live !== S.live) { S.live = live; paintMute(); }
    UI.mute.classList.toggle('is-playing', S.unlocked && !S.muted);

    const doc = document.documentElement;
    UI.bar.style.transform = `scaleX(${clamp(window.scrollY / (doc.scrollHeight - vh)).toFixed(4)})`;
    let cur = null;
    for (const c of chapters) if (c.getBoundingClientRect().top <= vh * 0.5) cur = c.id;
    if (cur !== lastCh) {
      lastCh = cur;
      UI.rail.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.ch === cur));
      document.body.classList.toggle('kk-in-book', !!cur);
    }
    requestAnimationFrame(frame);
  }

  /* ── Paging: one wheel gesture or key press = one step ──────────────────
   * Touch scrolling keeps native scroll-snap, which already stops at each step. */
  let animEnd = 0, lastWheel = 0, lastAbs = 0, armed = true, acc = 0;
  function stepTops() {
    const vh = window.innerHeight, tops = [];
    S.scenes.forEach((sc) => {
      const top = sc.el.getBoundingClientRect().top + window.scrollY;
      for (let i = 0; i < sc.steps; i++) tops.push(Math.round(top + i * vh));
    });
    return tops;
  }
  function page(dir) {
    const tops = stepTops(), y = window.scrollY;
    let idx = 0;
    tops.forEach((t, i) => { if (Math.abs(t - y) < Math.abs(tops[idx] - y)) idx = i; });
    const next = clamp(idx + dir, 0, tops.length - 1);
    if (next === idx && Math.abs(tops[idx] - y) < 2) return;
    Sound.play('page', 0.7);
    glide(tops[next]);
  }
  // Our own eased scroll (snap paused while it runs) so every browser turns the page the same way.
  let glideId = 0;
  function glide(y, dur = RM ? 1 : 950) {
    const html = document.documentElement, y0 = window.scrollY, t0 = performance.now(), id = ++glideId;
    const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    animEnd = t0 + dur + 120;
    html.style.scrollSnapType = 'none';
    const step = (now) => {
      if (id !== glideId) return;
      const p = clamp((now - t0) / dur);
      window.scrollTo(0, y0 + (y - y0) * inOut(p));
      if (p < 1) requestAnimationFrame(step);
      else html.style.scrollSnapType = '';
    };
    requestAnimationFrame(step);
  }
  function onWheel(e) {
    if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; // pinch-zoom, sideways
    e.preventDefault();
    const now = performance.now(), gap = now - lastWheel, abs = Math.abs(e.deltaY);
    lastWheel = now;
    if (gap > 220 || (abs > 40 && abs > lastAbs * 2.5)) { armed = true; acc = 0; } // a fresh gesture
    lastAbs = abs;
    if (!armed || now < animEnd) return; // still the same swipe's momentum
    acc += e.deltaY;
    if (Math.abs(acc) > 24) { armed = false; page(acc > 0 ? 1 : -1); acc = 0; }
  }
  function onKey(e) {
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    const down = ['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey);
    const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
    if (!down && !up) return;
    if (e.key === ' ' && e.target.closest && e.target.closest('button, a')) return;
    e.preventDefault();
    if (performance.now() < animEnd) return;
    page(down ? 1 : -1);
  }

  /* ── Boot ───────────────────────────────────────────────────────────── */
  function add(parent, sc) {
    if (!sc) return;
    sc.since = 0; sc.arrived = false;
    sc.el.style.setProperty('--steps', sc.steps);
    for (let i = 0; i < sc.steps; i++) { // one snap point per step = one scroll per step
      const m = el('div', 'kk-snap'); m.style.top = `calc(${i} * var(--kk-vh))`; sc.el.append(m);
    }
    parent.append(sc.el);
    S.scenes.push(sc);
  }

  function boot() {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!location.hash) window.scrollTo(0, 0);
    applyTheme(BOOK.theme);
    Sound.init(BOOK.sound);
    if (RM) document.body.classList.add('kk-rm');
    const app = document.getElementById('kk-app');
    add(app, buildCover(BOOK.meta));
    BOOK.chapters.forEach((ch) => {
      const wrap = el('div', 'kk-chapter');
      wrap.id = ch.id;
      app.append(wrap);
      // Chapters flow straight into their first scene, which carries the chapter's name at the top.
      // A chapter can still ask for its own gold-band title page with `opener: true`.
      if (ch.opener) add(wrap, buildOpener(ch));
      ch.scenes.forEach((sc, i) => {
        const make = SCENES[sc.type];
        if (!make) { console.warn('[KK] unknown scene type', sc.type); return; }
        const scene = make(sc, ch);
        if (i === 0 && !ch.opener) chapterHead(scene.el, ch, sc);
        add(wrap, scene);
      });
    });
    if (BOOK.closing) add(app, buildClosing(BOOK.closing));
    UI = buildChrome();
    paintMute();
    chapters = [...document.querySelectorAll('.kk-chapter')];

    // Music starts straight away where the browser allows it; otherwise the first
    // tap or key press anywhere (Begin, a scroll key, the page) starts it.
    // Phones only allow sound on a finished tap (touchend / click), not on touch-down, and a
    // refused start must be retried: so every tap tries again until sound is really running.
    const GESTURES = ['pointerdown', 'touchend', 'click', 'keydown']; // pointerdown counts for a mouse only
    const stop = () => GESTURES.forEach((e) => window.removeEventListener(e, first, true));
    const ready = () => Sound.running() && S.listens.every((l) => !l.clip.el || l.clip.primed);
    const first = (e) => {
      if (e && e.type === 'pointerdown' && e.pointerType !== 'mouse') return; // phones: wait for the finger to lift
      unlock(); setTimeout(() => { if (ready()) stop(); }, 500);
    };
    GESTURES.forEach((e) => window.addEventListener(e, first, true));
    const probe = Sound.decks[0] && Sound.decks[0].el;
    if (probe) {
      probe.volume = 0;
      const p = probe.play();
      if (p) p.then(() => { probe.pause(); probe.volume = 1; first(); }).catch(() => { probe.volume = 1; });
    }
    document.querySelectorAll('[data-begin]').forEach((b) => b.addEventListener('click', () => { unlock(); Sound.play('begin'); setTimeout(() => page(1), 350); }));
    document.addEventListener('visibilitychange', () => (document.hidden ? Sound.pauseAll() : Sound.resumeAll()));
    window.addEventListener('pagehide', () => Sound.pauseAll());
    window.addEventListener('pageshow', (e) => { if (e.persisted && !document.hidden) Sound.resumeAll(); });
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    UI.rail.addEventListener('click', (e) => {
      const a = e.target.closest('a'); if (!a) return;
      e.preventDefault();
      Sound.play('page', 0.7);
      glide(document.getElementById(a.dataset.ch).offsetTop, 1400);
    });
    requestAnimationFrame(frame);
  }

  // Add ?sound-check to the page address to see, on the phone itself, what the audio is doing.
  function soundCheck() {
    if (!/[?&]sound-check/.test(location.search)) return;
    const box = el('pre', 'kk-soundcheck');
    box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;margin:0;padding:10px;background:rgba(0,0,0,.82);color:#fff;font:11px/1.4 ui-monospace,Menlo,monospace;white-space:pre-wrap;border-radius:8px;pointer-events:none';
    document.body.append(box);
    const taps = [];
    ['pointerdown', 'pointerup', 'touchend', 'click'].forEach((t) => window.addEventListener(t, (e) => { taps.push(t + (e.pointerType ? ':' + e.pointerType : '')); if (taps.length > 6) taps.shift(); }, true));
    setInterval(() => {
      const d = Sound.decks[Sound.act], c = S.active && S.active.clip;
      box.textContent = [
        'audioSession: ' + (navigator.audioSession ? navigator.audioSession.type : 'not supported'),
        'mix: ' + (Sound.ctx ? Sound.ctx.state : 'not made yet') + '   unlocked: ' + !!S.unlocked + '   muted: ' + !!S.muted,
        'music: ' + (d ? (d.el.paused ? 'PAUSED' : 'playing') + ' t=' + d.el.currentTime.toFixed(1) + ' ready=' + d.el.readyState + ' gain=' + (d.gain ? d.gain.gain.value.toFixed(2) : 'none') : 'none'),
        'voice: ' + (c ? (c.el.paused ? 'paused' : 'playing') + ' t=' + c.t.toFixed(1) + ' enabled=' + !!c.primed + ' gain=' + (c.gain ? c.gain.gain.value.toFixed(2) : 'none') : 'no clip on this page'),
        'last error: ' + (Sound.lastErr || 'none'),
        'taps: ' + taps.join(' '),
        navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''),
      ].join('\n');
    }, 400);
  }

  window.KK = {
    registerStage: (name, fn) => { STAGES[name] = fn; },
    registerScene: (name, fn) => { SCENES[name] = fn; },
    state: S,
    sound: Sound,
    next: () => page(1),
    prev: () => page(-1),
  };
  const go = () => { boot(); soundCheck(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();
