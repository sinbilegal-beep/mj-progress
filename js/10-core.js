/* 10-core.js
 * 상태(S)와 공용 도우미 — 모든 화면이 쓰는 값·키·초성·날짜 도우미
 */
/* ───────────────────────── 상태 ─────────────────────────
 * 모든 화면은 S(메모리 캐시)에서 즉시 그립니다. 서버는 첫 로딩과 저장에만 씁니다.
 *   S.teachers : 선생님DB 목록 (상단 선생님 선택)
 *   S.allDays  : 선생님 → {요일:[이름]}  (요일별 명단 전체)
 *   S.byT      : 선생님 → [기록]        (누적기록 전체를 선생님별로 나눠 둔 것)
 *   S.t        : 지금 화면의 선생님 — 바꾸면 위 캐시에서 0ms로 다시 그립니다
 *   S.recs     : 지금 선생님의 기록 [{date,name,content,note,teacher}]
 *   S.idx      : 이름 → 기록 목록(날짜 내림차순)
 *   S.stat     : 이름 → {count, absent, lastDate, ...}
 *   S.sum      : v32 선생님 → 이름 → {c, a, last, m:{'YYYY-MM':건수}} (서버 요약 — 조회 탭 숫자)
 *   S.slim     : v32 경량 부팅 여부 — true 면 학생별 전체 기록은 조회할 때 apiHist 로 받아 옵니다
 *   S.days     : 요일 → [이름]  (지금 선생님 반)
 *   S.drafts   : '선생님|날짜|이름' → {content, note}  (아직 저장하지 않은 입력)
 */
var DAYS = ['월','화','수','목','금','토'];
var DOW = ['일','월','화','수','목','금','토'];
var TKEY = 'mj_teacher_v8';   // 마지막으로 고른 선생님 (이 PC에 기억)

var S = {
  boot: null,
  role: 'admin',         // v125 — 이 토큰의 역할 ('admin' | 'teacher'). 화면 숨김용일 뿐 실제 권한은 서버가 강제합니다
  authTeacher: '',       // v125 — teacher 역할일 때 본인 이름 (원장은 '')
  teachersMeta: [],      // v125 — 선생님DB 메타 [{name, role, roleLabel, hasPin, active}] (PIN 해시 없음)
  t: '',
  teachers: [],
  allDays: {},
  slots: {},     // 선생님 → {이름: {요일:그 요일 1·2부 이름표|''}} — 시간대 (v22, 학생DB 요일 칸)
  orders: {},    // 선생님 → [이름, …] 반 순서 (v20, 학생DB '순서' 열)
  schools: {},   // 선생님 → {이름: {school, grade}} — 학생DB J·K열 (v24)
  exams: [],     // 📅 학사일정 — [{row, school, grade, kind, title, start, end, math, subject, memo}] (v24)
  books: {},     // 📚 학교교재 — {학교: {book, sub, memo}} (v29)
  bookToc: { subjects: [], units: {} }, // 📊 개념노트 목차 — {subjects:[과목], units:{과목:[{no,major,mid,page}]}} (v41)
  bookProg: {},  // 📊 단원 진도 — {선생님:{학생:{과목:{순번:'done'|'ing'}}}} (v41)
  bookProgAt: {},// 📊 과목별 마지막 수정일시 — {선생님:{학생:{과목:'YYYY-MM-DD HH:mm'}}}} (v43)
  bookUnitAt: {},// 📊 단원별 완료 날짜 — {선생님:{학생:{과목:{순번:'YYYY-MM-DD HH:mm'}}}} (v57)
  noteLinks: {}, // 🔗 학부모용 진도표 토큰 — {선생님:{학생:토큰}} (v45) · v122 — 기간(기본 7일)의 만료 시각 포함 토큰
  pvLinks: {},   // v122 — 🔗 기간별 진도표 토큰 — {선생님:{학생:{'3':토큰, '7':…, '30':…, '0':…}}} (apiParentLink 발급 · 메모리만)
  noteLazy: 'idle',  // v73 — 개념노트 지연 묶음(apiNoteLinksAll) 상태: 'idle' | 'busy' | 'ready' | 'error'
  noteWait: [],      // v73 — 지연 묶음을 기다리는 콜백
  extras: [],    // 🕒 보강예약 (서버) — [{date, teacher, name, slot, day}] 오늘 이후만 (v26)
  ttF: '전체',   // 🕒 시간표 탭 선생님 필터 ('전체' | 선생님 이름)
  ttAllQ: '',        // v66 — 🕒 시간표 옆 「학원생 전체 목록」 검색어 (이름·초성·학교)
  ttAllByTeacher: false, // v68 — 선생님별 묶기 토글 (기본 OFF). 켜면 선생님DB 순서로 묶고 안에서 ttAllSort·ttAllDir 적용
  ttAllSort: 'name', // v68 — 정렬 ('name' 가나다순 | 'grade' 학년순 — v69 중1→중3→고1→고3)
  ttAllDir: 'asc',   // v67 — 정렬 방향 ('asc' 오름차순 ↑ | 'desc' 내림차순 ↓)
  ttAllWon: false,   // v66 — 휴원생 포함 보기 (기본 숨김)
  examLv: '전체', // 학사일정 탭 학교급 필터 ('전체' | '고등학교' | '중학교') — v26
  examF: '전체', // 학사일정 탭 구분 필터
  examDate: '',  // 학사일정 탭 기준일
  examOpen: {},  // 학사일정 탭에서 펼친 학교 (v25 — 기본은 접힘)
  exRow: 0,      // 편집 중인 학사일정 행 (0 = 새 일정)
  ddOpen: false, // 입력 화면 D-day 바 펼침 (v24 — 기본은 요약 한 줄로 접힘)
  byT: {},
  recs: [],
  idx: {},
  stat: {},
  part: {},      // 방금 받아 둔 기록만으로 센 통계 (요약이 없을 때 쓰는 값)
  sum: null,     // v32 — 서버 요약 {선생님: {이름: {c,a,last,m}}}
  slim: false,   // v32 — 경량 부팅(전체 기록은 지연 로드)
  adj: {},       // v32 — 저장 직후 요약 숫자에 더할 보정 {선생님: {이름: {c,a,m}}}
  histAll: {},   // v32 — 이름 → true (그 학생 전체 기록을 받아 둠)
  hmon: {},      // v32 — 이름 → {월: true} (그 달 기록을 받아 둠)
  histBusy: {},  // v32 — '이름|월' 요청 진행 중
  histFull: {},  // v33 — 선생님 → true (그 선생님 누적기록 전체를 받아 둠 = 조회는 서버 없이 0ms)
  histHv: '',    // v33 — 받아 둔 이력의 서버 캐시 세대 (부팅 응답의 hv 와 비교)
  histPre: 0,    // v33 — 백그라운드 apiHistAll 진행 중 (1이면 조회는 이 응답을 기다립니다)
  histDone: 0,   // v33 — 이번에 연 뒤 apiHistAll 을 이미 한 번 불렀는지
  histWait: [],  // v33 — 프리로드가 끝나면 다시 그릴 콜백
  dayLoad: {},   // v32 — '선생님|날짜' → true (그 날짜 기록을 받아 둠)
  today: '',     // v32 — 서버 기준 오늘 (오늘·앞으로 날짜는 부팅 데이터로 충분)
  dayBusy: {},   // v32 — '선생님|날짜' 요청 진행 중
  days: {},
  students: [],
  date: '',
  day: null,
  slotF: 'all',  // 입력 탭 시간대 필터 ('all' | 그 요일 1부 이름표 | 2부 이름표 | '미지정') — v22
  extra: {},     // '선생님|날짜' → [{n:'이름', s:그 요일 이름표|''}] 오늘만(보강) — v22
  drafts: {},
  sel: {},
  tx: {},
  current: null,
  mon: null,     // 조회 탭에서 고른 월 ('YYYY-MM' | 'all') — 학생을 바꾸면 그 학생의 최근 월로
  outOpen: false, // 조회 탭 왼쪽 '명단 밖 학생' 펼침 상태
  rosterNewOpen: true,  // 👥 명단 관리 '🌱 신입생' 펼침 상태 — 기본 펼침
  rosterWonOpen: false, // 👥 명단 관리 '⏸️ 휴원생' 펼침 상태 — 기본 접힘
  prospects: {},         // v85 — 선생님 → [🎯 예비생·상담 항목] (명단 관리 🎯 탭을 열 때 지연 조회 · 부팅 응답에는 없음)
  // v86 — 예비생·상담 저장/삭제/등록 응답의 todos 로 S.todos(S.todoByT·상단 배지·할일 뷰)를 즉시 갱신합니다
  // v87 — 예비생 저장·상태·삭제는 서버 응답을 기다리지 않고 화면부터 반영(낙관적 UI · PR.q 큐 · PR.base 확정본)
  statuses: {},         // v37 — 선생님 → 학생 → '신입'|'휴원' (상태가 적힌 학생만)
  startDates: {},       // v114 — 📅 선생님 → 학생 → 수업시작일 'YYYY-MM-DD' (시작일이 적힌 학생만 · 비면 바로 시작)
  specialMode: 'ON',    // v55 — ❄️ 방학특강 모드 ON/OFF (설정 시트 specialMode — 기본 ON)
  special: {},          // v55 — 선생님 → 학생 → {on:true, days:['월','수']} (특강 수강생·특강 요일)
  specialSched: {},     // v110 — ❄️ 특강 일정표 — 선생님 → [{date, student, kind:'정규'|'보강', status:'예정'|'결석', memo}] (부팅 응답 · apiSpecialSchedSave)
  miracleSched: [],     // v149 — 🌅 미라클모닝 통합 일정표 — [{date, name, teacher, status:'예정'|'출석'|'결석'|'지각', memo}] (부팅 응답 · apiMiracleSave · 정현+민지애 한 달력)
  ttSub: 'reg',         // v110 — 🕒 시간표 탭 서브탭 ('reg' 정규 시간표 | 'sp' ❄️ 특강 일정표 | v149 'mm' 🌅 미라클모닝) · v151 서브탭 순서 mm → sp → reg · 기본 열림 reg 그대로
  mmMon: '',            // v149 — 🌅 미라클모닝 주간 보기 첫 날의 월요일 'YYYY-MM-DD' (빈 값이면 2027-01-04 개강주)
  mmOne: false,         // v149 — 🌅 1·2월 한눈에 보기 · v151 미라클모닝만 단독 (8주 두 블록 · 넓은 미라클 칸)
  spOne: false,         // v151 — ❄️ 특강 1·2월 한눈에 보기 (특강만 8주 두 블록 · 정현+민지애 통합 · S.ttF 필터)
  spSchedMon: '',       // v110 — ❄️ 특강 일정표 4주 첫 주의 월요일 'YYYY-MM-DD' (빈 값이면 이번 주)
  files: {},            // v77 — '선생님|학생' → {state:'busy'|'ready'|'error', enabled, files:[...]} (📁 학생 자료함 · 지연 로딩)
  fileUp: {},           // v77 — '선생님|학생' → {name, size} (지금 올리는 중인 파일)
  filePub: {},          // v77 — '선생님|학생' → true (올리기 전 「학부모 공개」 체크 상태)
  tlOnlyTest: false,    // 🔍 학생별 진도 조회 '📝 일일테스트만 보기' 필터 (학생을 바꿔도 유지)
  lastSync: 0,
  msgs: {},      // '선생님|날짜|이름' → {t: 고친 문자 문구, s: 만들 때의 기록 내용}
  msgV: {},      // '선생님|날짜|이름' → ↺ 다른 멘트로 넘긴 횟수
  msgCat: {},    // '선생님|날짜|이름' → 카드에서 고른 문구 칩(성격)
  msgTone: 'auto', // 툴바에서 고른 전체 문구 분위기
  copied: {},    // '선생님|날짜|이름' → 복사 완료 표시
  msgNote: {},   // '선생님|날짜|이름' → 카드에서 적은 「전달 한 줄」 (• 안내 :) — v39
  msgSch: {},    // '선생님|날짜|이름' → 0 이면 학교 일정 줄을 뺍니다 (기본 포함) — v39
  msgRate: {},    // '선생님|날짜|이름' → 0 이면 개념노트 진도율 줄을 뺍니다 (기본 포함) — v43
  msgLink: {},    // '선생님|날짜|이름' → 1 이면 학부모용 상세 진도표 링크 줄을 넣습니다 (기본 OFF) — v45
  msgLinkDays: {}, // v122 — '선생님|날짜|이름' → 진도표 링크 열람 기간(3|7|30|0 · 0=상시) — 없으면 7일(기본)
  /* v58 — 📝 할일 · 자유 메모 */
  todos: [],     // 지금 선생님 화면의 할일 — [{id, scope, title, memo, due, star, status, done, doneAt, created}] (공통 + 내 것)
  freeNotes: {}, // { '공통': 글, '정현': 글 } — 구분별 자유 메모
  todoByT: {},   // 선생님 → {todos, notes} (선생님을 바꿔도 다시 받지 않게)
  todoF: 'all',  // 범위 칩 ('all' | 'common' | 'mine')
  todoHideDone: true,   // 완료 숨기기 (목록 보기에서만 · 기본 켜짐)
  todoMemoOpen: {},     // id → true (그 할일의 한 줄 메모를 펼쳐 둠)
  todoView: '',         // v59 — 보기 ('list' 목록 | 'board' 보드) · 빈 값이면 기기에 저장된 것을 읽음
  fnScope: '공통'       // 자유 메모 카드에서 보고 있는 구분 ('공통' | 선생님 이름)
};

function $(s, r){ return (r||document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function esc(s){
  return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function toast(msg, isErr){
  var t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(function(){ t.className = 'toast'; }, 2600);
}
function ymd(d){
  var p = function(n){ return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth()+1) + '-' + p(d.getDate());
}
function hm(d){
  var p = function(n){ return (n < 10 ? '0' : '') + n; };
  return p(d.getHours()) + ':' + p(d.getMinutes());
}
function dshort(s){
  if (!s) return '';
  return String(s).slice(5).replace('-', '.');
}
function dayOfDate(date){
  // 'YYYY-MM-DD' 만 요일로 풉니다 (브라우저마다 다른 날짜 문자열 해석에 기대지 않게)
  var m = String(date || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  var dow = DOW[new Date(+m[1], +m[2] - 1, +m[3]).getDay()];
  return DAYS.indexOf(dow) >= 0 ? dow : null;
}
/* ── v31 접속 잠금: 토큰 보관 & 호출 ───────────────────────────
 * 서버는 마지막 인자로 받은 서명 토큰이 없으면 어떤 데이터도 주지 않습니다.
 * 토큰은 이 기기의 localStorage 에 두어 다음부터는 비밀번호를 묻지 않습니다.
 * (iframe 안에서 저장이 막히면 sessionStorage → 메모리 순서로 떨어집니다)
 */
var AKEY = 'mj_access_v31';
var MEMTOK = '';
function tokGet(){
  if (MEMTOK) return MEMTOK;
  try { var v = localStorage.getItem(AKEY); if (v) return v; } catch(e){}
  try { var v2 = sessionStorage.getItem(AKEY); if (v2) return v2; } catch(e){}
  return '';
}
function tokSet(v){
  MEMTOK = v || '';
  try { localStorage.setItem(AKEY, MEMTOK); } catch(e){}
  try { sessionStorage.setItem(AKEY, MEMTOK); } catch(e){}
}
function tokClear(){
  MEMTOK = '';
  try { localStorage.removeItem(AKEY); } catch(e){}
  try { sessionStorage.removeItem(AKEY); } catch(e){}
  try { authMetaClear(); } catch(eAM) {}   // v125 — 역할 기억도 함께 지웁니다
  bootCacheClear();   // v32 — 잠글 때 마지막 화면 데이터도 함께 지웁니다(보안)
  histCacheClear();   // v33 — 받아 둔 전체 기록도 함께 지웁니다
  nlazyCacheClear();  // v73 — 개념노트 지연 묶음(진도·링크 토큰)도 함께 지웁니다
  try { if (typeof prnCacheClear === 'function') prnCacheClear(); } catch (e) {}   // v92 — 🖨️ 출력보관 기기 캐시도 함께 지웁니다(보안)
  try { if (typeof prosCacheClear === 'function') prosCacheClear(); } catch (e) {}   // v94 — 🎯 예비생·상담 기기 캐시도 함께 지웁니다(보안)
}

/* ── v125 · 🔐 역할(원장 admin / 선생님 teacher) 기기 기억 ─────────────────────
 * 로그인 응답(role·authTeacher)이나 부팅 응답의 값을 localStorage 에 둡니다.
 * 화면 숨김·선생님 선택기 고정에만 쓰고, 실제 권한 강제는 100% 서버 토큰이 합니다. */
var AUTHMETA_KEY = 'mj_authmeta_v125';
function authMetaGet(){
  try {
    var o = JSON.parse(localStorage.getItem(AUTHMETA_KEY) || 'null');
    if (!o || typeof o !== 'object') return { role: 'admin', teacher: '' };
    return { role: (o.role === 'teacher') ? 'teacher' : 'admin', teacher: String(o.teacher || '') };
  } catch(e){ return { role: 'admin', teacher: '' }; }
}
function authMetaSet(role, teacher){
  var next = { role: (role === 'teacher') ? 'teacher' : 'admin', teacher: String(teacher || '') };
  var prev = authMetaGet();
  try { localStorage.setItem(AUTHMETA_KEY, JSON.stringify(next)); } catch(e){}
  /* 역할(또는 teacher)이 바뀌면 남아 있던 옛 화면 캐시를 버립니다 — 원장 캐시가 선생님 화면에 그려지지 않게 */
  if (prev.role !== next.role || prev.teacher !== next.teacher){
    try { bootCacheClear(); } catch(e1){}
    try { histCacheClear(); } catch(e2){}
    try { nlazyCacheClear(); } catch(e3){}
    try { if (typeof prnCacheClear === 'function') prnCacheClear(); } catch(e4){}
    try { if (typeof prosCacheClear === 'function') prosCacheClear(); } catch(e5){}
  }
  return next;
}
function authMetaClear(){ try { localStorage.removeItem(AUTHMETA_KEY); } catch(e){} }
function authIsTeacher(){ return (typeof S !== 'undefined' && S.role === 'teacher'); }
function authIsAdmin(){ return !authIsTeacher(); }

/* ── v33 학생별 전체 이력 캐시 (즉시 조회) ─────────────────────
 * 앱이 화면을 그린 직후 백그라운드에서 apiHistAll 을 딱 한 번 불러 누적기록 전체를
 * 메모리와 localStorage['mj_hist_v33'] 에 둡니다. 그러면 🔍 학생별 진도 조회에서
 * 학생·월을 눌러도 서버를 다시 부르지 않고 0ms 에 걸러 그립니다.
 * 저장·동기화 뒤에는 메모리·저장본을 함께 고치고, 🔒 잠금·세션만료면 즉시 지웁니다.
 */
/** v34 — 지금 앱 표기 버전. 서버 응답(version)과 맞을 때만 저장본을 씁니다. */
var APPVER = 'v160';   // v160 — 🌅 미라클모닝 종료 문자 호칭·맺음말 (오늘 {이름} 학생 미라클모닝 안내드립니다. · 항상 최선을 다하는 엠앤제이수학학원이 되겠습니다.) + 6번 한마디 다듬기
/** v33~v57 저장본도 그대로 받아 줍니다 — 부팅 응답 모양이 같은 동안은 한 번 더 기다리지 않게. (v58) */
/* 부팅 캐시(기기에 남아 있는 마지막 화면 데이터)의 버전 검사 —
 * 지금 버전과, 모양이 같은 예전 버전(v33~v71)의 저장본까지 받아 새로고침 없이 바로 열립니다. */
function verOK(v){ return v === APPVER || v === 'v159' || v === 'v158' || v === 'v157' || v === 'v156' || v === 'v155' || v === 'v154' || v === 'v153' || v === 'v152' || v === 'v151' || v === 'v150' || v === 'v149' || v === 'v148' || v === 'v147' || v === 'v146' || v === 'v145' || v === 'v144' || v === 'v143' || v === 'v142' || v === 'v141' || v === 'v140' || v === 'v139' || v === 'v138' || v === 'v137' || v === 'v136' || v === 'v135' || v === 'v134' || v === 'v133' || v === 'v132' || v === 'v131' || v === 'v130' || v === 'v129' || v === 'v128' || v === 'v127' || v === 'v126' || v === 'v125' || v === 'v124' || v === 'v123' || v === 'v122' || v === 'v121' || v === 'v120' || v === 'v119' || v === 'v118' || v === 'v117' || v === 'v116' || v === 'v115' || v === 'v114' || v === 'v113' || v === 'v112' || v === 'v111' || v === 'v110' || v === 'v109' || v === 'v108' || v === 'v107' || v === 'v106' || v === 'v105' || v === 'v104' || v === 'v103' || v === 'v102' || v === 'v101' || v === 'v100' || v === 'v99' || v === 'v98' || v === 'v97b' || v === 'v97' || v === 'v96' || v === 'v95' || v === 'v94' || v === 'v93' || v === 'v92' || v === 'v91' || v === 'v90' || v === 'v89' || v === 'v33' || v === 'v34' || v === 'v35' || v === 'v36' || v === 'v37' || v === 'v38' || v === 'v39' || v === 'v40' || v === 'v41' || v === 'v42' || v === 'v43' || v === 'v44' || v === 'v45' || v === 'v46' || v === 'v47' || v === 'v48' || v === 'v49' || v === 'v50' || v === 'v51' || v === 'v52' || v === 'v53' || v === 'v54' || v === 'v55' || v === 'v56' || v === 'v57' || v === 'v58' || v === 'v59' || v === 'v60' || v === 'v61' || v === 'v62' || v === 'v63' || v === 'v64' || v === 'v65' || v === 'v66' || v === 'v67' || v === 'v68' || v === 'v69' || v === 'v70' || v === 'v71' || v === 'v72' || v === 'v73' || v === 'v74' || v === 'v75' || v === 'v76' || v === 'v77' || v === 'v78' || v === 'v79' || v === 'v80' || v === 'v81' || v === 'v82' || v === 'v83' || v === 'v84' || v === 'v85' || v === 'v86' || v === 'v87' || v === 'v88'; }
var HISTKEY = 'mj_hist_v33';
function histCacheGet(){
  try {
    var raw = localStorage.getItem(HISTKEY);
    if (!raw) return null;
    var o = JSON.parse(raw);
    if (!o || o.v !== 33 || !o.recs) return null;
    return o;
  } catch(e){ return null; }
}
/** 지금 메모리에 있는 '전체를 받아 둔 선생님'의 기록을 압축 배열로 저장합니다. */
function histCacheSet(hv){
  try {
    var recs = {}, any = false;
    Object.keys(S.histFull || {}).forEach(function(t){
      if (!S.histFull[t]) return;
      var list = S.byT[t] || [];
      recs[t] = list.map(function(r){ return [r.date, r.name, r.content, r.note, t, r.memo || '', r.test || '', (r.kind || '')]; });   // v55 — 8번째: 수업시간(특강)
      any = true;
    });
    if (!any) return;
    var str = JSON.stringify({ v: 33, t: Date.now(), hv: hv || S.histHv || '', recs: recs });
    if (str.length > 3000000) return;      // 너무 크면 저장하지 않습니다(방어)
    localStorage.setItem(HISTKEY, str);
  } catch(e){}
}
function histCacheClear(){
  try { localStorage.removeItem(HISTKEY); } catch(e){}
}

/* ── v32 마지막 부팅 캐시 (Stale-While-Revalidate) ──────────────
 * 이미 비밀번호로 인증된 기기에서는 지난번 bootstrap 응답을 그대로 그려 0ms 에 화면을 띄우고,
 * 뒤에서 apiBootstrap 으로 조용히 최신 상태로 맞춥니다. 🔒 잠금·unauthorized 면 즉시 지웁니다.
 */
var BOOTKEY = 'mj_boot_v33';
function bootCacheGet(){
  try {
    var raw = localStorage.getItem(BOOTKEY);
    if (!raw) return null;
    var o = JSON.parse(raw);
    if (!o || !o.res || !o.res.ok || !verOK(o.res.version)) return null;
    /* v125 — 기억된 역할(원장/선생님)과 다른 캐시는 쓰지 않습니다 */
    var curM = (typeof authMetaGet === 'function') ? authMetaGet() : { role: 'admin', teacher: '' };
    var oRole = o.role || ((o.res && o.res.role) || 'admin');
    if (oRole !== curM.role) return null;
    if (oRole === 'teacher' && String(o.teacher || (o.res && o.res.authTeacher) || '') !== curM.teacher) return null;
    return o.res;
  } catch(e){ return null; }
}
function bootCacheSet(res){
  try {
    if (!res || !res.ok || !verOK(res.version)) return;
    var str = JSON.stringify({ t: Date.now(), role: (typeof S !== 'undefined' ? (S.role || 'admin') : 'admin'),
      teacher: (typeof S !== 'undefined' ? (S.authTeacher || '') : ''), res: res });   // v125 — 역할별 캐시 구분
    if (str.length > 900000) return;      // 너무 크면 저장하지 않습니다(방어)
    localStorage.setItem(BOOTKEY, str);
  } catch(e){}
}
function bootCacheClear(){
  try { localStorage.removeItem(BOOTKEY); } catch(e){}
}
function dropDraft(date, name){ delete S.drafts[k2(date, name)]; }
function draftOf(date, name){ return S.drafts[k2(date, name)]; }
/* 키에는 꼭 선생님을 붙입니다 — 반마다 같은 이름의 학생이 있어도 섞이지 않도록 */
function k2(date, name){ return S.t + '|' + date + '|' + name; }
function k3(teacher, date, name){ return teacher + '|' + date + '|' + name; }

/* ───────────────────────── v107 — 🎛️ 화면 테마 (기본 default ↔ 브라운 braun · v111 노션 테마 제거) ─────────────────────────
 * 기본값은 기존 네이비/화이트(default) — localStorage['mj_theme'] 가 'braun' 이면 브라운(css/theme-braun.css) 테마가 켜집니다.
 * v111 — 노션 클린 테마를 없애 2종(기본 ↔ 브라운)만 씁니다. 기기에 예전 값 'notion' 이 남아 있어도 default 로 안전하게 돌립니다.
 * <head> 인라인 스크립트가 paint 전에 html[data-theme] 를 먼저 복원하고, 여기서는 상태(THEME)와
 * 상단 #btnTheme 버튼(글자·aria-pressed·title) · meta theme-color 를 맞춥니다. */
var THEME_KEY = 'mj_theme';
var THEME = 'default';
/* v123 — 아이폰 상단 상태바 색(meta theme-color)과 헤더 실제 배경색을 정확히 맞춥니다 (기본 #17324d = header.top --navy · 브라운 #1C1C1E = header.top) */
var THEME_COLORS = { 'default': '#17324d', 'braun': '#1C1C1E' };
function themeNorm(v){ return v === 'braun' ? 'braun' : 'default'; }
function themeStored(){
  try { return themeNorm(localStorage.getItem(THEME_KEY)); } catch(e){ return 'default'; }
}
function themeApply(v){
  THEME = themeNorm(v);
  try { if (document.documentElement && document.documentElement.setAttribute) document.documentElement.setAttribute('data-theme', THEME); } catch(e){}
  var lbl = document.getElementById('btnThemeLbl');
  if (lbl) lbl.textContent = (THEME === 'braun') ? '브라운' : '기본';
  var btn = document.getElementById('btnTheme');
  if (btn) {
    try { btn.setAttribute('aria-pressed', (THEME === 'braun') ? 'true' : 'false'); } catch(e){}
    btn.title = (THEME === 'braun')
      ? '화면 테마: 브라운 — 누르면 기본(네이비/화이트)으로 바뀝니다'
      : '화면 테마: 기본 — 누르면 브라운(인더스트리얼)으로 바뀝니다';
  }
  /* v123 — meta[name="theme-color"] 도 테마가 바뀌는 그 순간 헤더 색으로 동적 갱신 (기본 #17324d · 브라운 #1C1C1E) */
  var tc = THEME_COLORS[THEME] || THEME_COLORS['default'];
  var mt = document.getElementById('metaThemeColor');
  if (!mt && document.querySelector) { try { mt = document.querySelector('meta[name="theme-color"]'); } catch(eQ){} }
  if (mt) { try { mt.setAttribute('content', tc); } catch(e){} }
  try { if (document.documentElement && document.documentElement.style && document.documentElement.style.setProperty) document.documentElement.style.setProperty('--hdr-bg', tc); } catch(eS){}
  return THEME;
}
/** 테마를 정하고(기본값) 기기에 기억합니다 — themeSet('braun') / themeSet('default') (예전 값 'notion' 등은 default 로) */
function themeSet(v, save){
  var t = themeApply(v);
  if (save !== false) { try { localStorage.setItem(THEME_KEY, t); } catch(e){} }
  return t;
}
/** 상단 #btnTheme — 한 번 누르면 기본 → 브라운 → 기본 (2종 순환) */
function themeToggle(){ return themeSet(THEME === 'braun' ? 'default' : 'braun', true); }
/** 시작 시 기기에 저장된 테마 복원 (없으면 default = 기존 네이비/화이트 · 'notion' 같은 옛 값도 default) */
function themeInit(){ return themeApply(themeStored()); }
themeInit();
(function wireTheme(){
  var b = document.getElementById('btnTheme');
  if (b && b.addEventListener) b.addEventListener('click', function(){ themeToggle(); });
})();
