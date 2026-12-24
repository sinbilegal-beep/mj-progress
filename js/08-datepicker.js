/* 08-datepicker.js
 * 📅 v100 — 자체 한글 달력 (기본 브라우저 <input type="date"> 팝업 대신 PC·모바일·태블릿 공통 달력)
 *   · 기존 <input type="date"> 엘리먼트의 id·class·값·change/input 이벤트 바인딩은 그대로 둡니다.
 *     → 날짜를 고르면 input.value = 'YYYY-MM-DD' 로 쓰고, 실제 input · change 이벤트를 보냅니다.
 *   · 문서 한 곳에서 이벤트 위임으로 받으므로 #dateInput · #msgDate · #examDate · #todoDue · #prDate ·
 *     #exStart · #exEnd · #ttDate · #mpDate 는 물론, 나중에 그려지는 .gbdate(보강 날짜)까지 함께 열립니다.
 *   · 점(dot)은 v101 — 이미 메모리에 있는 S.todos(미완료 할일의 마감일 due · 앰버 #d97706)와
 *     S.prospects(상담예정 예비생의 상담일 consultDate · 민트 #0d9488)만 읽습니다 — 추가 API 호출 0회.
 *     (v100 의 학사일정 S.exams · 보강 S.extras 점과 범례·요약은 v101 에서 전부 제거했습니다.)
 *   · .gbdate 만 「보강 날짜 (오늘 이후 · 일요일 제외)」 규칙으로 지난 날짜·일요일을 고를 수 없게 합니다.
 *   · PC(≥769px): input 바로 아래 팝오버(오른쪽·아래가 모자라면 왼쪽·위로 뒤집기) · 모바일(≤768px): 백드롭 위 가운데 카드
 *   · v102 — 모든 날짜 칸(10곳)의 표시 형식을 브라우저 기본(12/23/2026) 대신 `2026.12.23(수)` 한글 형식으로 통일합니다.
 *     input.value('YYYY-MM-DD')·id·class·이벤트는 그대로이고, 글자만 투명하게 해서 그 위에 .dtp-disp 로 보여 줍니다.
 *     빈 값('')은 회색 안내 — #todoDue '마감일' · #prDate '상담일' · #exEnd '종료일' · 기본 '날짜 선택'.
 */
var DTP_DOW = ['일', '월', '화', '수', '목', '금', '토'];
/* 날짜를 비울 수 있는 입력 — 선택 입력(#todoDue · #prDate · #exEnd)만 「지우기」 버튼을 보여 줍니다 */
var DTP_CLEARABLE = { todoDue: 1, prDate: 1, exEnd: 1, newStart: 1 };   // v114 — 새 학생 수업 시작일
/* v102 — 빈 값일 때 보여 줄 안내 문구 (칸 역할에 맞게) · 나머지 칸은 기본 문구 */
var DTP_PH = { todoDue: '마감일', prDate: '상담일', exEnd: '종료일', newStart: '수업 시작일' };
var DTP_DEFAULT_PH = '날짜 선택';

var DTP = {
  open: false,       // 달력이 열려 있는지
  ready: false,      // 팝업 DOM 을 만들었는지
  input: null,       // 지금 달력이 연결된 input 엘리먼트
  view: '',          // 보고 있는 달 'YYYY-MM'
  sel: '',           // 지금 input 에 들어 있는 날짜 'YYYY-MM-DD'
  hover: '',         // 마우스가 올라가 있는 날짜
  openedAt: 0,       // 연 시각 (터치 기기에서 focus → click 이 겹쳐도 바로 닫히지 않게)
  back: null,
  pop: null,
  lastPos: null      // 마지막 PC 위치 계산 결과 (검증용)
};

/* ───────────── 작은 날짜 도우미 (문자열만으로 계산 — 브라우저별 날짜 문자열 해석에 기대지 않음) ───────────── */
function dtpPad2(n){ return (n < 10 ? '0' : '') + n; }
function dtpToday(){
  var t = new Date();
  return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() };
}
function dtpTodayYmd(){
  var t = dtpToday();
  return t.y + '-' + dtpPad2(t.m) + '-' + dtpPad2(t.d);
}
/** 'YYYY-MM-DD' (한 자리 월·일도 허용) → { y, m, d } · 실제 없는 날짜(2월 30일 등)면 null */
function dtpParse(s){
  var m = String(s == null ? '' : s).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  var y = +m[1], mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12) return null;
  if (d < 1 || d > dtpDaysInMonth(y, mo)) return null;
  return { y: y, m: mo, d: d };
}
function dtpYmd(y, m, d){ return y + '-' + dtpPad2(m) + '-' + dtpPad2(d); }
/** 그 달의 날짜 수 — 윤년(4년·100년 예외·400년) 포함 */
function dtpDaysInMonth(y, m){
  if (m === 2) return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 29 : 28;
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] || 30;
}
/** 어떤 날짜 문자열이든 'YYYY-MM-DD' 로 — 해석할 수 없으면 '' */
function dtpNormIso(s){
  var p = dtpParse(s);
  return p ? dtpYmd(p.y, p.m, p.d) : '';
}
function dtpNextDay(iso){
  var p = dtpParse(iso);
  if (!p) return iso;
  var d = new Date(p.y, p.m - 1, p.d + 1);
  return d.getFullYear() + '-' + dtpPad2(d.getMonth() + 1) + '-' + dtpPad2(d.getDate());
}
/** 'YYYY-MM' → { y, m } — 모양이 아니면 이번 달 */
function dtpViewOf(ym){
  var m = String(ym == null ? '' : ym).match(/^(\d{4})-(\d{1,2})$/);
  if (!m) { var t = dtpToday(); return { y: t.y, m: t.m }; }
  return { y: +m[1], m: +m[2] };
}
/** 달 이동 — 'YYYY-MM' 에 delta 개월을 더합니다 (연 경계 넘어감 포함) */
function dtpViewAdd(view, delta){
  var v = dtpViewOf(view);
  var total = v.y * 12 + (v.m - 1) + (+delta || 0);
  var y = Math.floor(total / 12), m = total - y * 12 + 1;
  return y + '-' + dtpPad2(m);
}
function dtpViewOfDate(iso){
  var p = dtpParse(iso);
  if (!p) { var t = dtpToday(); return t.y + '-' + dtpPad2(t.m); }
  return p.y + '-' + dtpPad2(p.m);
}
/** 그 달 1일의 요일 (0=일 … 6=토) */
function dtpFirstDow(y, m){ return new Date(y, m - 1, 1).getDay(); }
/** 달력 격자 42칸(6주, 일요일 시작) — [{ iso, d, out, dow, sun, sat }] · out 이면 이전/다음 달 날짜 */
function dtpMonthCells(view){
  var v = dtpViewOf(view);
  var firstDow = dtpFirstDow(v.y, v.m);
  var out = [], i;
  for (i = 0; i < 42; i++){
    var dt = new Date(v.y, v.m - 1, 1 - firstDow + i);
    var y = dt.getFullYear(), mo = dt.getMonth() + 1, d = dt.getDate();
    var dow = dt.getDay();
    out.push({ iso: y + '-' + dtpPad2(mo) + '-' + dtpPad2(d), d: d,
      out: (y !== v.y || mo !== v.m), dow: dow, sun: dow === 0, sat: dow === 6 });
  }
  return out;
}

/* ───────────── 입력칸 판별 · 규칙 ───────────── */
function dtpIsDateInput(el){
  if (!el || el.tagName !== 'INPUT') return false;
  if (el.matches){
    try { return el.matches('input[type="date"]'); } catch (e0) {}
  }
  return String(el.type || (el.getAttribute && el.getAttribute('type')) || '').toLowerCase() === 'date';
}
/** 이벤트 target → 그 클릭이 가리키는 date input (라벨 안 글자를 누른 경우 라벨 안의 input) */
function dtpDateInputFrom(e){
  var t = e && e.target;
  if (!t) return null;
  if (dtpIsDateInput(t)) return t;
  if (t.tagName === 'LABEL' && t.querySelector){
    var el = t.querySelector('input[type="date"]');
    if (el) return el;
  }
  return null;
}
function dtpIsGbd(inp){
  return !!(inp && inp.classList && inp.classList.contains('gbdate'));
}
/** .gbdate 전용 규칙 — 오늘 이전 · 일요일은 고를 수 없습니다 (title="보강 날짜 (오늘 이후 · 일요일 제외)") */
function dtpDisabledFor(inp, iso){
  if (!dtpIsGbd(inp)) return false;
  var p = dtpParse(iso);
  if (!p) return true;
  var norm = dtpYmd(p.y, p.m, p.d);
  if (norm < dtpTodayYmd()) return true;
  return new Date(p.y, p.m - 1, p.d).getDay() === 0;
}
/** 「지우기」 버튼 — 선택 입력(#todoDue · #prDate · #exEnd)만 */
function dtpCanClear(inp){
  if (inp && inp.classList && (inp.classList.contains('prstartin') || inp.classList.contains('rsdin'))) return true;   // v114 — 수업 시작일
  return !!(inp && inp.id && DTP_CLEARABLE[inp.id]);
}
function dtpIsTouch(){
  try {
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none)').matches) return true;
  } catch (e0) {}
  return false;
}

/* ───────────── 점(dot) — 이미 메모리에 있는 S.todos(할일 마감일) · S.prospects(예비생 상담일)만 읽습니다 (추가 API 0회) ─────────────
 * v101 — v100 의 학사일정(S.exams 보라 점 has-ex) · 보강(S.extras 민트 점 has-mk) 표시는 달력에서 전부 제거했습니다.
 *   · 할일 : S.todos(공통 + 지금 선생님 할일) 중 완료(done)가 아닌 항목의 due('YYYY-MM-DD') → 앰버 점 has-todo (#d97706)
 *   · 상담 : 지금 선생님의 S.prospects[S.t] 중 상태가 '상담예정'(빈 값은 기본값 상담예정)인 항목의 consultDate → 민트 점 has-pr (#0d9488)
 *            상담완료 · 등록 · 보류 는 달력에 찍지 않습니다. */
/** 할일이 아직 안 끝났나 — status 가 done 이 아니고 done 플래그도 0 */
function dtpTodoOpen(x){
  if (!x) return false;
  var st = String(x.status == null ? '' : x.status).trim();
  if (st === 'done') return false;
  if (st === 'todo' || st === 'doing') return true;
  return !x.done;
}
/** 그 날짜가 마감일(due)인 미완료 할일 — S.todos ({id, scope, title, memo, due, star, status, done, doneAt, created}) */
function dtpDateTodos(iso){
  var out = [];
  if (!iso) return out;
  var list = (typeof S !== 'undefined' && S && S.todos) ? S.todos : [];
  for (var i = 0; i < list.length; i++){
    if (list[i] && dtpTodoOpen(list[i]) && dtpNormIso(list[i].due) === iso) out.push(list[i]);
  }
  return out;
}
/** 상담 상태 — 달력에는 '상담예정'(값이 비어 있을 때의 기본 상태 포함)만 표시 */
function dtpProspectOpen(x){
  if (!x) return false;
  var st = String(x.status == null ? '' : x.status).trim();
  return st === '' || st === '상담예정';
}
/** 지금 선생님의 예비생·상담 목록 — S.prospects 는 { 선생님: [항목] } (배열이면 그대로) */
function dtpProspectList(){
  var m = (typeof S !== 'undefined' && S) ? S.prospects : null;
  if (!m) return [];
  if (Object.prototype.toString.call(m) === '[object Array]') return m;
  var t = S.t || '';
  return (t && m[t]) ? m[t] : [];
}
/** 그 날짜가 상담일(consultDate)인 상담예정 예비생 — 항목은 {id, name, school, grade, consultDate, consultTime, wish, phone, memo, status, ...} */
function dtpDateProspects(iso){
  var out = [];
  if (!iso) return out;
  var list = dtpProspectList();
  for (var i = 0; i < list.length; i++){
    if (list[i] && dtpProspectOpen(list[i]) && dtpNormIso(list[i].consultDate) === iso) out.push(list[i]);
  }
  return out;
}
/** 그 달 격자에 찍을 점 지도 — { todo: { 'YYYY-MM-DD': 1 }, pr: { … } } (월 이동 때마다 한 번만 계산) */
function dtpDotMap(){
  var todo = {}, pr = {}, i, d;
  var list = (typeof S !== 'undefined' && S && S.todos) ? S.todos : [];
  for (i = 0; i < list.length; i++){
    if (!list[i] || !dtpTodoOpen(list[i])) continue;
    d = dtpNormIso(list[i].due);
    if (d) todo[d] = 1;
  }
  var plist = dtpProspectList();
  for (i = 0; i < plist.length; i++){
    if (!plist[i] || !dtpProspectOpen(plist[i])) continue;
    d = dtpNormIso(plist[i].consultDate);
    if (d) pr[d] = 1;
  }
  return { todo: todo, pr: pr };
}
/** 하단 한 줄 요약 — '12.23(수) · 할일 1 · 상담 1' / '12.26(토) · 할일 1건 · 보람외출' / '12.23(수) · 상담 1건 · 이혜강' · 아무것도 없는 날은 '' (빈 칸) */
function dtpDaySummary(iso){
  var p = dtpParse(iso);
  if (!p) return '';
  var norm = dtpYmd(p.y, p.m, p.d);
  var wd = DTP_DOW[new Date(p.y, p.m - 1, p.d).getDay()];
  var head = p.m + '.' + p.d + '(' + wd + ')';
  var td = dtpDateTodos(norm);
  var pr = dtpDateProspects(norm);
  if (!td.length && !pr.length) return '';
  if (td.length && pr.length) return head + ' · 할일 ' + td.length + ' · 상담 ' + pr.length;
  if (td.length){
    var t1 = (td.length === 1) ? String(td[0].title || '').trim() : '';
    return head + ' · 할일 ' + td.length + '건' + (t1 ? ' · ' + t1 : '');
  }
  var p1 = (pr.length === 1) ? String(pr[0].name || '').trim() : '';
  return head + ' · 상담 ' + pr.length + '건' + (p1 ? ' · ' + p1 : '');
}

/* ───────────── v102 — 날짜 칸 한글 표시 'YYYY.MM.DD(요일)' ─────────────
 *   · 표시 형식: 값이 'YYYY-MM-DD' 이면 `2026.12.23(수)` · 빈 값('')이면 회색 안내(마감일 · 상담일 · 종료일 · 날짜 선택)
 *   · input 은 그대로 <input type="date"> — 값('YYYY-MM-DD')·id·class·input/change 이벤트가 모두 원래대로 동작합니다.
 *   · JS 가 el.value = '2026-12-23' 로 직접 바꾸는 곳(오늘 버튼 · 모달 열기 · 부팅 초기화 · 지우기)도 절대 어긋나지 않게
 *     ① HTMLInputElement.prototype.value setter 를 가볍게 감싸고 ② input/change(캡처) 이벤트 ③ dtpSyncAll()(열기·리사이즈·0.5초)
 *     ④ MutationObserver(동적 .gbdate) 로 표시를 맞춥니다. */
/** 날짜 문자열 → 'YYYY.MM.DD(요일)' (예: 2026-12-23 → 2026.12.23(수)) · 비었거나 없는 날짜면 '' */
function dtpFmt(iso){
  var p = dtpParse(iso);
  if (!p) return '';
  var wd = DTP_DOW[new Date(p.y, p.m - 1, p.d).getDay()];
  return p.y + '.' + dtpPad2(p.m) + '.' + dtpPad2(p.d) + '(' + wd + ')';
}
/** 빈 값일 때 보여 줄 문구 — #todoDue 마감일 · #prDate 상담일 · #exEnd 종료일 · 기본 날짜 선택 */
function dtpPh(inp){
  if (inp && inp.id && DTP_PH[inp.id]) return DTP_PH[inp.id];
  if (inp && inp.classList && (inp.classList.contains('prstartin') || inp.classList.contains('rsdin'))) return '수업 시작일';   // v114
  return DTP_DEFAULT_PH;
}
/** 날짜 칸 위 표시(.dtp-disp)를 값에 맞춰 갱신 — 바뀐 게 있으면 true */
function dtpSyncEl(inp){
  if (!inp || !inp.__dtpDisp) return false;
  var v = String(inp.value == null ? '' : inp.value);
  if (inp.__dtpLast === v) return false;
  inp.__dtpLast = v;
  var disp = inp.__dtpDisp;
  var txt = dtpFmt(v);
  if (txt){
    disp.textContent = txt;
    disp.className = 'dtp-disp';
  } else {
    disp.textContent = dtpPh(inp);
    disp.className = 'dtp-disp empty';
  }
  return true;
}
/** 날짜 칸을 .dtp-wrap 으로 감싸고 .dtp-disp 를 붙입니다 (이미 붙어 있으면 값만 맞춤) */
function dtpEnhance(inp){
  if (!dtpIsDateInput(inp)) return null;
  if (inp.__dtpDisp && inp.__dtpWrap && inp.parentNode === inp.__dtpWrap){
    dtpSyncEl(inp);
    return inp.__dtpDisp;
  }
  var par = inp.parentNode;
  if (!par || !par.insertBefore || !par.appendChild) return null;
  var doc = inp.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc || !doc.createElement) return null;
  var wrap = doc.createElement('span');
  wrap.className = 'dtp-wrap';
  var disp = doc.createElement('span');
  disp.className = 'dtp-disp';
  disp.setAttribute('aria-hidden', 'true');
  par.insertBefore(wrap, inp);
  wrap.appendChild(inp);
  wrap.appendChild(disp);
  inp.__dtpWrap = wrap;
  inp.__dtpDisp = disp;
  inp.__dtpLast = null;
  dtpSyncEl(inp);
  return disp;
}
/** 문서 안 모든 날짜 칸을 감싸고(새로 생긴 .gbdate 포함) 값에 맞춰 동기화 — 값이 그대로면 아무것도 안 함 */
function dtpSyncAll(){
  if (typeof document === 'undefined' || !document.querySelectorAll) return 0;
  var list;
  try { list = document.querySelectorAll('input[type="date"]'); } catch (e) { return 0; }
  var n = 0;
  for (var i = 0; i < list.length; i++){
    if (dtpEnhance(list[i])) n++;
  }
  return n;
}
/** HTMLInputElement.prototype.value setter 를 가볍게 감싸 — JS 가 el.value = '2026-12-23' 로 직접 바꿔도 표시가 바로 따라갑니다 */
function dtpHookValue(proto){
  try {
    if (!proto) return false;
    var desc = Object.getOwnPropertyDescriptor ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
    if (!desc || typeof desc.get !== 'function' || typeof desc.set !== 'function') return false;
    if (desc.set.__dtp) return false;      // 이미 감쌌음
    var wrapped = function(v){
      desc.set.call(this, v);
      try { if (this && dtpIsDateInput(this)) dtpSyncEl(this); } catch (e0) {}
    };
    wrapped.__dtp = 1;
    Object.defineProperty(proto, 'value', { configurable: true, enumerable: !!desc.enumerable, get: desc.get, set: wrapped });
    return true;
  } catch (e) { return false; }
}
function dtpInstallValueHook(){
  try {
    if (typeof HTMLInputElement !== 'undefined' && HTMLInputElement && HTMLInputElement.prototype) return dtpHookValue(HTMLInputElement.prototype);
  } catch (e0) {}
  return false;
}
/** 새로 그려지는 .gbdate(보강 관리 모달)를 자동으로 감싸고 동기화 — MutationObserver */
function dtpObserve(){
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.body) return false;
  if (dtpObserve.done) return true;
  dtpObserve.done = true;
  try {
    var mo = new MutationObserver(function(muts){
      var i, j, k, m, nd, list, added;
      for (i = 0; i < muts.length; i++){
        m = muts[i];
        added = (m && m.addedNodes) || [];
        for (j = 0; j < added.length; j++){
          nd = added[j];
          if (!nd || nd.nodeType !== 1) continue;
          if (dtpIsDateInput(nd)){ dtpEnhance(nd); continue; }
          if (nd.querySelectorAll){
            try { list = nd.querySelectorAll('input[type="date"]'); } catch (e0) { list = []; }
            for (k = 0; k < list.length; k++) dtpEnhance(list[k]);
          }
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    DTP.mo = mo;
    return true;
  } catch (e) { return false; }
}
/** v102 시작 — 값 setter 감싸기 · 기존 9곳 감싸기 · 동적 .gbdate 관찰 · 0.5초 가벼운 재확인 */
function dtpInitDisplay(){
  dtpInstallValueHook();
  try { dtpSyncAll(); } catch (e0) {}
  dtpObserve();
  if (typeof setInterval === 'function'){
    try {
      setInterval(function(){
        try { if (!(typeof document !== 'undefined' && document.hidden)) dtpSyncAll(); } catch (e1) {}
      }, 500);
    } catch (e2) {}
  }
  return true;
}

/* ───────────── 팝업 DOM (처음 열 때 한 번만 만듭니다) ───────────── */
function dtpEnsure(){
  if (DTP.ready) return true;
  if (typeof document === 'undefined' || !document.body) return false;
  var back = document.createElement('div');
  back.className = 'dtp-back hidden';
  back.setAttribute('id', 'dtpBack');
  back.setAttribute('aria-hidden', 'true');
  var pop = document.createElement('div');
  pop.className = 'dtp-pop hidden';
  pop.setAttribute('id', 'dtpPop');
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', '날짜 선택');
  pop.innerHTML =
    '<div class="dtp-head">' +
      '<button type="button" class="dtp-nav" data-dtp="prev" aria-label="이전 달">‹</button>' +
      '<div class="dtp-title"></div>' +
      '<button type="button" class="dtp-nav" data-dtp="next" aria-label="다음 달">›</button>' +
    '</div>' +
    '<div class="dtp-dow" aria-hidden="true"><span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="sat">토</span></div>' +
    '<div class="dtp-grid"></div>' +
    '<div class="dtp-info">' +
      '<span class="dtp-leg todo"><i class="todo"></i>할일</span>' +
      '<span class="dtp-leg pr"><i class="pr"></i>상담</span>' +
      '<span class="dtp-sum"></span>' +
    '</div>' +
    '<div class="dtp-foot">' +
      '<button type="button" class="dtp-btn dtp-today" data-dtp="today">오늘</button>' +
      '<button type="button" class="dtp-btn dtp-clr" data-dtp="clear">지우기</button>' +
      '<span class="dtp-sp"></span>' +
      '<button type="button" class="dtp-btn ghost" data-dtp="close">닫기</button>' +
    '</div>';
  document.body.appendChild(back);
  document.body.appendChild(pop);
  back.addEventListener('click', function(){ dtpClose(); });
  pop.addEventListener('click', dtpOnClick);
  var grid = pop.querySelector('.dtp-grid');
  if (grid && grid.addEventListener) grid.addEventListener('mouseover', dtpOnOver);
  DTP.back = back; DTP.pop = pop;
  DTP.ready = true;
  return true;
}

function dtpOnClick(e){
  var t = e && e.target;
  if (!t) return;
  var actBtn = t.closest ? t.closest('[data-dtp]') : null;
  if (actBtn){
    var act = (actBtn.getAttribute && actBtn.getAttribute('data-dtp')) || (actBtn.dataset && actBtn.dataset.dtp) || '';
    dtpAct(act);
    return;
  }
  var cell = t.closest ? t.closest('[data-iso]') : null;
  if (cell){
    if (cell.disabled || (cell.classList && cell.classList.contains('off'))) return;
    var iso = (cell.getAttribute && cell.getAttribute('data-iso')) || (cell.dataset && cell.dataset.iso) || '';
    dtpPick(iso);
  }
}
function dtpOnOver(e){
  if (dtpIsTouch()) return;      // 터치 기기는 탭 뒤 엉뚱한 칸에 mouseover 가 오므로 요약은 선택 날짜 그대로 둡니다
  var t = e && e.target;
  if (!t || !t.closest) return;
  var cell = t.closest('[data-iso]');
  if (!cell) return;
  var iso = (cell.getAttribute && cell.getAttribute('data-iso')) || '';
  if (!iso || iso === DTP.hover) return;
  DTP.hover = iso;
  dtpPaintInfo();
}

/** 격자 · 제목 · 버튼 상태를 다시 그립니다 (순수 DOM 조작) */
function dtpRender(){
  var pop = DTP.pop;
  if (!pop) return false;
  var v = dtpViewOf(DTP.view);
  var title = pop.querySelector('.dtp-title');
  if (title) title.textContent = v.y + '년 ' + v.m + '월';
  var grid = pop.querySelector('.dtp-grid');
  if (!grid) return false;
  var cells = dtpMonthCells(DTP.view);
  var dots = dtpDotMap();
  var today = dtpTodayYmd();
  var html = '', i, c, cls, dis, td, pr, aria;
  for (i = 0; i < cells.length; i++){
    c = cells[i];
    cls = 'dtp-d';
    if (c.out) cls += ' out';
    if (c.sun) cls += ' sun';
    if (c.sat) cls += ' sat';
    if (c.iso === today) cls += ' today';
    if (c.iso === DTP.sel) cls += ' sel';
    dis = dtpDisabledFor(DTP.input, c.iso);
    td = !!dots.todo[c.iso];
    pr = !!dots.pr[c.iso];
    if (dis) cls += ' off';
    if (td) cls += ' has-todo';
    if (pr) cls += ' has-pr';
    aria = v.y + '년 ' + v.m + '월 ' + c.d + '일' + (c.out ? (c.iso < DTP.view + '-01' ? ' 이전 달' : ' 다음 달') : '') + (dis ? ' — 선택 불가' : '');
    html += '<button type="button" class="' + cls + '" data-iso="' + c.iso + '" aria-label="' + aria + '"' +
      (dis ? ' disabled aria-disabled="true"' : '') +
      (c.iso === DTP.sel ? ' aria-pressed="true"' : '') + '>' +
      '<span class="dtp-dn">' + c.d + '</span>' +
      ((td || pr) ? '<span class="dtp-dots">' + (td ? '<i class="todo"></i>' : '') + (pr ? '<i class="pr"></i>' : '') + '</span>' : '') +
      '</button>';
  }
  grid.innerHTML = html;
  var clr = pop.querySelector('.dtp-clr');
  if (clr) clr.classList[dtpCanClear(DTP.input) ? 'remove' : 'add']('hidden');
  var tb = pop.querySelector('.dtp-today');
  if (tb) tb.disabled = dtpDisabledFor(DTP.input, today);
  dtpPaintInfo();
  return true;
}
function dtpPaintInfo(){
  var pop = DTP.pop;
  if (!pop) return;
  var sum = pop.querySelector('.dtp-sum');
  var txt = dtpDaySummary(DTP.hover || DTP.sel || dtpTodayYmd());
  if (sum){ sum.textContent = txt; sum.title = txt; }
  var dm = dtpDotMap();
  var hasTodo = Object.keys(dm.todo).length > 0, hasPr = Object.keys(dm.pr).length > 0;
  var lt = pop.querySelector('.dtp-leg.todo'), lp = pop.querySelector('.dtp-leg.pr');
  if (lt) lt.classList[hasTodo ? 'remove' : 'add']('hidden');
  if (lp) lp.classList[hasPr ? 'remove' : 'add']('hidden');
}

/** PC: input 바로 아래 팝오버 — 오른쪽·아래가 모자라면 왼쪽·위로 뒤집어 잘림 0px */
function dtpPosition(){
  var pop = DTP.pop, inp = DTP.input;
  if (!pop) return;
  if (!inp || !inp.getBoundingClientRect || !pop.getBoundingClientRect) return;
  var vw = (typeof window !== 'undefined' && window.innerWidth) || (document.documentElement && document.documentElement.clientWidth) || 1024;
  var vh = (typeof window !== 'undefined' && window.innerHeight) || (document.documentElement && document.documentElement.clientHeight) || 768;
  var r = inp.getBoundingClientRect();
  var pr = pop.getBoundingClientRect();
  var pw = pr.width || 300, ph = pr.height || 380;
  var gap = 6, pad = 8;
  var left = r.left, top = r.bottom + gap;
  var flippedX = false, flippedY = false;
  if (left + pw > vw - pad){ left = vw - pad - pw; flippedX = true; }
  if (left < pad) left = pad;
  if (top + ph > vh - pad){
    var above = r.top - gap - ph;
    if (above >= pad){ top = above; flippedY = true; }
    else { top = Math.max(pad, vh - pad - ph); }
  }
  if (top < pad) top = pad;
  pop.style.left = Math.round(left) + 'px';
  pop.style.top = Math.round(top) + 'px';
  DTP.lastPos = { left: Math.round(left), top: Math.round(top), w: Math.round(pw), h: Math.round(ph), flippedX: flippedX, flippedY: flippedY, vw: vw, vh: vh };
}

/* ───────────── 열기 · 닫기 · 고르기 ───────────── */
function dtpOpen(input){
  if (!input) return false;
  if (!dtpEnsure()) return false;
  dtpSyncEl(input);
  DTP.input = input;
  DTP.sel = dtpNormIso(input.value);
  DTP.view = dtpViewOfDate(DTP.sel || dtpTodayYmd());
  DTP.hover = '';
  DTP.open = true;
  DTP.openedAt = (new Date()).getTime();
  if (DTP.pop) DTP.pop.classList.remove('hidden');
  if (DTP.back) DTP.back.classList.remove('hidden');
  dtpRender();
  dtpPosition();
  try { if (document.documentElement && document.documentElement.classList) document.documentElement.classList.add('dtp-on'); } catch (e0) {}
  if (!dtpIsTouch()){
    try { if (input.focus) input.focus({ preventScroll: true }); } catch (e1) {}
  }
  return true;
}
function dtpClose(){
  var was = DTP.open;
  DTP.open = false;
  if (DTP.pop) DTP.pop.classList.add('hidden');
  if (DTP.back) DTP.back.classList.add('hidden');
  try { if (document.documentElement && document.documentElement.classList) document.documentElement.classList.remove('dtp-on'); } catch (e0) {}
  DTP.hover = '';
  DTP.input = null;
  return was;
}
/** input.value 를 바꾸고 실제 input · change 이벤트를 보냅니다 — 기존 핸들러가 그대로 동작 */
function dtpSetValue(input, iso){
  if (!input) return;
  input.value = iso;
  try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
  try { input.dispatchEvent(new Event('change', { bubbles: true })); } catch (e1) {}
}
/** 날짜 고르기 — .gbdate 규칙에 걸리면 false (값·이벤트 없음) */
function dtpPick(iso){
  var inp = DTP.input;
  var p = dtpParse(iso);
  if (!inp || !p) return false;
  var norm = dtpYmd(p.y, p.m, p.d);
  if (dtpDisabledFor(inp, norm)) return false;
  DTP.sel = norm;
  dtpSetValue(inp, norm);
  dtpClose();
  return true;
}
function dtpAct(act){
  if (!DTP.open || !DTP.input) return false;
  if (act === 'prev'){ DTP.view = dtpViewAdd(DTP.view, -1); DTP.hover = ''; dtpRender(); return true; }
  if (act === 'next'){ DTP.view = dtpViewAdd(DTP.view, 1); DTP.hover = ''; dtpRender(); return true; }
  if (act === 'today'){ return dtpPick(dtpTodayYmd()); }
  if (act === 'clear'){
    if (!dtpCanClear(DTP.input)) return false;
    var inp = DTP.input;
    DTP.sel = '';
    dtpSetValue(inp, '');
    dtpClose();
    return true;
  }
  if (act === 'close'){ dtpClose(); return true; }
  return false;
}

/* ───────────── 문서 한 곳에서 이벤트 위임 (동적 .gbdate 포함 모든 input[type=date]) ───────────── */
function dtpBind(){
  if (typeof document === 'undefined' || !document.addEventListener) return false;
  if (dtpBind.done) return true;
  dtpBind.done = true;

  /* ① mousedown — 브라우저 기본 달력 팝업·포커스 이동을 막고 자체 달력만 엽니다 */
  document.addEventListener('mousedown', function(e){
    if (dtpDateInputFrom(e)){ e.preventDefault(); }
  }, true);

  /* ② click — date input 클릭이면 자체 달력 열기(같은 칸을 다시 누르면 닫기) · 바깥 클릭이면 닫기 */
  document.addEventListener('click', function(e){
    var inp = dtpDateInputFrom(e);
    if (inp){
      e.preventDefault();
      var now = (new Date()).getTime();
      if (DTP.open && DTP.input === inp){
        if (now - DTP.openedAt > 350) dtpClose();
      } else {
        dtpOpen(inp);
      }
      return;
    }
    if (!DTP.open) return;
    var t = e.target;
    if (DTP.pop && DTP.pop.contains && DTP.pop.contains(t)) return;
    dtpClose();
  }, false);

  /* ③ focusin — 터치 기기(iOS Safari 등)에서 포커스로 기본 피커가 열릴 때 막고 자체 달력을 엽니다 */
  document.addEventListener('focusin', function(e){
    var inp = dtpDateInputFrom(e);
    if (!inp || !dtpIsTouch()) return;
    try { if (inp.blur) inp.blur(); } catch (e0) {}
    if (DTP.open && DTP.input === inp) return;
    dtpOpen(inp);
    DTP.openedAt = (new Date()).getTime();
  }, true);

  /* ④ keydown — Esc 닫힘(포커스 되돌림) · 날짜 칸에서 Enter/Space/↓ 로 열기 */
  document.addEventListener('keydown', function(e){
    var k = (e && e.key) || '';
    if (k === 'Escape' || k === 'Esc'){
      if (DTP.open){
        var back = DTP.input;
        e.preventDefault();
        /* 달력만 먼저 닫습니다 — 뒤의 모달 Esc 닫힘(90-events.js)까지 이어지지 않게 */
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        if (e.stopPropagation) e.stopPropagation();
        dtpClose();
        if (back && back.focus){ try { back.focus(); } catch (e0) {} }
      }
      return;
    }
    var inp = dtpDateInputFrom(e);
    if (inp && (k === 'Enter' || k === ' ' || k === 'Spacebar' || k === 'ArrowDown')){
      e.preventDefault();
      dtpOpen(inp);
    }
  }, false);

  /* ④-b v102 — input/change(캡처) 이벤트가 나면 표시를 값에 맞춥니다 (직접 대입·네이티브 변경 모두) */
  document.addEventListener('input', function(e){
    var inp = dtpDateInputFrom(e);
    if (inp) dtpSyncEl(inp);
  }, true);
  document.addEventListener('change', function(e){
    var inp = dtpDateInputFrom(e);
    if (inp) dtpSyncEl(inp);
  }, true);

  /* ⑤ 스크롤·화면 크기 변경 — 위치가 어긋나지 않게 닫거나 다시 붙입니다 */
  if (typeof window !== 'undefined' && window.addEventListener){
    window.addEventListener('scroll', function(){ if (DTP.open) dtpClose(); }, true);
    window.addEventListener('resize', function(){ if (DTP.open) dtpPosition(); try { dtpSyncAll(); } catch (eR) {} });
  }
  return true;
}

try { dtpBind(); } catch (eDtpBind) {}
try { dtpInitDisplay(); } catch (eDtpInit) {}
