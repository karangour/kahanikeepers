/* K.T. Anandarama Sarma · digital book · reader
 * Computers: the book is laid out once, page for page as the printed PDF (a page on the right in
 *   print is on the right here), then scaled to fit the window as an open two-page spread.
 * Phones: the same content flows into single pages that fit the screen.
 * A page turns by lifting its bottom corner and folding over. Scroll, drag, swipe or the arrow
 * keys turn it; a bar at the foot of the screen shows where you are and jumps anywhere.
 */
(function () {
  'use strict';
  const D = window.KKBOOK;
  const A = D.art;
  const doc = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // the section ornament's parts get handles for their slow motion
  A.orn = A.orn.replace(/<path fill="none"([^>]*)d="M277/, '<path class="ln l" fill="none"$1d="M277').replace(/<path fill="none"([^>]*)d="M332/, '<path class="ln r" fill="none"$1d="M332')
    .replace(/<path fill="#b08c3c"/g, '<path class="pt" fill="#b08c3c"');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const locked = () => doc.classList.contains('kb-locked');

  // the trefoil alone (the section ornament without its two lines)
  const trefoil = (() => {
    const m = A.orn.match(/viewBox="([^"]+)"/); const [x, y, w, h] = m[1].split(' ').map(Number);
    const cx = x + w / 2, s = h * 1.15;
    return A.orn.replace(/viewBox="[^"]+"/, `viewBox="${(cx - s / 2).toFixed(1)} ${(y - .1 * h).toFixed(1)} ${s.toFixed(1)} ${(h * 1.2).toFixed(1)}"`).replace('<svg', '<svg class="tre"');
  })();

  // ---------------------------------------------------------------- layout sizes
  // Phones (a touch screen whose short side is under 600px) read single pages; everything else
  // reads the open book. ?phone=1 tries the phone layout on a computer.
  const phone = /[?&]phone=1/.test(location.search) || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
  const mode = phone ? 'single' : 'spread';
  const REF = 560, RATIO = .7072, FS = 13;   // the printed page, at the size the book is laid out
  let W = 0, H = 0, S = 1, PW = REF, PH = Math.round(REF / RATIO);
  function sizes() {
    W = doc.clientWidth; H = $('#kb-vh').getBoundingClientRect().height || innerHeight;
    doc.classList.toggle('kb-phone', phone);
    let pw, ph, fs, padx, padt, padb, lh;
    if (!phone) {
      pw = REF; ph = Math.round(REF / RATIO); fs = FS; padx = pw * .121; padt = ph * .104; padb = ph * .098; lh = 1.3;
      const m = clamp(Math.min(W, H) * .025, 8, 26);
      S = Math.max(.15, Math.min((W - 2 * m) / (2 * pw), (H - 2 * m) / ph));
    } else {
      pw = W; ph = H; S = 1; lh = 1.52;
      if (W > H) { fs = clamp(H * .043, 15, 19); padx = Math.max(30, W * .09); padt = 40; padb = 34; }
      else { fs = clamp(pw * .047, 16.5, 20); padx = Math.max(20, pw * .065); padt = 58; padb = 50; }
    }
    const r = doc.style;
    r.setProperty('--pw', pw + 'px'); r.setProperty('--ph', ph + 'px'); r.setProperty('--fs', fs + 'px'); r.setProperty('--sh', H + 'px');
    r.setProperty('--padx', padx + 'px'); r.setProperty('--padt', padt + 'px'); r.setProperty('--padb', padb + 'px');
    r.setProperty('--lh', lh); r.setProperty('--bs', S.toFixed(4));
    doc.classList.toggle('kb-spread', !phone); doc.classList.toggle('kb-single', phone); doc.classList.toggle('kb-land', phone && W > H);
    PW = pw; PH = ph;
    return phone ? W + 'x' + Math.round(H) : 'book';
  }

  // ---------------------------------------------------------------- block html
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
  const hexHTML = (b, fs, fl) => `<div class="kb-hex${b.title ? ' list' : ''}${fl ? ' fl' : ''} an an-hex" style="--hfs:${fs}em"><div class="frame">${A.hex}</div><div class="hq">${b.title ? `<h4>${b.title}</h4>` : ''}${b.lines.map((l) => `<span>${l}</span>`).join('')}</div></div>`;
  // the chapter lace loops sideways: the band, its mirror image, the band again, so every join meets itself
  const BANDF = A.band.replace('<svg', '<svg class="fl"');
  const chapHTML = (b) => `<div class="kb-chap" id="ch${b.n}"><div class="band an an-wipe2"><div class="lane">${A.band}${BANDF}${A.band}</div></div><p class="cw an an-fade d1">Chapter <b class="an an-wipe d2">${b.word}</b></p><h2 class="an an-up d2">${b.title}</h2></div>`;
  const titleHTML = (t) => `<div class="kb-title"><span class="an an-fade">${trefoil}</span><h2 class="an an-up d1">${t}</h2></div>`;
  const figHTML = (p, maxH, maxW, inline) => {
    const ar = p.w / p.h; const w = Math.min(maxW, maxH * ar), h = w / ar;
    return `<figure class="kb-fig an an-settle${inline ? ' inline' : ''}" data-src="${p.src}" data-cap="${encodeURIComponent(p.cap)}">` +
      `<span class="ph" style="width:${w.toFixed(0)}px;height:${h.toFixed(0)}px"><img src="${p.src}" alt="" loading="lazy" decoding="async" draggable="false"></span><figcaption>${p.cap}</figcaption></figure>`;
  };
  // a photograph exactly where the printed page has it
  const albumFig = (p, i) => `<figure class="kb-fig abs an an-settle" style="left:calc(${(p.r[0] * 100).toFixed(2)}% - .45em);top:calc(${(p.r[1] * 100).toFixed(2)}% - .45em);width:calc(${((p.r[2] - p.r[0]) * 100).toFixed(2)}% + .9em);--d:${(.15 + i * .22).toFixed(2)}s" data-src="${p.src}" data-cap="${encodeURIComponent(p.cap)}">` +
    `<span class="ph" style="height:calc(var(--ph) * ${(p.r[3] - p.r[1]).toFixed(4)})"><img src="${p.src}" alt="" loading="lazy" decoding="async" draggable="false"></span><figcaption>${p.cap}</figcaption></figure>`;
  // ---- the book's cards, drawn small on the page; they open and close once as the page arrives
  const cardTitle = (c) => (c.title || '').replace(/<br>/g, ' ');
  const accPanels = (c) => {
    const out = [`${trefoil}<h3>${c.title}</h3>`];
    if (c.style === 'postings') out.push(`<div class="tile">${A.tile}</div>`, ...c.cols.map((col) => `<ul>${col.map((x) => `<li>${x}</li>`).join('')}</ul>`));
    else for (let i = 0; i < c.stops.length; i += 2) out.push(c.stops.slice(i, i + 2).map(([d, t]) => `<div class="stop"><small>${d}</small><span>${t}</span></div>`).join(''));
    return out;
  };
  let colW = 320;
  // fl: on a computer, the card sits at the side of the page with the words running round it, as in print
  const cardHTML = (id, ms = 1, fl) => {
    const c = D.cards[id], sc = ms < 1 ? ` style="--ms:${ms}"` : '', f = fl ? ` fl ${fl}` : '', cw = fl ? colW * .46 : colW;
    if (c.kind === 'folded') {
      return `<div class="kb-mini folded${f}"${sc} data-card="${id}" role="button" tabindex="0" aria-label="Open the card: ${cardTitle(c)}"><div class="m-card">` +
        `<div class="m-in">${c.paras.slice(0, 3).map((p) => `<p>${p}</p>`).join('')}</div>` +
        `<div class="m-cover"><div class="f">${trefoil}<h4>${c.title}</h4></div><div class="b"></div></div></div></div>`;
    }
    if (c.kind === 'pullout') {
      return `<div class="kb-mini pullout${f}"${sc} data-card="${id}" role="button" tabindex="0" aria-label="Pull out the card: ${cardTitle(c)}">` +
        `<div class="m-card"><div class="corners">${A.corners}</div>${trefoil}<h4>${c.title}</h4></div><div class="m-pocket"></div></div>`;
    }
    const ps = accPanels(c), n = ps.length, w = Math.floor(Math.min(cw / n, 130));
    let inner = '';
    for (let k = n - 1; k >= 0; k--) inner = `<div class="m-pn" style="--k:${k};--a:${k ? (k % 2 ? 176 : -176) : 0}deg;width:${w}px"><div class="c${k % 2 ? ' odd' : ''}">${ps[k]}</div><div class="bk"></div>${inner}</div>`;
    return `<div class="kb-mini accordion${f}"${sc} data-card="${id}" role="button" tabindex="0" aria-label="Unfold: ${cardTitle(c)}">` +
      `<div class="m-acc" style="--x0:${((cw - w) / 2).toFixed(1)}px;--x1:${((cw - n * w) / 2).toFixed(1)}px">${inner}</div></div>`;
  };

  // full-page pieces
  const quotePage = (html, fs) => `<div class="kb-cover-box"><div class="an an-comma">${A.comma}</div><div class="kb-quote-text an an-up d2" style="--qfs:${fs}em"><span>${html}</span><span class="qo">${A.orn}</span></div></div>`;
  const treePage = (t, id) => {
    const gd = t.gd || [];
    const names = t.boxes.map((b, i) => `<i class="nm" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%;--d:${(.1 + (gd[i] || .5) * 3.05).toFixed(2)}s"></i>`).join('');
    return `<div class="kb-tree" data-src="${t.src}" data-big="1"><div class="tw" data-id="${id}" style="--ar:${t.w}/${t.h};--rx:${t.root[0]}%;--ry:${t.root[1]}%"><img src="${t.src}" alt="${t.alt}" decoding="async" draggable="false">${names}</div><span class="zoom" aria-hidden="true"></span></div>`;
  };
  const coverPage = () => `<div class="kb-cover-frame an an-fade">${A.hex}</div><div class="kb-cover-in"><div class="k an an-fade">A Kahani Keepers Heirloom Project</div><h1 class="an an-up d1">K.T. Anandarama Sarma</h1></div><div class="kb-scrollhint">${phone ? 'Tap' : 'Click'} to open the book<i></i></div>`;
  // the inside and back covers are plain, as in the printed book
  const endPage = () => `<div class="kb-end"></div>`;
  const backCover = () => `<div class="kb-end"></div>`;
  const openingPage = () => {
    const q = D.cards.opening.quotes;
    const side = (k, x) => `<div class="side ${k}">${A.ophex}<div class="oq"><span>“${x.q}”</span><small>${x.by}</small></div></div>`;
    return `<div><div class="kb-ophex an an-hex" data-flip="1"><div class="back-hex an an-fade d2">${A.ophex}</div><div class="flip">${side('a', q[0])}${side('b', q[1])}</div></div></div>`;
  };
  const tocHTML = (nums) => `<div class="kb-toc">${D.toc.map((t) => `<a href="#page=${t.page}" data-go="${t.page}"><span>${t.title}</span><b data-pp="${t.page}">${nums === 2 ? String(t.page).padStart(2, '0') : nums ? t.page : ''}</b></a>`).join('')}</div>`;
  const tocPage = () => `<div class="kb-toc-h an an-fade">${trefoil}<h2>Chapters</h2></div><div class="an an-up d1">${tocHTML(phone ? 0 : 2)}</div>`;
  const heirPage = () => `<span class="an an-fade">${trefoil}</span><p class="an an-up d1">A Kahani Keepers Heirloom Project</p>`;
  const backPage = () => `<img class="an an-fade" src="img/logo.png" alt="Kahani Keepers" draggable="false"><div class="ln an an-spread d1"></div><a class="an an-fade d2" href="https://www.kahanikeepers.com/">www.kahanikeepers.com</a>`;
  const notesPage = (n) => `<div class="kb-notes"><div class="row"><label>Told by: <input data-note="${n}-by"></label><label>Date: <input data-note="${n}-date"></label></div><textarea data-note="${n}-text" aria-label="Notes"></textarea></div>`;

  // ---------------------------------------------------------------- pagination
  let pages = [];
  function measurer() {
    const meas = make('div', 'kb-measure'); document.body.appendChild(meas);
    const pe = make('div', 'kb-page text'); const pc = make('div', 'kb-pc'); pe.appendChild(pc); meas.appendChild(pe);
    return { meas, pe, pc };
  }
  const floatsIn = (pc) => { const f = pc.querySelector('.kb-hex.fl, .kb-mini.fl'); return !f || f.getBoundingClientRect().bottom <= pc.getBoundingClientRect().bottom + .5; };
  const fitsIn = (pc) => { const l = pc.lastElementChild; return !l || l.getBoundingClientRect().bottom <= pc.getBoundingClientRect().bottom + .5; };
  function fitHex(b, pc, fl) {             // shrink the quote until it sits inside its frame
    let fs = 1.05;
    for (let k = 0; k < 10; k++) {
      pc.insertAdjacentHTML('beforeend', hexHTML(b, fs, fl));
      const el = pc.lastElementChild, q = el.querySelector('.hq'); const ok = q.scrollHeight <= q.clientHeight + 1; el.remove();
      if (ok) break; fs -= .07;
    }
    return hexHTML(b, Math.max(.55, fs), fl);
  }
  function fitQuote(html, pe, pc) {
    const was = pe.className; pe.className = 'kb-page quote full'; let fs = 1.35;
    for (let k = 0; k < 10; k++) {
      pc.innerHTML = quotePage(html, fs); const q = pc.querySelector('.kb-quote-text');
      if (q.scrollHeight <= q.clientHeight + 1) break; fs -= .07;
    }
    pc.innerHTML = ''; pe.className = was; return quotePage(html, fs);
  }
  // pages with no running text are centred, as in print
  function finishPage(p, pe, pc) {
    if (p.type !== 'text' || !p.html.length) return;
    pe.className = 'kb-page text'; pe.style.setProperty('--k', p.k || 1); pc.innerHTML = p.html.join('');
    const r = pc.getBoundingClientRect(), fl = [...pc.querySelectorAll('.kb-hex.fl, .kb-mini.fl')].map((x) => x.getBoundingClientRect().bottom);
    const used = Math.max(pc.lastElementChild.getBoundingClientRect().bottom, ...fl) - r.top, gap = r.height - used;
    const words = p.html.some((h) => (/^<p class="/.test(h) && !h.includes('kb-sign')) || h.startsWith('<div class="kb-verse'));
    const fits = (html) => { pc.innerHTML = html.join(''); return fitsIn(pc); };
    // a page that is only a heading and a few lines (More Kahanis) sits in the middle of the page, as in print
    const short = p.html[0].startsWith('<div class="kb-title"') && p.html.length <= 3;
    if ((!words || short) && used < r.height * .72) {
      let html = p.html.slice();
      if (html.length === 1 && html[0].includes('kb-mini')) {
        const id = html[0].match(/data-card="([^"]+)"/)[1];
        for (const ms of [1.35, 1.2]) { const big = [cardHTML(id, ms)]; if (fits(big)) { html = big; break; } }
      }
      p.html = html; p.type = 'text center';
    }
  }

  // Computers: one digital page for each printed page. Text that runs long for the screen's type is
  // set a little smaller on that page alone, so the words on each page match the print.
  function paginateBook() {
    const { meas, pe, pc } = measurer();
    colW = pc.getBoundingClientRect().width;
    const phMax = pc.getBoundingClientRect().height;
    pages = [{ type: 'cover dark full', html: [coverPage()] }, { type: 'endpaper dark full', html: [endPage()] }];
    const groups = []; let g = null;
    D.blocks.forEach((b) => { if (b.t === 'pg') { g = { n: b.n, bl: [] }; groups.push(g); } else if (g) g.bl.push(b); });
    let chapter = 0;
    groups.forEach(({ n, bl }) => {
      const ch = bl.find((b) => b.t === 'chapter'); if (ch) chapter = ch.n;
      const p = { print: n, chapter, html: [], type: 'text' }; if (ch) p.chapterStart = ch.n;
      const only = bl.length === 1 ? bl[0] : null, is = (t, id) => only && only.t === t && (id == null || only.id === id);
      if (!bl.length) { /* a blank page, as in print */ }
      else if (is('card', 'opening')) { p.type = 'opening full'; p.html = [openingPage()]; }
      else if (is('heirloom')) { p.type = 'heir full'; p.html = [heirPage()]; }
      else if (is('toc')) { p.type = 'toc'; p.html = [tocPage()]; }
      else if (is('quote')) { p.type = 'quote full'; p.html = [fitQuote(only.html, pe, pc)]; }
      else if (is('tree')) { p.type = 'tree full'; p.html = [treePage(D.trees[only.id], only.id)]; }
      else if (is('notes')) { p.type = 'notes'; p.html = [notesPage(n)]; }
      else if (is('back')) { p.type = 'back full'; p.html = [backPage()]; }
      else if (bl.every((b) => b.t === 'album') && (D.album[bl[0].id] || []).every((x) => x.r)) { p.type = 'album fixed'; p.html = D.album[bl[0].id].map(albumFig); }
      else {
        pe.className = 'kb-page text';
        // as in print, a hexagon quote among the text sits at the side with the words running round
        // it: try it beside each nearby paragraph, nearest first, before making the type smaller
        const hx = bl.findIndex((b) => b.t === 'hex'), orders = [];
        if (hx >= 0) {
          bl.map((b, i) => i).filter((i) => bl[i].t === 'p').sort((a, b) => (a < hx ? hx - a - .5 : a - hx) - (b < hx ? hx - b - .5 : b - hx)).slice(0, 4).forEach((i) => {
            const o = bl.filter((b, j) => j !== hx); o.splice(o.indexOf(bl[i]), 0, Object.assign({}, bl[hx], { fl: 1 })); orders.push(o);
          });
        }
        orders.push(bl);
        // of the arrangements that fit, the one whose side piece sits lowest on the page wins
        let fitted = false;
        for (let k = 1; k > .64 && !fitted; k -= .025) {
          let best = null;
          for (const order of orders) {
          pe.style.setProperty('--k', k.toFixed(3)); pc.innerHTML = ''; const html = [];
          const put = (h) => { pc.insertAdjacentHTML('beforeend', h); html.push(h); };
          order.forEach((b) => {
            switch (b.t) {
              case 'chapter': put(chapHTML(b)); break;
              case 'title': put(titleHTML(b.text)); break;
              case 'sign': put(`<p class="kb-sign an an-fade">${b.text}</p>`); break;
              case 'p': put(para(tokens(b.html), [b.drop ? 'drop' : '', b.split ? 'split' : '', b.cont ? 'cont' : ''].join(' ').trim())); break;
              case 'verse': put(verseHTML(b.lines)); break;
              case 'box': put(boxHTML(b, b.paras, false, true)); break;
              case 'hex': put(fitHex(b, pc, b.fl)); break;
              case 'orn': put(ornHTML()); break;
              case 'card': put(cardHTML(b.id, k < 1 ? Math.max(.76, k) : 1, b.fl)); break;
              case 'album': (D.album[b.id] || []).forEach((x) => put(figHTML(x, phMax * .36 * k, colW - 30, true))); break;
            }
          });
          if (fitsIn(pc) && floatsIn(pc)) {
            const f = pc.querySelector('.kb-hex.fl, .kb-mini.fl'), low = f ? f.getBoundingClientRect().bottom : 0;
            if (!best || low > best.low + .5) best = { html, low };
            if (!f) break;
          }
          if (!best && order === orders[orders.length - 1]) { p.html = html; p.k = +k.toFixed(3); }
          }
          if (best) { p.html = best.html; p.k = +k.toFixed(3); fitted = true; }
        }
      }
      pages.push(p);
    });
    pages.push({ type: 'cover dark full backcover', html: [backCover()] });
    pages.forEach((p) => finishPage(p, pe, pc));
    meas.remove();
    pages.forEach((p, i) => { p.n = i; });
  }

  // Phones: the content flows into as many pages as the screen needs.
  function paginateFlow() {
    const { meas, pe: pageEl, pc } = measurer();
    pages = []; let cur = null, print = 0, chapter = 0, notesShown = 0;
    colW = pc.getBoundingClientRect().width;
    // a paragraph the print splits across two pages is one paragraph here
    const B = [];
    D.blocks.forEach((b) => {
      if (b.t === 'p' && b.cont) { for (let j = B.length - 1; j >= 0; j--) if (B[j].t === 'p') { B[j] = Object.assign({}, B[j], { html: B[j].html + ' ' + b.html, split: 0 }); break; } return; }
      B.push(b);
    });
    const limit = () => pc.getBoundingClientRect().bottom + .5;
    const newPage = (type = 'text', extra) => {
      cur = Object.assign({ type, html: [], print, chapter }, extra || {}); pages.push(cur);
      pageEl.className = 'kb-page ' + type; pc.innerHTML = ''; return cur;
    };
    const fullPage = (type, html) => { newPage(type).html.push(html); cur = null; };
    const empty = () => !cur || cur.html.length === 0;
    const ensure = (type = 'text') => { if (!cur || cur.type !== type) newPage(type); };
    const tryPut = (html) => {
      pc.insertAdjacentHTML('beforeend', html);
      const el = pc.lastElementChild;
      if (el.getBoundingClientRect().bottom <= limit() || pc.childElementCount === 0) { cur.html.push(html); return true; }
      el.remove(); return false;
    };
    const putAtomic = (html, type = 'text') => {
      ensure(type);
      if (tryPut(html)) return;
      if (!empty()) { newPage(type); if (tryPut(html)) return; }
      pc.insertAdjacentHTML('beforeend', html); cur.html.push(html);
    };
    const putPara = (b) => {
      let tk = tokens(b.html), first = true;
      while (tk.length) {
        ensure('text');
        const cls = (first && b.drop ? 'drop' : '') + (first ? '' : ' cont');
        if (tryPut(para(tk, cls))) return;
        pc.insertAdjacentHTML('beforeend', para(tk, cls, true));
        const p = pc.lastElementChild, ws = p.querySelectorAll('.w'), lim = limit();
        let lo = 0, hi = ws.length - 1, k = 0;
        while (lo <= hi) { const mid = (lo + hi) >> 1; if (ws[mid].getBoundingClientRect().bottom <= lim) { k = mid + 1; lo = mid + 1; } else hi = mid - 1; }
        p.remove();
        if (k < 4 || tk.length - k < 3) {
          if (!empty()) { newPage('text'); continue; }
          k = Math.max(k, 1);
        }
        const html = para(tk.slice(0, k), cls + ' split'); pc.insertAdjacentHTML('beforeend', html); cur.html.push(html);
        tk = tk.slice(k); first = false; newPage('text');
      }
    };
    const putParts = (parts, render) => {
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
    const phMax = () => pc.getBoundingClientRect().height;

    fullPage('cover dark full', coverPage());
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      switch (b.t) {
        case 'pg': print = b.n; break;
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
        case 'hex': ensure('text'); putAtomic(fitHex(b, pc)); break;
        case 'orn': if (!empty()) putAtomic(ornHTML()); break;
        case 'quote': newPage('quote full'); cur.html.push(fitQuote(b.html, pageEl, pc)); cur = null; break;
        case 'tree': fullPage('tree full', treePage(D.trees[b.id], b.id)); break;
        case 'album': {
          const photos = D.album[b.id] || [];
          if (b.id === '14') { ensure('text'); putAtomic(figHTML(photos[0], phMax() * .42, pc.getBoundingClientRect().width - 30, true)); break; }
          if (!cur || cur.type !== 'album') { newPage('album'); }
          photos.forEach((p) => {
            // a photo with a long caption may not fit even a page to itself: it is made smaller until it does
            // held sideways, the caption sits beside the photo rather than under it
            const land = W > H, ar = p.w / p.h, w = (pc.getBoundingClientRect().width - 18) * (land ? .58 : 1);
            let mh = phMax() * (land ? (ar < 1 ? .8 : .62) : (ar < 1 ? .4 : .3)), html = figHTML(p, mh, w);
            ensure('album'); if (tryPut(html)) return;
            if (!empty()) newPage('album');
            for (let t = 0; t < 6 && mh > phMax() * .22; t++) { html = figHTML(p, mh, w); if (tryPut(html)) return; mh *= .85; }
            pc.insertAdjacentHTML('beforeend', html); cur.html.push(html);
          });
          if (!B[i + 1] || !(B[i + 1].t === 'album' || (B[i + 1].t === 'pg' && B[i + 2] && B[i + 2].t === 'album'))) cur = null;
          break;
        }
        case 'notes': if (notesShown < 2) { notesShown++; fullPage('notes', notesPage(notesShown)); } break;
        case 'back': fullPage('back full', backPage()); break;
      }
    }
    pages.forEach((p) => finishPage(p, pageEl, pc));
    meas.remove();
    pages.forEach((p, i) => { p.n = i; });
  }

  // ---------------------------------------------------------------- page elements (cached)
  const cache = new Map();
  function pageEl(i) {
    if (i == null || i < 0 || i >= pages.length) return null;
    let e = cache.get(i);
    if (e) { cache.delete(i); cache.set(i, e); return e; }
    const p = pages[i];
    e = make('div', 'kb-page ' + p.type);
    if (p.k && p.k < 1) e.style.setProperty('--k', p.k);
    const num = mode === 'spread' && p.print && !/full|dark/.test(p.type) ? `<div class="kb-pf">${p.print}</div>` : '';
    e.innerHTML = `<div class="kb-pc">${p.html.join('')}</div>` + num;
    e.dataset.n = i;
    e.querySelectorAll('[data-note]').forEach((f) => { f.value = localStorage.getItem('kk-kta-' + f.dataset.note) || ''; f.addEventListener('input', () => localStorage.setItem('kk-kta-' + f.dataset.note, f.value)); });
    cache.set(i, e);
    if (cache.size > 18) { for (const [k, x] of cache) { if (!x.isConnected) { cache.delete(k); break; } } }
    return e;
  }

  // ---------------------------------------------------------------- easing
  const bez = (x1, y1, x2, y2) => {      // css-style cubic-bezier easing
    const B = (t, a, b) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    const solve = (x) => { let lo = 0, hi = 1; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (B(m, x1, x2) < x) lo = m; else hi = m; } return (lo + hi) / 2; };
    return (x) => B(solve(x), y1, y2);
  };
  const easeIO = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const plain = bez(.3, .12, .2, 1);
  // a full turn: the corner lifts and pauses for a breath, then the page sweeps over
  // one motion: the corner lifts as the page sweeps over, most of the travel done while the sound plays
  const liftShape = bez(.32, .08, .24, 1);

  // ---------------------------------------------------------------- sound
  // Two page-turn sounds take turns. Browsers only allow sound after a tap, click or key press, so
  // the very first turn made with a scroll wheel may be silent. ?mute=1 keeps the book quiet.
  // On iPhones the page is marked as media playback (like a video) so the silent switch doesn't mute
  // it, and sound is switched on by a finished tap: phones refuse sound that starts on touch-down.
  const snd = { ctx: null, bufs: [], raw: [], k: 0, off: /[?&]mute=1/.test(location.search) };
  const playback = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {} };
  function soundInit() {           // fetch the two sounds straight away; they are decoded once sound is allowed
    if (snd.off || snd.raw.length) return;
    playback();
    snd.raw = ['sound/turn-1.mp3', 'sound/turn-2.mp3'].map((u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  }
  function soundWake(e) {
    if (snd.off || (e && e.type === 'pointerdown' && e.pointerType !== 'mouse')) return;
    playback();
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!snd.ctx) {
      try { snd.ctx = new AC(); } catch (_) { return; }
      snd.raw.forEach((p, i) => p.then((b) => b && new Promise((res, rej) => snd.ctx.decodeAudioData(b, res, rej))).then((buf) => { if (buf) snd.bufs[i] = buf; }).catch(() => {}));
    }
    if (!snd.ctx.onstatechange) snd.ctx.onstatechange = hintUpdate;
    if (snd.ctx.state !== 'running') {
      snd.ctx.resume().then(hintUpdate, () => {});
      try { const n = snd.ctx.createBufferSource(); n.buffer = snd.ctx.createBuffer(1, 1, 22050); n.connect(snd.ctx.destination); n.start(0); } catch (_) {}
    }
  }
  // No website may start sound on its own: it needs one tap or click. Until sound is on, a small
  // note asks for that tap; on the cover the tap opens the book, its first turn already heard.
  const soundOn = () => !!snd.ctx && snd.ctx.state === 'running';
  const soundReady = () => new Promise((res) => {
    const t0 = performance.now(), chk = () => (snd.off || (soundOn() && snd.bufs[snd.k % 2]) || performance.now() - t0 > 800) ? res() : setTimeout(chk, 40);
    chk();
  });
  function hintUpdate() {
    if (!snd.hint) return;
    // the cover says it itself; on the other pages a small note asks for the one tap
    const want = !snd.off && step > 0 && !soundOn() && performance.now() > snd.hintAt;
    if (want) snd.hint.textContent = `${phone ? 'Tap' : 'Click'} once for page sounds`;
    snd.hint.classList.toggle('on', want);
  }
  function turnSound() {
    if (snd.off || !snd.ctx) return;
    const b = snd.bufs[snd.k % 2]; snd.k++;
    if (!b || snd.ctx.state !== 'running') return;
    const s = snd.ctx.createBufferSource(), g = snd.ctx.createGain(); s.buffer = b; g.gain.value = .75;
    s.connect(g); g.connect(snd.ctx.destination); s.start();
  }

  // ---------------------------------------------------------------- stage: the open book
  // Four page holders. At rest two show the open pages; while a page turns the other two hold the
  // pages being turned to. Holders swap roles instead of pages moving between them, so a page that
  // has started its animation keeps playing it as the turn lands.
  let stage, book, slots = [], paper, topbar, home;
  let steps = 0, step = 0, busy = false, queued = 0, T = null, pNow = 0, motion = null, raf = 0, safety = 0;
  function build() {
    stage = make('div', ''); stage.id = 'kb-stage';
    book = make('div', 'kb-book');
    for (let k = 0; k < 4; k++) { const el = make('div', 'kb-slot'), sh = make('i', 'kb-fold'); el.appendChild(sh); book.appendChild(el); slots.push({ el, sh, i: null }); }
    paper = make('div', 'kb-page blank');
    stage.appendChild(book);
    topbar = make('div', 'kb-bar', '<i></i>');
    // the K goes to this book's home, which leads to the book and to the audio-visual companion
    const btn = make('a', 'kb-k-btn', '<img src="img/k.png" alt="" draggable="false">'); btn.href = '../'; btn.setAttribute('aria-label', 'Kahani Keepers: this book\'s home');
    home = make('button', 'kb-home-btn hide', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3.5v9M12.5 3.5L7 8l5.5 4.5"/></svg>');
    home.setAttribute('aria-label', 'Back to the start'); home.title = 'Back to the start'; home.onclick = () => jump(0);
    buildProg();
    snd.hint = make('div', 'kb-snd-hint'); snd.hintAt = performance.now() + 1400; setTimeout(hintUpdate, 1500);
    document.body.append(stage, topbar, prog.el, home, btn, snd.hint);
  }
  const sideX = (side) => side === 'L' ? (mode === 'spread' ? 0 : -PW) : (mode === 'spread' ? PW : 0);
  function fillSlot(s, v, side) {
    if (s.i !== v || (v != null && v !== 'B' && s.el.firstChild !== pageEl(v))) {
      const e = v === 'B' ? paper : pageEl(v);
      const old = s.el.firstChild !== s.sh ? s.el.firstChild : null;
      if (old && old !== e) old.remove();
      if (e && e.parentNode !== s.el) s.el.insertBefore(e, s.sh);
      s.i = e ? v : null;
    }
    const st = s.el.style;
    st.left = sideX(side) + 'px'; st.transform = ''; st.clipPath = ''; st.webkitClipPath = ''; st.visibility = ''; st.zIndex = '';
    s.sh.style.background = '';
  }
  // give each wanted page a holder, keeping pages where they already are
  function assign(want) {
    const pool = slots.slice(), got = {};
    Object.keys(want).forEach((r) => { const v = want[r][0]; if (v == null) return; const s = pool.find((x) => x.i === v); if (s) { got[r] = s; pool.splice(pool.indexOf(s), 1); } });
    Object.keys(want).forEach((r) => { if (!got[r]) got[r] = pool.shift(); });
    pool.forEach((s) => fillSlot(s, null, 'R'));
    Object.keys(want).forEach((r) => fillSlot(got[r], want[r][0], want[r][1]));
    return got;
  }
  const valid = (i) => (i >= 0 && i < pages.length) ? i : null;
  const visible = (s) => mode === 'spread' ? [2 * s - 1, 2 * s] : [s];
  function reveal(e) {
    if (!e || e.classList.contains('in')) return;
    void e.offsetWidth; e.classList.add('in');
    const tw = prepTree(e); if (tw && tw._g) tw._g.play();
  }
  // a tree page's images load while it is still a page or two away, so it is already growing as it turns in
  function prepTree(e) {
    const tw = e && e.querySelector('.kb-tree .tw');
    if (tw && !reduce && tw._g === undefined) tw._g = grower(tw, D.trees[tw.dataset.id]);
    return tw;
  }
  function unreveal(e) {
    e.classList.remove('in');
    const tw = e.querySelector('.kb-tree .tw'); if (tw && tw._g) tw._g.reset();
  }

  function setupTurn(l, dir) {             // the sheet between step l and step l + 1 turns
    const sp = mode === 'spread';
    const v = (x) => x === 'B' ? 'B' : valid(x);
    const got = sp ? assign({ Lp: [v(2 * l - 1), 'L'], F: [v(2 * l), 'R'], K: [v(2 * l + 1), 'L'], U: [v(2 * l + 2), 'R'] })
      : assign({ Lp: [null, 'L'], F: [v(l), 'R'], K: ['B', 'L'], U: [v(l + 1), 'R'] });
    // on a phone the page before lies off screen to the left, so going back the earlier page curls back
    // in from the left edge over this one: the forward turn played the other way
    const un = !sp && dir < 0;
    T = dir > 0 || un ? { dir, l, un, front: got.F, back: got.K, rev: got.U, other: got.Lp } : { dir, l, front: got.K, back: got.F, rev: got.Lp, other: got.U };
    T.rev.el.style.zIndex = 1; T.other.el.style.zIndex = 1; T.front.el.style.zIndex = 2; T.back.el.style.zIndex = 5;
    // the pages being turned to start their own animations straight away
    (dir > 0 ? [got.K, got.U] : [got.Lp, got.F]).forEach((s) => { if (s.i != null && s.i !== 'B') reveal(cache.get(s.i)); });
    setP(0);
  }

  // The turning sheet, drawn flat: its corner is carried along a gentle arc to the other side. The
  // fold is the line halfway between where the corner was and where it is now. The part of the
  // sheet before the fold stays put (clipped); the part beyond it is mirrored over the fold to show
  // the sheet's back. In the sheet's own frame the spine is x = 0 and the sheet spans 0..PW.
  function clip(pts, fn) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], fa = fn(a[0], a[1]), fb = fn(b[0], b[1]);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  const setClip = (el, pts) => { const v = pts.length > 2 ? 'polygon(' + pts.map((q) => q[0].toFixed(2) + 'px ' + q[1].toFixed(2) + 'px').join(',') + ')' : 'polygon(0 0,0 0,0 0)'; el.style.clipPath = v; el.style.webkitClipPath = v; };
  // a soft band of shade starting at the fold, drawn across a page holder in its own coordinates
  function shade(w, h, m, d, stops) {
    const ang = Math.atan2(d[0], -d[1]), L = Math.abs(w * Math.sin(ang)) + Math.abs(h * Math.cos(ang));
    const p0 = (m[0] - w / 2) * d[0] + (m[1] - h / 2) * d[1] + L / 2;
    return `linear-gradient(${(ang * 180 / Math.PI).toFixed(2)}deg, ${stops.map(([o, c]) => `${c} ${(p0 + o).toFixed(1)}px`).join(', ')})`;
  }
  function setP(p) {
    pNow = p; if (!T) return;
    if (T.un) p = 1 - p;
    const w = PW, h = PH, fwd = T.dir > 0 || T.un, F = T.front, K = T.back, R = T.rev;
    const lift = w * .26, s = Math.sin(Math.PI * p);
    const P = [w * Math.cos(Math.PI * p), h - lift * Math.pow(Math.max(0, s), .8)];
    const dx = w - P[0], dy = h - P[1], len = Math.hypot(dx, dy);
    if (len < .5) {
      F.el.style.clipPath = F.el.style.webkitClipPath = ''; K.el.style.visibility = 'hidden';
      F.sh.style.background = K.sh.style.background = R.sh.style.background = ''; return;
    }
    const nx = dx / len, ny = dy / len, mx = (P[0] + w) / 2, my = (P[1] + h) / 2, md = mx * nx + my * ny;
    const side = (x, y) => x * nx + y * ny - md, rect = [[0, 0], [w, 0], [w, h], [0, h]];
    const fo = fwd ? (q) => q : (q) => [w - q[0], q[1]];          // sheet frame -> front holder
    const bo = fwd ? (q) => [w - q[0], q[1]] : (q) => q;          // sheet frame -> back holder
    const fd = fwd ? (d) => d : (d) => [-d[0], d[1]], bd = fwd ? (d) => [-d[0], d[1]] : (d) => d;
    setClip(F.el, clip(rect, (x, y) => -side(x, y)).map(fo));
    setClip(K.el, clip(rect, side).map(bo)); K.el.style.visibility = '';
    const a = -(1 - 2 * nx * nx), d = 1 - 2 * ny * ny, c2 = 2 * nx * ny;
    const m = fwd ? [a, c2, -c2, d, w * (1 - 2 * nx * nx) + 2 * md * nx + w, -c2 * w + 2 * md * ny] : [a, -c2, c2, d, -2 * md * nx, 2 * md * ny];
    K.el.style.transform = `matrix(${m.map((x) => x.toFixed(5)).join(',')})`;
    const M = [mx, my], n = [nx, ny], nn = [-nx, -ny], k = .35 + .65 * s;
    K.sh.style.background = shade(w, h, bo(M), bd(n), [[-.5, 'rgba(60,45,20,0)'], [0, `rgba(60,45,20,${(.3 * k).toFixed(3)})`], [w * .05, `rgba(60,45,20,${(.1 * k).toFixed(3)})`], [w * .3, 'rgba(255,250,235,.06)'], [w * .6, 'rgba(255,250,235,0)']]);
    F.sh.style.background = shade(w, h, fo(M), fd(nn), [[-.5, 'rgba(40,30,10,0)'], [0, `rgba(40,30,10,${(.16 * k).toFixed(3)})`], [w * .22, 'rgba(40,30,10,0)']]);
    R.sh.style.background = shade(w, h, fo(M), fd(n), [[-.5, 'rgba(30,20,5,0)'], [0, `rgba(30,20,5,${(.42 * s).toFixed(3)})`], [w * .05, `rgba(30,20,5,${(.18 * s).toFixed(3)})`], [w * .2, 'rgba(30,20,5,0)']]);
  }
  const DUR = () => mode === 'spread' ? 900 : 800;
  const stopMotion = () => { cancelAnimationFrame(raf); clearTimeout(safety); motion = null; };
  function animate(to, dur, lifted) {
    stopMotion();
    const from = pNow, d = lifted ? dur : Math.max(260, dur * Math.pow(Math.abs(to - from), .7)), shape = lifted ? liftShape : plain, t0 = performance.now();
    motion = { to };
    const done = () => { stopMotion(); setP(to); finish(); };
    const tick = (now) => { const k = Math.min(1, (now - t0) / d); if (k >= 1) { done(); return; } setP(from + (to - from) * shape(k)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    safety = setTimeout(done, d + 500);   // a hidden tab draws no frames; the turn still lands
  }
  function finish() {
    if (!T) return;
    const done = pNow >= .5, l = T.l;
    const s = T.dir > 0 ? (done ? l + 1 : l) : (done ? l : l + 1);
    busy = false; settle(s);
    if (queued) { const d = Math.sign(queued); queued -= d; turn(d, true); }
  }
  function settle(s) {
    stopMotion(); T = null; pNow = 0;
    step = clamp(s, 0, Math.max(0, steps - 1));
    const v = visible(step);
    const got = mode === 'spread' ? assign({ L: [valid(v[0]), 'L'], R: [valid(v[1]), 'R'] }) : assign({ R: [valid(v[0]), 'R'] });
    // pages close by keep their finished look; pages further away play again when you return
    cache.forEach((e, i) => { if (Math.abs(stepOf(i) - step) > 2 && e.classList.contains('in')) unreveal(e); });
    Object.values(got).forEach((x) => { if (x.i != null) reveal(cache.get(x.i)); });
    clearTimeout(settle.t); settle.t = setTimeout(() => { (mode === 'spread' ? [v[1] + 1, v[1] + 2, v[0] - 1, v[0] - 2] : [v[0] + 1, v[0] - 1]).forEach((i) => prepTree(pageEl(valid(i)))); }, 450);
    topbar.firstChild.style.width = (100 * step / Math.max(1, steps - 1)).toFixed(2) + '%';
    home.classList.toggle('hide', step === 0);
    progUpdate(); hintUpdate();
    const pr = printAt(step);
    if (step > 0 && pr) { const tag = '#page=' + pr; if (location.hash !== tag) history.replaceState(null, '', tag); }
    else if (step === 0 && location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  function turn(dir, quick) {
    if (locked()) return;
    if (busy) {
      if (!T || drag) return;
      const want = dir === T.dir ? 1 : 0;
      if (motion && motion.to !== want) { queued = 0; turnSound(); animate(want, DUR() * .8); return; }   // changed your mind: the page swings back
      if (motion) queued = clamp(queued + dir, -3, 3);
      return;
    }
    const target = step + dir; if (target < 0 || target > steps - 1) return;
    if (reduce) { settle(target); return; }
    busy = true; setupTurn(dir > 0 ? step : step - 1, dir); turnSound();
    animate(1, DUR() * (quick ? .62 : 1), !quick);
  }
  const jump = (s) => {
    if (!pages.length) return;
    stopMotion(); busy = false; queued = 0; T = null; settle(s);
    if (!reduce) book.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' });
  };
  const stepOf = (pageIndex) => mode === 'spread' ? Math.floor((pageIndex + 1) / 2) : pageIndex;
  const pageForPrint = (n) => {
    if (mode === 'spread') return clamp(n + 1, 0, pages.length - 1);
    let best = 0; pages.forEach((p, i) => { if (p.print && p.print <= n && (p.print > (pages[best].print || 0) || (p.chapterStart && p.print === n))) best = i; });
    const ch = pages.findIndex((p) => p.print === n && p.chapterStart); return ch >= 0 ? ch : best;
  };
  const goPrint = (n) => jump(stepOf(pageForPrint(n)));
  const printAt = (s) => { const v = visible(s).map((i) => pages[i]).filter(Boolean); const p = v[v.length - 1] || v[0]; return p ? (p.print || (v[0] && v[0].print) || 0) : 0; };

  // ---------------------------------------------------------------- the trees grow from the trunk
  // Each tree has a small growth map (made from the artwork): how far every point is from the trunk,
  // following the branches. The tree is drawn with that map as a moving edge, so the trunk comes
  // first, then the branches, and leaves, names and titles appear whole as the growth reaches them.
  const GV = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const GF = 'precision mediump float;varying vec2 v;uniform sampler2D T,G;uniform float t;void main(){vec4 c=texture2D(T,v);vec4 g=texture2D(G,v);float a=clamp((t-g.r)/max(g.g,.02),0.,1.);gl_FragColor=c*a;}';
  const GROW = 3400;
  function grower(tw, t) {
    if (!t || !t.gm) return null;
    const cv = make('canvas', 'gl');
    let gl = null; try { gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); } catch (_) { gl = null; }
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, GV)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, GF)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(pr, 't');
    gl.uniform1i(gl.getUniformLocation(pr, 'T'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'G'), 1);
    const tex = (unit, img, premul) => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    const load = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
    const ready = Promise.all([load(t.src), load(t.gm)]).then(([a, b]) => { tex(0, a, true); tex(1, b, false); });
    let r = 0, at = 1.2;
    const draw = (v) => {
      at = v;
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(64, Math.min(2000, Math.round(tw.offsetWidth * S * dpr))), h = Math.round(w * t.h / t.w);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(uT, v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    tw.insertBefore(cv, tw.firstChild.nextSibling); tw.classList.add('gl');
    ready.catch(() => { tw.classList.remove('gl'); cv.remove(); });
    let ticket = 0;
    return {
      play() {
        cancelAnimationFrame(r); const my = ++ticket;
        ready.then(() => {
          if (my !== ticket) return;
          draw(0); const t0 = performance.now();
          const tick = (now) => { if (my !== ticket) return; const k = Math.min(1, (now - t0) / GROW); draw(1.12 * (.45 * k + .55 * k * k * (3 - 2 * k))); if (k < 1) r = requestAnimationFrame(tick); };
          r = requestAnimationFrame(tick);
        }, () => {});
      },
      reset() { ticket++; cancelAnimationFrame(r); ready.then(() => draw(0), () => {}); },
      show(v) { ticket++; cancelAnimationFrame(r); return ready.then(() => draw(v)); },
      get at() { return at; },
    };
  }

  // ---------------------------------------------------------------- the progress bar
  // Like an e-reader's: it rises when you tap or click the page and sinks again after three quiet
  // seconds. Chapters are marked along it; slide along it to see where you'd land, let go to go there.
  const prog = { el: null, on: false, t: 0, scrub: false, target: 0 };
  function buildProg() {
    const el = prog.el = make('div', 'kb-prog', '<div class="lbl"><span class="c"></span><span class="n"></span></div>' +
      '<div class="track" role="slider" tabindex="0" aria-label="Where you are in the book" aria-valuemin="0" aria-valuemax="100"><div class="rail"><i class="fill"></i><span class="ticks"></span></div><b class="knob"></b><div class="tip"></div></div>');
    const track = $('.track', el);
    const at = (e) => { const r = $('.rail', el).getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
    const move = (e) => { const f = at(e); prog.target = Math.round(f * Math.max(0, steps - 1)); drawProg(prog.target, true); };
    track.addEventListener('pointerdown', (e) => { e.preventDefault(); prog.scrub = true; try { track.setPointerCapture(e.pointerId); } catch (_) {} move(e); progShow(); el.classList.add('scrub'); });
    track.addEventListener('pointermove', (e) => { if (prog.scrub) move(e); });
    const end = () => { if (!prog.scrub) return; prog.scrub = false; el.classList.remove('scrub'); if (prog.target !== step) jump(prog.target); else drawProg(step); progShow(); };
    track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
    el.addEventListener('pointerenter', () => progShow()); el.addEventListener('pointermove', () => { if (prog.on) progShow(); });
    el.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  }
  function progShow() { prog.on = true; prog.el.classList.add('on'); clearTimeout(prog.t); prog.t = setTimeout(progHide, 3000); }
  function progHide() {
    clearTimeout(prog.t);
    if (prog.scrub || prog.el.matches(':hover')) { prog.t = setTimeout(progHide, 1200); return; }
    prog.on = false; prog.el.classList.remove('on');
  }
  const chapterAt = (print) => {
    let c = null; D.toc.forEach((t) => { if (t.page <= print && (!c || t.page >= c.page)) c = t; });
    if (!c) return print >= 5 ? 'Preface' : 'Opening pages';
    return c.n ? `Chapter ${c.word}: ${c.title}` : c.title;
  };
  const lastPrint = () => D.blocks.reduce((m, b) => b.t === 'pg' ? Math.max(m, b.n) : m, 0);
  function placeLabel(s) {
    const v = visible(s).map((i) => pages[i]).filter(Boolean), total = lastPrint();
    const nums = v.map((p) => p.print).filter(Boolean);
    let where;
    if (s === 0) where = 'Cover';
    else if (!nums.length) where = s >= steps - 1 ? 'Back cover' : 'Inside cover';
    else if (mode === 'spread' && nums.length === 2) where = `Pages ${nums[0]}-${nums[1]} of ${total}`;
    else where = `Page ${nums[0]} of ${total}`;
    const pct = Math.round(100 * s / Math.max(1, steps - 1));
    return { c: s === 0 ? 'K.T. Anandarama Sarma' : chapterAt(nums[nums.length - 1] || printAt(s) || 0), n: `${where} · ${pct}%`, pct };
  }
  function drawProg(s, scrubbing) {
    if (!prog.el || !steps) return;
    const f = s / Math.max(1, steps - 1), L = placeLabel(s);
    $('.fill', prog.el).style.width = (f * 100).toFixed(2) + '%'; $('.knob', prog.el).style.left = (f * 100).toFixed(2) + '%';
    $('.track', prog.el).setAttribute('aria-valuenow', L.pct); $('.track', prog.el).setAttribute('aria-valuetext', L.n);
    const tip = $('.tip', prog.el);
    if (scrubbing) { tip.innerHTML = `<b>${L.c}</b><span>${L.n}</span>`; tip.style.left = (f * 100).toFixed(2) + '%'; }
    else { $('.c', prog.el).textContent = L.c; $('.n', prog.el).textContent = L.n; }
  }
  const progUpdate = () => drawProg(step);
  function progTicks() {
    const tk = $('.ticks', prog.el);
    tk.innerHTML = D.toc.filter((t) => t.n).map((t) => `<i style="left:${(100 * stepOf(pageForPrint(t.page)) / Math.max(1, steps - 1)).toFixed(2)}%" title="Chapter ${t.word}"></i>`).join('');
  }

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
    document.body.appendChild(ov); doc.classList.add('kb-locked'); progHide();
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('on')));
    ov.close = close; return ov;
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
          const left = Math.min(W / 2, W - 12 - w * sc);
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
      $('.kb-acc', ov).classList.toggle('down', innerWidth < 700);
      ov.fade = 700 + (ps.length - 1) * 260;
    }
  }

  // ---------------------------------------------------------------- input
  // Scroll down / drag or swipe left (or up) turns forward; scroll up / drag or swipe right (or
  // down) turns back. A tap or click that doesn't land on a card or photo shows the progress bar.
  let drag = null, dragged = false;
  function bindInput() {
    ['pointerdown', 'keydown', 'touchend', 'click'].forEach((ev) => addEventListener(ev, soundWake, { capture: true, passive: true }));
    stage.addEventListener('dragstart', (e) => e.preventDefault());
    stage.addEventListener('click', (e) => {
      if (dragged || locked()) return;
      const card = e.target.closest('[data-card]'); if (card) { openCard(card.dataset.card); return; }
      const fig = e.target.closest('.kb-fig'); if (fig) { lightbox(fig.dataset.src, decodeURIComponent(fig.dataset.cap)); return; }
      const tree = e.target.closest('.kb-tree'); if (tree) { lightbox(tree.dataset.src, '', true); return; }
      const hx = e.target.closest('[data-flip]'); if (hx) { hx.classList.add('touched'); hx.classList.toggle('turned'); return; }
      const go = e.target.closest('[data-go]'); if (go) { e.preventDefault(); goPrint(+go.dataset.go); return; }
      if (e.target.closest('a, input, textarea, button')) return;
      if (step === 0 && !busy) { soundReady().then(() => turn(1)); return; }   // the cover: a tap opens the book
      if (prog.on) progHide(); else progShow();
    });
    stage.addEventListener('keydown', (e) => { const c = e.target.closest('[data-card]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); openCard(c.dataset.card); } });
    // wheel and trackpad: each new gesture turns one page. A trackpad keeps sending fading
    // "inertia" events after a flick; those are ignored, but a fresh push (the events grow
    // stronger again, change direction, or come after a pause) is a new gesture.
    let acc = 0, armed = true, lastAt = 0, lastAbs = 0, lastSign = 0, lastTurn = 0;
    addEventListener('wheel', (e) => {
      if (locked()) return;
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
    // drag (mouse) and swipe (finger): the page follows, then finishes or falls back
    stage.addEventListener('pointerdown', (e) => {
      if (locked() || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('input, textarea, select')) { drag = null; return; }
      const now = performance.now();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: 0, dir: 0, v: 0, lt: now, last: 0, k: 0 };
    });
    stage.addEventListener('pointermove', (e) => {
      const g = drag; if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.axis) {
        if (Math.hypot(dx, dy) < 9) return;
        g.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
        const dir = Math.sign(-(g.axis === 'y' ? dy : dx)), target = step + dir;
        if (busy || reduce || !dir || target < 0 || target > steps - 1) { drag = null; return; }
        g.dir = dir; busy = true; dragged = true;
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
        setupTurn(dir > 0 ? step : step - 1, dir); turnSound();
      }
      if (e.cancelable) e.preventDefault();
      const d = -(g.axis === 'y' ? dy : dx), span = (g.axis === 'y' ? H : Math.min(W, PW * S * (mode === 'spread' ? 2 : 1))) * .55;
      const k = clamp(g.dir * d / span, 0, 1), now = performance.now();
      g.v = (d - g.last) / Math.max(1, now - g.lt) * .4 + g.v * .6; g.lt = now; g.last = d; g.k = k;
      setP(k);
    });
    const up = (e) => {
      const g = drag; if (!g || e.pointerId !== g.id) return;
      drag = null;
      if (!g.dir) return;                    // a tap: the click handler takes it
      try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
      const fast = g.dir * g.v > .3, back = g.dir * g.v < -.3;
      animate(!back && (g.k > .22 || fast) ? 1 : 0, DUR() * .8);
      setTimeout(() => { dragged = false; }, 80);
    };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    document.addEventListener('keydown', (e) => {
      if (locked() || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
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
    if (k === sizeKey && pages.length) return;          // a computer's window changed size: the book only rescales
    sizeKey = k;
    const curPrint = pages.length ? printAt(step) : 0;
    cache.clear(); slots.forEach((s) => { s.i = null; s.el.replaceChildren(s.sh); });
    if (mode === 'spread') paginateBook(); else paginateFlow();
    steps = mode === 'spread' ? Math.floor(pages.length / 2) + 1 : pages.length;
    let target = 0;
    if (keepPrint) target = stepOf(pageForPrint(keepPrint));
    else if (curPrint) target = stepOf(pageForPrint(curPrint));
    stopMotion(); busy = false; queued = 0; T = null; progTicks(); settle(target);
  }
  window.__kb = { get pages() { return pages; }, get mode() { return mode; }, get step() { return step; }, get steps() { return steps; }, get busy() { return busy; }, get scale() { return S; },
    turn, jump, goPrint, progShow, progHide,
    peek(p, dir = 1) { if (!busy) { busy = true; setupTurn(dir > 0 ? step : step - 1, dir); } setP(p); }, unpeek() { busy = false; settle(step); } };
  function start() {
    const vh = make('div'); vh.id = 'kb-vh'; document.body.appendChild(vh);
    const load = make('div', 'kb-loading', 'Opening the book…'); document.body.appendChild(load);
    build(); bindInput(); soundInit();
    const m = location.hash.match(/page=(\d+)/);
    relayout(m ? +m[1] : null);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => relayout(), 250); });
    addEventListener('hashchange', () => { const n = location.hash.match(/page=(\d+)/); if (n && +n[1] !== printAt(step)) goPrint(+n[1]); });
    setTimeout(() => load.classList.add('done'), 60); setTimeout(() => load.remove(), 900);
    setTimeout(progShow, 900);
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
