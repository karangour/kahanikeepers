/* K.T. Anandarama Sarma · digital book · reader
 * 1. Lays the book's content (book-data.js) out into pages that fit this screen.
 * 2. Scrolling turns the pages: each scroll step of one screen height turns one leaf.
 *    Phones see one page at a time, wide screens see a two-page spread.
 * 3. Cards, accordions and photos open in overlays; ornaments animate in gently.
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
      pw = W; ph = H; fs = Math.min(20, Math.max(16.5, pw * .047)); padx = Math.max(20, pw * .065); padt = 58; padb = 44;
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
  const chapHTML = (b) => `<div class="kb-chap" id="ch${b.n}"><div class="band an an-wipe">${A.band}</div><p class="cw an an-fade d1">Chapter <b class="an an-wipe d2">${b.word}</b></p><h2 class="an an-up d3">${b.title}</h2></div>`;
  const titleHTML = (t) => `<div class="kb-title"><span class="an an-fade">${trefoil}</span><h2 class="an an-up d1">${t}</h2></div>`;
  const figHTML = (p, maxH, maxW, inline) => {
    const ar = p.w / p.h; const w = Math.min(maxW, maxH * ar), h = w / ar;
    return `<figure class="kb-fig an an-settle${inline ? ' inline' : ''}" data-src="${p.src}" data-cap="${encodeURIComponent(p.cap)}">` +
      `<span class="ph" style="width:${w.toFixed(0)}px;height:${h.toFixed(0)}px"><img src="${p.src}" alt="" loading="lazy" decoding="async"></span><figcaption>${p.cap}</figcaption></figure>`;
  };
  const cardIcon = { folded: trefoil, pullout: trefoil, accordion: trefoil };
  const cardLabel = { folded: 'A folded card', pullout: 'A pull-out card', accordion: 'A fold-out card' };
  const cardTitle = (c) => (c.title || '').replace(/<br>/g, ' ');
  const cardHTML = (id) => { const c = D.cards[id]; return `<button class="kb-card ${c.kind} an an-up" data-card="${id}"><span class="ic">${cardIcon[c.kind]}</span><span class="tt"><small>${cardLabel[c.kind]} · tap to open</small>${cardTitle(c)}</span></button>`; };

  // full-page pieces
  const quotePage = (html, fs) => `<div class="kb-cover-box"><div class="an an-comma" style="position:absolute;inset:0">${A.comma}</div><div class="kb-quote-text an an-up d2" style="--qfs:${fs}em"><span>${html}</span><span class="qo">${A.orn}</span></div></div>`;
  const treePage = (t) => `<div class="kb-tree an an-grow" data-src="${t.src}" data-big="1"><img src="${t.src}" alt="${t.alt}" decoding="async"><span class="zoom">Tap to look closer</span></div>`;
  const coverPage = () => `<div class="kb-cover-frame an an-hex">${A.hex}</div><div class="kb-cover-in"><div class="k an an-fade">A Kahani Keepers Heirloom Project</div><h1 class="an an-up d1">K.T. Anandarama Sarma</h1></div><div class="kb-scrollhint">Scroll down to turn the page<i></i></div>`;
  const openingPage = () => {
    const q = D.cards.opening.quotes;
    const side = (k, x) => `<div class="side ${k}">${A.ophex}<div class="oq"><span>“${x.q}”</span><small>${x.by}</small></div></div>`;
    return `<div><div class="kb-ophex an an-hex" data-flip="1"><div class="back-hex an an-fade d2">${A.ophex}</div><div class="flip">${side('a', q[0])}${side('b', q[1])}</div></div><p class="kb-hint an an-fade d3">Tap the card to turn it over</p></div>`;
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

    fullPage('cover dark full', coverPage());
    const B = D.blocks;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      switch (b.t) {
        case 'pg': print = b.n; if (cur) cur.lastPrint = print; break;
        case 'card':
          if (b.id === 'opening') { fullPage('opening full', openingPage()); break; }
          putAtomic(cardHTML(b.id)); break;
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
    meas.remove();
    pages.forEach((p, i) => { p.n = i; });
    pages.forEach((p) => { p.html = p.html.map((h) => h.replace(/data-pp="(\d+)"><\/b>/g, (m, n) => `data-pp="${n}">${pageForPrint(+n)}</b>`)); });
    if (mode === 'spread' && pages.length % 2) { /* last page sits on the left; fine */ }
  }

  // ---------------------------------------------------------------- page elements (cached)
  const cache = new Map();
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
    if (cache.size > 14) { const k = cache.keys().next().value; cache.delete(k); }
    return e;
  }
  const reveal = (e) => { if (e && !e.classList.contains('in')) requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('in'))); };

  // ---------------------------------------------------------------- stage and scrolling
  let stage, book, slotL, slotR, leaf, faceF, faceB, track, bar, steps = 0, lastT = -1, scheduled = false;
  function build() {
    stage = make('div', ''); stage.id = 'kb-stage';
    book = make('div', 'kb-book');
    slotL = make('div', 'kb-slot left'); slotR = make('div', 'kb-slot right');
    leaf = make('div', 'kb-leaf'); faceF = make('div', 'kb-face front'); faceB = make('div', 'kb-face back');
    leaf.append(faceF, faceB); book.append(slotL, slotR, leaf); stage.appendChild(book);
    track = make('div', ''); track.id = 'kb-track';
    bar = make('div', 'kb-bar', '<i></i>');
    const btn = make('button', 'kb-menu-btn', '<span></span>'); btn.setAttribute('aria-label', 'Contents'); btn.onclick = openMenu;
    document.body.append(stage, track, bar, btn);
  }
  const fill = (slot, e) => { if (slot.firstChild !== e || slot.childElementCount !== (e ? 1 : 0)) { slot.replaceChildren(...(e ? [e] : [])); } };
  function layoutTrack() {
    steps = mode === 'spread' ? Math.floor(pages.length / 2) + 1 : pages.length;
    track.replaceChildren(...Array.from({ length: steps }, () => { const d = make('div'); d.style.height = H + 'px'; return d; }));
  }
  function render() {
    scheduled = false;
    const t = Math.max(0, Math.min(steps - 1, scrollY / H));
    if (t === lastT) return; lastT = t;
    let s = Math.floor(t), f = t - s; if (f > .995) { s++; f = 0; } if (s >= steps - 1) { s = steps - 1; f = 0; }
    if (mode === 'spread') {
      const L = pageEl(2 * s - 1), R = pageEl(2 * s), NL = pageEl(2 * s + 1), NR = pageEl(2 * s + 2);
      fill(slotL, L); fill(faceF, R); fill(faceB, NL); fill(slotR, NR);
      leaf.style.display = R || NL ? '' : 'none';
      leaf.style.transform = `rotateY(${-180 * f}deg)`;
      faceF.style.setProperty('--shade', (f * 1.1).toFixed(3)); faceB.style.setProperty('--shade', ((1 - f) * .9).toFixed(3));
      slotR.style.setProperty('--shade', (Math.sin(Math.PI * f) * .9 * (f < .5 ? 1 : .5)).toFixed(3));
      slotL.style.setProperty('--shade', (f > .5 ? Math.sin(Math.PI * f) * .6 : 0).toFixed(3));
      leaf.style.zIndex = 3;
      if (f < .5) { reveal(L); reveal(R); } else { reveal(NL); }
      if (f > .15) reveal(NR);
      if (!R) slotR.style.visibility = 'hidden'; else slotR.style.visibility = '';
    } else {
      const P = pageEl(s), N = pageEl(s + 1);
      fill(faceF, P); fill(faceB, null); fill(slotR, N); fill(slotL, null);
      const a = -100 * f;
      leaf.style.transform = `rotateY(${a}deg)`; leaf.style.visibility = f > .9 ? 'hidden' : '';
      leaf.style.setProperty('--lift', Math.min(1, f * 4).toFixed(3));
      faceF.style.setProperty('--shade', (f * .9).toFixed(3)); slotR.style.setProperty('--shade', ((1 - f) * .55 * Math.min(1, f * 6)).toFixed(3));
      if (f < .5) reveal(P); if (f > .2) reveal(N);
    }
    const cur = pages[Math.min(pages.length - 1, mode === 'spread' ? Math.max(0, 2 * s) : s)];
    bar.firstChild.style.width = (100 * t / Math.max(1, steps - 1)).toFixed(2) + '%';
    if (cur && f === 0) {
      const tag = cur.print ? '#page=' + cur.print : location.pathname;
      if (location.hash !== tag && cur.print) history.replaceState(null, '', tag);
      if (s > 0) doc.classList.add('kb-moved');
    }
  }
  const onScroll = () => { if (!scheduled) { scheduled = true; requestAnimationFrame(render); } };
  const stepOf = (pageIndex) => mode === 'spread' ? Math.floor((pageIndex + 1) / 2) : pageIndex;
  const goStep = (s, smooth) => { s = Math.max(0, Math.min(steps - 1, s)); scrollTo({ top: s * H, behavior: smooth && !reduce ? 'smooth' : 'auto' }); };
  const pageForPrint = (n) => { let best = 0; pages.forEach((p, i) => { if (p.print && p.print <= n && (p.print > (pages[best].print || 0) || (p.chapterStart && p.print === n))) best = i; }); const ch = pages.findIndex((p) => p.print === n && p.chapterStart); return ch >= 0 ? ch : best; };
  const goPrint = (n, smooth) => goStep(stepOf(pageForPrint(n)), smooth);
  const curStep = () => Math.round(scrollY / H);

  // ---------------------------------------------------------------- overlays
  function overlay(cls, html, onClose) {
    const ov = make('div', 'kb-ov ' + cls, html);
    const x = make('button', 'x', '×'); x.setAttribute('aria-label', 'Close'); ov.appendChild(x);
    const close = () => { ov.classList.remove('on'); doc.classList.remove('kb-locked'); setTimeout(() => ov.remove(), 450); document.removeEventListener('keydown', esc2); onClose && onClose(); };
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
      const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); ov.close(); setTimeout(() => goPrint(+a.dataset.go, false), 60); }
      if (e.target.closest('[data-start]')) { e.preventDefault(); ov.close(); setTimeout(() => goStep(0, false), 60); }
    });
  }
  function lightbox(src, cap, big) {
    const ov = overlay('kb-lb' + (big ? ' big' : ''), `<img src="${src}" alt="">${cap ? `<p>${cap}</p>` : ''}`);
    ov.addEventListener('click', (e) => { if (e.target.tagName === 'IMG' && !big) ov.close(); });
  }
  function openCard(id) {
    const c = D.cards[id];
    if (c.kind === 'folded') {
      const ov = overlay('kb-cardview', `<div class="kb-a5"><div class="inside">${c.paras.map((p, i) => `<p style="--i:${i}">${p}</p>`).join('')}<div class="orn" style="--i:${c.paras.length}">${A.orn}</div></div>
        <div class="cover"><div class="f">${trefoil}<h3>${c.title}</h3><span class="tap">Tap to open the card</span></div><div class="b"></div></div></div>`);
      const card = $('.kb-a5', ov); $('.cover', ov).onclick = () => card.classList.add('open');
      setTimeout(() => card.classList.add('open'), reduce ? 0 : 1300);
    } else if (c.kind === 'pullout') {
      const sides = c.sides.length === 1
        ? [`<div class="side a title"><div class="corners">${A.corners}</div>${trefoil}<h3>${c.title}</h3><span class="turn">Tap to turn over ›</span></div>`, `<div class="side b"><div class="mid">${c.sides[0].map((p) => `<p>${p}</p>`).join('')}</div></div>`]
        : [`<div class="side a"><div class="mid">${c.sides[0].map((p) => `<p>${p}</p>`).join('')}</div><span class="turn">Continued overleaf ›</span></div>`, `<div class="side b"><div class="mid">${c.sides[1].map((p) => `<p>${p}</p>`).join('')}</div></div>`];
      const ov = overlay('kb-cardview', `<div class="kb-pull"><div class="card"><div class="flip">${sides.join('')}</div></div><div class="pocket"></div></div>`);
      const card = $('.card', ov); card.onclick = (e) => { if (!e.target.closest('a')) card.classList.toggle('turned'); };
    } else if (c.kind === 'accordion') {
      let panels = [`<div class="pn">${trefoil}<h3>${c.title}</h3></div>`];
      if (c.style === 'postings') panels.push(`<div class="pn"><div class="tile">${A.tile}</div></div>`, ...c.cols.map((col) => `<div class="pn"><ul>${col.map((x) => `<li>${x}</li>`).join('')}</ul></div>`));
      else for (let i = 0; i < c.stops.length; i += 2) panels.push(`<div class="pn tl">${c.stops.slice(i, i + 2).map(([d, t]) => `<div class="stop"><small>${d}</small><span>${t}</span></div>`).join('')}</div>`);
      const ov = overlay('kb-cardview', `<div class="kb-acc">${panels.map((p, i) => p.replace('class="pn', `style="--i:${i}" class="pn`)).join('')}</div>`);
      const acc = $('.kb-acc', ov); fitAccordion(acc);
    }
  }
  function fitAccordion(acc) {             // phones: panels fold out downwards instead of sideways
    const narrow = innerWidth < 700;
    acc.style.flexDirection = narrow ? 'column' : 'row';
    acc.style.overflow = narrow ? 'auto' : '';
    acc.querySelectorAll('.pn').forEach((p) => {
      p.style.width = narrow ? 'min(84vw, 360px)' : '';
      p.style.transformOrigin = narrow ? '50% 0' : '0 50%';
      if (narrow) { p.style.transform = ''; p.style.padding = '1.1em 1.3em'; p.style.minHeight = '0'; p.style.flex = '0 0 auto'; }
    });
    if (narrow) acc.querySelectorAll('.pn').forEach((p) => { if (!acc.closest('.on')) p.style.transform = 'rotateX(-92deg)'; });
    requestAnimationFrame(() => requestAnimationFrame(() => acc.querySelectorAll('.pn').forEach((p) => { p.style.transform = ''; })));
  }

  // ---------------------------------------------------------------- events
  function bindPageClicks() {
    stage.addEventListener('click', (e) => {
      const card = e.target.closest('[data-card]'); if (card) { openCard(card.dataset.card); return; }
      const fig = e.target.closest('.kb-fig'); if (fig) { lightbox(fig.dataset.src, decodeURIComponent(fig.dataset.cap)); return; }
      const tree = e.target.closest('.kb-tree'); if (tree) { lightbox(tree.dataset.src, '', true); return; }
      const hx = e.target.closest('[data-flip]'); if (hx) { hx.classList.toggle('turned'); return; }
      const go = e.target.closest('[data-go]'); if (go) { e.preventDefault(); goPrint(+go.dataset.go, false); }
    });
    document.addEventListener('keydown', (e) => {
      if (doc.classList.contains('kb-locked') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); goStep(curStep() + 1, true); }
      if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); goStep(curStep() - 1, true); }
      if (e.key === 'Home') { e.preventDefault(); goStep(0, false); }
    });
  }

  // ---------------------------------------------------------------- start / resize
  let sizeKey = '';
  function relayout(keepPrint) {
    const k = sizes(); if (k === sizeKey && pages.length) return; sizeKey = k;
    const at = keepPrint != null ? keepPrint : null;
    const curPage = pages.length ? pages[Math.min(pages.length - 1, mode === 'spread' ? 2 * curStep() : curStep())] : null;
    cache.clear(); paginate(); layoutTrack(); lastT = -1;
    let target = 0;
    if (at) target = stepOf(pageForPrint(at));
    else if (curPage && curPage.print) target = stepOf(pageForPrint(curPage.print));
    goStep(target, false); render();
  }
  window.__kb = { get pages() { return pages; }, get mode() { return mode; } };
  function start() {
    const vh = make('div'); vh.id = 'kb-vh'; document.body.appendChild(vh);
    const load = make('div', 'kb-loading', 'Opening the book…'); document.body.appendChild(load);
    build(); bindPageClicks();
    const m = location.hash.match(/page=(\d+)/);
    relayout(m ? +m[1] : null);
    addEventListener('scroll', onScroll, { passive: true });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => relayout(), 250); });
    addEventListener('hashchange', () => { const n = location.hash.match(/page=(\d+)/); if (n) goPrint(+n[1], false); });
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
