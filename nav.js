/* Mobile menu: below 64rem the header's section links open as a full-screen panel from the menu button.
   The panel starts under the header wherever the header sits; Escape, a link or the button closes it, and focus
   goes back to the button. Above 64rem the button is hidden and the links sit in the header as before. */
(function () {
  var nav = document.querySelector('.nav'), btn = nav && nav.querySelector('.nav__menu'), menu = document.getElementById('site-menu');
  if (!btn || !menu) return;
  var wide = window.matchMedia('(min-width: 64.0625rem)');
  function set(open, back) {
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    if (open) {
      nav.style.setProperty('--menu-top', Math.round(nav.getBoundingClientRect().bottom) + 'px');
      var first = menu.querySelector('a'); if (first) first.focus();
    } else if (back) btn.focus();
  }
  btn.addEventListener('click', function () { set(!nav.classList.contains('is-open'), true); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false, false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) set(false, true); });
  // keyboard focus leaving the header closes the panel
  nav.addEventListener('focusout', function (e) { if (nav.classList.contains('is-open') && e.relatedTarget && !nav.contains(e.relatedTarget)) set(false, false); });
  (wide.addEventListener ? wide.addEventListener.bind(wide, 'change') : wide.addListener.bind(wide))(function () { if (wide.matches) set(false, false); });
})();

/* On a phone the inspection sheet shows its first three steps, with a button for the other four.
   Without script, or on a wider screen, all seven rows are always shown. */
(function () {
  var box = document.querySelector('.inspect'); if (!box) return;
  var rows = box.querySelectorAll('tbody tr'); if (rows.length < 5) return;
  var tbody = box.querySelector('tbody'); tbody.id = tbody.id || 'inspect-rows';
  var rest = rows.length - 3;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'inspect__more';
  btn.setAttribute('aria-controls', tbody.id);
  function set(open) {
    box.classList.toggle('is-folded', !open);
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? '점검표 접기' : '나머지 ' + rest + '개 공정 보기';
  }
  btn.addEventListener('click', function () {
    var open = box.classList.contains('is-folded');
    set(open);
    // opening moves focus to the first row that appeared, so a keyboard user carries on reading from there
    if (open) { rows[3].setAttribute('tabindex', '-1'); rows[3].focus({ preventScroll: true }); }
  });
  box.querySelector('table').after(btn);
  set(false);
})();
