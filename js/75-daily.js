/* 75-daily.js
 * 📝 일일테스트 독립 선택 칸 (v119)
 *
 * 「오늘의 수업 입력」 학생 줄 「오늘 진도 입력」 칸 위 `📝 일일테스트` 버튼 → #dailyModal.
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

/* 모달 상태 — open · 이름 · 줄 종류(특강 등) · 과목 · 단원 코드 · 회차(1~) */
var DAILY = { open: false, name: '', kind: '', subj: '', code: '', round: 1 };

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
