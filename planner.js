/* 공사 전후 도면 비교와 비용 계산기 */
(function () {
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 도면 비교 ── */
  var stage = document.querySelector('.plan__stage');
  if (stage) {
    var plan = stage.closest('.plan'), handle = stage.querySelector('.plan__handle');
    var views = [].slice.call(plan.querySelectorAll('.plan__views button'));
    var pos = 50, raf = 0, touched = false;
    var set = function (p) {
      pos = Math.max(0, Math.min(100, p));
      stage.style.setProperty('--pos', pos + '%');
      stage.classList.toggle('is-edge', pos < 1 || pos > 99);
      handle.setAttribute('aria-valuenow', Math.round(pos));
      handle.setAttribute('aria-valuetext', pos > 99 ? '공사 전만 보임' : pos < 1 ? '공사 후만 보임' : '왼쪽 ' + Math.round(pos) + '%가 공사 전');
      views.forEach(function (b) { b.setAttribute('aria-pressed', String(Math.round(pos) === +b.dataset.pos)); });
    };
    var glide = function (to) {
      cancelAnimationFrame(raf);
      if (reduced) { set(to); return; }
      var from = pos, t0 = performance.now();
      (function step(n) { var t = Math.min(1, Math.max(0, (n - t0) / 420)); set(from + (to - from) * (1 - Math.pow(1 - t, 3))); if (t < 1) raf = requestAnimationFrame(step); })(t0);
    };
    views.forEach(function (b) { b.addEventListener('click', function () { touched = true; glide(+b.dataset.pos); }); });
    var drag = false;
    handle.addEventListener('pointerdown', function (e) { drag = touched = true; cancelAnimationFrame(raf); handle.setPointerCapture(e.pointerId); });
    handle.addEventListener('pointermove', function (e) { if (!drag) return; var r = stage.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); });
    ['pointerup', 'pointercancel'].forEach(function (t) { handle.addEventListener(t, function () { drag = false; }); });
    handle.addEventListener('keydown', function (e) {
      var to = { ArrowLeft: pos - 5, ArrowDown: pos - 5, ArrowRight: pos + 5, ArrowUp: pos + 5, Home: 0, End: 100 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); touched = true; cancelAnimationFrame(raf); set(to);
    });
    set(50);
    /* 처음 보일 때 한 번만 움직여 끌 수 있다는 것을 알려 줌 */
    if (!reduced && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect(); if (touched) return;
        glide(64); setTimeout(function () { if (!touched) glide(50); }, 620);
      }, { threshold: .6 });
      io.observe(stage);
    }

    /* 방을 누르면 도면과 설명이 함께 표시됨 */
    var hits = [].slice.call(stage.querySelectorAll('.hit')), rows = [].slice.call(plan.querySelectorAll('.plan__rooms button'));
    var picked = null;
    var paint = function (id) {
      hits.forEach(function (h) { h.classList.toggle('is-on', h.dataset.room === id); });
      rows.forEach(function (b) { b.classList.toggle('is-on', b.dataset.room === id); });
    };
    hits.concat(rows).forEach(function (el) {
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') paint(el.dataset.room); });
      el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') paint(picked); });
      el.addEventListener('click', function () {
        picked = picked === el.dataset.room ? null : el.dataset.room; paint(picked);
        rows.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.room === picked)); });
      });
    });
  }

  /* ── 비용 계산기 ── 금액은 만 원. 위 가격표와 같은 값이어야 합니다 */
  var est = document.getElementById('estimate'), form = document.querySelector('form[data-endpoint]');
  if (!est || !form) return;
  var RATE = {
    apartment: { name: '아파트 전체', per: 180, weeks: function (p) { return '약 ' + clamp(Math.round(2.5 + p / 10), 5, 7) + '주'; } },
    partial: { name: '부분 공사', flat: 400, weeks: function () { return '1~2주'; } },
    commercial: { name: '상업공간', per: 150, weeks: function (p) { return '약 ' + clamp(Math.round(2 + p / 13), 3, 6) + '주'; } }
  };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR') + '만 원'; };
  var size = est.querySelector('#est-size'), sizeOut = est.querySelector('output'), sum = est.querySelector('.est__sum b'), rowsEl = est.querySelector('.est__rows'), live = est.querySelector('[role="status"]');
  var shown = 0, tick = 0, sayT = 0, now = null;
  var count = function (to) {
    cancelAnimationFrame(tick);
    if (reduced) { shown = to; sum.textContent = to.toLocaleString('ko-KR'); return; }
    var from = shown, t0 = performance.now();
    (function step(n) { var t = Math.min(1, Math.max(0, (n - t0) / 320)); shown = from + (to - from) * (1 - Math.pow(1 - t, 3)); sum.textContent = Math.round(shown).toLocaleString('ko-KR'); if (t < 1) tick = requestAnimationFrame(step); })(t0);
  };
  var row = function (k, v) { var d = document.createElement('div'), t = document.createElement('dt'), b = document.createElement('dd'); t.textContent = k; b.textContent = v; d.append(t, b); return d; };
  var calc = function (e) {
    var kind = est.querySelector('input[name="est-kind"]:checked').value, r = RATE[kind], p = +size.value;
    var opts = [].slice.call(est.querySelectorAll('.est__opts input:checked'));
    var base = r.per ? r.per * p : r.flat;
    var total = opts.reduce(function (a, o) { return a + +o.value; }, base);
    size.disabled = !r.per;
    sizeOut.textContent = r.per ? p + '평' : '평수와 관계없음';
    size.setAttribute('aria-valuetext', p + '평');
    rowsEl.replaceChildren.apply(rowsEl, [row(r.per ? r.name + ' ' + p + '평 × ' + r.per + '만 원' : r.name + ' 시작 가격', won(base))]
      .concat(opts.map(function (o) { return row(o.dataset.name, won(+o.value)); }), [row('공사 기간', r.weeks(p))]));
    count(total);
    now = { kind: kind, place: r.per ? p + '평' : '', text: [r.name + (r.per ? ' ' + p + '평' : '')].concat(opts.map(function (o) { return o.dataset.name; })).join(', ') + ', ' + won(total) + '부터' };
    if (e) { clearTimeout(sayT); sayT = setTimeout(function () { live.textContent = '예상 시작 금액 ' + won(total); }, 500); }
  };
  est.addEventListener('input', calc); calc();

  var box = form.querySelector('.form__estimate'), field = form.querySelector('input[name="estimate"]'), place = form.querySelector('#place'), filled = '';
  var clear = function () { box.hidden = true; field.value = ''; };
  est.querySelector('.btn').addEventListener('click', function () {
    var r = form.querySelector('input[name="kind"][value="' + now.kind + '"]'); if (r) r.checked = true;
    if (!place.value || place.value === filled) place.value = filled = now.place;   // 직접 적은 내용은 덮어쓰지 않음
    field.value = now.text; box.querySelector('i').textContent = now.text; box.hidden = false;
  });
  box.querySelector('button').addEventListener('click', function () { clear(); if (place.value === filled) place.value = ''; place.focus(); });
  form.addEventListener('reset', clear);
})();
