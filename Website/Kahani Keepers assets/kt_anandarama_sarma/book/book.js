/* K.T. Anandarama Sarma · digital book · reader
 * 1. Lays the book's content (book-data.js) out into pages that fit this screen.
 * 2. A scroll, swipe or key turns one page; the paper bends as it turns.
 *    Phones see one page at a time, wide screens see a two-page spread.
 * 3. Cards open and close once as their page arrives, and open fully when tapped.
 *    A gold vine runs through the margins, linking the graphics from page to page.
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

  // ---------------------------------------------------------------- the gold vine
  // A thin stem runs up the outer margin of every page that carries a graphic, sending a tendril
  // to touch each one. It runs on from page to page while the graphics continue; where a page has
  // none it rests, and a new shoot starts from the foot of the next page that does.
  const GRAPHIC = /kb-(box|hex|mini|fig|orn|chap|title)\b/;
  const hasG = (i) => i >= 0 && i < pages.length && pages[i].type === 'text' && GRAPHIC.test(pages[i].html.join(''));
  const boxOf = (el, page) => { let x = 0, y = 0, e = el; while (e && e !== page) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
  const leafPath = 'M0 0C2.6-2.9 7.2-3.3 10.5 0C7.2 3.3 2.6 2.9 0 0Z';
  function vine(e, i) {
    if (!e || e.dataset.vine) return; e.dataset.vine = '1';
    if (!hasG(i)) return;
    const placed = e.isConnected; if (!placed) holder.appendChild(e);
    const fs = parseFloat(getComputedStyle(e).fontSize);
    const right = mode !== 'spread' || i % 2 === 0, s = right ? 1 : -1;
    const mx = right ? PW - PADX * .5 : PADX * .5, amp = Math.min(PADX * .17, 7), lam = PH * .23;
    const X = (y) => mx + amp * Math.sin((i * PH + y) / lam * 2 * Math.PI);
    const pc = e.querySelector('.kb-pc');
    let top = null; const anchors = [];
    [...pc.children].forEach((el) => {
      const c = el.classList; const b = boxOf(el, e);
      if (c.contains('kb-chap')) { top = b.y + b.h; return; }
      let ax, ay = b.y + b.h / 2;
      if (c.contains('kb-orn')) ax = b.x + b.w / 2 + s * 3.4 * fs;
      else if (c.contains('kb-mini')) {
        const t = el.querySelector(c.contains('folded') ? '.m-card' : c.contains('pullout') ? '.m-pocket' : '.m-acc > .m-pn');
        const tb = boxOf(t, e); const off = c.contains('accordion') ? parseFloat(t.parentNode.style.getPropertyValue('--x0')) : 0;
        ax = right ? tb.x + off + tb.w : tb.x + off; ay = tb.y + tb.h / 2;
      } else if (c.contains('kb-hex')) ax = right ? b.x + b.w * .985 : b.x + b.w * .015;
      else if (c.contains('kb-box') || c.contains('kb-fig') || c.contains('kb-title')) ax = right ? b.x + b.w : b.x;
      else return;
      anchors.push([ax, ay]);
    });
    if (!placed) e.remove();
    const nextOn = hasG(i + 1) && !pages[i + 1].chapterStart, prevOn = hasG(i - 1) && !pages[i].chapterStart;
    const yB = nextOn ? PH + 2 : PH - PADB * .42;
    let yT = top != null ? top : prevOn ? -2 : Math.max(PADT * .4, Math.min(...anchors.map((a) => a[1])) - 2.2 * fs);
    if (!isFinite(yT)) yT = PADT;
    const pts = []; for (let y = yB; y > yT; y -= 4) pts.push([X(y), y]); pts.push([X(yT), yT]);
    if (top == null && !prevOn) {          // the shoot ends in a curl
      const [ex, ey] = pts[pts.length - 1], R = Math.min(5.5, PADX * .22), cx = ex + s * R;
      for (let k = 1; k <= 26; k++) { const t = k / 26, th = (s > 0 ? Math.PI : 0) + s * t * 2.6 * Math.PI, r = R * (1 - t * .72); pts.push([cx + r * Math.cos(th), ey + r * Math.sin(th)]); }
    }
    const len = yB - yT, T = Math.min(4.2, Math.max(2.2, len / 150)), d0 = .5;
    const at = (y) => (d0 + T * Math.min(1, Math.max(0, (yB - y) / len))).toFixed(2);
    const P = (a) => a.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1));
    let svg = `<path class="s" pathLength="1" style="--t:${T}s;--d:${d0}s" d="M${P(pts).join('L')}"/>`;
    anchors.forEach(([ax, ay]) => {
      const y0 = Math.min(yB - 4, ay + 1.4 * fs), sx = X(y0);
      svg += `<path class="s t" pathLength="1" style="--t:.9s;--d:${at(y0)}s" d="M${sx.toFixed(1)} ${y0.toFixed(1)}C${sx.toFixed(1)} ${(ay + 2).toFixed(1)} ${(ax + s * 12).toFixed(1)} ${ay.toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}"/>` +
        `<circle class="dot" style="--d:${(+at(y0) + .8).toFixed(2)}s" cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="1.9"/>`;
    });
    const sc = (fs / 18).toFixed(3);
    for (let y = yB - lam * .3, k = 0; y > yT + 10; y -= lam * .36, k++) {
      const a = (k % 2 ? -1 : 1) * 58 - 90;
      svg += `<g transform="translate(${X(y).toFixed(1)} ${y.toFixed(1)}) rotate(${a}) scale(${sc})"><path class="lf" style="--d:${at(y)}s" d="${leafPath}"/></g>`;
    }
    if (!nextOn) svg += `<g transform="translate(${X(yB).toFixed(1)} ${yB.toFixed(1)}) rotate(-150) scale(${sc})"><path class="lf" style="--d:.4s" d="${leafPath}"/></g><g transform="translate(${X(yB).toFixed(1)} ${yB.toFixed(1)}) rotate(-30) scale(${sc})"><path class="lf" style="--d:.5s" d="${leafPath}"/></g>`;
    const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    v.setAttribute('class', 'kb-vine'); v.setAttribute('viewBox', `0 0 ${PW} ${PH}`); v.innerHTML = svg;
    e.insertBefore(v, e.firstChild);
  }

  // ---------------------------------------------------------------- stage: the book and its turning leaf
  // The page being turned is drawn as a strip of narrow hinged slices, each bending a little more
  // than the last, so the paper curls as it lifts and lies flat again as it lands.
  let stage, book, slotL, slotR, leaf, bar, steps = 0, step = 0, segs = [], fNow = 0, raf = 0, busy = false, queued = 0, turnDir = 0, under = [];
  let PW = 390, PH = 700, PADX = 26, PADT = 56, PADB = 46;
  function build() {
    stage = make('div', ''); stage.id = 'kb-stage';
    book = make('div', 'kb-book');
    slotL = make('div', 'kb-slot left'); slotR = make('div', 'kb-slot right');
    leaf = make('div', 'kb-leaf'); book.append(slotL, slotR, leaf); stage.appendChild(book);
    bar = make('div', 'kb-bar', '<i></i>');
    holder = make('div', 'kb-measure');
    const btn = make('button', 'kb-menu-btn', '<span></span>'); btn.setAttribute('aria-label', 'Contents'); btn.onclick = openMenu;
    document.body.append(stage, bar, btn, holder);
  }
  const fill = (slot, e) => { if (slot.firstChild !== e || slot.childElementCount !== (e ? 1 : 0)) slot.replaceChildren(...(e ? [e] : [])); };
  const live = (i) => { const e = pageEl(i); vine(e, i); return e; };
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
  function buildLeaf(front, back) {
    const n = mode === 'spread' ? 9 : 8, w = PW / n;
    segs = []; leaf.replaceChildren();
    let parent = leaf;
    for (let k = 0; k < n; k++) {
      const seg = make('div', 'kb-seg'); seg.style.width = w + 'px'; seg.style.left = k ? w + 'px' : '0';
      const f = make('div', 'kb-sf'), b = make('div', 'kb-sb');
      f.appendChild(clonePage(front, k * w)); b.appendChild(clonePage(back, (n - k - 1) * w));
      if (mode !== 'spread') b.firstChild.classList.add('blank');
      seg.append(f, b); parent.appendChild(seg); parent = seg; segs.push(seg);
    }
  }
  function setupTurn(l, dir) {             // the leaf turns from step l to step l + 1
    turnDir = dir;
    if (mode === 'spread') {
      const F = live(2 * l), Bk = live(2 * l + 1), uL = live(2 * l - 1), uR = live(2 * l + 2);
      buildLeaf(F, Bk); fill(slotL, uL); fill(slotR, uR); under = dir > 0 ? [uR] : [uL];
    } else {
      const F = live(l), uR = live(l + 1);
      buildLeaf(F, null); fill(slotL, null); fill(slotR, uR); under = dir > 0 ? [uR] : [];
    }
    leaf.style.display = '';
  }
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
      const st = segs[k].style;
      st.transform = `rotateY(${rel.toFixed(2)}deg)`;
      st.setProperty('--f0', pf.toFixed(3)); st.setProperty('--f1', f1.toFixed(3));
      st.setProperty('--b0', pb.toFixed(3)); st.setProperty('--b1', b1.toFixed(3));
      pf = f1; pb = b1;
    }
    const lift = Math.sin(Math.PI * f);
    if (mode === 'spread') { slotR.style.setProperty('--shade', (lift * (f < .5 ? .7 : .35)).toFixed(3)); slotL.style.setProperty('--shade', (f > .5 ? lift * .55 : 0).toFixed(3)); }
    else slotR.style.setProperty('--shade', (lift * .6 * (1 - f * .5)).toFixed(3));
    if ((turnDir > 0 && f > .42) || (turnDir < 0 && f < .58)) under.forEach(reveal);
  }
  function settle(s) {
    cancelAnimationFrame(raf);
    step = Math.max(0, Math.min(steps - 1, s));
    segs = []; leaf.replaceChildren(); leaf.style.display = 'none';
    const vis = visible(step);
    if (mode === 'spread') { fill(slotL, live(vis[0])); fill(slotR, live(vis[1])); }
    else { fill(slotL, null); fill(slotR, live(vis[0])); }
    slotL.style.setProperty('--shade', 0); slotR.style.setProperty('--shade', 0);
    // pages close by keep their finished look; pages further away will play again when you return
    cache.forEach((e, i) => { if (Math.abs(stepOf(i) - step) > 2) e.classList.remove('in'); });
    requestAnimationFrame(() => vis.forEach((i) => reveal(cache.get(i))));
    bar.firstChild.style.width = (100 * step / Math.max(1, steps - 1)).toFixed(2) + '%';
    const cur = pages[Math.min(pages.length - 1, Math.max(0, mode === 'spread' ? 2 * step : step))];
    if (cur && cur.print) { const tag = '#page=' + cur.print; if (location.hash !== tag) history.replaceState(null, '', tag); }
    else if (step === 0 && location.hash) history.replaceState(null, '', location.pathname);
  }
  const DUR = () => mode === 'spread' ? 1700 : 1500;
  const ease = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function animate(to, dur, done) {
    cancelAnimationFrame(raf);
    const from = fNow, t0 = performance.now(), d = Math.max(420, dur * Math.pow(Math.abs(to - from), .75));
    const tick = (now) => { const k = Math.min(1, (now - t0) / d); setF(from + (to - from) * ease(k)); if (k < 1) raf = requestAnimationFrame(tick); else done(); };
    raf = requestAnimationFrame(tick);
  }
  function finish(s) { settle(s); busy = false; if (queued) { const d = queued; queued = 0; turn(d); } }
  function turn(dir) {
    if (doc.classList.contains('kb-locked')) return;
    if (busy) { queued = dir; return; }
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
    // wheel and trackpad: one gesture turns one page
    let acc = 0, held = false, quiet;
    addEventListener('wheel', (e) => {
      if (doc.classList.contains('kb-locked')) return;
      e.preventDefault();
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      clearTimeout(quiet); quiet = setTimeout(() => { acc = 0; held = false; }, 240);
      if (held) return;
      acc += d * (e.deltaMode === 1 ? 30 : 1);
      if (Math.abs(acc) > 45) { turn(Math.sign(acc)); acc = 0; held = true; }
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
