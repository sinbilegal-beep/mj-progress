/* 75-daily.js
 * 📝 일일테스트 독립 선택 칸 (v119) + 🧾 클큐 오답번호 입력 칸 (v121)
 *
 * 「오늘의 수업 입력」 학생 줄 「📝 일일테스트 · 학부모 문자 포함」 칸 시험명 입력칸 위 `📝 시험지·오답` 버튼 → #dailyModal
 *   (v124 부터 이 위치 — 그 전에는 「오늘 진도 입력」 칸 위 `📝 일일테스트` 버튼이었습니다).
 *   · 과목 칩(교재목차 13과목) → 단원 목록(0101~ · 오늘 진도·개념노트와 무관하게 지난 단원 자유 선택)
 *     → 회차 (1)(B) · (2)(B) [· (3)(B) — 유형 20개+ 단원: 공통수학2 0203 · 중3-1 0201].
 *   · 고른 시험지 이름은 `과목 코드.단원(회차)(B)` — 예: `공통수학2 0101.두 점 사이의 거리(1)(B)`.
 *     (현님이 드라이브에 올린 한컴 .hwpx 파일 이름에서 확장자만 뗀 것과 같습니다.)
 *   · PDF 는 아직 드라이브에 없어 모든 단원이 `📄 PDF 대기` — 한컴 PDF 업로드 후 연결됩니다.
 *     현님이 만든 PDF 를 드라이브에 올린 뒤 아래 DAILY_TEST_PDF_MAP 에 Drive 파일 ID 만 채우면
 *     그 시험지가 곧바로 `📄 PDF 열기` · `🖨️ 인쇄` 버튼으로 바뀝니다(코드 수정 없이 데이터만).
 *   · `📝 시험명 칸에 넣기` — 고른 시험지 이름을 그 학생 오늘 줄 「일일테스트」 시험명 칸에 1탭으로 넣습니다.
 *     (칸의 값만 채우고 초안 표시까지 — 시트 저장은 그 줄의 저장 버튼 그대로 · 서버 쓰기 0)
 *   · `🖨️ 출력 체크` — 이 기기에만 저장하는 학생별 출력 체크(최근 1건) — 다음에 열면 `최근 선택` 칩으로 보입니다.
 *   · 화면 전용(v119) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v121 — 🧾 클큐 오답번호 (틀린 번호 · 1~12번 빠른 토글 · 교사 메모 태그)
 *   · #dailyModal 안 `클큐 오답번호` 섹션 — 선택한 시험지 이름 자동 표시 · 틀린 번호 입력칸
 *     (placeholder `예: 3, 7, 11 (다 맞으면 비워둠)`) · 1~12번 미니 칩 토글(누르면 입력칸에 넣기/빼기 · 13번 이상은 직접 입력).
 *   · `📝 오답번호 기록하기` → 오늘 줄의 🔒 교사 메모(누적기록 F열 · 학부모에게 보내지 않는 메모)에 표준 태그로 기록:
 *       [클큐오답: 공통수학1 0202.이차방정식의풀이(1)(B) | 3, 7, 11]   (다 맞으면 | 만점)
 *     이미 같은 시험지의 태그가 있으면 새로 덧붙이지 않고 그 태그만 덮어쓰기(교체). 저장은 그 줄의 저장 버튼 그대로.
 *   · 미리보기 — 학생 카드 📝 시험지·오답 버튼 옆 `.qbprev`(`오답: 3, 7, 11` / `만점` · td.test .dtbar) · 모달의 `오늘 기록됨 · 오답: …`.
 *   · 학부모 문자 미노출 — 교사 메모는 문자에 쓰지 않고, 진도·과제·일일테스트 칸에 태그가 섞여도 clqStrip 으로 지웁니다(60-lookup.js).
 *   · 화면 전용(v121) — 서버(gs/) 변경 0 · 시트 변경 0.
 */

/* ═══════════════════════════════════════════════════════════════════════════
 * DAILY_TEST_PDF_MAP — 일일테스트 PDF Drive File ID 맵
 *   · 키  = 시험지 이름 — PDF 파일 이름에서 `.pdf` 만 뗀 것
 *           예) `공통수학2 0101.두 점 사이의 거리(1)(B)`
 *   · 값  = Google Drive 파일 ID — Drive 주소 `…/file/d/<이 부분>/view` 의 그 부분
 *   · 한 줄만 채우면 그 회차 버튼이 `📄 PDF 대기` → `📄 PDF 열기 · 🖨️ 인쇄` 로 바로 바뀝니다.
 *   · 지금은 비어 있습니다(드라이브에는 아직 한컴 .hwpx 원본만 있음 — 한컴에서 PDF 로 저장해 올린 뒤 채웁니다).
 *   · 예)
 *       '공통수학2 0101.두 점 사이의 거리(1)(B)': '1AbCdEfGhIjKlMnOpQrStUvWxYz012345',
 * ═══════════════════════════════════════════════════════════════════════════ */
var DAILY_TEST_PDF_MAP = {
};

/* 회차가 기본 2개보다 많은 단원 — 유형 20개+ 단원(공통수학2 0203 집합의 연산 · 중3-1 0201 다항식의 곱셈 이 (3)(B) 3종 · v120).
 * 나중에 다른 단원도 (3)(B) PDF 가 생기면 DAILY_TEST_PDF_MAP 에 ID 를 넣거나
 * 여기에 `'과목 코드': 3` 한 줄을 더하면 회차 버튼이 늘어납니다. */
var DAILY_TEST_EXTRA_ROUNDS = { '공통수학2 0203': 3, '중3-1 0201': 3 };
var DAILY_TEST_ROUND_MAX = 5;

var DAILY_KEY_LAST = 'mj_daily_last_v1';   // 기기에 마지막으로 고른 과목·단원·회차
var DAILY_KEY_SEL = 'mj_daily_sel_v1';     // 선생님|학생 → 최근 선택 · 출력 체크 (이 기기에만)

/* 모달 상태 — open · 이름 · 줄 종류(특강 등) · 과목 · 단원 코드 · 회차(1~) · 오답번호 입력(wrong · wrongTn) */
var DAILY = { open: false, name: '', kind: '', subj: '', code: '', round: 1, wrong: '', wrongTn: '' };

/* ───────────── 시험지 이름 · PDF 맵 도우미 (검사하기 쉬운 순수 함수) ───────────── */

/** 시험지 이름 — `과목 코드.단원(회차)(B)` (예: `공통수학2 0101.두 점 사이의 거리(1)(B)`) */
function dailyTestName(subj, code, mid, round){
  var s = String(subj == null ? '' : subj).trim();
  var c = String(code == null ? '' : code).trim();
  var m = String(mid == null ? '' : mid).trim();
  var r = Math.max(1, parseInt(round, 10) || 1);
  if (!s || !c || !m) return '';
  return s + ' ' + c + '.' + m + '(' + r + ')(B)';
}

/** DAILY_TEST_PDF_MAP 에서 시험지 이름의 Drive File ID — 없으면 '' */
function dailyPdfId(testName){
  var map = (typeof DAILY_TEST_PDF_MAP !== 'undefined' && DAILY_TEST_PDF_MAP) ? DAILY_TEST_PDF_MAP : null;
  if (!map) return '';
  var k = String(testName == null ? '' : testName).trim();
  if (!k) return '';
  if (!Object.prototype.hasOwnProperty.call(map, k)) return '';
  var v = map[k];
  if (v && typeof v === 'object') v = v.id || '';       // { id: '…' } 모양도 받습니다
  return String(v == null ? '' : v).trim();
}

/** Drive PDF 주소 — mode 'view'(새 탭 보기) · 'preview'(Drive 미리보기 · 도구 모음의 인쇄) */
function dailyPdfUrl(testName, mode){
  var id = dailyPdfId(testName);
  if (!id) return '';
  return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/' + (mode === 'preview' ? 'preview' : 'view');
}

/** 과목의 단원 목록 — [{code:'0101', mid:'두 점 사이의 거리', no, major}] (교재목차 그대로 · noteUnitCodes) */
function dailyUnitList(subj){
  if (typeof noteUnits !== 'function' || typeof noteUnitCodes !== 'function') return [];
  var units = noteUnits(subj), codes = noteUnitCodes(subj), out = [], i;
  for (i = 0; i < units.length; i++){
    out.push({ code: String(codes[i] || ''), mid: String(units[i].mid == null ? '' : units[i].mid),
      no: units[i].no, major: units[i].major });
  }
  return out;
}

/** 과목·단원 코드의 중단원 이름 — 없으면 '' */
function dailyUnitMid(subj, code){
  var units = dailyUnitList(subj);
  for (var i = 0; i < units.length; i++) if (units[i].code === String(code)) return units[i].mid;
  return '';
}

/** 그 단원의 회차 수 — 기본 2 · DAILY_TEST_EXTRA_ROUNDS(공통수학2 0203 · 중3-1 0201 → 3) · PDF 맵에 더 높은 회차가 있으면 그 회차까지 */
function dailyRoundsFor(subj, code, mid){
  var n = 2;
  if (!subj || !code || !mid) return n;
  var key = String(subj) + ' ' + String(code);
  var ex = (typeof DAILY_TEST_EXTRA_ROUNDS !== 'undefined' && DAILY_TEST_EXTRA_ROUNDS) ? DAILY_TEST_EXTRA_ROUNDS[key] : 0;
  if (ex) n = Math.max(n, parseInt(ex, 10) || 0);
  for (var r = n + 1; r <= DAILY_TEST_ROUND_MAX; r++){
    if (dailyPdfId(dailyTestName(subj, code, mid, r))) n = r;
  }
  return n;
}

/* ───────────── 기기 저장 (localStorage — 이 기기에만) ───────────── */

function dailyLastLoad(){
  var o = null;
  try { o = JSON.parse(localStorage.getItem(DAILY_KEY_LAST) || 'null'); } catch(e){ o = null; }
  if (!o || typeof o !== 'object') o = {};
  if (!o.units || typeof o.units !== 'object') o.units = {};
  return o;
}
function dailyLastSave(o){
  try { localStorage.setItem(DAILY_KEY_LAST, JSON.stringify(o || {})); } catch(e){}
}
function dailySelLoad(){
  var o = null;
  try { o = JSON.parse(localStorage.getItem(DAILY_KEY_SEL) || 'null'); } catch(e){ o = null; }
  if (!o || typeof o !== 'object') o = {};
  return o;
}
function dailySelSave(o){
  try { localStorage.setItem(DAILY_KEY_SEL, JSON.stringify(o || {})); } catch(e){}
}
function dailySelKey(name){ return String(S.t || '') + '|' + String(name == null ? '' : name); }
/** 그 학생의 최근 선택 · 출력 체크 기록 — 없으면 null */
function dailyRecOf(name){
  var k = dailySelKey(name), o = dailySelLoad(), r = o[k];
  if (!r || typeof r !== 'object' || !r.name) return null;
  return r;
}
/** 그 학생의 기록을 저장합니다(선생님|학생 마다 1건) */
function dailyRecSet(name, rec){
  var k = dailySelKey(name), o = dailySelLoad();
  if (!rec || !rec.name) delete o[k]; else o[k] = rec;
  dailySelSave(o);
}
function dailyTodayStr(){ return String(todayYmd ? todayYmd() : '').replace(/-/g, '.'); }

/** 지금 고른 과목·단원·회차의 시험지 이름 */
function dailyCurrentName(){
  if (!DAILY.subj || !DAILY.code) return '';
  return dailyTestName(DAILY.subj, DAILY.code, dailyUnitMid(DAILY.subj, DAILY.code), DAILY.round);
}
/** 지금 상태를 기기에 기억(과목별 마지막 단원·회차) */
function dailyRemember(){
  if (!DAILY.subj) return;
  var o = dailyLastLoad();
  o.subj = DAILY.subj;
  if (DAILY.code) o.units[DAILY.subj] = { code: DAILY.code, round: DAILY.round };
  dailyLastSave(o);
}

/* ───────────── 모달 열기 · 닫기 ───────────── */

/** 학생 줄 `📝 일일테스트` 버튼 → 이 학생의 일일테스트 선택 칸을 엽니다 */
function dailyOpen(student, kind){
  var nm = String(student == null ? '' : student).trim();
  if (!nm) return;
  /* 교재목차(개념노트 지연 묶음)가 아직 없으면 먼저 받아 온 뒤 엽니다 */
  if (typeof nlazyReady === 'function' && !nlazyReady()){
    if (S.noteLazy !== 'busy') toast('일일테스트 목차를 불러오는 중입니다…');
    if (typeof nlazyEnsure === 'function'){
      nlazyEnsure(function(ok){ if (ok) dailyOpen(nm, kind); else toast('교재목차를 불러오지 못했습니다.', true); });
    }
    return;
  }
  var subs = (typeof noteSubjects === 'function') ? noteSubjects() : [];
  if (!subs.length){ toast('교재목차 시트에 과목·단원이 없습니다.', true); return; }

  DAILY.open = true;
  DAILY.name = nm;
  DAILY.kind = kind || '';

  var rec = dailyRecOf(nm);
  var last = dailyLastLoad();
  var subj = '';
  if (rec && rec.subj && subs.indexOf(rec.subj) >= 0) subj = rec.subj;      // ① 이 학생 최근 선택
  if (!subj){
    var cur = '';
    try { cur = noteRateSubject(nm) || ''; } catch(e){}
    if (cur && subs.indexOf(cur) >= 0) subj = cur;                          // ② 개념노트 진행 중 과목
  }
  if (!subj){
    if (last.subj && subs.indexOf(last.subj) >= 0) subj = last.subj;       // ③ 지난번에 고른 과목
    else subj = subs[0] || '';
  }
  DAILY.subj = subj;

  var units = dailyUnitList(subj), code = '', i;
  var want = (rec && rec.subj === subj && rec.code) ? rec.code
    : ((last.units && last.units[subj]) ? last.units[subj].code : '');
  for (i = 0; i < units.length; i++) if (units[i].code === want) code = want;
  if (!code) code = units.length ? units[0].code : '';
  DAILY.code = code;

  var n = dailyRoundsFor(subj, code, dailyUnitMid(subj, code));
  var wr = (rec && rec.subj === subj && rec.code === code) ? rec.round
    : ((last.units && last.units[subj]) ? last.units[subj].round : 1);
  DAILY.round = (wr >= 1 && wr <= n) ? Number(wr) : 1;
  DAILY.wrong = '';      // v121 — 열 때마다 그 시험지의 오늘 기록(또는 빈칸)으로 다시 채웁니다
  DAILY.wrongTn = '';

  dailyRemember();
  var box = $('#dailyModal');
  if (box) box.classList.remove('hidden');
  var who = $('#dailyWho'); if (who) who.textContent = nm;
  dailyRender();
  var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
}

/** 모달 닫기 (✕ · 바깥 클릭 · Esc) */
function dailyClose(){
  if (!DAILY.open) return;
  DAILY.open = false;
  var box = $('#dailyModal');
  if (box) box.classList.add('hidden');
}

/* ───────────── 고르기 (과목 · 단원 · 회차) ───────────── */

function dailyPick(what, val){
  if (!DAILY.open) return;
  if (what === 'subj'){
    var s = String(val == null ? '' : val);
    if (noteSubjects().indexOf(s) < 0 || s === DAILY.subj) return;
    DAILY.subj = s;
    var units = dailyUnitList(s), last = dailyLastLoad(), code = '', i;
    var want = (last.units && last.units[s]) ? last.units[s].code : '';
    for (i = 0; i < units.length; i++) if (units[i].code === want) code = want;
    if (!code) code = units.length ? units[0].code : '';
    DAILY.code = code;
    var n = dailyRoundsFor(s, code, dailyUnitMid(s, code));
    var wr = (last.units && last.units[s]) ? last.units[s].round : 1;
    DAILY.round = (wr >= 1 && wr <= n) ? Number(wr) : 1;
    dailyRemember();
    dailyRender();
    var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
    return;
  }
  if (what === 'unit'){
    var c = String(val == null ? '' : val), uu = dailyUnitList(DAILY.subj);
    for (var j = 0; j < uu.length; j++){
      if (uu[j].code === c){
        if (c === DAILY.code) return;
        DAILY.code = c;
        DAILY.round = 1;
        dailyRemember();
        dailyRender();
        return;
      }
    }
    return;
  }
  if (what === 'round'){
    var r = parseInt(val, 10) || 1;
    var rn = dailyRoundsFor(DAILY.subj, DAILY.code, dailyUnitMid(DAILY.subj, DAILY.code));
    r = Math.min(Math.max(1, r), rn);
    if (r === DAILY.round) return;
    DAILY.round = r;
    dailyRemember();
    dailyRender();
  }
}

/** `최근 선택` 칩 클릭 — 그 학생이 마지막으로 고른 시험지로 돌아갑니다 */
function dailyPickLast(){
  if (!DAILY.open || !DAILY.name) return;
  var rec = dailyRecOf(DAILY.name);
  if (!rec || !rec.subj) return;
  var subs = noteSubjects();
  if (subs.indexOf(rec.subj) < 0) return;
  var units = dailyUnitList(rec.subj), code = '', i;
  for (i = 0; i < units.length; i++) if (units[i].code === rec.code) code = rec.code;
  if (!code) return;
  var n = dailyRoundsFor(rec.subj, code, dailyUnitMid(rec.subj, code));
  DAILY.subj = rec.subj;
  DAILY.code = code;
  DAILY.round = (rec.round >= 1 && rec.round <= n) ? Number(rec.round) : 1;
  dailyRemember();
  dailyRender();
  var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
}

/* ───────────── 1탭 반영 — 시험명 칸에 넣기 · 출력 체크 ───────────── */

/** 고른 시험지 이름을 그 학생 오늘 줄 「일일테스트」 시험명 칸에 넣습니다 (저장은 줄의 저장 버튼) */
function dailyPut(){
  var tn = dailyCurrentName();
  var nm = DAILY.name;
  if (!DAILY.open || !tn || !nm) return;
  var tr = null;
  if (typeof rowByName === 'function'){
    tr = rowByName(nm, DAILY.kind || '');
    if (!tr) tr = rowByName(nm);
  }
  if (!tr){ toast('오늘 줄을 찾지 못했습니다. 오늘의 수업 입력에서 다시 열어 주세요.', true); return; }
  var inp = tr.querySelector('td.test .tp-n');
  if (!inp){ toast('일일테스트 시험명 칸을 찾지 못했습니다.', true); return; }
  inp.value = tn;
  var fired = false;
  try {
    if (typeof Event === 'function' && inp.dispatchEvent){
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      fired = true;
    }
  } catch(e){ fired = false; }
  if (!fired){
    /* 검사 환경처럼 이벤트가 없으면 초안을 직접 만듭니다 (화면의 input 처리와 같은 모양) */
    try {
      var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea'), me = tr.querySelector('td.memo textarea');
      S.drafts[k2(S.date, tr.dataset.name)] = { content: ta ? ta.value : '', note: ni ? ni.value : '',
        test: testOf(tr), memo: me ? me.value : '' };
    } catch(e2){}
  }
  var rec = dailyRecOf(nm) || {};
  dailyRecSet(nm, { name: tn, subj: DAILY.subj, code: DAILY.code, round: DAILY.round,
    at: dailyTodayStr(), printed: (rec.name === tn && !!rec.printed) });
  dailyClose();
  toast('📝 ' + nm + ' 님 일일테스트 시험명 칸에 넣었습니다 — 점수를 적고 저장을 누르세요.');
  try { if (inp.scrollIntoView) inp.scrollIntoView({ block: 'center' }); } catch(e3){}
  try { if (inp.focus) inp.focus(); if (inp.select) inp.select(); } catch(e4){}
}

/** 이 학생·이 시험지의 출력 체크를 켜고 끕니다 (이 기기에만 저장) */
function dailyCheck(){
  var tn = dailyCurrentName();
  var nm = DAILY.name;
  if (!DAILY.open || !tn || !nm) return;
  var rec = dailyRecOf(nm) || {};
  var checked = !!(rec.name === tn && rec.printed);
  if (checked){
    dailyRecSet(nm, { name: tn, subj: DAILY.subj, code: DAILY.code, round: DAILY.round,
      at: rec.at || dailyTodayStr(), printed: false });
    toast('🖨️ 출력 체크를 해제했습니다 — ' + nm);
  } else {
    dailyRecSet(nm, { name: tn, subj: DAILY.subj, code: DAILY.code, round: DAILY.round,
      at: dailyTodayStr(), printed: true });
    toast('🖨️ 출력 체크 — ' + nm + ' · ' + tn);
  }
  dailyRender();
}

/* ───────────── v121 — 클큐 오답번호 (틀린 번호 · 1~12번 빠른 토글 · 교사 메모 태그) ─────────────
 *  · 오늘 줄의 🔒 교사 메모(누적기록 F열 · 학부모에게 보내지 않는 메모)에 표준 태그로 기록합니다.
 *      [클큐오답: 공통수학1 0202.이차방정식의풀이(1)(B) | 3, 7, 11]   (다 맞으면 | 만점)
 *  · 같은 시험지의 태그가 이미 있으면 새로 덧붙이지 않고 교체(덮어쓰기)합니다.
 *  · 교사 메모는 학부모 문자(60-lookup.js buildMsgAt)에 들어가지 않습니다.
 *    진도·과제·일일테스트 칸에 [클큐오답: …] 가 섞여도 clqStrip 으로 지웁니다.
 */

/** 입력한 틀린 번호에서 숫자만 — 중복 제거 · 오름차순 (예: '11, 3, 7' → [3, 7, 11] · 전각 숫자 허용) */
function dailyWrongNums(v){
  var s = String(v == null ? '' : v).replace(/[０-９]/g, function(ch){ return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); });
  var m = s.match(/\d+/g) || [], out = [], seen = {}, i, n;
  for (i = 0; i < m.length; i++){
    n = parseInt(m[i], 10);
    if (!(n > 0) || seen[n]) continue;
    seen[n] = 1; out.push(n);
  }
  out.sort(function(a, b){ return a - b; });
  return out;
}
/** 저장할 오답 표기 — 숫자·쉼표·공백만 있으면 '3, 7, 11' 로 정리 · 비면 '만점' · 그 밖의 글은 그대로 */
function dailyWrongCanon(v){
  var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  if (!s) return '만점';
  if (/^(만점|0)$/.test(s)) return '만점';
  if (/^[0-9０-９\s,，、;；\/·~\-–]+$/.test(s)){
    var nums = dailyWrongNums(s);
    return nums.length ? nums.join(', ') : '만점';
  }
  return s;
}
/** 표준 태그 — [클큐오답: 시험지 | 3, 7, 11] · 다 맞으면 | 만점 · 시험지가 없으면 '' */
function dailyWrongTag(test, wrong){
  var t = String(test == null ? '' : test).trim();
  if (!t) return '';
  return '[클큐오답: ' + t + ' | ' + dailyWrongCanon(wrong) + ']';
}
/** 메모 글에서 [클큐오답: …] 태그 모두 — [{test, wrong, raw, index}] */
function dailyWrongTags(text){
  var s = String(text == null ? '' : text), out = [], re = /\[클큐오답:\s*([^|\]]+?)\s*\|\s*([^\]]*?)\s*\]/g, m;
  while ((m = re.exec(s))){
    out.push({ test: String(m[1]).trim(), wrong: String(m[2]).trim() || '만점', raw: m[0], index: m.index });
  }
  return out;
}
/** 그 시험지의 마지막(최근) 태그 — 없으면 null */
function dailyWrongFor(text, test){
  var tags = dailyWrongTags(text), t = String(test == null ? '' : test).trim(), hit = null;
  for (var i = 0; i < tags.length; i++) if (tags[i].test === t) hit = tags[i];
  return hit;
}
/** 메모에서 가장 최근 태그 — 없으면 null */
function dailyWrongLatest(text){
  var tags = dailyWrongTags(text);
  return tags.length ? tags[tags.length - 1] : null;
}
/** 미리보기 글 — '오답: 3, 7, 11' · 만점이면 '만점' */
function dailyWrongLabel(wrong){
  var w = String(wrong == null ? '' : wrong).trim() || '만점';
  return w === '만점' ? '만점' : ('오답: ' + w);
}
/** 메모 글에 태그를 반영 — 같은 시험지 태그가 있으면 그 자리를 바꿔치기(중복은 하나로) · 없으면 끝에 새 줄로 */
function dailyWrongApplyMemo(memo, test, tag){
  var s = String(memo == null ? '' : memo);
  var t = String(test == null ? '' : test).trim();
  if (!t || !tag) return s;
  var re = /\[클큐오답:\s*([^|\]]+?)\s*\|\s*([^\]]*?)\s*\]/g, m, out = '', last = 0, placed = false, dropped = false;
  while ((m = re.exec(s))){
    out += s.slice(last, m.index);
    if (String(m[1]).trim() === t){
      if (!placed){ out += tag; placed = true; }     // v121 — 덮어쓰기(교체)
      else dropped = true;                            // 같은 시험지 중복 태그는 하나로
    } else {
      out += m[0];
    }
    last = m.index + m[0].length;
  }
  out += s.slice(last);
  if (placed){
    if (dropped) out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  } else {
    out = String(out).trim() ? (String(out).replace(/\s+$/, '') + '\n' + tag) : tag;
  }
  return out;
}
/** 학부모 문자용 — [클큐오답: …] · v123 [과제: …] 내부 태그를 지웁니다
 *  (교사 메모는 문자에 쓰지 않지만 진도·과제·시험 칸에 섞여도 안전하게) */
function clqStrip(v){
  var s = String(v == null ? '' : v), had = false;
  if (s.indexOf('[클큐오답') >= 0){ s = s.replace(/[ \t]*\[클큐오답:[^\]]*\][ \t]*/g, ' '); had = true; }
  if (s.indexOf('[과제:') >= 0){ s = s.replace(/[ \t]*\[과제:[^\]]*\][ \t]*/g, ' '); had = true; }
  if (!had) return s.trim();
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
}

/** 오늘 줄의 교사 메모 글 — 줄이 있으면 그 칸의 값(초안 포함), 없으면 저장된 기록의 메모 */
function dailyMemoOf(name, kind){
  var tr = null;
  if (typeof rowByName === 'function'){ tr = rowByName(name, kind || ''); if (!tr) tr = rowByName(name); }
  if (tr){ var ta = tr.querySelector('td.memo textarea'); if (ta) return String(ta.value || ''); }
  var rec = (typeof recOn === 'function') ? recOn(name, S.date, kind || '') : null;
  return rec ? String(rec.memo || '') : '';
}

/** 모달의 오답번호 미리보기 · 1~12번 칩 상태를 지금 입력값으로 다시 그립니다 */
function dailyWrongPaint(){
  var wi = $('#dailyWrongInput');
  var nums = dailyWrongNums(wi ? wi.value : (DAILY.wrong || ''));
  var ch = $('#dailyWrongChips');
  if (ch){
    var h = '';
    for (var i = 1; i <= 12; i++){
      var on = nums.indexOf(i) >= 0;
      h += '<button type="button" class="dwq' + (on ? ' on' : '') + '" data-dwq="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + i + '번 ' + (on ? '빼기' : '넣기') + '">' + i + '</button>';
    }
    ch.innerHTML = h;
  }
  var pv = $('#dailyWrongPrev');
  if (pv){
    var tn = dailyCurrentName();
    var tag = tn ? dailyWrongFor(dailyMemoOf(DAILY.name, DAILY.kind), tn) : null;
    if (tag){
      pv.className = 'dwprev on';
      pv.innerHTML = '<span class="dwprevl">오늘 기록됨</span> <b class="dwprevv">' + esc(dailyWrongLabel(tag.wrong)) + '</b>';
    } else {
      pv.className = 'dwprev none';
      pv.textContent = '오늘 기록 없음';
    }
  }
}

/** 입력칸에 직접 쓴 글 — 상태에 기억하고 칩·미리보기만 맞춥니다 (입력칸 값은 건드리지 않음) */
function dailyWrongInput(v){
  DAILY.wrong = String(v == null ? '' : v);
  dailyWrongPaint();
}

/** 1~12번 칩 토글 — 입력칸에 번호를 넣거나 빼고 오름차순 '3, 7, 11' 로 정리 (13번 이상은 직접 입력) */
function dailyWrongToggle(n){
  if (!DAILY.open) return;
  n = parseInt(n, 10) || 0;
  if (!(n >= 1 && n <= 12)) return;
  var wi = $('#dailyWrongInput');
  var nums = dailyWrongNums(wi ? wi.value : DAILY.wrong);
  var at = nums.indexOf(n);
  if (at >= 0) nums.splice(at, 1); else nums.push(n);
  nums.sort(function(a, b){ return a - b; });
  var next = nums.length ? nums.join(', ') : '';
  if (wi) wi.value = next;
  DAILY.wrong = next;
  dailyWrongPaint();
}

/** 📝 오답번호 기록하기 — 오늘 줄 교사 메모에 [클큐오답: 시험지 | 번호] 태그를 넣습니다 (저장은 줄의 저장 버튼) */
function dailyWrongRecord(){
  var tn = dailyCurrentName();
  var nm = DAILY.name;
  if (!DAILY.open || !tn || !nm) return;
  var wi = $('#dailyWrongInput');
  var wrong = dailyWrongCanon(wi ? wi.value : DAILY.wrong);
  var tag = dailyWrongTag(tn, wrong);
  var tr = null;
  if (typeof rowByName === 'function'){ tr = rowByName(nm, DAILY.kind || ''); if (!tr) tr = rowByName(nm); }
  if (!tr){ toast('오늘 줄을 찾지 못했습니다. 오늘의 수업 입력에서 다시 열어 주세요.', true); return; }
  var memoEl = tr.querySelector('td.memo textarea');
  if (!memoEl){ toast('교사 메모 칸을 찾지 못했습니다.', true); return; }
  var before = String(memoEl.value || '');
  var next = dailyWrongApplyMemo(before, tn, tag);
  memoEl.value = next;
  var fired = false;
  try {
    if (typeof Event === 'function' && memoEl.dispatchEvent){
      memoEl.dispatchEvent(new Event('input', { bubbles: true }));
      fired = true;
    }
  } catch(e){ fired = false; }
  if (!fired){
    /* 검사 환경처럼 이벤트가 없으면 초안을 직접 만듭니다 (화면의 input 처리와 같은 모양) */
    try {
      var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea');
      S.drafts[k2(S.date, tr.dataset.name)] = { content: ta ? ta.value : '', note: ni ? ni.value : '', test: testOf(tr), memo: next };
    } catch(e2){}
  }
  DAILY.wrong = (wrong === '만점') ? '' : wrong;
  try { if (typeof patchRow === 'function') patchRow(tr); } catch(e3){}
  dailyClose();
  toast('📝 ' + nm + ' 님 오답번호를 기록했습니다 — ' + dailyWrongLabel(wrong) + '. 저장을 누르세요.');
  try { if (tr.scrollIntoView) tr.scrollIntoView({ block: 'center' }); } catch(e4){}
  var sv = tr.querySelector('td.act .btnrow');
  try { if (sv && sv.focus) sv.focus(); } catch(e5){}
}

/* ───────────── 그리기 ───────────── */

function dailyRender(){
  if (!DAILY.open) return;
  var subs = noteSubjects(), i;

  /* 과목 칩 — 교재목차 13과목 그대로 */
  var sh = '';
  for (i = 0; i < subs.length; i++){
    var s = subs[i], on = (s === DAILY.subj);
    sh += '<button type="button" class="dsub' + (on ? ' on' : '') + '" data-dsubj="' + esc(s) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(s) + '</button>';
  }
  var sb = $('#dailySubj'); if (sb) sb.innerHTML = sh;

  /* 단원 목록 — 0101 ~ 끝 · 오늘 진도와 무관하게 자유 선택 */
  var units = dailyUnitList(DAILY.subj), uh = '';
  for (i = 0; i < units.length; i++){
    var u = units[i], uon = (u.code === DAILY.code);
    uh += '<button type="button" class="dunit' + (uon ? ' on' : '') + '" data-dcode="' + esc(u.code) + '" aria-pressed="' + (uon ? 'true' : 'false') + '" title="' + esc(u.code + '. ' + u.mid) + '">' +
      '<span class="dc">' + esc(u.code) + '</span><span class="dt">' + esc(u.mid) + '</span></button>';
  }
  var ub = $('#dailyUnits');
  if (ub){
    var ust = ub.scrollTop;
    ub.innerHTML = uh || '<div class="dphempty">교재목차에 이 과목 단원이 없습니다.</div>';
    ub.scrollTop = ust;
  }

  /* 회차 — (1)(B) · (2)(B) [· (3)(B)] */
  var mid = dailyUnitMid(DAILY.subj, DAILY.code);
  var rn = dailyRoundsFor(DAILY.subj, DAILY.code, mid);
  if (DAILY.round > rn) DAILY.round = 1;
  var rh = '';
  for (i = 1; i <= rn; i++){
    var ron = (i === DAILY.round);
    rh += '<button type="button" class="drd' + (ron ? ' on' : '') + '" data-dround="' + i + '" aria-pressed="' + (ron ? 'true' : 'false') + '">(' + i + ')(B)</button>';
  }
  var rb = $('#dailyRounds'); if (rb) rb.innerHTML = rh;

  /* 고른 시험지 이름 */
  var tn = dailyCurrentName();
  var nb = $('#dailyName');
  if (nb) nb.innerHTML = tn
    ? '<span class="dnl">선택한 시험지</span><b class="dnt">' + esc(tn) + '</b>'
    : '<span class="dnl">선택한 시험지</span><b class="dnt">단원을 골라 주세요</b>';

  /* PDF 상태 — File ID 가 있으면 열기·인쇄, 없으면 PDF 대기 */
  var pid = dailyPdfId(tn);
  var pb = $('#dailyPdf');
  if (pb){
    if (pid){
      pb.className = 'dpdf ok';
      pb.innerHTML =
        '<span class="dpdfb ok">📄 PDF 연결됨</span>' +
        '<a class="btn primary mini dopen" target="_blank" rel="noopener" href="' + esc(dailyPdfUrl(tn, 'view')) + '">📄 PDF 열기</a>' +
        '<a class="btn ghost mini dprint" target="_blank" rel="noopener" href="' + esc(dailyPdfUrl(tn, 'preview')) + '" title="Drive 미리보기를 새 탭으로 엽니다 — 미리보기 도구 모음의 🖨️ 인쇄를 누르세요">🖨️ 인쇄</a>';
    } else {
      pb.className = 'dpdf wait';
      pb.innerHTML = '<span class="dpdfb wait">📄 PDF 대기</span><span class="dpdfn">한컴 PDF 업로드 후 연결됩니다</span>';
    }
  }

  /* 1탭 반영 — 시험명 칸에 넣기 · 출력 체크 */
  var rec = dailyRecOf(DAILY.name);
  var checked = !!(rec && rec.name === tn && rec.printed);
  var ab = $('#dailyActs');
  if (ab){
    ab.innerHTML =
      '<button type="button" class="btn primary mini dput" data-dact="put" title="' + esc('이 시험지 이름을 ' + DAILY.name + ' 님 오늘 줄의 「일일테스트」 시험명 칸에 넣습니다 — 저장은 그 줄의 저장 버튼') + '">📝 시험명 칸에 넣기</button>' +
      '<button type="button" class="btn ghost mini dchk' + (checked ? ' on' : '') + '" data-dact="check" aria-pressed="' + (checked ? 'true' : 'false') + '" title="' + esc('이 학생에게 이 일일테스트를 출력했는지 이 기기에 체크해 둡니다') + '">' + (checked ? '✓ 출력 체크됨' : '🖨️ 출력 체크') + '</button>';
  }

  /* v121 — 클큐 오답번호 — 선택한 시험지 이름 자동 표시 · 시험지가 바뀌면 그 시험지의 기록(또는 빈칸)으로 */
  var wt = $('#dailyWrongTest');
  if (wt) wt.innerHTML = tn
    ? '<span class="dwtestl">시험지</span><b class="dwtestn">' + esc(tn) + '</b>'
    : '<span class="dwtestl">시험지</span><b class="dwtestn">단원을 골라 주세요</b>';
  if (DAILY.wrongTn !== tn){
    DAILY.wrongTn = tn;
    var wtag0 = tn ? dailyWrongFor(dailyMemoOf(DAILY.name, DAILY.kind), tn) : null;
    DAILY.wrong = (wtag0 && wtag0.wrong !== '만점') ? wtag0.wrong : '';
    var wi0 = $('#dailyWrongInput'); if (wi0) wi0.value = DAILY.wrong;
  }
  dailyWrongPaint();

  /* 최근 선택 · 출력 체크 기록 (이 학생) */
  var lb = $('#dailyLast');
  if (lb){
    if (rec && rec.name){
      var same = (rec.name === tn);
      lb.innerHTML = '<span class="dlastl">최근 선택</span>' +
        '<button type="button" class="dlastb' + (same ? ' same' : '') + '" data-dlast="1" title="눌러서 이 시험지로 돌아갑니다">' +
        esc(rec.name) + ' · ' + esc(rec.at || '') + (rec.printed ? ' · ✓ 출력' : '') + '</button>';
    } else {
      lb.innerHTML = '<span class="dlastnone">이 학생의 최근 선택 기록이 없습니다.</span>';
    }
  }
}


/* ═══════════════════════════════════════════════════════════════════════════
 * v123 — 📈 일일테스트 점수 구조화 · 과제 체크 · 과제 미완료 목록 (화면 전용 · 서버 변경 0 · 시트 변경 0)
 *
 * 1) 점수 호환 파싱 — testScoreParse(v) → { pct, hit, total, raw }
 *    '10/12' · '8/10' → 백분율 83.3% · '85점' · '74.9점' · '83%' · '85' · ClassIQ '시험명 | 58.4점' 모두 0~100 백분율.
 *    기존 자유입력은 절대 깨지지 않습니다 — 숫자를 읽을 수 없으면 pct:null (그래프에서만 빠지고 저장값은 그대로).
 * 2) 학생 줄 빠른 입력(.tsq) — 맞힌 개수 / 전체 개수(기본 12) · −/+ 스테퍼 · 직접 입력 → 점수 칸(.tp-s)에 `10/12` 로 기록 · % 자동 표시.
 * 3) 점수 추이 그래프 — testScoreTrendData(name) · testScoreTrendSvg(data) · testScoreTrendHtml(name)
 *    → 🔍 학생별 진도 조회 상단 SVG 꺾은선 + 평균·최근 요약 배지 (기본·브라운 테마 · 390px 가로 스크롤 0).
 * 4) 과제 선택형 3칩 — hwTag/hwTags/hwStatusOf/hwApplyMemo/hwChipsHtml/hwToggle
 *    → 🔒 교사 메모(F열 · 학부모 비공개)에 `[과제: 완료]` · `[과제: 부분]` · `[과제: 미완료]` 태그(다시 누르면 해제 · 중복 덮어쓰기).
 *    → buildMsgAt 은 교사 메모를 쓰지 않고, clqStrip 이 진도·과제·시험 칸의 [과제: …] 태그도 지웁니다 — 학부모 문자 미노출.
 * 5) 📋 과제 미완료 목록 — hwList() (학생별 가장 최근 [과제: …] 태그가 미완료·부분인 학생 · 날짜 최신순) · hwCount()
 *    → 오늘의 수업 입력 필터 바 `📋 과제 미완료 N` 칩(data-hwlist) → #hwModal (날짜·학생명·과제 내용 · 누르면 그 날짜 줄로 이동).
 * ═══════════════════════════════════════════════════════════════════════════ */

var TSQ_DEFAULT_TOTAL = 12;
var HW_STATUSES = ['완료', '부분', '미완료'];
var HWM = { open: false };   // 📋 과제 미완료 목록 모달 열림

/* ───────────── 1) 점수 호환 파싱 ───────────── */

function tsqFw(s){
  return String(s == null ? '' : s)
    .replace(/[０-９]/g, function(ch){ return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
    .replace(/／/g, '/').replace(/％/g, '%').replace(/÷/g, '/').replace(/．/g, '.');
}
function tsqClampPct(p){
  if (p == null || isNaN(p)) return null;
  if (p < 0) p = 0;
  if (p > 100) p = 100;
  return p;
}
/** 일일테스트 점수 호환 파싱 — 어떤 자유입력이든 0~100 백분율로. 숫자가 없으면 pct:null */
function testScoreParse(v){
  var raw = tsqFw(v).trim();
  if (!raw) return { pct: null, hit: null, total: null, raw: '' };
  var s = raw;
  if (s.indexOf('|') >= 0){                  // 저장형식 '시험명 | 점수' · ClassIQ '시험명 | 58.4점'
    var sp = testSplit(raw);
    s = String(sp.score || '').trim();
    if (!s) return { pct: null, hit: null, total: null, raw: raw };
  }
  if (s.indexOf('[클큐오답') >= 0 || s.indexOf('[과제:') >= 0) s = clqStrip(s);
  if (s === '만점') return { pct: 100, hit: null, total: null, raw: raw };
  var m = s.match(/(\d+(?:\.\d+)?)\s*(?:개|문항|점)?\s*\/\s*(\d+(?:\.\d+)?)\s*(?:개|문항|점)?/);
  if (m){
    var hit = parseFloat(m[1]), tot = parseFloat(m[2]);
    if (tot > 0 && !isNaN(hit)){
      return { pct: tsqClampPct(hit / tot * 100), hit: hit, total: tot, raw: raw };
    }
  }
  m = s.match(/(\d+(?:\.\d+)?)\s*(?:%|퍼센트)/);
  if (m) return { pct: tsqClampPct(parseFloat(m[1])), hit: null, total: null, raw: raw };
  m = s.match(/(\d+(?:\.\d+)?)\s*점/);
  if (m) return { pct: tsqClampPct(parseFloat(m[1])), hit: null, total: null, raw: raw };
  m = s.match(/^\(?\s*(\d+(?:\.\d+)?)\s*\)?$/);
  if (m) return { pct: tsqClampPct(parseFloat(m[1])), hit: null, total: null, raw: raw };
  return { pct: null, hit: null, total: null, raw: raw };
}
/** 백분율 표시 — 소수 첫째 자리까지(뒤 .0 생략): 83.333 → '83.3%' · 80 → '80%' */
function testScorePctLabel(p){
  if (p == null || isNaN(p)) return '';
  var r = Math.round(p * 10) / 10;
  var s = (Math.round(r) === r) ? String(Math.round(r)) : r.toFixed(1);
  return s + '%';
}

/* ───────────── 2) 학생 줄 빠른 점수 입력 (.tsq) ───────────── */

function tsqBits(tr){
  if (!tr || !tr.querySelector) return {};
  return { score: tr.querySelector('td.test .tp-s'), hit: tr.querySelector('td.test .tsq-hit'),
    tot: tr.querySelector('td.test .tsq-tot'), pct: tr.querySelector('td.test .tsqp') };
}
function tsqParseInt(v, def){
  var n = parseInt(String(v == null ? '' : v).replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? def : n;
}
function tsqStoreDraft(tr){
  if (typeof S === 'undefined' || !S || !S.drafts || !tr) return;
  try {
    var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea'), me = tr.querySelector('td.memo textarea');
    S.drafts[k2(S.date, tr.dataset.name)] = { content: ta ? ta.value : '', note: ni ? ni.value : '',
      test: (typeof testOf === 'function' ? testOf(tr) : ''), memo: me ? me.value : '' };
  } catch(e){}
}
function tsqPaintPct(tr, pct, hit, total){
  var b = tsqBits(tr);
  if (!b.pct) return;
  var label = (pct != null) ? testScorePctLabel(pct) : '';
  b.pct.textContent = label || '—';
  b.pct.className = 'tsqp' + (label ? '' : ' none');
  b.pct.title = (hit != null && total != null && total > 0) ? (hit + '/' + total + ' → ' + label)
    : (label ? ('백분율 ' + label) : '맞힌 개수와 전체 개수를 넣으면 백분율이 자동 계산됩니다');
}
/** 점수 칸 값 하나로 .tsq 상태 — {hit, total, pct, label} */
function tsqStateOf(scoreText){
  var p = testScoreParse(scoreText);
  var total = (p.total != null && p.total > 0) ? p.total : TSQ_DEFAULT_TOTAL;
  return { hit: p.hit, total: total, pct: p.pct, label: p.pct != null ? testScorePctLabel(p.pct) : '' };
}
/** 학생 줄 빠른 점수 입력 HTML — 기본 전체 12 · 맞힌 개수가 비면 '–' · 10/12 → 83.3% */
function tsqHtml(scoreText){
  var st = tsqStateOf(scoreText);
  var hv = st.hit != null ? String(st.hit) : '';
  var tv = String(st.total);
  var lbl = st.label;
  return '<div class="tsq" data-tsq role="group" aria-label="일일테스트 빠른 점수 입력 — 맞힌 개수 / 전체 개수">' +
    '<button type="button" class="tsqb tsq-dec" data-tsq-act="dec" title="맞힌 개수 −1" aria-label="맞힌 개수 줄이기">−</button>' +
    '<input type="text" class="tsqi tsq-hit" data-tsq-hit inputmode="numeric" maxlength="3" autocomplete="off" placeholder="–" aria-label="맞힌 개수" title="맞힌 개수" value="' + esc(hv) + '">' +
    '<span class="tsqs">/</span>' +
    '<input type="text" class="tsqi tsq-tot" data-tsq-tot inputmode="numeric" maxlength="3" autocomplete="off" aria-label="전체 개수 (기본 12)" title="전체 개수 (기본 12)" value="' + esc(tv) + '">' +
    '<button type="button" class="tsqb tsq-inc" data-tsq-act="inc" title="맞힌 개수 +1" aria-label="맞힌 개수 늘리기">+</button>' +
    '<span class="tsqp' + (lbl ? '' : ' none') + '" data-tsqp title="' + esc(lbl ? ('백분율 ' + lbl) : '맞힌 개수와 전체 개수를 넣으면 백분율이 자동 계산됩니다') + '">' + (lbl ? esc(lbl) : '—') + '</span>' +
  '</div>';
}
/** 점수 칸(.tp-s)이 바뀌었을 때 — 자유입력(85점·10/12·시험명 | 58.4점…)을 읽어 빠른 입력칸·% 표시를 맞춥니다 */
function tsqSyncFromScore(tr){
  var b = tsqBits(tr);
  if (!b.score) return;
  var st = tsqStateOf(b.score.value);
  if (b.hit) b.hit.value = st.hit != null ? String(st.hit) : '';
  if (b.tot) b.tot.value = String(st.total);
  tsqPaintPct(tr, st.pct, st.hit, st.total);
}
/** 빠른 입력칸(맞힌·전체)에 직접 쓴 값 → 점수 칸에 `10/12` 로 기록 + % 자동 표시 (자유입력은 건드리지 않음) */
function tsqQuickInput(tr, which){
  var b = tsqBits(tr);
  if (!b.score) return;
  function digits(v){ return String(v == null ? '' : v).replace(/[^0-9]/g, '').slice(0, 3); }
  if (b.hit) b.hit.value = digits(b.hit.value);
  if (b.tot) b.tot.value = digits(b.tot.value);
  var hitTxt = b.hit ? b.hit.value : '';
  var tot = tsqParseInt(b.tot ? b.tot.value : '', 0);
  if (hitTxt === '' || !(tot > 0)){ tsqStoreDraft(tr); return; }
  var hit = tsqParseInt(hitTxt, 0);
  if (hit > tot){ hit = tot; if (b.hit) b.hit.value = String(hit); }
  var val = hit + '/' + tot;
  if (b.score.value !== val){
    b.score.value = val;
    try { if (typeof Event === 'function' && b.score.dispatchEvent) b.score.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){}
  }
  tsqPaintPct(tr, hit / tot * 100, hit, tot);
  tsqStoreDraft(tr);
}
/** −/+ 스테퍼 — 맞힌 개수 ±1 (빈 칸이면 지금 점수/백분율에서 출발 · 0~전체 안에서 고정) → 점수 칸 `10/12` */
function tsqStep(tr, delta){
  var b = tsqBits(tr);
  if (!b.score) return '';
  var tot = tsqParseInt(b.tot ? b.tot.value : '', 0);
  if (!(tot > 0)) tot = TSQ_DEFAULT_TOTAL;
  if (b.tot) b.tot.value = String(tot);
  var cur = b.hit ? String(b.hit.value || '').trim() : '';
  var st = testScoreParse(b.score.value);
  var hit;
  if (cur !== '') hit = tsqParseInt(cur, 0);
  else if (st.hit != null) hit = st.hit;
  else if (st.pct != null) hit = Math.round(st.pct / 100 * tot);
  else hit = 0;
  hit = Math.round(hit) + delta;
  if (hit < 0) hit = 0;
  if (hit > tot) hit = tot;
  if (b.hit) b.hit.value = String(hit);
  var val = hit + '/' + tot;
  b.score.value = val;
  try { if (typeof Event === 'function' && b.score.dispatchEvent) b.score.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){}
  tsqPaintPct(tr, hit / tot * 100, hit, tot);
  tsqStoreDraft(tr);
  return val;
}

/* ───────────── 3) 점수 추이 그래프 (🔍 학생별 진도 조회) ───────────── */

/** 이 학생의 일일테스트 점수 기록 — 오래된 순(그래프용). 점수가 읽히는 기록만 · 최대 12점 표시 */
function testScoreTrendData(name){
  var list = (typeof S !== 'undefined' && S && S.idx && S.idx[name]) ? S.idx[name] : [];
  var pts = [], i, r, p;
  for (i = 0; i < list.length; i++){
    r = list[i];
    if (!r || !String(r.test || '').trim()) continue;
    p = testScoreParse(r.test);
    if (p.pct == null) continue;
    var sp = testSplit(r.test);
    pts.push({ date: String(r.date || ''), pct: p.pct, hit: p.hit, total: p.total,
      label: testScorePctLabel(p.pct), testName: sp.name || '',
      scoreText: sp.score || String(r.test || '').trim(), kind: r.kind || '' });
  }
  pts.sort(function(a, b){ return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
  var totalCount = pts.length;
  var shown = (totalCount > 12) ? pts.slice(totalCount - 12) : pts;
  var sum = 0;
  for (i = 0; i < pts.length; i++) sum += pts[i].pct;
  var avg = totalCount ? (sum / totalCount) : null;
  var last = totalCount ? pts[totalCount - 1] : null;
  return { name: name, pts: shown, totalCount: totalCount, truncated: totalCount > shown.length,
    avg: avg, avgLabel: avg != null ? testScorePctLabel(avg) : '',
    recent: last, recentLabel: last ? last.label : '', recentDate: last ? last.date : '' };
}
/** SVG 꺾은선 점수 추이 — viewBox 320×168 · 0/50/100 눈금 · 날짜 라벨 · 점·수치 라벨 · 최근 점 강조 */
function testScoreTrendSvg(data){
  var pts = (data && data.pts) || [];
  var W = 320, H = 168, L = 30, R = 12, T = 18, B = 26;
  var pw = W - L - R, ph = H - T - B, n = pts.length;
  function xAt(i){ return n <= 1 ? (L + pw / 2) : (L + pw * i / (n - 1)); }
  function yAt(p){ if (p < 0) p = 0; if (p > 100) p = 100; return T + (100 - p) / 100 * ph; }
  var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' +
      esc('일일테스트 점수 추이 — 최근 ' + ((data && data.recentLabel) || '') + ' · 평균 ' + ((data && data.avgLabel) || '')) + '"' +
      ' data-pts="' + esc(pts.map(function(p){ return p.date + ':' + p.label; }).join(',')) + '"' +
      ' data-avg="' + esc((data && data.avgLabel) || '') + '" data-recent="' + esc((data && data.recentLabel) || '') + '">';
  [0, 50, 100].forEach(function(v){
    var y = yAt(v);
    svg += '<line class="sctgrid" x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (W - R) + '" y2="' + y.toFixed(1) + '"></line>' +
      '<text class="sctylbl" x="' + (L - 5) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end">' + v + '</text>';
  });
  var coords = pts.map(function(p, i){ return { x: xAt(i), y: yAt(p.pct) }; });
  if (n >= 2){
    var area = 'M ' + coords[0].x.toFixed(1) + ' ' + (T + ph).toFixed(1) + ' ';
    coords.forEach(function(c){ area += 'L ' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' '; });
    area += 'L ' + coords[n - 1].x.toFixed(1) + ' ' + (T + ph).toFixed(1) + ' Z';
    svg += '<path class="sctarea" d="' + area + '"></path>';
    svg += '<polyline class="sctline" points="' + coords.map(function(c){ return c.x.toFixed(1) + ',' + c.y.toFixed(1); }).join(' ') + '"></polyline>';
  }
  var showAllVal = n <= 7;
  var labelEvery = n > 6 ? Math.ceil(n / 4) : 1;
  pts.forEach(function(p, i){
    var c = coords[i], last = (i === n - 1);
    svg += '<circle class="sctdot' + (last ? ' last' : '') + '" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="' + (last ? 4 : 3.2) + '"></circle>';
    if (showAllVal || last){
      svg += '<text class="sctvlbl' + (last ? ' last' : '') + '" x="' + c.x.toFixed(1) + '" y="' + (c.y - 7).toFixed(1) + '" text-anchor="middle">' + esc(p.label) + '</text>';
    }
    if (i === 0 || i === n - 1 || (i % labelEvery === 0)){
      var md = String(p.date || '').slice(5).replace('-', '/');
      var anchor = (n > 1) ? (i === 0 ? 'start' : (last ? 'end' : 'middle')) : 'middle';
      svg += '<text class="sctxlbl" x="' + c.x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + anchor + '">' + esc(md) + '</text>';
    }
  });
  return svg + '</svg>';
}
/** 🔍 학생별 진도 조회 상단 — 일일테스트 점수 기록이 1건 이상일 때만 카드 + 그래프 + 평균·최근 배지 */
function testScoreTrendHtml(name){
  var d = testScoreTrendData(name);
  if (!d || d.totalCount < 1) return '';
  var rd = d.recentDate ? String(d.recentDate).replace(/-/g, '.') : '';
  return '<section class="sctrend" id="scoreTrend" data-count="' + d.totalCount + '" data-avg="' + esc(d.avgLabel) + '" data-recent="' + esc(d.recentLabel) + '">' +
    '<div class="scthead">' +
      '<span class="sctt">📈 일일테스트 점수 추이</span>' +
      '<span class="sctn">' + (d.truncated ? ('최근 ' + d.pts.length + '회 / 전체 ' + d.totalCount + '회') : ('전체 ' + d.totalCount + '회')) + '</span>' +
      '<span class="sctb avg">평균 <b>' + esc(d.avgLabel || '—') + '</b></span>' +
      '<span class="sctb recent">최근 <b>' + esc(d.recentLabel || '—') + '</b></span>' +
    '</div>' +
    '<div class="sctsvg">' + testScoreTrendSvg(d) + '</div>' +
    '<div class="sctfoot"><span>일일테스트 점수를 백분율(%)로 환산한 추이입니다 — 자유입력(8/12 · 85점 · 83%)도 함께 읽습니다.</span>' +
      (d.recent ? '<span>최근 ' + esc(rd) + (d.recent.testName ? ' · ' + esc(d.recent.testName) : '') + '</span>' : '') +
    '</div>' +
  '</section>';
}

/* ───────────── 4) 과제 선택형 3칩 — [과제: 완료] · [과제: 부분] · [과제: 미완료] ───────────── */

/** 표준 태그 — `[과제: 완료]` · 시험지 없음/이상한 값이면 '' */
function hwTag(status){
  var s = String(status == null ? '' : status).trim();
  return HW_STATUSES.indexOf(s) >= 0 ? ('[과제: ' + s + ']') : '';
}
/** 메모 글에서 [과제: …] 태그 모두 — [{status, raw, index}] */
function hwTags(text){
  var s = String(text == null ? '' : text), out = [], re = /\[과제:\s*(완료|부분|미완료)\s*\]/g, m;
  while ((m = re.exec(s))) out.push({ status: m[1], raw: m[0], index: m.index });
  return out;
}
/** 지금 과제 상태 — 태그가 없으면 '' · 여러 개면 마지막(최근) */
function hwStatusOf(text){
  var t = hwTags(text);
  return t.length ? t[t.length - 1].status : '';
}
/** 과제 태그를 메모에 반영 — 기존 [과제: …] 태그는 모두 지우고(중복 0) 새 태그를 첫 자리에 · 없던 태그면 끝에 새 줄 · status 빈 값이면 태그만 제거 */
function hwApplyMemo(memo, status){
  var s = String(memo == null ? '' : memo);
  var tag = hwTag(status);
  var re = /\[과제:\s*(?:완료|부분|미완료)\s*\]/g, m, out = '', last = 0, placed = false;
  while ((m = re.exec(s))){
    out += s.slice(last, m.index);
    if (!placed && tag){ out += tag; placed = true; }
    last = m.index + m[0].length;
  }
  out += s.slice(last);
  if (tag && !placed) out = String(out).trim() ? (String(out).replace(/\s+$/, '') + '\n' + tag) : tag;
  else out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  return out;
}
/** 학생 줄 과제 칸 위 선택형 3칩 HTML — 지금 메모의 [과제: …] 태그에 맞춰 on */
function hwChipsHtml(memo){
  var cur = hwStatusOf(memo || '');
  var h = '<div class="hwbar" role="group" aria-label="과제 체크 — 완료 / 부분 / 미완료 (교사 메모에 기록 · 학부모 문자 미노출)">';
  HW_STATUSES.forEach(function(s){
    var on = (cur === s);
    h += '<button type="button" class="hwc' + (on ? ' on' : '') + '" data-hw="' + s + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
      ' title="' + esc('과제 ' + s + ' — 🔒 교사 메모(F열)에 ' + hwTag(s) + ' 태그로 기록됩니다 (학부모 문자 미노출) · ' + (on ? '다시 누르면 해제' : '누르면 표시')) + '">' + s + '</button>';
  });
  return h + '</div>';
}
/** 학생 줄 3칩 상태를 지금 교사 메모로 다시 맞춥니다 */
function hwPaintRow(tr){
  if (!tr || !tr.querySelectorAll) return;
  var me = tr.querySelector('td.memo textarea');
  var cur = me ? hwStatusOf(me.value) : '';
  var chips = tr.querySelectorAll('td.note .hwc');
  for (var i = 0; i < chips.length; i++){
    var on = (chips[i].dataset.hw === cur);
    if (chips[i].classList) chips[i].classList.toggle('on', on);
    if (chips[i].setAttribute) chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
/** 과제 칩 누름 — 같은 칩을 다시 누르면 해제 · 다른 칩이면 그 상태로 교체(중복 0) → 교사 메모(F열)에 태그 · 저장은 줄의 저장 버튼 */
function hwToggle(tr, status){
  if (!tr || HW_STATUSES.indexOf(status) < 0) return '';
  var me = tr.querySelector('td.memo textarea');
  if (!me){ if (typeof toast === 'function') toast('교사 메모 칸을 찾지 못했습니다.', true); return ''; }
  var cur = hwStatusOf(me.value);
  var next = (cur === status) ? '' : status;
  me.value = hwApplyMemo(me.value, next);
  try { if (typeof Event === 'function' && me.dispatchEvent) me.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){}
  /* 검사 환경처럼 input 이벤트가 전파되지 않으면 초안을 직접 맞춥니다 */
  try {
    if (typeof S !== 'undefined' && S && S.drafts){
      var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea');
      S.drafts[k2(S.date, tr.dataset.name)] = { content: ta ? ta.value : '', note: ni ? ni.value : '', test: testOf(tr), memo: me.value };
    }
  } catch(e2){}
  tr.classList.toggle('has-memo', !!String(me.value || '').trim());
  try { if (typeof patchRow === 'function') patchRow(tr); } catch(e3){}
  try { hwPaintRow(tr); } catch(e4){}
  return next;
}

/* ───────────── 5) 📋 과제 미완료 목록 ───────────── */

/** 학생별 가장 최근 [과제: …] 태그가 `미완료`·`부분`인 학생 목록 — 날짜 최신순 · [{name,date,kind,status,content,memoText,test}] */
function hwList(teacher){
  teacher = teacher || (typeof S !== 'undefined' ? S.t : '');
  var idx = null;
  if (typeof S !== 'undefined' && S){
    if (teacher === S.t) idx = S.idx || {};
    else {
      idx = {};
      var byT = (S.byT && S.byT[teacher]) || [];
      byT.forEach(function(r){ if (r && r.name) (idx[r.name] || (idx[r.name] = [])).push(r); });
      Object.keys(idx).forEach(function(n){ idx[n].sort(function(a, b){ return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); }); });
    }
  }
  idx = idx || {};
  var out = [];
  Object.keys(idx).forEach(function(name){
    var list = idx[name] || [], hit = null;
    for (var i = 0; i < list.length; i++){
      var r = list[i];
      if (!r) continue;
      var st = hwStatusOf(r.memo || '');
      if (st){ hit = { rec: r, status: st }; break; }   // 날짜 내림차순 — 가장 최근 태그
    }
    if (!hit || (hit.status !== '미완료' && hit.status !== '부분')) return;
    var r2 = hit.rec;
    out.push({ name: name, date: String(r2.date || ''), kind: r2.kind || '', status: hit.status,
      content: clqStrip(String(r2.note || '')), memoText: clqStrip(String(r2.memo || '')),
      test: clqStrip(String(r2.test || '')) });
  });
  out.sort(function(a, b){
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });
  return out;
}
function hwCount(){ return hwList().length; }
function hwDateLbl(date){
  var d = String(date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  var dow = DOW[new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay()] || '';
  return d.slice(5, 7) + '.' + d.slice(8, 10) + (dow ? '(' + dow + ')' : '');
}
function hwSchoolTxt(name){
  try {
    var sc = ((S.schools || {})[S.t] || {})[name] || {}, a = [];
    if (sc.school) a.push(sc.school);
    if (sc.grade) a.push(/^\d+$/.test(String(sc.grade)) ? (sc.grade + '학년') : String(sc.grade));
    return a.join(' ');
  } catch(e){ return ''; }
}
function hwRowHtml(it){
  var sc = hwSchoolTxt(it.name);
  var badge = (it.status === '미완료') ? 'hw-miss' : 'hw-part';
  var note = it.content || it.memoText || '';
  return '<button type="button" class="hwrow" data-hwjump="' + esc(it.date + '|' + it.name + '|' + (it.kind || '')) + '"' +
      ' title="' + esc(hwDateLbl(it.date) + ' ' + it.name + ' — 누르면 그 날짜의 「오늘의 수업 입력」 줄로 이동합니다') + '">' +
    '<span class="hwrowd">' + esc(hwDateLbl(it.date)) + '</span>' +
    '<span class="hwrwho">' + esc(it.name) + (sc ? '<small>' + esc(sc) + '</small>' : '') + '</span>' +
    '<span class="hwrowb ' + badge + '">' + esc(it.status) + '</span>' +
    '<span class="hwrowc' + (note ? '' : ' none') + '">' + (it.kind === '특강' ? '<span class="hwrkind">특강</span>' : '') +
      (note ? esc(note) : '과제 내용이 적혀 있지 않습니다') + '</span>' +
  '</button>';
}
function hwRenderModal(){
  var list = hwList();
  var hint = $('#hwHint'); if (hint) hint.textContent = '최근 과제 체크가 미완료·부분인 학생 — 날짜 최신순';
  var cnt = $('#hwCount'); if (cnt) cnt.textContent = list.length ? (list.length + '명') : '0명';
  var body = $('#hwBody');
  if (!body) return list;
  if (!list.length){
    body.innerHTML = '<div class="hwlist-empty">최근 과제 체크가 <b>미완료</b>·<b>부분</b>인 학생이 없습니다.<br>학생 줄 과제 칸의 <b>완료 / 부분 / 미완료</b> 칩을 누르고 저장하면 여기에 모입니다.</div>';
  } else {
    body.innerHTML = list.map(hwRowHtml).join('');
  }
  return list;
}
function hwOpenModal(){
  HWM.open = true;
  hwRenderModal();
  var el = $('#hwModal'); if (el) el.classList.remove('hidden');
  try { paintSlotF(); } catch(e){}
  return true;
}
function hwCloseModal(){
  HWM.open = false;
  var el = $('#hwModal'); if (el) el.classList.add('hidden');
  try { paintSlotF(); } catch(e){}
  return false;
}
/** 목록 줄을 누르면 그 날짜의 「오늘의 수업 입력」 그 학생 줄로 이동 */
function hwJump(key){
  var p = String(key == null ? '' : key).split('|');
  var date = p[0] || '', name = p[1] || '';
  hwCloseModal();
  try { if (typeof showTab === 'function') showTab('input'); } catch(e){}
  if (date && date !== S.date){
    S.date = date; S.day = dayOfDate(date) || S.day;
    var di = $('#dateInput'); if (di) di.value = date;
    try { paintDaySeg(); } catch(e2){}
    S.slotF = 'all';
    try { var q = $('#q'); if (q) q.value = ''; } catch(e3){}
    try { renderRows(); } catch(e4){}
    try { ensureDay(date); } catch(e5){}
  }
  try { if (name) focusRow(name); } catch(e6){}
  return true;
}
