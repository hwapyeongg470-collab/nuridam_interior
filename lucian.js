/* Lucian UX/UI Prompt elements on this page · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/
   Each block is the element's own script, run once against the page's markup instead of a gallery card.
   Styles: lucian.css. */
(function () {
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Lucian UX/UI Prompt #426 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#426
     Stats: the figures band. Every digit becomes a strip that rolls like an odometer when the band comes into view,
     and rolls once more under the pointer. Letters (건, 원, %, 년) stay as they are. The figure's own text is kept
     for screen readers; without script the figures are plain text. */
  (function () {
    var root = document.querySelector('.u426');
    if (!root) return;
    var cells = Array.prototype.slice.call(root.querySelectorAll('dd'));
    var DIG = '01234567890123456789'.split('').map(function (d) { return '<b>' + d + '</b>'; }).join('');
    var stats = cells.map(function (dd) {
      var v = dd.textContent.trim(), cols = [], k = 0;
      var sr = document.createElement('span'); sr.className = 'u426-sr'; sr.textContent = v;
      var n = document.createElement('span'); n.className = 'u426-n'; n.setAttribute('aria-hidden', 'true');
      v.split('').forEach(function (ch) {
        if (/\d/.test(ch)) {
          var c = document.createElement('span');
          c.className = 'u426-col';
          c.innerHTML = '<span>' + DIG + '</span>';
          c.firstChild.style.setProperty('--k', k++);
          c.firstChild.setAttribute('data-d', ch);
          n.appendChild(c); cols.push(c.firstChild);
        } else {
          var i = document.createElement('i');
          i.textContent = ch;
          n.appendChild(i);
        }
      });
      dd.textContent = '';
      dd.appendChild(sr); dd.appendChild(n);
      return cols;
    });
    function roll(cols, from) {
      cols.forEach(function (c) {
        var d = +c.getAttribute('data-d');
        c.style.transition = 'none';
        c.style.setProperty('--d', from === null ? d : from);
      });
      void root.offsetWidth;
      cols.forEach(function (c) { c.style.transition = ''; c.style.setProperty('--d', +c.getAttribute('data-d') + 10); });
    }
    var shown = false;
    function reveal() {
      if (shown) return; shown = true;
      if (rm) { stats.forEach(function (cols) { cols.forEach(function (c) { c.style.setProperty('--d', +c.getAttribute('data-d') + 10); }); }); return; }
      stats.forEach(function (cols) { roll(cols, 0); });
    }
    cells.forEach(function (dd, i) {
      var busy = 0;
      dd.parentNode.addEventListener('pointerenter', function () {
        if (!shown || rm || Date.now() - busy < 900) return;
        busy = Date.now(); roll(stats[i], null);
      });
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { reveal(); io.disconnect(); } }, { threshold: 0.5 });
      io.observe(root);
    } else reveal();
  })();

  /* Lucian UX/UI Prompt #424 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#424
     FAQ accordion: one answer open at a time; arrow keys, Home and End move between questions. */
  (function () {
    var root = document.querySelector('.u424');
    if (!root) return;
    var its = Array.prototype.slice.call(root.querySelectorAll('.u424-it'));
    var qs = its.map(function (it) { return it.querySelector('.u424-q'); });
    var uid = 'u424-' + Math.random().toString(36).slice(2, 7);
    its.forEach(function (it, i) {
      var a = it.querySelector('.u424-a');
      qs[i].id = uid + '-q' + i; a.id = uid + '-a' + i;
      qs[i].setAttribute('aria-controls', a.id); a.setAttribute('aria-labelledby', qs[i].id);
      a.inert = true;
    });
    function toggle(i) {
      its.forEach(function (it, k) {
        var v = k === i && !it.classList.contains('open');
        it.classList.toggle('open', v);
        qs[k].setAttribute('aria-expanded', String(v));
        it.querySelector('.u424-a').inert = !v;
      });
    }
    qs.forEach(function (q, i) {
      q.addEventListener('click', function () { toggle(i); });
      q.addEventListener('keydown', function (e) {
        var n = qs.length, to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
        if (to === null) return;
        e.preventDefault(); qs[(to + n) % n].focus();
      });
    });
  })();

  /* Lucian UX/UI Prompt #438 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#438
     Loading to done, on the consult form's submit button. The gallery version fakes a finished send on a timer;
     here the form's own handler drives it: busy() while the request is out, ok() only after a real reply,
     idle() on a failure. */
  (function () {
    var b = document.querySelector('.u438-b');
    if (!b) return;
    var t2 = 0, t3 = 0;
    function set(s) {
      b.dataset.s = s;
      if (s === 'busy') { b.setAttribute('aria-busy', 'true'); b.setAttribute('aria-disabled', 'true'); }
      else b.removeAttribute('aria-busy');
      if (s === 'idle') b.removeAttribute('aria-disabled');
    }
    function grow() {
      b.classList.add('is-grow');
      set('idle');
      t3 = setTimeout(function () { b.classList.remove('is-grow'); }, rm ? 0 : 700);
    }
    b.addEventListener('pointerdown', function (e) { if (e.button === 0 && b.dataset.s === 'idle') b.classList.add('is-down'); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { b.addEventListener(t, function () { b.classList.remove('is-down'); }); });
    b.u438 = {
      busy: function () { clearTimeout(t2); clearTimeout(t3); b.classList.remove('is-down', 'is-grow'); set('busy'); },
      ok: function () { set('ok'); t2 = setTimeout(grow, rm ? 600 : 1000); },
      idle: function () { clearTimeout(t2); grow(); }
    };
  })();

  /* Lucian UX/UI Prompt #450 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#450
     Back to top: shown once the first screen is behind, its ring filled as far as the page is read.
     Press it and the arrow flies up as the ring unwinds and the page goes back to the top. */
  (function () {
    var top = document.querySelector('.u450-top');
    if (!top) return;
    var flying = false, raf = 0;
    function setP(v, ms) { top.style.setProperty('--pd', (ms || 120) + 'ms'); top.style.setProperty('--p', v.toFixed(3)); }
    function sync() {
      raf = 0;
      if (flying) return;
      var max = document.documentElement.scrollHeight - innerHeight;
      setP(max > 0 ? Math.min(1, scrollY / max) : 0);
      top.classList.toggle('is-hide', scrollY < innerHeight * 0.9);
    }
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
    addEventListener('resize', function () { if (!raf) raf = requestAnimationFrame(sync); });
    top.addEventListener('click', function () {
      flying = true;
      top.classList.remove('is-fly'); void top.offsetWidth; top.classList.add('is-fly');
      setP(0, rm ? 1 : 700);
      scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' });
      var home = document.querySelector('a.logo'); if (home) home.focus({ preventScroll: true });   // keyboard focus goes back to the top too
      setTimeout(function () { flying = false; top.classList.remove('is-fly'); sync(); }, rm ? 300 : 900);
    });
    sync();
  })();
})();

/* ---- v2: the elements below were added for the case-led page ---- */

/* Lucian UX/UI Prompt #073 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#073
   The portfolio notice: rolls every 3.8s, pauses on hover and focus, folds away on close, the nav bell brings it back. */
(function () {
  var root = document.querySelector('.u073'); if (!root) return;
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ms = [].slice.call(root.querySelectorAll('.u073-m')), segs = root.querySelector('.u073-segs');
  var bell = document.querySelector('.u073-bell'), x = root.querySelector('.u073-x'), nx = root.querySelector('.u073-nx');
  var DUR = 3800, cur = 0, t0 = 0, held = 0, paused = false, raf = 0;
  if (segs) ms.forEach(function () { segs.appendChild(document.createElement('i')); });
  var bars = segs ? [].slice.call(segs.children) : [];
  function go(n) {
    var a = ms[cur], b = ms[n];
    if (a === b) return;
    a.classList.remove('on'); a.classList.add('up'); a.setAttribute('aria-hidden', 'true');
    b.style.transition = 'none'; b.classList.remove('up'); void b.offsetWidth; b.style.transition = '';
    b.classList.add('on'); b.removeAttribute('aria-hidden');
    setTimeout(function () { a.classList.remove('up'); }, 560);
    cur = n; t0 = performance.now(); held = 0;
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    var f = paused ? held : Math.min(1, (now - t0) / DUR);
    if (paused) t0 = now - held * DUR; else held = f;
    bars.forEach(function (s, i) { s.style.setProperty('--f', i < cur ? 1 : i === cur ? f.toFixed(3) : 0); });
    if (!paused && f >= 1) go((cur + 1) % ms.length);
  }
  function start() { if (!rm && !raf && ms.length > 1) { t0 = performance.now(); raf = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  root.addEventListener('pointerenter', function () { paused = true; });
  root.addEventListener('pointerleave', function () { paused = false; });
  root.addEventListener('focusin', function () { paused = true; });
  root.addEventListener('focusout', function () { paused = false; });
  if (nx) nx.addEventListener('click', function () { go((cur + 1) % ms.length); if (rm) bars.forEach(function (s, i) { s.style.setProperty('--f', i <= cur ? 1 : 0); }); });
  x.addEventListener('click', function () {
    root.classList.add('is-closed'); document.documentElement.classList.add('u073-closed'); stop();
    root.querySelector('.u073-bar').setAttribute('inert', '');
    if (bell) { bell.removeAttribute('tabindex'); setTimeout(function () { bell.focus(); }, 60); }
  });
  if (bell) bell.addEventListener('click', function () {
    root.classList.remove('is-closed'); document.documentElement.classList.remove('u073-closed');
    root.querySelector('.u073-bar').removeAttribute('inert'); bell.setAttribute('tabindex', '-1');
    (nx || x).focus({ preventScroll: true }); start();
  });
  if (rm) bars.forEach(function (s, i) { s.style.setProperty('--f', i === 0 ? 1 : 0); });
  start();
})();

/* Lucian UX/UI Prompt #061 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#061
   The case photo viewer: grows out of the pressed photo, zooms with a double click or the wheel, pans when zoomed,
   swipes to the next photo of the same case, drags down or Esc to close, and keeps focus inside while open. */
(function () {
  var root = document.querySelector('.u061'), data = document.getElementById('case-galleries');
  if (!root || !data) return;
  var G = JSON.parse(data.textContent), rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var view = root.querySelector('.u061-view'), box = root.querySelector('.u061-img'), img = box.querySelector('img');
  var scrim = root.querySelector('.u061-scrim'), xb = root.querySelector('.u061-x');
  var cap = root.querySelector('.u061-cap'), cs = cap.querySelector('small'), cb = cap.querySelector('b'), ce = cap.querySelector('em');
  var list = [], i = 0, opener = null, src = null, z = 1, px = 0, py = 0, busy = false, T = rm ? 0 : 520;
  function set(tx, ty, s, now) { box.classList.toggle('now', !!now); box.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')'; }
  function clipTo(r) { // the stage shows only the thumbnail's rectangle, then opens to the window
    view.style.clipPath = r ? 'inset(' + r.top + 'px ' + (innerWidth - r.right) + 'px ' + (innerHeight - r.bottom) + 'px ' + r.left + 'px round 6px)' : 'inset(0 round 0px)';
  }
  function fitRect() { // where the contained picture sits in the window
    var w = img.naturalWidth || 3, h = img.naturalHeight || 2, k = Math.min(innerWidth / w, innerHeight / h);
    return { w: w * k, h: h * k, x: (innerWidth - w * k) / 2, y: (innerHeight - h * k) / 2 };
  }
  function fromThumb(r) { // translate + uniform scale so the picture covers the thumbnail
    var f = fitRect(), s = Math.max(r.width / f.w, r.height / f.h);
    return { s: s, x: r.left + r.width / 2 - innerWidth / 2 * s, y: r.top + r.height / 2 - innerHeight / 2 * s };
  }
  function caption() { var g = list[i]; cs.textContent = g[1]; cb.textContent = g[2]; ce.textContent = (i + 1) + ' / ' + list.length; img.alt = g[3]; }
  function load(n, cb2) { i = (n + list.length) % list.length; var g = list[i]; img.onload = function () { img.onload = null; cb2 && cb2(); }; img.src = g[0]; caption(); if (img.complete && img.naturalWidth) { img.onload = null; cb2 && cb2(); } }
  function zoomTo(s, cx, cy) {
    if (s <= 1) { z = 1; px = py = 0; } else { var k = s / z; px = cx - (cx - px) * k; py = cy - (cy - py) * k; z = s; clamp(); }
    root.classList.toggle('is-zoom', z > 1); root.querySelector('.u061-zoom').textContent = z + '× 확대'; set(px, py, z);
  }
  function clamp() { var f = fitRect(), mx = Math.max(0, (f.w * z - innerWidth) / 2), my = Math.max(0, (f.h * z - innerHeight) / 2), ox = innerWidth * (z - 1) / 2, oy = innerHeight * (z - 1) / 2; px = Math.max(-ox - mx, Math.min(-ox + mx, px)); py = Math.max(-oy - my, Math.min(-oy + my, py)); }
  function open(btn) {
    if (busy) return; busy = true;
    list = G[btn.dataset.gallery]; opener = btn; src = btn.closest('figure');
    load(+btn.dataset.start || 0, function () {
      var r = src.getBoundingClientRect(), t = fromThumb(r);
      z = 1; px = py = 0; clipTo(r); set(t.x, t.y, t.s, true);
      document.documentElement.classList.add('u061-lock'); view.removeAttribute('aria-hidden'); root.classList.add('is-open');
      void box.offsetWidth;
      view.style.transition = rm ? 'none' : 'clip-path ' + T + 'ms cubic-bezier(.2,.8,.2,1)';
      box.style.transition = rm ? 'none' : 'transform ' + T + 'ms cubic-bezier(.2,.8,.2,1)';
      box.classList.remove('now'); clipTo(null); set(0, 0, 1);
      setTimeout(function () { box.style.transition = ''; view.style.transition = ''; root.classList.add('is-ready'); xb.focus(); busy = false; }, T);
    });
  }
  function close() {
    if (busy || !root.classList.contains('is-open')) return; busy = true;
    var target = (list === G[opener.dataset.gallery] && document.querySelector('[data-gallery="' + opener.dataset.gallery + '"][data-start="' + i + '"]')) || opener;
    var r = target.closest('figure').getBoundingClientRect(), t = fromThumb(r);
    root.classList.remove('is-ready', 'is-zoom');
    view.style.transition = rm ? 'none' : 'clip-path ' + T + 'ms cubic-bezier(.2,.8,.2,1)';
    box.style.transition = rm ? 'none' : 'transform ' + T + 'ms cubic-bezier(.2,.8,.2,1)';
    clipTo(r); set(t.x, t.y, t.s); scrim.style.removeProperty('--so'); root.classList.remove('is-open');
    setTimeout(function () {
      view.setAttribute('aria-hidden', 'true'); view.style.clipPath = ''; view.style.transition = ''; box.style.transition = '';
      document.documentElement.classList.remove('u061-lock'); opener.focus({ preventScroll: true }); busy = false;
    }, T);
  }
  function step(d) { if (busy) return; zoomTo(1); box.style.opacity = '0'; setTimeout(function () { load(i + d, function () { set(0, 0, 1, true); box.style.opacity = ''; }); }, rm ? 0 : 160); }
  box.style.transition = '';
  document.addEventListener('click', function (e) { var b = e.target.closest('.case__zoom'); if (b) { e.preventDefault(); open(b); } });
  xb.addEventListener('click', close); scrim.addEventListener('click', close);
  view.addEventListener('dblclick', function (e) { if (e.target.closest('button')) return; zoomTo(z >= 3 ? 1 : z + 1, e.clientX, e.clientY); });
  view.addEventListener('wheel', function (e) { if (!root.classList.contains('is-ready')) return; e.preventDefault(); zoomTo(e.deltaY < 0 ? Math.min(3, z + 1) : Math.max(1, z - 1), e.clientX, e.clientY); }, { passive: false });
  var drag = null;
  view.addEventListener('pointerdown', function (e) { if (e.target.closest('button') || busy) return; drag = { x: e.clientX, y: e.clientY, px: px, py: py, dx: 0, dy: 0 }; view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', function (e) {
    if (!drag) return; drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
    if (z > 1) { px = drag.px + drag.dx; py = drag.py + drag.dy; clamp(); set(px, py, z, true); return; }
    if (Math.abs(drag.dy) > Math.abs(drag.dx) && drag.dy > 0) { var k = Math.min(1, drag.dy / 400); set(0, drag.dy, 1 - k * 0.25, true); scrim.style.setProperty('--so', (1 - k).toFixed(2)); }
    else set(drag.dx, 0, 1, true);
  });
  function end() {
    if (!drag) return; var d = drag; drag = null; if (z > 1) return;
    if (d.dy > 120 && d.dy > Math.abs(d.dx)) { close(); return; }
    scrim.style.removeProperty('--so');
    if (Math.abs(d.dx) > 70 && list.length > 1) { step(d.dx < 0 ? 1 : -1); return; }
    set(0, 0, 1);
  }
  view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
  document.addEventListener('keydown', function (e) {
    if (!root.classList.contains('is-open')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Tab') { e.preventDefault(); xb.focus(); }
  });
})();


/* Nav scrollspy: the link of the section on screen keeps its underline and aria-current. */
(function () {
  var links = [].slice.call(document.querySelectorAll('.nav__links a[href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  var map = new Map(links.map(function (a) { return [document.querySelector(a.getAttribute('href')), a]; }));
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { var a = map.get(e.target); if (!a) return; if (e.isIntersecting) { links.forEach(function (l) { l.removeAttribute('aria-current'); }); a.setAttribute('aria-current', 'true'); } else if (a.getAttribute('aria-current')) a.removeAttribute('aria-current'); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  map.forEach(function (a, s) { if (s) io.observe(s); });
})();


