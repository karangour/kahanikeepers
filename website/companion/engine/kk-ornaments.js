/* Kahani Keepers · Audio-visual companion · ornament library
 * Every ornament is plain SVG markup that reads colours from CSS variables
 * (--kk-band, --kk-ornament, --kk-deep, --kk-accent, --kk-paper), so a new
 * book re-skins them by changing its theme, not this file.
 * Paths marked class="kk-draw" use pathLength="1" so CSS can draw them in
 * with stroke-dashoffset: calc(1 - var(--something)).
 */
(function () {
  'use strict';

  const hexPts = (cx, cy, r, rot = 0) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = ((-90 + 60 * i + rot) * Math.PI) / 180;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
  const ptsPath = (p) => 'M' + p.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join(' L') + ' Z';

  // One repeat of the chapter-band vine (240 × 72).
  const VINE_STROKES = [
    'M0 36 C30 36 40 14 70 14 C100 14 110 58 140 58 C170 58 180 36 240 36',
    'M70 14 C78 2 98 2 100 14 C102 24 88 26 86 18',
    'M140 58 C132 70 112 70 110 58 C108 48 122 46 124 54',
    'M40 27 C34 14 22 12 16 20 C12 26 20 30 24 25',
    'M200 45 C206 58 218 60 224 52 C228 46 220 42 216 47',
    'M118 36 C124 28 134 26 140 30',
    'M182 38 C176 46 166 48 160 44',
  ];
  const VINE_LEAVES = [
    'M104 30 C112 21 124 21 131 28 C122 35 112 35 104 30Z',
    'M46 44 C53 53 65 55 72 48 C65 41 55 40 46 44Z',
    'M168 26 C175 15 188 13 195 20 C188 29 177 31 168 26Z',
    'M8 47 C15 55 26 57 32 50 C26 44 17 42 8 47Z',
    'M222 22 C228 14 238 14 242 19 C236 25 228 26 222 22Z',
  ];

  const O = {
    hexPts,

    /** The irregular hexagon of the book's Opening Card. */
    openingHex() {
      const d = 'M96 12 L232 52 L290 166 L226 286 L60 252 L10 120 Z';
      return `<svg class="kk-opening-hex" viewBox="0 0 300 300" aria-hidden="true">
        <path class="kk-draw kk-hex-a" pathLength="1" d="${d}"/>
        <path class="kk-draw kk-hex-b" pathLength="1" d="${d}" transform="translate(150 150) scale(.94) translate(-150 -150)"/>
      </svg>`;
    },

    /** Horizontal vine strip for the chapter band; n repeats. */
    vineStrip(n = 8) {
      let g = '';
      for (let i = 0; i < n; i++) {
        g += `<g transform="translate(${i * 240} 0)">` +
          VINE_STROKES.map((d) => `<path class="kk-draw" pathLength="1" d="${d}"/>`).join('') +
          VINE_LEAVES.map((d) => `<path class="kk-leaf" d="${d}"/>`).join('') +
          `</g>`;
      }
      return `<svg class="kk-vine" viewBox="0 0 ${n * 240} 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g>${g}</g>
        <g transform="translate(120 72) scale(1 -1)" opacity=".55">${g}</g>
      </svg>`;
    },

    /** A tile of the vine, as a data URI, for CSS backgrounds (accordion panels). */
    vineTile(ink) {
      const s = VINE_STROKES.map((d) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`).join('') +
        VINE_LEAVES.map((d) => `<path d="${d}" fill="${ink}"/>`).join('');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="240" viewBox="0 0 72 240"><g transform="translate(72 0) rotate(90)">${s}</g></svg>`;
      return `url('data:image/svg+xml,${encodeURIComponent(svg)}')`;
    },

    /** Ornate gold hexagon frame (the book's pull-quote frame) with a progress ring. */
    hexFrame() {
      const outer = hexPts(200, 220, 188, 6);
      const inner = hexPts(200, 220, 174, 6);
      const curl = (x, y, ang, flip) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang}) scale(1 ${flip})">
          <path class="kk-draw" pathLength="1" d="M-4 0 C10 -18 34 -20 40 -4 C44 8 30 16 22 8 C17 3 22 -3 27 0"/>
          <path class="kk-draw" pathLength="1" d="M-4 0 C14 10 26 26 18 38 C12 46 2 40 6 32"/>
          <path class="kk-leaf" d="M30 -18 C38 -28 52 -28 56 -20 C48 -12 38 -12 30 -18Z"/>
        </g>`;
      const v0 = outer[5], v3 = outer[2];
      return `<svg class="kk-hexframe" viewBox="-20 0 440 440" aria-hidden="true">
        <path class="kk-draw kk-frame-line" pathLength="1" d="${ptsPath(outer)}"/>
        <path class="kk-draw kk-frame-line kk-frame-thin" pathLength="1" d="${ptsPath(inner)}"/>
        <path class="kk-ring" pathLength="1" d="${ptsPath(outer)}"/>
        ${curl(v0[0], v0[1], 200, 1)}${curl(v3[0], v3[1], 20, 1)}
      </svg>`;
    },

    /** Small hexagon with a progress ring, for the player button. */
    hexProgress() {
      const p = ptsPath(hexPts(24, 24, 20));
      return `<svg class="kk-hexprog" viewBox="0 0 48 48" aria-hidden="true">
        <path class="kk-hexprog-bg" d="${p}"/><path class="kk-ring" pathLength="1" d="${p}"/>
      </svg>`;
    },

    fleuron() {
      return `<svg class="kk-fleuron-svg" viewBox="0 0 160 28" aria-hidden="true">
        <path d="M0 16 H58 M102 16 H160" stroke="currentColor" stroke-width="1" fill="none"/>
        <path fill="currentColor" d="M80 4 C86 10 86 16 80 20 C74 16 74 10 80 4Z"/>
        <path fill="currentColor" d="M66 18 C72 12 79 14 80 20 C74 24 68 23 66 18Z"/>
        <path fill="currentColor" d="M94 18 C88 12 81 14 80 20 C86 24 92 23 94 18Z"/>
        <circle cx="80" cy="25" r="1.6" fill="currentColor"/>
      </svg>`;
    },

    /** The great green comma of the book's full-page quotes (page 9). */
    comma() {
      const d = 'M318 6 C178 40 70 150 52 318 C36 452 120 548 236 548 C352 548 430 466 430 360 C430 256 352 182 254 182 C222 182 196 188 172 198 C200 112 250 52 318 6 Z';
      return `<svg class="kk-comma" viewBox="0 0 480 560" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <path class="kk-comma-fill" d="${d}"/>
        <path class="kk-draw kk-comma-line" pathLength="1" d="${d}" transform="translate(240 280) scale(.93) translate(-240 -280)"/>
      </svg>`;
    },

    cassette(label, sub) {
      const spokes = (cx) => [0, 60, 120].map((a) =>
        `<rect x="${cx - 1.6}" y="96" width="3.2" height="28" rx="1" transform="rotate(${a} ${cx} 110)"/>`).join('');
      return `<svg class="kk-cassette-svg" viewBox="0 0 320 200" aria-hidden="true">
        <rect class="kk-cs-body" x="4" y="4" width="312" height="192" rx="12"/>
        <rect class="kk-cs-label" x="24" y="20" width="272" height="112" rx="6"/>
        <text class="kk-cs-title" x="44" y="58">${label}</text>
        <text class="kk-cs-sub" x="44" y="80">${sub}</text>
        <rect class="kk-cs-window" x="74" y="88" width="172" height="44" rx="22"/>
        <circle class="kk-cs-tape kk-cs-tape-l" cx="110" cy="110" r="30"/>
        <circle class="kk-cs-tape kk-cs-tape-r" cx="210" cy="110" r="16"/>
        <g class="kk-cs-reel kk-cs-reel-l"><circle cx="110" cy="110" r="13"/>${spokes(110)}</g>
        <g class="kk-cs-reel kk-cs-reel-r"><circle cx="210" cy="110" r="13"/>${spokes(210)}</g>
        <path class="kk-cs-base" d="M60 196 L76 150 H244 L260 196 Z"/>
        <circle class="kk-cs-hole" cx="100" cy="176" r="5"/><circle class="kk-cs-hole" cx="220" cy="176" r="5"/>
      </svg>`;
    },

    bell() {
      return `<svg class="kk-bell-svg" viewBox="0 0 100 120" aria-hidden="true">
        <path d="M50 4 V16" class="kk-bell-line"/>
        <path class="kk-bell-body" d="M50 16 C30 16 24 34 24 56 C24 74 18 84 10 92 H90 C82 84 76 74 76 56 C76 34 70 16 50 16 Z"/>
        <circle class="kk-bell-clap" cx="50" cy="102" r="8"/>
      </svg>`;
    },

    flower() {
      const petal = 'M0 0 C-9 -10 -8 -26 0 -32 C8 -26 9 -10 0 0Z';
      return `<svg class="kk-flower-svg" viewBox="-40 -40 80 80" aria-hidden="true">
        ${[0, 72, 144, 216, 288].map((a) => `<path d="${petal}" transform="rotate(${a})"/>`).join('')}
        <circle r="7" class="kk-flower-eye"/></svg>`;
    },

    jeep() {
      return `<svg class="kk-jeep-svg" viewBox="0 0 170 90" aria-hidden="true">
        <path class="kk-jeep-body" d="M10 62 V42 Q10 38 14 38 H52 L62 18 H70 L64 38 H128 Q136 38 140 44 L156 46 Q162 47 162 54 V62 Z"/>
        <rect class="kk-jeep-body" x="100" y="20" width="4" height="18"/>
        <path class="kk-jeep-body" d="M66 22 H104 V26 H66 Z"/>
        <g class="kk-wheel"><circle cx="40" cy="66" r="15"/><circle class="kk-hub" cx="40" cy="66" r="5"/></g>
        <g class="kk-wheel"><circle cx="132" cy="66" r="15"/><circle class="kk-hub" cx="132" cy="66" r="5"/></g>
        <circle class="kk-jeep-body" cx="8" cy="48" r="10"/>
      </svg>`;
    },

    /** A wide, tileable row of trees as a data-URI background.
     *  kind: 'round' (plains), 'pine' (hills), 'grass'. */
    treeTile(kind, color, seed = 1, w = 900, h = 300) {
      let s = seed;
      const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      let g = '';
      if (kind === 'grass') {
        for (let x = 0; x < w; x += 9) {
          const hh = 10 + rnd() * 26;
          g += `<path d="M${x} ${h} q${2 + rnd() * 4} ${-hh / 2} ${rnd() * 8 - 2} ${-hh}" stroke="${color}" stroke-width="2" fill="none"/>`;
        }
      } else {
        for (let x = 20; x < w - 20; x += 60 + rnd() * 70) {
          const th = 0.45 + rnd() * 0.55;
          if (kind === 'pine') {
            const tall = h * th, base = h, wd = 26 + rnd() * 26;
            g += `<path fill="${color}" d="M${x} ${base - tall} L${x + wd} ${base - tall * 0.35} L${x + wd * 0.55} ${base - tall * 0.38} L${x + wd * 1.15} ${base} L${x - wd * 1.15} ${base} L${x - wd * 0.55} ${base - tall * 0.38} L${x - wd} ${base - tall * 0.35} Z"/>`;
          } else {
            const tall = h * th * 0.8, r = 22 + rnd() * 30;
            g += `<rect x="${x - 3}" y="${h - tall}" width="6" height="${tall}" fill="${color}"/>` +
              `<circle cx="${x}" cy="${h - tall}" r="${r}" fill="${color}"/>` +
              `<circle cx="${x - r * 0.7}" cy="${h - tall + r * 0.35}" r="${r * 0.7}" fill="${color}"/>` +
              `<circle cx="${x + r * 0.7}" cy="${h - tall + r * 0.3}" r="${r * 0.75}" fill="${color}"/>`;
          }
        }
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
      return `url('data:image/svg+xml,${encodeURIComponent(svg)}')`;
    },

    leafPath: 'M0 0 C6 -8 18 -9 24 0 C18 9 6 8 0 0Z',
  };

  window.KKOrnaments = O;
})();
