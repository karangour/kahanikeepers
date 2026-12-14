/* K.T. Anandarama Sarma · digital book · reader
 * 1. Lays the book's content (book-data.js) out into pages that fit this screen.
 * 2. A scroll, swipe or key turns one page; the paper bends as it turns.
 *    Phones see one page at a time, wide screens see a two-page spread.
 * 3. Cards open and close once as their page arrives, and open fully when tapped.
 *    A gold branch grows along the foot of the pages, from one page to the next.
 */
(function () {
  'use strict';
  const D = window.KKBOOK;
  const A = D.art;
  const doc = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const TRE = A.orn.replace('<svg', '<svg class="tre"').replace(/<path[^>]*d="M24[^"]*"\/>/g, '');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the trefoil alone (the section ornament without its two lines)
  const trefoil = (() => {
    const m = A.orn.match(/viewBox="([^"]+)"/); const [x, y, w, h] = m[1].split(' ').map(Number);
    const cx = x + w / 2, s = h * 1.15;
    return A.orn.replace(/viewBox="[^"]+"/, `viewBox="${(cx - s / 2).toFixed(1)} ${(y - .1 * h).toFixed(1)} ${s.toFixed(1)} ${(h * 1.2).toFixed(1)}"`).replace('<svg', '<svg class="tre"');
  })();

  // ---------------------------------------------------------------- layout sizes
  let mode = 'single', W = 0, H = 0;
  function sizes() {
    W = doc.clientWidth; H = $('#kb-vh').getBoundingClientRect().height || innerHeight;
    const wide = W >= 900 && W / H > 1.15;
    mode = wide ? 'spread' : 'single';
    let pw, ph, fs, padx, padt, padb;
    if (wide) {
      const m = Math.max(24, H * .045);
      ph = H - 2 * m; pw = ph * .7072;
      if (pw * 2 > W - 2 * m) { pw = (W - 2 * m) / 2; ph = pw / .7072; }
      fs = Math.min(20, Math.max(14.5, pw * .0305)); padx = pw * .1; padt = pw * .11; padb = pw * .1;
    } else if (W < 600) {
      pw = W; ph = H; fs = Math.min(20, Math.max(16.5, pw * .047)); padx = Math.max(20, pw * .065); padt = 58; padb = 56;
    } else {
      ph = H - 40; pw = Math.min(W - 40, ph * .74); fs = Math.min(21, Math.max(16, pw * .034)); padx = pw * .09; padt = Math.max(58, pw * .1); padb = pw * .08;
    }
    const r = doc.style;
    r.setProperty('--pw', pw + 'px'); r.setProperty('--ph', ph + 'px'); r.setProperty('--fs', fs + 'px'); r.setProperty('--sh', H + 'px');
    r.setProperty('--padx', padx + 'px'); r.setProperty('--padt', padt + 'px'); r.setProperty('--padb', padb + 'px');
    doc.classList.toggle('kb-spread', wide); doc.classList.toggle('kb-single', !wide);
    return W + 'x' + Math.round(H);
  }

  // ---------------------------------------------------------------- block html
  const esc = (s) => s;
  const tokens = (html) => {        // "a <em>b c</em> d" -> [["a",0],["b",1],["c",1],["d",0]]
    const out = []; let it = 0;
    html.split(/(<\/?em>)/).forEach((part) => {
      if (part === '<em>') { it = 1; return; } if (part === '</em>') { it = 0; return; }
      part.split(/\s+/).forEach((w) => { if (w) out.push([w, it]); });
    });
    return out;
  };
  const joinTok = (tk, spans) => {
    let s = '', inEm = 0;
    tk.forEach(([w, it], i) => {
      if (it && !inEm) { s += (i ? ' ' : '') + '<em>'; inEm = 1; } else if (!it && inEm) { s += '</em> '; inEm = 0; } else if (i) s += ' ';
      s += spans ? '<span class="w">' + w + '</span>' : w;
    });
    if (inEm) s += '</em>';
    return s;
  };
  const para = (tk, cls, spans) => `<p class="${cls}">${joinTok(tk, spans)}</p>`;
  const ornHTML = () => `<div class="kb-orn an an-spread">${A.orn}</div>`;
  const boxHTML = (b, paras, cont, last) => `<div class="kb-box an an-unfold${cont ? ' cont' : ''}">${b.title && !cont ? `<h3>${b.title}</h3>` : ''}${paras.map((p) => `<p>${p}</p>`).join('')}${last ? `<div class="orn">${A.orn}</div>` : ''}</div>`;
  const verseHTML = (lines, cont) => `<div class="kb-verse${cont ? ' cont' : ''}">${lines.map((l) => `<span>${l}</span>`).join('')}</div>`;
  const hexHTML = (b, fs) => `<div class="kb-hex${b.title ? ' list' : ''} an an-hex" style="--hfs:${fs}em"><div class="frame">${A.hex}</div><div class="hq">${b.title ? `<h4>${b.title}</h4>` : ''}${b.lines.map((l) => `<span>${l}</span>`).join('')}</div></div>`;
  const chapHTML = (b) => `<div class="kb-chap" id="ch${b.n}"><div class="band an an-wipe2">${A.band}</div><p class="cw an an-fade d1">Chapter <b class="an an-wipe d2">${b.word}</b></p><h2 class="an an-up d3">${b.title}</h2></div>`;
  const titleHTML = (t) => `<div class="kb-title"><span class="an an-fade">${trefoil}</span><h2 class="an an-up d1">${t}</h2></div>`;
  const figHTML = (p, maxH, maxW, inline) => {
    const ar = p.w / p.h; const w = Math.min(maxW, maxH * ar), h = w / ar;
    return `<figure class="kb-fig an an-settle${inline ? ' inline' : ''}" data-src="${p.src}" data-cap="${encodeURIComponent(p.cap)}">` +
      `<span class="ph" style="width:${w.toFixed(0)}px;height:${h.toFixed(0)}px"><img src="${p.src}" alt="" loading="lazy" decoding="async"></span><figcaption>${p.cap}</figcaption></figure>`;
  };
  // ---- the book's cards, drawn small on the page; they open and close once as the page arrives
  const cardTitle = (c) => (c.title || '').replace(/<br>/g, ' ');
  const accPanels = (c) => {
    const out = [`${trefoil}<h3>${c.title}</h3>`];
    if (c.style === 'postings') out.push(`<div class="tile">${A.tile}</div>`, ...c.cols.map((col) => `<ul>${col.map((x) => `<li>${x}</li>`).join('')}</ul>`));
    else for (let i = 0; i < c.stops.length; i += 2) out.push(c.stops.slice(i, i + 2).map(([d, t]) => `<div class="stop"><small>${d}</small><span>${t}</span></div>`).join(''));
    return out;
  };
  let colW = 320;
  const cardHTML = (id, ms = 1) => {
    const c = D.cards[id], sc = ms < 1 ? ` style="--ms:${ms}"` : '';
    if (c.kind === 'folded') {
      return `<div class="kb-mini folded"${sc} data-card="${id}" role="button" tabindex="0" aria-label="Open the card: ${cardTitle(c)}"><div class="m-card">` +
        `<div class="m-in">${c.paras.slice(0, 3).map((p) => `<p>${p}</p>`).join('')}</div>` +
        `<div class="m-cover"><div class="f">${trefoil}<h4>${c.title}</h4></div><div class="b"></div></div></div></div>`;
    }
    if (c.kind === 'pullout') {
      return `<div class="kb-mini pullout"${sc} data-card="${id}" role="button" tabindex="0" aria-label="Pull out the card: ${cardTitle(c)}">` +
        `<div class="m-card"><div class="corners">${A.corners}</div>${trefoil}<h4>${c.title}</h4></div><div class="m-pocket"></div></div>`;
    }
    const ps = accPanels(c), n = ps.length, w = Math.floor(Math.min(colW / n, 130));
    let inner = '';
    for (let k = n - 1; k >= 0; k--) inner = `<div class="m-pn" style="--k:${k};--a:${k ? (k % 2 ? 176 : -176) : 0}deg;width:${w}px"><div class="c${k % 2 ? ' odd' : ''}">${ps[k]}</div><div class="bk"></div>${inner}</div>`;
    return `<div class="kb-mini accordion"${sc} data-card="${id}" role="button" tabindex="0" aria-label="Unfold: ${cardTitle(c)}">` +
      `<div class="m-acc" style="--x0:${((colW - w) / 2).toFixed(1)}px;--x1:${((colW - n * w) / 2).toFixed(1)}px">${inner}</div></div>`;
  };

  // full-page pieces
  const quotePage = (html, fs) => `<div class="kb-cover-box"><div class="an an-comma">${A.comma}</div><div class="kb-quote-text an an-up d2" style="--qfs:${fs}em"><span>${html}</span><span class="qo">${A.orn}</span></div></div>`;
  const treePage = (t) => {
    const [rx, ry] = t.root, G = 4.6;
    const dist = (b) => Math.hypot(b[0] + b[2] / 2 - rx, (b[1] + b[3] / 2 - ry) * t.h / t.w);
    const far = Math.max(...t.boxes.map(dist));
    const names = t.boxes.map((b) => `<i class="nm" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%;--d:${(.7 + G * .8 * dist(b) / far + .5).toFixed(2)}s"></i>`).join('');
    return `<div class="kb-tree" data-src="${t.src}" data-big="1"><div class="tw" style="--ar:${t.w}/${t.h};--rx:${rx}%;--ry:${ry}%"><img src="${t.src}" alt="${t.alt}" decoding="async">${names}</div><span class="zoom" aria-hidden="true"></span></div>`;
  };
  const coverPage = () => `<div class="kb-cover-frame an an-fade">${A.hex}</div><div class="kb-cover-in"><div class="k an an-fade">A Kahani Keepers Heirloom Project</div><h1 class="an an-up d1">K.T. Anandarama Sarma</h1></div><div class="kb-scrollhint">Scroll or swipe to turn the page<i></i></div>`;
  const openingPage = () => {
    const q = D.cards.opening.quotes;
    const side = (k, x) => `<div class="side ${k}">${A.ophex}<div class="oq"><span>“${x.q}”</span><small>${x.by}</small></div></div>`;
    return `<div><div class="kb-ophex an an-hex" data-flip="1"><div class="back-hex an an-fade d2">${A.ophex}</div><div class="flip">${side('a', q[0])}${side('b', q[1])}</div></div></div>`;
  };
  const tocHTML = (nums) => `<div class="kb-toc">${D.toc.map((t) => `<a href="#page=${t.page}" data-go="${t.page}"><span>${t.title}</span><b data-pp="${t.page}">${nums ? pageForPrint(t.page) : ''}</b></a>`).join('')}</div>`;
  const tocPage = () => `<div class="kb-toc-h an an-fade">${trefoil}<h2>Chapters</h2></div><div class="an an-up d1">${tocHTML()}</div>`;
  const heirPage = () => `<span class="an an-fade">${trefoil}</span><p class="an an-up d1">A Kahani Keepers Heirloom Project</p>`;
  const backPage = () => `<img class="an an-fade" src="img/logo.png" alt="Kahani Keepers"><div class="ln an an-spread d1"></div><a class="an an-fade d2" href="https://www.kahanikeepers.com/">www.kahanikeepers.com</a>`;
  const notesPage = (n) => `<div class="kb-notes"><div class="row"><label>Told by: <input data-note="${n}-by"></label><label>Date: <input data-note="${n}-date"></label></div><textarea data-note="${n}-text" aria-label="Notes"></textarea></div>`;

  // ---------------------------------------------------------------- pagination
  let pages = [];
  function paginate() {
    const meas = make('div', 'kb-measure'); document.body.appendChild(meas);
    const pageEl = make('div', 'kb-page text'); const pc = make('div', 'kb-pc'); pageEl.appendChild(pc); meas.appendChild(pageEl);
    pages = []; let cur = null, print = 0, chapter = 0, notesShown = 0;
    colW = pc.getBoundingClientRect().width;
    const limit = () => pc.getBoundingClientRect().bottom + .5;
    const newPage = (type = 'text', extra) => {
      cur = Object.assign({ type, html: [], print, chapter }, extra || {}); pages.push(cur);
      pageEl.className = 'kb-page ' + type; pc.innerHTML = ''; return cur;
    };
    const fullPage = (type, html) => { newPage(type).html.push(html); cur = null; };
    const empty = () => !cur || cur.html.length === 0;
    const ensure = (type = 'text') => { if (!cur || cur.type !== type) newPage(type); };
    const tryPut = (html) => {              // append; keep only if it fits
      pc.insertAdjacentHTML('beforeend', html);
      const el = pc.lastElementChild;
      if (el.getBoundingClientRect().bottom <= limit() || pc.childElementCount === 0) { cur.html.push(html); return true; }
      el.remove(); return false;
    };
    const putAtomic = (html, type = 'text') => {
      ensure(type);
      if (tryPut(html)) return;
      if (!empty()) { newPage(type); if (tryPut(html)) return; }
      pc.insertAdjacentHTML('beforeend', html); cur.html.push(html);   // too tall even alone: let it be
    };
    const putPara = (b) => {
      let tk = tokens(b.html), first = true;
      while (tk.length) {
        ensure('text');
        const cls = (first && b.drop ? 'drop' : '') + (first ? '' : ' cont');
        if (tryPut(para(tk, cls))) return;
        // find the last word that still fits on this page
        pc.insertAdjacentHTML('beforeend', para(tk, cls, true));
        const p = pc.lastElementChild, ws = p.querySelectorAll('.w'), lim = limit();
        let lo = 0, hi = ws.length - 1, k = 0;
        while (lo <= hi) { const mid = (lo + hi) >> 1; if (ws[mid].getBoundingClientRect().bottom <= lim) { k = mid + 1; lo = mid + 1; } else hi = mid - 1; }
        p.remove();
        if (k < 4 || tk.length - k < 3) {   // too little to split well: move the whole paragraph on
          if (!empty()) { newPage('text'); continue; }
          k = Math.max(k, 1);
        }
        const html = para(tk.slice(0, k), cls + ' split'); pc.insertAdjacentHTML('beforeend', html); cur.html.push(html);
        tk = tk.slice(k); first = false; newPage('text');
      }
    };
    const putParts = (parts, render) => {    // boxes and verses: split between paragraphs / lines
      let i = 0, cont = false;
      while (i < parts.length) {
        ensure('text');
        let n = parts.length - i, done = false;
        for (; n >= 1; n--) {
          if (tryPut(render(parts.slice(i, i + n), cont, i + n === parts.length))) { done = true; break; }
        }
        if (!done) {
          if (!empty()) { newPage('text'); continue; }
          const h = render(parts.slice(i, i + 1), cont, i + 1 === parts.length); pc.insertAdjacentHTML('beforeend', h); cur.html.push(h); n = 1;
        }
        i += n; cont = true;
        if (i < parts.length) newPage('text');
      }
    };
    const fitHex = (b) => {                   // shrink the quote until it sits inside its frame
      ensure('text'); let fs = 1.05;
      for (let k = 0; k < 9; k++) {
        pc.insertAdjacentHTML('beforeend', hexHTML(b, fs));
        const el = pc.lastElementChild, q = el.querySelector('.hq'); const ok = q.scrollHeight <= q.clientHeight + 1; el.remove();
        if (ok) break; fs -= .08;
      }
      return hexHTML(b, Math.max(.6, fs));
    };
    const fitQuote = (html) => {
      newPage('quote full'); let fs = 1.35;
      for (let k = 0; k < 10; k++) {
        pc.innerHTML = quotePage(html, fs); const q = pc.querySelector('.kb-quote-text');
        if (q.scrollHeight <= q.clientHeight + 1) break; fs -= .07;
      }
      pc.innerHTML = ''; cur.html.push(quotePage(html, fs)); cur = null;
    };
    const phMax = () => pc.getBoundingClientRect().height;
    const fsPx = () => parseFloat(getComputedStyle(pageEl).fontSize);

    fullPage('cover dark full', coverPage());
    const B = D.blocks;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      switch (b.t) {
        case 'pg': print = b.n; if (cur) cur.lastPrint = print; break;
        case 'card':
          if (b.id === 'opening') { fullPage('opening full', openingPage()); break; }
          ensure('text'); if (![1, .88, .76].some((ms) => tryPut(cardHTML(b.id, ms)))) putAtomic(cardHTML(b.id)); break;
        case 'heirloom': fullPage('heir full', heirPage()); break;
        case 'toc': fullPage('toc', tocPage()); break;
        case 'title': newPage('text'); putAtomic(titleHTML(b.text)); break;
        case 'sign': putAtomic(`<p class="kb-sign an an-fade">${b.text}</p>`); break;
        case 'chapter': chapter = b.n; newPage('text', { chapterStart: b.n }); putAtomic(chapHTML(b)); break;
        case 'p': putPara(b); break;
        case 'verse': putParts(b.lines, (ls, cont) => verseHTML(ls, cont)); break;
        case 'box': putParts(b.paras, (ps, cont, last) => boxHTML(b, ps, cont, last)); break;
        case 'hex': putAtomic(fitHex(b)); break;
        case 'orn': if (!empty()) putAtomic(ornHTML()); break;
        case 'quote': fitQuote(b.html); break;
        case 'tree': fullPage('tree full', treePage(D.trees[b.id])); break;
        case 'album': {
          const photos = D.album[b.id] || [];
          if (b.id === '14') { ensure('text'); putAtomic(figHTML(photos[0], phMax() * .42, pc.getBoundingClientRect().width - 30, true)); break; }
          if (!cur || cur.type !== 'album') { newPage('album'); }
          photos.forEach((p) => {
            const ar = p.w / p.h, w = pc.getBoundingClientRect().width - 18;
            putAtomic(figHTML(p, phMax() * (ar < 1 ? .4 : .3), w), 'album');
          });
          if (!B[i + 1] || !(B[i + 1].t === 'album' || (B[i + 1].t === 'pg' && B[i + 2] && B[i + 2].t === 'album'))) cur = null;
          break;
        }
        case 'notes': if (notesShown < 2) { notesShown++; fullPage('notes', notesPage(notesShown)); } break;
        case 'back': fullPage('back full', backPage()); break;
      }
    }
    // pages left mostly empty: a lone card or graphic is centred (cards a little larger, between
    // two ornaments); a large gap under the text gets a quiet ornament of its own
    pages.forEach((p) => {
      if (p.type !== 'text' || !p.html.length) return;
      pageEl.className = 'kb-page text'; pc.innerHTML = p.html.join('');
      const r = pc.getBoundingClientRect(), used = pc.lastElementChild.getBoundingClientRect().bottom - r.top, gap = r.height - used;
      const words = p.html.some((h) => (/^<p class="/.test(h) && !h.includes('kb-sign')) || h.startsWith('<div class="kb-verse'));
      const fits = (html) => { pc.innerHTML = html.join(''); return pc.lastElementChild.getBoundingClientRect().bottom <= r.bottom + .5; };
      if (!words && used < r.height * .72) {
        let html = p.html.slice();
        if (html.length === 1 && html[0].includes('kb-mini')) {
          const id = html[0].match(/data-card="([^"]+)"/)[1];
          for (const ms of [1.35, 1.2]) { const big = [cardHTML(id, ms)]; if (fits(big)) { html = big; break; } }
        }
        const framed = [ornHTML(), ...html, ornHTML()];
        p.html = fits(framed) ? framed : html; p.type = 'text center';
      } else if (gap > r.height * .2) {
        p.html.push(`<div class="kb-fill" style="height:${Math.floor(gap - 4)}px">${gap > fsPx() * 8 ? `<div class="tile an an-hex">${A.tile}</div>` : ''}${ornHTML()}</div>`);
      }
    });
    meas.remove();
    pages.forEach((p, i) => { p.n = i; });
    pages.forEach((p) => { p.html = p.html.map((h) => h.replace(/data-pp="(\d+)"><\/b>/g, (m, n) => `data-pp="${n}">${pageForPrint(+n)}</b>`)); });
    if (mode === 'spread' && pages.length % 2) { /* last page sits on the left; fine */ }
  }

  // ---------------------------------------------------------------- page elements (cached)
  const cache = new Map();
  let holder;
  function pageEl(i) {
    if (i < 0 || i >= pages.length) return null;
    let e = cache.get(i);
    if (e) { cache.delete(i); cache.set(i, e); return e; }
    const p = pages[i];
    e = make('div', 'kb-page ' + p.type);
    e.innerHTML = `<div class="kb-pc">${p.html.join('')}</div>` + (p.type.includes('full') || i === 0 ? '' : `<div class="kb-pf">${i}</div>`);
    e.dataset.n = i;
    e.querySelectorAll('[data-note]').forEach((f) => { f.value = localStorage.getItem('kk-kta-' + f.dataset.note) || ''; f.addEventListener('input', () => localStorage.setItem('kk-kta-' + f.dataset.note, f.value)); });
    cache.set(i, e);
    if (cache.size > 16) { const k = cache.keys().next().value; cache.delete(k); }
    return e;
  }

  // ---------------------------------------------------------------- the gold branch
  // One branch runs along the foot of the whole book. On each page it comes in from the left edge,
  // wanders slowly to the right while the page is read, and waits with a bud at the bottom right.
  // When the page turns it grows over the edge, and carries on along the foot of the next page.
  const bez = (x1, y1, x2, y2) => {      // css-style cubic-bezier easing, and its inverse
    const B = (t, a, b) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    const solve = (x) => { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (B(m, x1, x2) < x) lo = m; else hi = m; } return (lo + hi) / 2; };
    const f = (x) => B(solve(x), y1, y2);
    f.inv = (y) => { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
    return f;
  };
  const GROW = bez(.22, .5, .4, 1);
  const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const leafPath = 'M0 0C2.6-2.9 7.2-3.3 10.5 0C7.2 3.3 2.6 2.9 0 0Z';
  const growTime = () => mode === 'spread' ? 9 : 14;
  // Offshoots: thin climbers leave the main branch, rise up the side margins, and send tendrils
  // into the blank spaces of the text: the gaps between paragraphs, and the empty end of a
  // paragraph's last line. They never cross a word.
  const boxOf = (el, page) => { let x = 0, y = 0, n = el; while (n && n !== page) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
  function freeSpace(e) {
    const placed = e.isConnected; if (!placed) holder.appendChild(e);
    const pr = e.getBoundingClientRect(), pc = e.querySelector('.kb-pc');
    const kids = [...pc.children].map((el) => ({ el, b: boxOf(el, e) }));
    let topB = PADT * .9; const chap = kids.find((k) => k.el.classList.contains('kb-chap')); if (chap) topB = chap.b.y + chap.b.h + 12;
    const gaps = [], ends = [];
    for (let j = 0; j < kids.length - 1; j++) {
      const a = kids[j].b, b = kids[j + 1].b, g = b.y - (a.y + a.h);
      if (g >= 9 && a.y + a.h > topB) gaps.push({ y: (a.y + a.h + b.y) / 2, g });
    }
    kids.forEach(({ el }) => {           // where a paragraph's last line stops short, there is room to its right
      if (el.tagName !== 'P' || el.classList.contains('split') || el.classList.contains('kb-sign')) return;
      const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()].filter((r) => r.width > 0);
      if (rs.length < 2) return;
      const last = rs[rs.length - 1], line = rs.filter((r) => Math.abs(r.top - last.top) < 3);
      const right = Math.max(...line.map((r) => r.right)) - pr.left, top = Math.min(...line.map((r) => r.top)) - pr.top, bot = Math.max(...line.map((r) => r.bottom)) - pr.top;
      const free = PW - PADX - right;
      if (free > 46 && top > topB) ends.push({ y: (top + bot) / 2, x: right + 10, free: free - 14 });
    });
    if (!placed) e.remove();
    return { topB, gaps, ends };
  }
  function climbers(e, i, R, sc, startAt, yAt) {
    const sp = freeSpace(e), colW = PW - 2 * PADX, band = PH - PADB * .9, out = [];
    const sides = mode === 'spread' ? (i % 2 ? ['L'].concat(R() < .4 ? ['R'] : []) : ['R'].concat(R() < .4 ? ['L'] : [])) : ['L', 'R'].filter(() => R() < .82);
    if (!sides.length) sides.push(R() < .5 ? 'L' : 'R');
    let svg = '';
    sides.forEach((side) => {
      const L = side === 'L', s = L ? 1 : -1, mx = L ? PADX * .5 : PW - PADX * .5, amp = Math.min(PADX * .13, 5);
      const bx = L ? PADX * 1.3 : PW - PADX * 1.8, by = yAt(bx) - 1;
      const yTop = Math.max(sp.topB, PH * (.12 + R() * .5)); if (by - yTop < 80) return;
      const ph = R() * 6, lam = 26 + R() * 14, X = (y) => mx + amp * Math.sin(y / lam + ph);
      const y0 = by - 18;
      let d = `M${bx.toFixed(1)} ${by.toFixed(1)}C${(bx - s * 6).toFixed(1)} ${(by - 6).toFixed(1)} ${X(y0).toFixed(1)} ${(y0 + 8).toFixed(1)} ${X(y0).toFixed(1)} ${y0.toFixed(1)}`;
      for (let y = y0 - 4; y > yTop; y -= 4) d += `L${X(y).toFixed(1)} ${y.toFixed(1)}`;
      const r = Math.min(4.5, PADX * .18), cx = X(yTop) - s * r;      // a curl at the top, turning outwards
      for (let q = 1; q <= 20; q++) { const t = q / 20, th = (L ? 0 : Math.PI) - s * t * 2.4 * Math.PI, rr = r * (1 - t * .65); d += `L${(cx + rr * Math.cos(th)).toFixed(1)} ${(yTop + rr * Math.sin(th)).toFixed(1)}`; }
      const t0 = +startAt(bx), Tc = 4 + (by - yTop) / 70, when = (y) => (t0 + Tc * Math.min(1, Math.max(0, (by - y) / (by - yTop)))).toFixed(2);
      svg += `<path class="s tw cl" pathLength="1" style="--t:${Tc.toFixed(2)}s;--d:${t0.toFixed(2)}s" d="${d}"/>`;
      for (let y = y0 - 14 - R() * 16; y > yTop + 12; y -= 26 + R() * 20) {
        const a = L ? (R() < .5 ? -58 : -128) : (R() < .5 ? -122 : -52);
        svg += `<g transform="translate(${X(y).toFixed(1)} ${y.toFixed(1)}) rotate(${a}) scale(${(sc * .78).toFixed(3)})"><path class="lf" style="--d:${when(y)}s" d="${leafPath}"/></g>`;
      }
      // tendrils into the blank spaces it passes
      const cands = sp.gaps.map((g) => ({ y: g.y, g: g.g, len: colW * (.14 + R() * .3) }))
        .concat(L ? [] : sp.ends.map((n) => ({ y: n.y, g: 14, len: Math.min(n.free, colW * (.2 + R() * .35)) })))
        .filter((c) => c.y > yTop + 8 && c.y < Math.min(by - 30, band) && c.len > 22);
      const picked = []; cands.sort(() => R() - .5).forEach((c) => { if (picked.length < 1 + Math.floor(R() * 3) && picked.every((p) => Math.abs(p.y - c.y) > 46)) picked.push(c); });
      picked.forEach((c) => {
        const xs = X(c.y), x1 = L ? PADX + c.len : PW - PADX - c.len, a = Math.max(1, Math.min(3, c.g / 2 - 3)), n = Math.max(6, Math.round(Math.abs(x1 - xs) / 5));
        let td = `M${xs.toFixed(1)} ${c.y.toFixed(1)}`;
        for (let q = 1; q <= n; q++) { const t = q / n; td += `L${(xs + (x1 - xs) * t).toFixed(1)} ${(c.y + a * Math.sin(t * Math.PI * (2 + Math.abs(x1 - xs) / 60)) * Math.min(1, t * 3)).toFixed(1)}`; }
        const dl = when(c.y);
        svg += `<path class="s tw tn" pathLength="1" style="--t:${(2.2 + c.len / 110).toFixed(2)}s;--d:${dl}s" d="${td}"/>`;
        svg += `<g transform="translate(${x1.toFixed(1)} ${c.y.toFixed(1)}) rotate(${L ? -18 : 198}) scale(${(sc * .55).toFixed(3)})"><path class="lf" style="--d:${(+dl + 2 + c.len / 110).toFixed(2)}s" d="${leafPath}"/></g>`;
      });
    });
    return svg;
  }
  function branch(e, i) {
    if (!e || e.dataset.br) return; e.dataset.br = '1';
    const R = rng(i * 7919 + 101), fs = parseFloat(getComputedStyle(doc).getPropertyValue('--fs')) || 18;
    const left = mode === 'spread' && i % 2 === 1, last = i === pages.length - 1, first = i === 0;
    const yS = PH - PADB * .44, top = PH - PADB * .8, bot = PH - Math.max(5, PADB * .12);
    const xw = left ? PW + 1 : last ? PW - PADX * 1.2 : PW - Math.max(16, PADX * .6);
    const num = e.querySelector('.kb-pf') ? [PW / 2 - 1.5 * fs, PW / 2 + 1.5 * fs] : null;
    const dipY = PH - Math.max(6, PADB * .16);
    // knots: random walk across the band, dipping under the page number
    const k = [[first ? PADX * .5 : -1, yS]]; let x = k[0][0], y = yS;
    while (x < xw - 50) {
      x += 34 + R() * 46; if (x > xw - 30) break;
      if (num && x > num[0] - 18 && x < num[1] + 18) { k.push([num[0] - 6, dipY]); k.push([num[1] + 6, dipY]); x = num[1] + 6; y = dipY; continue; }
      y = Math.max(top, Math.min(bot, y + (R() - .5) * PADB * .7)); k.push([x, y]);
    }
    k.push([xw - 14, yS + (R() - .5) * 4]); k.push([xw, yS]);
    const seg = (pts) => {               // Catmull-Rom through the knots
      let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let j = 0; j < pts.length - 1; j++) {
        const p0 = pts[j - 1] || pts[j], p1 = pts[j], p2 = pts[j + 1], p3 = pts[j + 2] || p2;
        d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
      }
      return d;
    };
    const T = growTime(), x0 = k[0][0];
    const at = (px) => (T * GROW.inv(Math.max(0, Math.min(1, (px - x0) / (xw - x0)))) + .3).toFixed(2);
    const yAt = (px) => { for (let j = 0; j < k.length - 1; j++) if (px <= k[j + 1][0]) { const t = (px - k[j][0]) / (k[j + 1][0] - k[j][0] || 1); return k[j][1] + (k[j + 1][1] - k[j][1]) * t; } return yS; };
    const sc = (fs / 18 * (mode === 'spread' ? 1.15 : 1)).toFixed(3);
    let svg = `<path class="s main" pathLength="1" style="--t:${T}s" d="${seg(k)}"/>`;
    // leaves and small curling tendrils, kept inside the band and clear of the page number
    for (let px = x0 + 20 + R() * 20; px < xw - 24; px += 22 + R() * 30) {
      if (num && px > num[0] - 14 && px < num[1] + 14) continue;
      const py = yAt(px), up = R() < .5;
      if (R() < .16) {
        const r = 3 + R() * 2.5, s = up ? -1 : 1, cy = py + s * r * 1.1;
        if (cy - r < top - PADB * .1 || cy + r > PH - 2) continue;
        let c = `M${px.toFixed(1)} ${py.toFixed(1)}`;
        for (let q = 1; q <= 18; q++) { const t = q / 18, th = -s * Math.PI / 2 + t * 2.4 * Math.PI, rr = r * (1 - t * .65); c += `L${(px + r * .9 + rr * Math.cos(th) - r * .9 * (1 - t)).toFixed(1)} ${(cy + rr * Math.sin(th)).toFixed(1)}`; }
        svg += `<path class="s tw" pathLength="1" style="--t:1.4s;--d:${at(px)}s" d="${c}"/>`;
        continue;
      }
      const ang = (up ? -1 : 1) * (28 + R() * 34) + (R() < .3 ? 180 : 0);
      const tipY = py + Math.sin(ang * Math.PI / 180) * 10.5 * sc;
      if (tipY < top - PADB * .12 || tipY > PH - 2) continue;
      svg += `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${ang.toFixed(0)}) scale(${sc})"><path class="lf" style="--d:${at(px)}s" d="${leafPath}"/></g>`;
    }
    if (last) {                          // the very end: a final curl
      let c = `M${xw.toFixed(1)} ${yS.toFixed(1)}`; const r = 7;
      for (let q = 1; q <= 30; q++) { const t = q / 30, th = Math.PI / 2 - t * 2.6 * Math.PI, rr = r * (1 - t * .7); c += `L${(xw + rr * Math.cos(th)).toFixed(1)} ${(yS - r + rr * Math.sin(th)).toFixed(1)}`; }
      svg += `<path class="s tw" pathLength="1" style="--t:2s;--d:${(T + .3).toFixed(2)}s" d="${c}"/>`;
    } else if (!left) {                  // waiting: a bud at the bottom right, and the stretch over the edge
      svg += `<path class="s tail" pathLength="1" d="M${xw.toFixed(1)} ${yS.toFixed(1)}C${(xw + 6).toFixed(1)} ${(yS + 2).toFixed(1)} ${(PW - 4).toFixed(1)} ${(yS - 1).toFixed(1)} ${(PW + 2).toFixed(1)} ${yS.toFixed(1)}"/>`;
      svg += `<g class="bud" style="--d:${(T + .3).toFixed(2)}s" transform="translate(${xw.toFixed(1)} ${yS.toFixed(1)}) scale(${sc})"><g><path class="lf" d="${leafPath}" transform="rotate(-40)"/><path class="lf" d="${leafPath}" transform="rotate(40)"/><circle r="2.6"/></g></g>`;
    }
    if (pages[i].type.startsWith('text')) svg = climbers(e, i, R, sc, at, yAt) + svg;
    const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    v.setAttribute('class', 'kb-branch'); v.setAttribute('viewBox', `0 0 ${PW} ${PH}`); v.innerHTML = svg;
    e.appendChild(v);
  }

  // ---------------------------------------------------------------- stage: the book and its turning leaf
  // The page being turned is drawn as a strip of narrow hinged slices, each bending a little more
  // than the last, so the paper curls as it lifts and lies flat again as it lands.
  let stage, book, slotL, slotR, shL, shR, leaf, bar, steps = 0, step = 0, segs = [], fNow = 0, raf = 0, busy = false, queued = 0, turnDir = 0;
  let PW = 390, PH = 700, PADX = 26, PADT = 56, PADB = 46;
  function build() {
    stage = make('div', ''); stage.id = 'kb-stage';
    book = make('div', 'kb-book');
    slotL = make('div', 'kb-slot left'); slotR = make('div', 'kb-slot right');
    leaf = make('div', 'kb-leaf'); shL = make('i', 'kb-shade left'); shR = make('i', 'kb-shade right');
    book.append(slotL, slotR, shL, shR, leaf); stage.appendChild(book);
    bar = make('div', 'kb-bar', '<i></i>');
    holder = make('div', 'kb-measure');
    const btn = make('button', 'kb-menu-btn', '<span></span>'); btn.setAttribute('aria-label', 'Contents'); btn.onclick = openMenu;
    document.body.append(stage, bar, btn, holder);
  }
  const fill = (slot, e) => { if (slot.firstChild !== e || slot.childElementCount !== (e ? 1 : 0)) slot.replaceChildren(...(e ? [e] : [])); };
  const live = (i) => { const e = pageEl(i); branch(e, i); return e; };
  const visible = (s) => mode === 'spread' ? [2 * s - 1, 2 * s] : [s];
  const reveal = (e) => { if (e && !e.classList.contains('in')) { void e.offsetWidth; e.classList.add('in'); } };

  function clonePage(src, off) {
    let c;
    if (src) {
      c = src.cloneNode(true);
      const a = src.querySelectorAll('[data-note]'), b = c.querySelectorAll('[data-note]'); a.forEach((f, k) => { b[k].value = f.value; });
      c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    } else c = make('div', 'kb-page blank');
    c.classList.add('kb-clone'); c.style.left = -off + 'px';
    return c;
  }
  // The leaf is cut into a few hinged slices, each with a thin shade layer of its own. Only the
  // slices' transforms and the shade layers change while a page turns, so the browser never has to
  // restyle the page text underneath, and the turn stays smooth.
  let pre = null;
  function buildLeaf(front, back, into) {
    const n = mode === 'spread' ? 7 : 6, w = PW / n, out = [];
    let parent = into;
    for (let k = 0; k < n; k++) {
      const seg = make('div', 'kb-seg'); seg.style.width = w + 'px'; seg.style.left = k ? w + 'px' : '0';
      const f = make('div', 'kb-sf'), b = make('div', 'kb-sb');
      const fc = clonePage(front, k * w); fc.classList.add('go'); f.appendChild(fc);
      b.appendChild(clonePage(back, (n - k - 1) * w)); if (mode !== 'spread') b.firstChild.classList.add('blank');
      const fs = make('i', 'kb-shf'), bs = make('i', 'kb-shb'); f.appendChild(fs); b.appendChild(bs);
      seg.append(f, b); parent.appendChild(seg); parent = seg; out.push({ seg, fs, bs });
    }
    return out;
  }
  const leafPages = (l) => mode === 'spread' ? [2 * l, 2 * l + 1] : [l, -1];
  function prebuild() {                    // quietly prepare the next forward turn while the reader reads
    if (busy || pre || step >= steps - 1) return;
    const [a, b] = leafPages(step), box = make('div');
    pre = { l: step, box, segs: buildLeaf(live(a), b >= 0 ? live(b) : null, box) };
  }
  function setupTurn(l, dir) {             // the leaf turns from step l to step l + 1
    turnDir = dir;
    const [a, b] = leafPages(l);
    if (pre && pre.l === l && dir > 0) { leaf.replaceChildren(...pre.box.childNodes); segs = pre.segs; }
    else { leaf.replaceChildren(); segs = buildLeaf(live(a), b >= 0 ? live(b) : null, leaf); }
    pre = null;
    if (mode === 'spread') { fill(slotL, live(2 * l - 1)); fill(slotR, live(2 * l + 2)); }
    else { fill(slotL, null); fill(slotR, live(l + 1)); }
    leaf.style.display = '';
  }
  const grad = (dir, a0, a1) => `linear-gradient(${dir}, rgba(40,30,15,${a0.toFixed(3)}), rgba(40,30,15,${a1.toFixed(3)}))`;
  function setF(f) {
    fNow = f;
    const n = segs.length; if (!n) return;
    const total = mode === 'spread' ? -180 : -168;
    const e0 = Math.pow(f, 1.6), e1 = 1 - Math.pow(1 - f, 1.6);
    const base = total * e0, curl = total * e1 - base, wsum = n * (n - 1) / 2;
    // light falls from the front: each slice darkens as it turns away, shaded smoothly across its width
    let phi = 0, pf = 0, pb = 0;
    const sh = (a) => { const c = Math.cos(a * Math.PI / 180); return [Math.min(.55, .42 * (1 - c)), Math.max(0, .34 * (1 + c))]; };
    for (let k = 0; k < n; k++) {
      const rel = k ? curl * k / wsum : base; phi += rel;
      const [f1, b1] = sh(phi + (k + 1 < n ? curl * (k + 1) / wsum / 2 : 0));
      if (!k) [pf, pb] = sh(phi);
      const g = segs[k];
      g.seg.style.transform = `rotateY(${rel.toFixed(2)}deg)`;
      g.fs.style.background = grad('90deg', pf, f1); g.bs.style.background = grad('270deg', pb, b1);
      pf = f1; pb = b1;
    }
    const lift = Math.sin(Math.PI * f);
    if (mode === 'spread') { shR.style.opacity = (lift * (f < .5 ? .7 : .35)).toFixed(3); shL.style.opacity = (f > .5 ? lift * .55 : 0).toFixed(3); }
    else shR.style.opacity = (lift * .6 * (1 - f * .5)).toFixed(3);
  }
  function settle(s) {
    cancelAnimationFrame(raf);
    step = Math.max(0, Math.min(steps - 1, s));
    segs = []; leaf.replaceChildren(); leaf.style.display = 'none';
    const vis = visible(step);
    if (mode === 'spread') { fill(slotL, live(vis[0])); fill(slotR, live(vis[1])); }
    else { fill(slotL, null); fill(slotR, live(vis[0])); }
    shL.style.opacity = 0; shR.style.opacity = 0;
    // pages close by keep their finished look; pages further away will play again when you return
    cache.forEach((e, i) => { if (Math.abs(stepOf(i) - step) > 2) e.classList.remove('in'); });
    // on a spread the branch crosses the left page first, then the right
    if (mode === 'spread') { const r = cache.get(vis[1]); if (r && !r.classList.contains('in')) r.style.setProperty('--bd', cache.get(vis[0]) ? growTime() + 's' : '0s'); }
    requestAnimationFrame(() => vis.forEach((i) => reveal(cache.get(i))));
    pre = null; clearTimeout(settle.t); settle.t = setTimeout(prebuild, 700);
    bar.firstChild.style.width = (100 * step / Math.max(1, steps - 1)).toFixed(2) + '%';
    const cur = pages[Math.min(pages.length - 1, Math.max(0, mode === 'spread' ? 2 * step : step))];
    if (cur && cur.print) { const tag = '#page=' + cur.print; if (location.hash !== tag) history.replaceState(null, '', tag); }
    else if (step === 0 && location.hash) history.replaceState(null, '', location.pathname);
  }
  const DUR = () => mode === 'spread' ? 1600 : 1400;
  const ease = bez(.3, .12, .2, 1);   // moves at once, then settles gently
  function animate(to, dur, done) {
    cancelAnimationFrame(raf);
    const from = fNow, t0 = performance.now(), d = Math.max(420, dur * Math.pow(Math.abs(to - from), .75));
    const tick = (now) => { const k = Math.min(1, (now - t0) / d); setF(from + (to - from) * ease(k)); if (k < 1) raf = requestAnimationFrame(tick); else done(); };
    raf = requestAnimationFrame(tick);
  }
  function finish(s) { settle(s); busy = false; if (queued) { const d = Math.sign(queued); queued -= d; turn(d); } }
  function turn(dir) {
    if (doc.classList.contains('kb-locked')) return;
    if (busy) { queued = Math.sign(queued) === -dir ? dir : Math.max(-3, Math.min(3, queued + dir)); return; }
    const target = step + dir; if (target < 0 || target > steps - 1) return;
    if (reduce) { settle(target); return; }
    busy = true;
    if (dir > 0) { setupTurn(step, 1); setF(0); animate(1, DUR(), () => finish(target)); }
    else { setupTurn(step - 1, -1); setF(1); animate(0, DUR(), () => finish(target)); }
  }
  const jump = (s) => { if (busy) { cancelAnimationFrame(raf); busy = false; queued = 0; } settle(s); if (!reduce) book.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' }); };
  const stepOf = (pageIndex) => mode === 'spread' ? Math.floor((pageIndex + 1) / 2) : pageIndex;
  const pageForPrint = (n) => { let best = 0; pages.forEach((p, i) => { if (p.print && p.print <= n && (p.print > (pages[best].print || 0) || (p.chapterStart && p.print === n))) best = i; }); const ch = pages.findIndex((p) => p.print === n && p.chapterStart); return ch >= 0 ? ch : best; };
  const goPrint = (n) => jump(stepOf(pageForPrint(n)));

  // ---------------------------------------------------------------- overlays
  function overlay(cls, html, onClose) {
    const ov = make('div', 'kb-ov ' + cls, html);
    const x = make('button', 'x', '×'); x.setAttribute('aria-label', 'Close'); ov.appendChild(x);
    const close = () => { ov.classList.remove('on'); doc.classList.remove('kb-locked'); setTimeout(() => ov.remove(), 700); document.removeEventListener('keydown', esc2); onClose && onClose(); };
    const esc2 = (e) => { if (e.key === 'Escape') close(); };
    x.onclick = close; ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', esc2);
    document.body.appendChild(ov); doc.classList.add('kb-locked');
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('on')));
    ov.close = close; return ov;
  }
  function openMenu() {
    const ov = overlay('', `<div class="kb-menu"><div class="kb-toc-h">${trefoil}<h2>Chapters</h2></div>${tocHTML(true)}<div class="links"><a href="#" data-start>Back to the cover</a><a href="../av/">Listen: the audio-visual companion</a><a href="/">Kahani Keepers</a></div></div>`);
    ov.addEventListener('click', (e) => {
      const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); ov.close(); setTimeout(() => goPrint(+a.dataset.go), 60); }
      if (e.target.closest('[data-start]')) { e.preventDefault(); ov.close(); setTimeout(() => jump(0), 60); }
    });
  }
  function lightbox(src, cap, big) {
    const ov = overlay('kb-lb' + (big ? ' big' : ''), `<img src="${src}" alt="">${cap ? `<p>${cap}</p>` : ''}`);
    ov.addEventListener('click', (e) => { if (e.target.tagName === 'IMG' && !big) ov.close(); });
  }
  const later = (fn, ms) => setTimeout(fn, reduce ? 0 : ms);
  function openCard(id) {
    const c = D.cards[id];
    if (c.kind === 'folded') {
      const ov = overlay('kb-cardview', `<div class="kb-a5"><div class="inside">${c.paras.map((p, i) => `<p style="--i:${i}">${p}</p>`).join('')}<div class="orn" style="--i:${c.paras.length}">${A.orn}</div></div>
        <div class="cover"><div class="f">${trefoil}<h3>${c.title}</h3></div><div class="b"></div></div></div>`);
      const card = $('.kb-a5', ov); $('.cover', ov).onclick = () => card.classList.add('open');
      later(() => card.classList.add('open'), 1400);
    } else if (c.kind === 'pullout') {
      const sides = c.sides.length === 1
        ? [`<div class="side a title"><div class="corners">${A.corners}</div>${trefoil}<h3>${c.title}</h3></div>`, `<div class="side b"><div class="mid">${c.sides[0].map((p, i) => `<p style="--i:${i}">${p}</p>`).join('')}</div></div>`]
        : [`<div class="side a"><div class="mid">${c.sides[0].map((p, i) => `<p style="--i:${i}">${p}</p>`).join('')}</div><span class="turn">Turn over ›</span></div>`, `<div class="side b"><div class="mid">${c.sides[1].map((p, i) => `<p style="--i:${i}">${p}</p>`).join('')}</div></div>`];
      const ov = overlay('kb-cardview', `<div class="kb-pull"><div class="card"><div class="flip">${sides.join('')}</div></div><div class="pocket"></div></div>`);
      const card = $('.card', ov); card.onclick = () => card.classList.toggle('turned');
      if (c.sides.length === 1) later(() => { if (ov.isConnected) card.classList.add('turned'); }, 3600);
    } else if (c.kind === 'accordion') {
      const ps = accPanels(c).map((h, i) => `<div class="pn${c.style === 'timeline' && i ? ' tl' : ''}" style="--i:${i}">${h}</div>`);
      const ov = overlay('kb-cardview', `<div class="kb-acc">${ps.join('')}</div>`);
      fitAccordion($('.kb-acc', ov));
    }
  }
  function fitAccordion(acc) {             // phones: panels fold out downwards instead of sideways
    const narrow = innerWidth < 700;
    acc.classList.toggle('down', narrow);
  }

  // ---------------------------------------------------------------- input: wheel, swipe, keys, taps
  let dragged = false;
  function bindInput() {
    stage.addEventListener('click', (e) => {
      if (dragged) return;
      const card = e.target.closest('[data-card]'); if (card) { openCard(card.dataset.card); return; }
      const fig = e.target.closest('.kb-fig'); if (fig) { lightbox(fig.dataset.src, decodeURIComponent(fig.dataset.cap)); return; }
      const tree = e.target.closest('.kb-tree'); if (tree) { lightbox(tree.dataset.src, '', true); return; }
      const hx = e.target.closest('[data-flip]'); if (hx) { hx.classList.add('touched'); hx.classList.toggle('turned'); return; }
      const go = e.target.closest('[data-go]'); if (go) { e.preventDefault(); goPrint(+go.dataset.go); }
    });
    stage.addEventListener('keydown', (e) => { const c = e.target.closest('[data-card]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); openCard(c.dataset.card); } });
    // wheel and trackpad: each new gesture turns one page. A trackpad keeps sending fading
    // "inertia" events after a flick; those are ignored, but a fresh push (the events grow
    // stronger again, change direction, or come after a pause) is a new gesture.
    let acc = 0, armed = true, lastAt = 0, lastAbs = 0, lastSign = 0, lastTurn = 0;
    addEventListener('wheel', (e) => {
      if (doc.classList.contains('kb-locked')) return;
      e.preventDefault();
      const now = performance.now(), d0 = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const d = d0 * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 400 : 1), a = Math.abs(d), sg = Math.sign(d);
      if (!sg) return;
      const fresh = now - lastAt > 160 || sg !== lastSign || (a > lastAbs * 1.5 + 4 && now - lastTurn > 260);
      lastAt = now; lastAbs = a; lastSign = sg;
      if (fresh) { acc = 0; armed = true; }
      if (!armed) return;
      acc += d;
      if (Math.abs(acc) >= 18) { armed = false; lastTurn = now; turn(sg); }
    }, { passive: false });
    // touch: the page follows the finger, then finishes (or falls back) slowly
    let t = null;
    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length > 1 || doc.classList.contains('kb-locked') || e.target.closest('input, textarea')) { t = null; return; }
      const p = e.touches[0]; t = { x: p.clientX, y: p.clientY, t: performance.now(), dir: 0, axis: 0 };
    }, { passive: true });
    stage.addEventListener('touchmove', (e) => {
      if (!t) return;
      const p = e.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
      if (!t.axis) {
        if (Math.hypot(dx, dy) < 10) return;
        t.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
        const d = -(t.axis === 'y' ? dy : dx), dir = Math.sign(d), target = step + dir;
        if (busy || target < 0 || target > steps - 1 || reduce) { t = null; return; }
        t.dir = dir; busy = true; dragged = true;
        if (dir > 0) { setupTurn(step, 1); setF(0); } else { setupTurn(step - 1, -1); setF(1); }
      }
      e.preventDefault();
      const d = -(t.axis === 'y' ? dy : dx), span = (t.axis === 'y' ? H : Math.min(W, PW * (mode === 'spread' ? 2 : 1))) * .62;
      const k = Math.max(0, Math.min(1, t.dir * d / span));
      setF(t.dir > 0 ? k : 1 - k); t.k = k; t.last = d;
    }, { passive: false });
    const end = () => {
      if (!t || !t.dir) { t = null; return; }
      const fast = Math.abs(t.last || 0) / Math.max(1, performance.now() - t.t) > .45;
      const go = (t.k || 0) > .22 || fast, dir = t.dir; t = null;
      const to = dir > 0 ? (go ? 1 : 0) : (go ? 0 : 1);
      animate(to, DUR(), () => finish(go ? step + dir : step));
      setTimeout(() => { dragged = false; }, 60);
    };
    stage.addEventListener('touchend', end); stage.addEventListener('touchcancel', end);
    document.addEventListener('keydown', (e) => {
      if (doc.classList.contains('kb-locked') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); turn(1); }
      if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); turn(-1); }
      if (e.key === 'Home') { e.preventDefault(); jump(0); }
      if (e.key === 'End') { e.preventDefault(); jump(steps - 1); }
    });
  }

  // ---------------------------------------------------------------- start / resize
  let sizeKey = '';
  function relayout(keepPrint) {
    const k = sizes(); if (k === sizeKey && pages.length) return; sizeKey = k;
    const cs = getComputedStyle(doc), num = (v) => parseFloat(cs.getPropertyValue(v));
    PW = num('--pw'); PH = num('--ph'); PADX = num('--padx'); PADT = num('--padt'); PADB = num('--padb');
    const curPage = pages.length ? pages[Math.min(pages.length - 1, mode === 'spread' ? Math.max(0, 2 * step) : step)] : null;
    cache.clear(); paginate();
    steps = mode === 'spread' ? Math.floor(pages.length / 2) + 1 : pages.length;
    let target = 0;
    if (keepPrint) target = stepOf(pageForPrint(keepPrint));
    else if (curPage && curPage.print) target = stepOf(pageForPrint(curPage.print));
    busy = false; queued = 0; settle(target);
  }
  window.__kb = { get pages() { return pages; }, get mode() { return mode; }, get step() { return step; }, turn, jump,
    peek(f) { if (!busy) { busy = true; setupTurn(step, 1); } setF(f); }, unpeek() { busy = false; settle(step); } };
  function start() {
    const vh = make('div'); vh.id = 'kb-vh'; document.body.appendChild(vh);
    const load = make('div', 'kb-loading', 'Opening the book…'); document.body.appendChild(load);
    build(); bindInput();
    const m = location.hash.match(/page=(\d+)/);
    relayout(m ? +m[1] : null);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => relayout(), 250); });
    addEventListener('hashchange', () => { const n = location.hash.match(/page=(\d+)/); if (n) goPrint(+n[1]); });
    setTimeout(() => load.classList.add('done'), 60); setTimeout(() => load.remove(), 900);
  }

  // fonts first, so the pages are measured with the real type
  const fl = make('link'); fl.rel = 'stylesheet';
  fl.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Pinyon+Script&display=swap';
  document.head.appendChild(fl);
  const ready = () => Promise.all(['400 18px "Cormorant Garamond"', 'italic 400 18px "Cormorant Garamond"', '500 18px "Cormorant Garamond"', '400 30px "Pinyon Script"'].map((f) => document.fonts.load(f)));
  const go = () => { if (go.done) return; go.done = 1; start(); };
  fl.onload = () => ready().then(go, go);
  fl.onerror = go;
  setTimeout(go, 4000);
})();
