/* 최근 시공 현장: the client's own list, read from the Google Sheet behind apps-script/Code.gs
   (data-cases-src = the web app address + ?list=cases), or from content/recent-cases.json until the sheet is connected.
   The block stays hidden when there is nothing to show or the list cannot be read, so the page never shows an empty shelf. */
(() => {
  const box = document.querySelector('.recent'); if (!box) return;
  const list = box.querySelector('.recent__list');
  const src = box.dataset.casesSrc || box.dataset.fallback;
  const safeUrl = (u) => (/^(https:\/\/|assets\/)/.test(u) ? u : '');
  const won = (n) => (n >= 10000 ? (n / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '억 원' : n.toLocaleString('ko-KR') + '만 원');
  const month = (m) => { const [y, mo] = String(m || '').split('-'); return y && mo ? y + '년 ' + Number(mo) + '월' : String(m || ''); };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const render = (cases) => {
    cases.slice(0, 6).forEach((c) => {
      const li = el('li', 'recent__item');
      const photo = safeUrl(String(c.photo || ''));
      if (photo) {
        const fig = el('figure', 'recent__photo'); const img = new Image();
        img.src = photo; img.alt = c.alt || ''; img.width = 500; img.height = 333; img.loading = 'lazy'; img.decoding = 'async';
        img.addEventListener('error', () => fig.remove(), { once: true });
        fig.append(img); li.append(fig);
      }
      li.append(el('p', 'recent__meta', [month(c.month), c.area, c.size].filter(Boolean).join(' · ')));
      li.append(el('h4', 'recent__kind', c.kind || '시공'));
      if (c.line) li.append(el('p', 'recent__line', c.line));
      const dl = el('dl', 'recent__facts');
      if (c.price) { const d = el('div'); d.append(el('dt', '', '최종 금액'), el('dd', 'num', won(Number(c.price)))); dl.append(d); }
      if (c.weeks) { const d = el('div'); d.append(el('dt', '', '기간'), el('dd', 'num', c.weeks)); dl.append(d); }
      if (dl.children.length) li.append(dl);
      list.append(li);
    });
    if (list.children.length) box.hidden = false;
  };
  fetch(src, { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d) => render(Array.isArray(d.cases) ? d.cases : []))
    .catch(() => { /* stays hidden */ });
})();
