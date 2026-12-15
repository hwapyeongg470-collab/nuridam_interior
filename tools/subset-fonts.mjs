// 제목용 한글 글꼴을 "이 사이트에 실제로 쓰인 글자만" 받도록 줄이는 도구
//
//   node tools/subset-fonts.mjs            (사이트 폴더에서 실행, 크롬이 설치되어 있어야 합니다)
//
// 왜: Noto Serif KR(제목)과 Noto Sans KR 500(FAQ 질문 등)은 쓰는 글자가 적은데, 그대로 받으면
//     수백 KB를 내려받습니다. 구글 글꼴의 text= 기능으로 쓰인 글자만 담은 파일 하나를 받게 합니다.
// 언제 다시 돌리나: 제목, 정산 메모, 팀 이름, FAQ 질문 같은 문구를 고친 뒤. 안 돌리면 새 글자만
//     다른 글꼴로 보일 수 있습니다(내용은 그대로 읽힙니다).
// 무엇을 하나: 각 페이지를 크롬으로 열어, 화면의 모든 글자가 어떤 글꼴·굵기로 그려지는지 보고
//     Noto Serif KR 600과 Noto Sans KR 500에 쓰이는 글자를 모은 뒤, 각 HTML의
//     <link ... data-subset="serif"> 와 <link ... data-subset="sans500"> 주소를 새로 씁니다.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';

const ROOT = process.cwd();
const PAGES = ['index.html', 'privacy.html', '404.html'];
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find((p) => p && fs.existsSync(p));
if (!CHROME) { console.error('크롬을 찾지 못했습니다. CHROME 환경 변수로 경로를 알려 주세요.'); process.exit(1); }

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/nuridam_interior(?=\/)/, '').replace(/^\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'subset-'));
const dbg = 9500 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });

// runs in the page: every rendered character, grouped by the font family and weight it is drawn with
const COLLECT = `(() => {
  const out = { serif: '', sans500: '' };
  const add = (cs, text) => {
    const fam = cs.fontFamily.toLowerCase(), w = Number(cs.fontWeight);
    if (fam.startsWith('"gambetta"') || fam.startsWith('gambetta') || fam.includes('noto serif kr')) out.serif += text;
    else if (w >= 450 && w < 650) out.sans500 += text;
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) if (n.parentElement && n.textContent.trim()) add(getComputedStyle(n.parentElement), n.textContent);
  for (const el of document.querySelectorAll('*')) for (const pe of ['::before', '::after']) {
    const cs = getComputedStyle(el, pe); const c = cs.content;
    if (c && c !== 'none' && c !== 'normal' && c.startsWith('"')) add(cs, c.slice(1, -1));
  }
  // the photo viewer captions (#061) are written from the gallery list in display type
  const g = document.getElementById('case-galleries');
  if (g) try { Object.values(JSON.parse(g.textContent)).flat().forEach((r) => { out.serif += r[1] + r[2]; }); } catch {}
  out.serif += '최근 끝난 현장'; // the recent-cases title, shown only once the list loads
  return out;
})()`;

let ws, id = 0; const waits = new Map();
const send = (method, params = {}) => new Promise((r) => { const i = ++id; waits.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
try {
  let tabs;
  for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${dbg}/json`)).json(); if (tabs.length) break; } catch {} await sleep(200); }
  ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); } });
  await send('Page.enable'); await send('Runtime.enable');
  const sets = { serif: new Set(), sans500: new Set() };
  for (const w of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
    for (const p of PAGES) {
      if (!fs.existsSync(path.join(ROOT, p))) continue;
      await send('Page.navigate', { url: `http://127.0.0.1:${port}/${p}` }); await sleep(2500);
      const v = (await send('Runtime.evaluate', { expression: COLLECT, returnByValue: true })).result.result.value;
      for (const k of Object.keys(sets)) for (const ch of v[k]) if (/\S/.test(ch)) sets[k].add(ch);
    }
  }
  const text = (s) => encodeURIComponent([...s].sort().join(''));
  const urls = {
    serif: `https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@600&display=swap&text=${text(sets.serif)}`,
    sans500: `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@500&display=swap&text=${text(sets.sans500)}`,
  };
  for (const p of PAGES) {
    const f = path.join(ROOT, p); if (!fs.existsSync(f)) continue;
    let h = fs.readFileSync(f, 'utf8'); const before = h;
    for (const [k, u] of Object.entries(urls)) {
      const safe = u.replace(/&/g, '&amp;');
      h = h.replace(new RegExp(`(<link[^>]*data-subset="${k}"[^>]*href=")[^"]*(")`, 'g'), `$1${safe}$2`)
           .replace(new RegExp(`(<noscript data-subset="${k}"><link rel="stylesheet" href=")[^"]*(")`, 'g'), `$1${safe}$2`);
    }
    if (h !== before) { fs.writeFileSync(f, h); console.log('고침', p); }
  }
  console.log(`명조 제목 글자 ${sets.serif.size}자, 고딕 500 글자 ${sets.sans500.size}자`);
} finally { try { ws?.close(); } catch {} chrome.kill(); server.close(); }
