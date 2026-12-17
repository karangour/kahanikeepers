/* K.T. Anandarama Sarma · digital book · reader
 * 1. Lays the book's content (book-data.js) out into pages that fit this screen.
 * 2. A scroll, swipe or key turns one page; the paper bends as it turns.
 *    Phones see one page at a time, wide screens see a two-page spread.
 * 3. Cards open and close once as their page arrives, and open fully when tapped.
 */
(function () {
  'use strict';
  const D = window.KKBOOK;
  const A = D.art;
  const doc = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const TRE = A.orn.replace('<svg', '<svg class="tre"').replace(/<path[^>]*d="M24[^"]*"\/>/g, '');
  // the section ornament's parts get handles for their slow motion
  A.orn = A.orn.replace(/<path fill="none"([^>]*)d="M277/, '<path class="ln l" fill="none"$1d="M277').replace(/<path fill="none"([^>]*)d="M332/, '<path class="ln r" fill="none"$1d="M332')
    .replace(/<path fill="#b08c3c"/g, '<path class="pt" fill="#b08c3c"');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the trefoil alone (the section ornament without its two lines)
  const trefoil = (() => {
    const m = A.orn.match(/viewBox="([^"]+)"/); const [x, y, w, h] = m[1].split(' ').map(Number);
    const cx = x + w / 2, s = h * 1.15;
    return A.orn.replace(/viewBox="[^"]+"/, `viewBox="${(cx - s / 2).toFixed(1)} ${(y - .1 * h).toFixed(1)} ${s.toFixed(1)} ${(h * 1.2).toFixed(1)}"`).replace('<svg', '<svg class="tre"');
  })();

  // ---------------------------------------------------------------- layout sizes
  let mode = 'single', W = 0, H = 0;
  // Phones read the book sideways, as an open two-page spread like on a computer. Held upright,
  // a phone shows only a note asking for it to be turned. (?phone=1 tries this on a computer.)
  const phone = /[?&]phone=1/.test(location.search) || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
  function sizes() {
    W = doc.clientWidth; H = $('#kb-vh').getBoundingClientRect().height || innerHeight;
    doc.classList.toggle('kb-phone', phone); doc.classList.toggle('kb-portrait', phone && H > W);
    const wide = phone || (W >= 900 && W / H > 1.15);
    mode = wide ? 'spread' : 'single';
    let pw, ph, fs, padx, padt, padb;
    if (wide) {
      const m = phone ? 6 : Math.max(24, H * .045);
      ph = H - 2 * m; pw = ph * .7072;
      if (pw * 2 > W - 2 * m) { pw = (W - 2 * m) / 2; ph = pw / .7072; }
      fs = Math.min(20, Math.max(phone ? 11.5 : 14.5, pw * .0305)); padx = pw * (phone ? .085 : .1); padt = pw * .11; padb = pw * .1;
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
  // the chapter lace loops sideways: the band, its mirror image, the band again, so every join meets itself
  const BANDF = A.band.replace('<svg', '<svg class="fl"');
  const chapHTML = (b) => `<div class="kb-chap" id="ch${b.n}"><div class="band an an-wipe2"><div class="lane">${A.band}${BANDF}${A.band}</div></div><p class="cw an an-fade d1">Chapter <b class="an an-wipe d2">${b.word}</b></p><h2 class="an an-up d3">${b.title}</h2></div>`;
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

  // ---------------------------------------------------------------- easing
  const bez = (x1, y1, x2, y2) => {      // css-style cubic-bezier easing, and its inverse
    const B = (t, a, b) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    const solve = (x) => { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (B(m, x1, x2) < x) lo = m; else hi = m; } return (lo + hi) / 2; };
    const f = (x) => B(solve(x), y1, y2);
    f.inv = (y) => { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
    return f;
  };

  // ---------------------------------------------------------------- stage: the book and its turning leaf
  // The page being turned is drawn as a strip of narrow hinged slices, each bending a little more
  // than the last, so the paper curls as it lifts and lies flat again as it lands.
  let stage, book, slotL, slotR, shL, shR, leaf, bar, home, steps = 0, step = 0, segs = [], fNow = 0, raf = 0, busy = false, queued = 0, turnDir = 0, curLeaf = 0, motion = null;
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
    home = make('button', 'kb-home-btn hide', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3.5v9M12.5 3.5L7 8l5.5 4.5"/></svg>');
    home.setAttribute('aria-label', 'Back to the start'); home.title = 'Back to the start'; home.onclick = () => jump(0);
    const rot = make('div', 'kb-rotate', '<i aria-hidden="true"></i><p>Please turn your phone sideways</p><small>The book opens out like a real one, two pages side by side.</small>');
    document.body.append(stage, bar, home, btn, holder, rot);
  }
  const fill = (slot, e) => { if (slot.firstChild !== e || slot.childElementCount !== (e ? 1 : 0)) slot.replaceChildren(...(e ? [e] : [])); };
  const live = (i) => pageEl(i);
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
    const n = mode === 'spread' ? 7 : 6, w = PW / n, out = [], fcs = [], bcs = [];
    let parent = into;
    for (let k = 0; k < n; k++) {
      const seg = make('div', 'kb-seg'); seg.style.width = w + 'px'; seg.style.left = k ? w + 'px' : '0';
      const f = make('div', 'kb-sf'), b = make('div', 'kb-sb');
      const fc = clonePage(front, k * w); fc.classList.add('go'); f.appendChild(fc); fcs.push(fc);
      const bc = clonePage(back, (n - k - 1) * w); b.appendChild(bc); bcs.push(bc); if (mode !== 'spread') bc.classList.add('blank');
      const fa = make('i', 'kb-sh a'), fb = make('i', 'kb-sh b'), ba = make('i', 'kb-sh a'), bb = make('i', 'kb-sh b');
      f.append(fa, fb); b.append(ba, bb);
      seg.append(f, b); parent.appendChild(seg); parent = seg; out.push({ seg, fa, fb, ba, bb });
    }
    out.src = [[front, fcs], [back, bcs]];
    return out;
  }
  // Things that move on a page (a spinning frame, breathing lace, a card mid-fold) are copied onto
  // the turning leaf exactly as they are at that moment, so nothing jumps as the page lifts.
  const KF = ['offset', 'easing', 'composite', 'computedOffset'];
  function freeze(src, clones) {
    if (!src || !clones.length || !src.getAnimations) return;
    const list = src.getAnimations({ subtree: true }).filter((a) => a.effect && a.effect.target && !a.effect.pseudoElement);
    if (!list.length) return;
    const all = [src, ...src.querySelectorAll('*')], idx = new Map(all.map((e, k) => [e, k]));
    const lists = clones.map((c) => [c, ...c.querySelectorAll('*')]);
    list.forEach((a) => {
      const el = a.effect.target, k = idx.get(el); if (k == null) return;
      const cs = getComputedStyle(el), props = new Set();
      a.effect.getKeyframes().forEach((f) => Object.keys(f).forEach((q) => { if (!KF.includes(q)) props.add(q.startsWith('--') ? q : q.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())); }));
      props.forEach((q) => { const v = cs.getPropertyValue(q); if (v) lists.forEach((l) => l[k] && l[k].style.setProperty(q, v, 'important')); });
    });
  }
  const leafPages = (l) => mode === 'spread' ? [2 * l, 2 * l + 1] : [l, -1];
  function prebuild() {                    // quietly prepare the next forward turn while the reader reads
    if (busy || pre || step >= steps - 1) return;
    const [a, b] = leafPages(step), box = make('div');
    pre = { l: step, box, segs: buildLeaf(live(a), b >= 0 ? live(b) : null, box) };
    if (mode === 'spread') live(2 * step + 2); else live(step + 1);   // and the page that lies underneath
  }
  function setupTurn(l, dir) {             // the leaf turns from step l to step l + 1
    turnDir = dir; curLeaf = l; motion = null;
    const [a, b] = leafPages(l);
    if (pre && pre.l === l && dir > 0) { leaf.replaceChildren(...pre.box.childNodes); segs = pre.segs; }
    else { leaf.replaceChildren(); segs = buildLeaf(live(a), b >= 0 ? live(b) : null, leaf); }
    pre = null;
    segs.src.forEach(([src, cl]) => freeze(src, cl));
    if (mode === 'spread') { fill(slotL, live(2 * l - 1)); fill(slotR, live(2 * l + 2)); }
    else { fill(slotL, null); fill(slotR, live(l + 1)); }
    leaf.style.display = '';
  }
  // The leaf's pose at turn fraction f: each slice's hinge angle, and how dark the paper is at each
  // slice edge (front and back). Each face carries two shade layers, dark at one edge and clear at
  // the other, so the shading runs smoothly across the slices with only opacity changing.
  function pose(f) {
    const n = segs.length, total = mode === 'spread' ? -180 : -168;
    const e0 = Math.pow(f, 1.6), e1 = 1 - Math.pow(1 - f, 1.6);
    const base = total * e0, curl = total * e1 - base, wsum = n * (n - 1) / 2;
    const sh = (a) => { const c = Math.cos(a * Math.PI / 180); return [Math.min(.55, .42 * (1 - c)), Math.max(0, .34 * (1 + c))]; };
    const rot = [], ef = [], eb = [];
    let phi = 0;
    for (let k = 0; k < n; k++) {
      const rel = k ? curl * k / wsum : base; phi += rel; rot.push(rel);
      if (!k) { const [a, b] = sh(phi); ef.push(a); eb.push(b); }
      const [a, b] = sh(phi + (k + 1 < n ? curl * (k + 1) / wsum / 2 : 0)); ef.push(a); eb.push(b);
    }
    const lift = Math.sin(Math.PI * f);
    const r = mode === 'spread' ? lift * (f < .5 ? .7 : .35) : lift * .6 * (1 - f * .5), l = mode === 'spread' && f > .5 ? lift * .55 : 0;
    return { rot, ef, eb, r, l };
  }
  const fx = (v) => v.toFixed(3);
  function setF(f) {
    fNow = f; if (!segs.length) return;
    const p = pose(f);
    segs.forEach((g, k) => {
      g.seg.style.transform = `rotateY(${p.rot[k].toFixed(2)}deg)`;
      g.fa.style.opacity = fx(p.ef[k]); g.fb.style.opacity = fx(p.ef[k + 1]);
      g.ba.style.opacity = fx(p.eb[k]); g.bb.style.opacity = fx(p.eb[k + 1]);
    });
    shR.style.opacity = fx(p.r); shL.style.opacity = fx(p.l);
  }
  let anims = [];
  const stopAnims = () => { anims.forEach((a) => a.cancel()); anims = []; };
  function settle(s) {
    cancelAnimationFrame(raf); stopAnims(); motion = null;
    step = Math.max(0, Math.min(steps - 1, s));
    segs = []; leaf.replaceChildren(); leaf.style.display = 'none';
    const vis = visible(step);
    if (mode === 'spread') { fill(slotL, live(vis[0])); fill(slotR, live(vis[1])); }
    else { fill(slotL, null); fill(slotR, live(vis[0])); }
    shL.style.opacity = 0; shR.style.opacity = 0;
    // pages close by keep their finished look; pages further away will play again when you return
    cache.forEach((e, i) => { if (Math.abs(stepOf(i) - step) > 2) e.classList.remove('in'); });
    requestAnimationFrame(() => vis.forEach((i) => reveal(cache.get(i))));
    pre = null; clearTimeout(settle.t); settle.t = setTimeout(prebuild, 700);
    bar.firstChild.style.width = (100 * step / Math.max(1, steps - 1)).toFixed(2) + '%';
    home.classList.toggle('hide', step === 0);
    const cur = pages[Math.min(pages.length - 1, Math.max(0, mode === 'spread' ? 2 * step : step))];
    if (cur && cur.print) { const tag = '#page=' + cur.print; if (location.hash !== tag) history.replaceState(null, '', tag); }
    else if (step === 0 && location.hash) history.replaceState(null, '', location.pathname);
  }
  const DUR = () => mode === 'spread' ? 1450 : 1250;
  const ease = bez(.3, .12, .2, 1);   // moves at once, then settles gently
  // The turn itself is handed to the browser as keyframes, so it plays on the compositor and stays
  // smooth even while the page underneath is busy.
  function animate(to, dur) {
    stopAnims();
    const from = fNow, d = Math.max(380, dur * Math.pow(Math.abs(to - from), .75)), N = 40, P = [];
    for (let j = 0; j <= N; j++) P.push(pose(from + (to - from) * ease(j / N)));
    const opt = { duration: d, easing: 'linear', fill: 'forwards' };
    const run = (el, frames) => anims.push(el.animate(frames, opt));
    segs.forEach((g, k) => {
      run(g.seg, P.map((p) => ({ transform: `rotateY(${p.rot[k].toFixed(2)}deg)` })));
      run(g.fa, P.map((p) => ({ opacity: fx(p.ef[k]) }))); run(g.fb, P.map((p) => ({ opacity: fx(p.ef[k + 1]) })));
      run(g.ba, P.map((p) => ({ opacity: fx(p.eb[k]) }))); run(g.bb, P.map((p) => ({ opacity: fx(p.eb[k + 1]) })));
    });
    run(shR, P.map((p) => ({ opacity: fx(p.r) }))); run(shL, P.map((p) => ({ opacity: fx(p.l) })));
    fNow = to; motion = { from, to, d };
    const mine = anims[0]; mine.onfinish = () => { if (anims[0] === mine) finish(to >= 1 ? curLeaf + 1 : curLeaf); };
  }
  const fAt = () => {                     // where the leaf is right now, part way through a turn
    if (!motion || !anims[0]) return fNow;
    const k = Math.min(1, (anims[0].currentTime || 0) / motion.d);
    return motion.from + (motion.to - motion.from) * ease(k);
  };
  function finish(s) {
    settle(s); busy = false; motion = null;
    if (queued) { const d = Math.sign(queued); queued -= d; turn(d, true); }
  }
  function turn(dir, quick) {
    if (doc.classList.contains('kb-locked')) return;
    if (busy) {
      const want = dir > 0 ? 1 : 0;
      if (motion && motion.to !== want) {   // changed your mind: the page swings back from where it is
        const f = fAt(); stopAnims(); setF(f); queued = 0;
        animate(want, DUR() * .8); return;
      }
      if (motion) queued = Math.max(-3, Math.min(3, queued + dir));
      return;
    }
    const target = step + dir; if (target < 0 || target > steps - 1) return;
    if (reduce) { settle(target); return; }
    busy = true;
    const dur = DUR() * (quick ? .7 : 1);
    if (dir > 0) { setupTurn(step, 1); setF(0); animate(1, dur); }
    else { setupTurn(step - 1, -1); setF(1); animate(0, dur); }
  }
  const jump = (s) => { if (!pages.length) return; if (busy) { stopAnims(); busy = false; queued = 0; } settle(s); if (!reduce) book.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' }); };
  const stepOf = (pageIndex) => mode === 'spread' ? Math.floor((pageIndex + 1) / 2) : pageIndex;
  const pageForPrint = (n) => { let best = 0; pages.forEach((p, i) => { if (p.print && p.print <= n && (p.print > (pages[best].print || 0) || (p.chapterStart && p.print === n))) best = i; }); const ch = pages.findIndex((p) => p.print === n && p.chapterStart); return ch >= 0 ? ch : best; };
  const goPrint = (n) => jump(stepOf(pageForPrint(n)));

  // ---------------------------------------------------------------- overlays
  // Closing plays the opening backwards: ov.before() undoes the card's own movement first (and says
  // how long that takes), then the card settles back and the dark veil lifts (after ov.fade ms).
  function overlay(cls, html, onClose) {
    const ov = make('div', 'kb-ov ' + cls, html);
    const x = make('button', 'x', '×'); x.setAttribute('aria-label', 'Close'); ov.appendChild(x);
    let closing = false;
    const close = () => {
      if (closing) return; closing = true;
      document.removeEventListener('keydown', esc2);
      const wait = reduce ? 0 : (ov.before ? ov.before() : 0), fade = reduce ? 0 : (ov.fade || 0);
      setTimeout(() => {
        ov.style.setProperty('--fd', fade + 'ms'); ov.classList.add('closing'); ov.classList.remove('on');
        setTimeout(() => { ov.remove(); doc.classList.remove('kb-locked'); onClose && onClose(); }, fade + 750);
      }, wait);
    };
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
        <div class="cover"><div class="f">${trefoil}<h3>${c.title}</h3></div><div class="b"><div class="bo">${A.orn}</div></div></div></div>`);
      const card = $('.kb-a5', ov); $('.cover', ov).onclick = () => card.classList.add('open');
      // opened, the cover stays as the left page and the card slides right to make room for it;
      // where the two pages can't fit side by side, the card shrinks a little and the cover shows at the edge
      const place = () => {
        const W = innerWidth, w = card.offsetWidth;
        let sc, tx;
        if (2 * w + 32 <= W) { sc = 1; tx = w / 2; }
        else {
          sc = Math.min(1, Math.max(.78, (W - 24) / (2 * w)));
          const left = Math.min(W / 2, W - 12 - w * sc);   // where the text page's left edge should sit
          tx = left - (W / 2 - w * sc / 2);
        }
        card.style.setProperty('--ox', tx.toFixed(1) + 'px'); card.style.setProperty('--os', sc.toFixed(3));
      };
      place(); addEventListener('resize', place);
      const t = later(() => card.classList.add('open'), 1400);
      ov.before = () => { clearTimeout(t); removeEventListener('resize', place); card.classList.add('shut'); if (!card.classList.contains('open')) return 0; card.classList.remove('open'); return 1500; };
      ov.fade = 500;
    } else if (c.kind === 'pullout') {
      const sides = c.sides.length === 1
        ? [`<div class="side a title"><div class="corners">${A.corners}</div>${trefoil}<h3>${c.title}</h3></div>`, `<div class="side b"><div class="mid">${c.sides[0].map((p, i) => `<p style="--i:${i}">${p}</p>`).join('')}</div></div>`]
        : [`<div class="side a"><div class="mid">${c.sides[0].map((p, i) => `<p style="--i:${i}">${p}</p>`).join('')}</div><span class="turn">Turn over ›</span></div>`, `<div class="side b"><div class="mid">${c.sides[1].map((p, i) => `<p style="--i:${i}">${p}</p>`).join('')}</div></div>`];
      const ov = overlay('kb-cardview', `<div class="kb-pull"><div class="card"><div class="flip">${sides.join('')}</div></div><div class="pocket"></div></div>`);
      const card = $('.card', ov); card.onclick = () => card.classList.toggle('turned');
      const t = c.sides.length === 1 ? later(() => { if (ov.isConnected) card.classList.add('turned'); }, 3600) : 0;
      ov.before = () => { clearTimeout(t); card.classList.add('shut'); if (!card.classList.contains('turned')) return 0; card.classList.remove('turned'); return 1150; };
      ov.fade = 1500;
    } else if (c.kind === 'accordion') {
      const ps = accPanels(c).map((h, i) => `<div class="pn${c.style === 'timeline' && i ? ' tl' : ''}" style="--i:${i}">${h}</div>`);
      const ov = overlay('kb-cardview', `<div class="kb-acc" style="--n:${ps.length}">${ps.join('')}</div>`);
      fitAccordion($('.kb-acc', ov));
      ov.fade = 700 + (ps.length - 1) * 260;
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
      if (Math.abs(acc) >= 8) { armed = false; lastTurn = now; turn(sg); }
    }, { passive: false });
    // touch: the page follows the finger, then finishes (or falls back) slowly
    // A phone keeps sending a finger's moves to the element it first touched, even after that page
    // has been swapped for the turning leaf, so the moves are heard on that element itself.
    let t = null, held = null;
    const move = (e) => {
      if (!t) return;
      const p = e.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
      if (!t.axis) {
        if (Math.hypot(dx, dy) < 8) return;
        t.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
        const d = -(t.axis === 'y' ? dy : dx), dir = Math.sign(d), target = step + dir;
        if (busy || target < 0 || target > steps - 1 || reduce) { t = null; return; }
        t.dir = dir; busy = true; dragged = true;
        if (dir > 0) { setupTurn(step, 1); setF(0); } else { setupTurn(step - 1, -1); setF(1); }
      }
      if (e.cancelable) e.preventDefault();
      const d = -(t.axis === 'y' ? dy : dx), span = (t.axis === 'y' ? H : Math.min(W, PW * (mode === 'spread' ? 2 : 1))) * .5;
      const k = Math.max(0, Math.min(1, t.dir * d / span)), now = performance.now();
      t.v = (d - (t.last || 0)) / Math.max(1, now - (t.lt || t.t)) * .4 + (t.v || 0) * .6; t.lt = now;
      setF(t.dir > 0 ? k : 1 - k); t.k = k; t.last = d;
    };
    const release = () => { if (held) { held.removeEventListener('touchmove', move); held.removeEventListener('touchend', end); held.removeEventListener('touchcancel', end); held = null; } };
    const end = () => {
      release();
      if (!t || !t.dir) { t = null; return; }
      const fast = t.dir * (t.v || 0) > .3, back = t.dir * (t.v || 0) < -.3;
      const go = !back && ((t.k || 0) > .2 || fast), dir = t.dir; t = null;
      const to = dir > 0 ? (go ? 1 : 0) : (go ? 0 : 1);
      animate(to, DUR() * .85);
      setTimeout(() => { dragged = false; }, 60);
    };
    stage.addEventListener('touchstart', (e) => {
      if (t && t.dir) end();                       // a drag that lost its finger finishes first
      release();
      if (e.touches.length > 1 || doc.classList.contains('kb-locked') || e.target.closest('input, textarea')) { t = null; return; }
      const p = e.touches[0]; t = { x: p.clientX, y: p.clientY, t: performance.now(), dir: 0, axis: 0 };
      held = e.target; held.addEventListener('touchmove', move, { passive: false }); held.addEventListener('touchend', end); held.addEventListener('touchcancel', end);
    }, { passive: true });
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
    const k = sizes();
    if (doc.classList.contains('kb-portrait')) { if (keepPrint) relayout.pending = keepPrint; return; }   // laid out once turned sideways
    if (!keepPrint && relayout.pending) { keepPrint = relayout.pending; relayout.pending = 0; }
    if (k === sizeKey && pages.length) return; sizeKey = k;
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
