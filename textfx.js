/* Text effects (textfx.css). Each one starts when its element comes into view, runs once, and does nothing under
   reduced motion, where the CSS already shows the finished text. Screen readers always get the whole text. */
(function () {
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };

  // one observer for everything: el.txIn() runs the first time el is 30% on screen
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.txIn(); } });
  }, { threshold: 0.3 }) : null;
  function when(el, fn) { el.txIn = fn; if (rm || !io) fn(true); else io.observe(el); }
  /* 8 Marker, 9 Underline draw */
  $$('.tx-mark').forEach(function (m) { when(m, function () { m.classList.add('is-in'); }); });
  $$('.tx-ul').forEach(function (u) {
    u.insertAdjacentHTML('beforeend', '<svg class="tx-ul__s" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 7c18-4 40-5 60-3s26 2 36-2"/></svg>');
    when(u, function () { u.classList.add('is-in'); });
  });

  /* 1 Memo rows: the 정산 메모 lines come in one after another, 100ms apart; the figures never change on screen */
  $$('.tx-rows').forEach(function (box) {
    $$(':scope > div', box).forEach(function (row, k) { row.style.setProperty('--n', k); });
    when(box, function () { box.classList.add('is-in'); });
  });

})();
