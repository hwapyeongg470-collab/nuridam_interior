/**
 * 누리담 인테리어 — 상담 접수와 최근 시공 목록을 맡는 구글 Apps Script
 *
 * 하는 일
 *   POST  상담 폼 → '상담신청' 시트에 한 줄 추가 → 담당자 메일 알림 → {"ok":true}
 *   GET   ?list=cases → '사례' 시트에서 '공개'가 O인 줄을 최신순 JSON으로 돌려줌
 *
 * 설치 (10분, README의 "상담 접수와 사례 시트 연결" 참고)
 *   1. 구글 시트를 새로 만들고 [확장 프로그램] → [Apps Script]를 엽니다.
 *   2. 이 파일 내용을 통째로 붙여 넣고 아래 설정 두 줄을 고칩니다.
 *   3. 편집기에서 setup 함수를 한 번 실행합니다(시트 두 개와 머리글이 만들어집니다).
 *   4. [배포] → [새 배포] → 유형 '웹 앱', 실행 계정 '나', 액세스 '모든 사용자' → 배포
 *   5. 나온 웹 앱 주소(https://script.google.com/macros/s/…/exec)를
 *      index.html의 data-endpoint 와 data-cases-src 두 곳에 넣습니다.
 */

// ── 설정 ─────────────────────────────────────────────
const NOTIFY_EMAIL = 'hello@nuridam.example';   // 새 신청을 받을 메일 (여러 명이면 쉼표로)
const SITE_NAME = '누리담 인테리어';
// ────────────────────────────────────────────────────

const LEADS = '상담신청';
const CASES = '사례';
const LEAD_HEAD = ['접수 시각', '공사 종류', '통화하기 좋은 때', '이름', '연락처', '지역과 평수', '계산 조건', '들어온 페이지', '처리 상태', '메모'];
const CASE_HEAD = ['공개', '완료 월', '지역', '평수', '공사 종류', '한 줄 소개', '금액(만 원)', '기간', '사진 주소', '사진 설명'];
const KIND = { apartment: '아파트 전체', partial: '부분 공사', commercial: '상업공간', design: '3D 설계' };
const WHEN = { any: '언제든', am: '오전', pm: '오후' };

function setup() {
  const ss = SpreadsheetApp.getActive();
  [[LEADS, LEAD_HEAD], [CASES, CASE_HEAD]].forEach(([name, head]) => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) { sh.appendRow(head); sh.setFrozenRows(1); sh.getRange(1, 1, 1, head.length).setFontWeight('bold'); }
  });
  const cs = ss.getSheetByName(CASES);
  if (cs.getLastRow() === 1) {
    cs.appendRow(['O', '2026-11', '서울 마포구', '25평', '아파트 전체', '오래된 복도식 아파트를 수납 위주로 다시 짰습니다', 4500, '5주', '', '거실과 주방']);
  }
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.company) return json({ ok: true });                  // 자동 등록 방지용 숨은 칸에 값이 있으면 조용히 무시
  const name = String(p.name || '').trim().slice(0, 40);
  const tel = String(p.tel || '').replace(/[^\d-]/g, '').slice(0, 13);
  const place = String(p.place || '').trim().slice(0, 40);
  const estimate = String(p.estimate || '').trim().slice(0, 200);
  if (!name || !/^0\d{8,10}$/.test(tel.replace(/-/g, '')) || p.agree !== 'yes') return json({ ok: false, error: 'invalid' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(LEADS);
    sh.appendRow([new Date(), KIND[p.kind] || p.kind || '', WHEN[p.when] || p.when || '', "'" + name, "'" + tel, "'" + place, "'" + estimate, String(p.page || '').slice(0, 200), '새 신청', '']);
  } finally { lock.releaseLock(); }

  try {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: `[${SITE_NAME}] 새 상담 신청 — ${name}`,
      body: `공사 종류: ${KIND[p.kind] || p.kind}\n통화하기 좋은 때: ${WHEN[p.when] || p.when}\n이름: ${name}\n연락처: ${tel}\n지역과 평수: ${place || '적지 않음'}\n계산 조건: ${estimate || '없음'}\n\n시트: ${SpreadsheetApp.getActive().getUrl()}`,
    });
  } catch (err) { console.error(err); }                       // 메일이 실패해도 접수는 시트에 남습니다
  return json({ ok: true });
}

function doGet(e) {
  if (!e || !e.parameter || e.parameter.list !== 'cases') return json({ ok: false });
  const rows = SpreadsheetApp.getActive().getSheetByName(CASES).getDataRange().getValues().slice(1);
  const cases = rows
    .filter((r) => String(r[0]).trim().toUpperCase() === 'O')
    .map((r) => ({
      month: fmtMonth(r[1]), area: String(r[2]), size: String(r[3]), kind: String(r[4]), line: String(r[5]),
      price: Number(r[6]) || null, weeks: String(r[7]), photo: photoUrl(String(r[8])), alt: String(r[9]),
    }))
    .sort((a, b) => (a.month < b.month ? 1 : -1))
    .slice(0, 6);
  return json({ ok: true, cases });
}

// 구글 드라이브 공유 링크(…/file/d/ID/view)는 바로 보이는 썸네일 주소로 바꿉니다
function photoUrl(v) {
  const m = v.match(/\/d\/([\w-]{20,})/) || v.match(/[?&]id=([\w-]{20,})/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1000` : v;
}
function fmtMonth(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM') : String(v); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
