/* 30-queue.js
 * 시간대 저장 큐(낙관적 UI) · 입력 화면 상단 D-day 바
 */
/* ───── 🕔 시간대 저장 큐 (낙관적 UI · 백그라운드) ───── */
var SLQ = { pend: {}, busy: false, timer: null };
function queueSlot(name, day, slot){
  SLQ.pend[S.t + '|' + name + '|' + day] = { teacher: S.t, name: name, day: day, slot: slot };
  updateHeader();
  clearTimeout(SLQ.timer);
  SLQ.timer = setTimeout(pumpSlot, 420);
}
function pumpSlot(){
  if (SLQ.busy) return;
  var keys = Object.keys(SLQ.pend);
  if (!keys.length){ updateHeader(); return; }
  var job = SLQ.pend[keys[0]];
  delete SLQ.pend[keys[0]];
  SLQ.busy = true;
  updateHeader();
  call('apiSlotSet', [{ teacher: job.teacher, name: job.name, day: job.day, slot: job.slot || 'O' }], function(res){
    SLQ.busy = false;
    if (!res || !res.ok){
      toast('시간대 저장 실패: ' + ((res && res.message) || '알 수 없는 오류') + ' — 시트에서 다시 불러옵니다.', true);
      SLQ.pend = {};
      sync(true);
      return;
    }
    if (job.teacher === S.t && res.slots){
      var m = S.slots[S.t] || (S.slots[S.t] = {});
      m[job.name] = res.slots;
      sortDaysByOrder();
      if (job.day === S.day) renderRows(); else paintSlotF();
      if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
      if (!$('#view-msg').classList.contains('hidden')) renderMsg();
    }
    updateHeader();
    pumpSlot();
  }, function(err){
    SLQ.busy = false;
    SLQ.pend = {};
    toast('시간대 저장 실패: ' + (err && err.message ? err.message : err) + ' — 시트에서 다시 불러옵니다.', true);
    sync(true);
  });
}
/** 입력 화면 배지 클릭 — 이 요일 1부 ↔ 2부 (토요일은 10시 ↔ 12시) */
function toggleRowSlot(tr){
  var name = tr.dataset.name;
  if (extraNames(S.date).indexOf(name) >= 0 && !inRoster(name, S.day)){
    var arr = extraList(S.date);
    arr.forEach(function(e){ if (e.n === name) e.s = nextSlot(e.s || '', S.day); });
    S.extra[S.t + '|' + S.date] = arr;
    renderRows();
    toast(name + ' 님의 오늘 시간대를 ' + slotName(extraSlotOf(name, S.date)) + '(으)로 바꿨습니다. (오늘만 적용)');
    return;
  }
  if (!S.day) return;
  var cur = slotOf(name, S.day);
  var nxt = nextSlot(cur, S.day);
  setSlotLocal(name, S.day, nxt);
  queueSlot(name, S.day, nxt);
  renderRows();
  var tr2 = rowByName(name);
  if (tr2){ var b = tr2.querySelector('.sbadge'); if (b) b.focus(); }
  toast(name + ' · ' + S.day + '요일 ' + (cur ? cur + ' → ' : '') + nxt + ' 수업으로 바꿨습니다.');
}

/* ───────────────────── 📅 학사일정 · D-day (v24) ─────────────────────
 * 학사일정 시트(서버)를 S.exams 에 그대로 담아 화면에서 계산합니다.
 *   · 구분(kind)  : 정기고사 / 고3 / 방학·개학 / 휴업·행사  (v54 — `고3` = 2028학년도 대입 준비: 학평·모평·수능·사설 모의고사 + 수시·정시 입시 일정)
 *   · 학년(grade) : '2' · '1·2' · '전체' — 학생 학년('중2'·'고1')의 숫자와 맞춰 봅니다.
 *   · 수학시험일(math)은 '2026-12-10 08:30, 2026-12-15 14:10' 처럼 여러 개를 쉼표로 잇고,
 *     과목·교시(subject)는 '/' 로 순서를 맞춥니다.
 * 기준 날짜: 입력 화면 D-day 바와 학생 배지는 지금 보고 있는 날짜(S.date),
 *           학사일정 탭은 그 탭의 기준일(S.examDate)을 씁니다.
 */
var EXAM_KINDS = ['정기고사', '고3', '방학·개학', '휴업·행사'];
var EXAM_KIND_CLS = { '정기고사': 'k1', '고3': 'k4', '방학·개학': 'k2', '휴업·행사': 'k3' };
var GRADES = ['중1', '중2', '중3', '고1', '고2', '고3'];
var DDKEY = 'mj_dd_open_v24';

function p2s(n){ n = String(n); return n.length < 2 ? '0' + n : n; }
/** 'YYYY-MM-DD' → UTC 기준 밀리초 (날짜만 비교) */
function dnum(s){
  var m = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3]);
}
/** to - from (일). 형식이 아니면 null */
function dayDiff(from, to){
  var a = dnum(from), b = dnum(to);
  if (a === null || b === null) return null;
  return Math.round((b - a) / 86400000);
}
/** 'YYYY-MM-DD' → '12.16' */
function mdDot(d){ return String(d || '').slice(5).replace('-', '.'); }
/** '중2'·'고1'·'2' → 2 / 없으면 0 */
function gradeNum(g){
  var m = String(g || '').match(/(\d)/);
  return m ? +m[1] : 0;
}
/** 학년 정렬 키 — 학교급 + 학년 순서 (v69 · 👥 학원생 전체 목록 「학년순」)
 *   중1=1 · 중2=2 · 중3=3 · 고1=4 · 고2=5 · 고3=6 · 인식 불가(빈 값·'중'만·'전체' 등)는 99
 *   · 99 는 오름차순·내림차순 모두 항상 맨 아래로 갑니다(ttAllSorted 의 cmpWithin).
 *   · 학교급 없이 숫자만 있는 예전 값('1'·'2'·'3')은 중1~중3 자리로 봅니다.
 *   · gradeNum() 은 학사일정 학년 맞춤(gradeMatch)이 쓰는 숫자 비교라 그대로 둡니다.
 */
function gradeSortKey(g){
  var s = String(g == null ? '' : g).replace(/\s+/g, '');
  if (!s) return 99;
  var m = s.match(/(\d)/);
  if (!m) return 99;
  var n = +m[1];
  if (n < 1 || n > 3) return 99;
  if (s.indexOf('중') >= 0) return n;          // 중1·중2·중3 → 1·2·3
  if (s.indexOf('고') >= 0) return 3 + n;      // 고1·고2·고3 → 4·5·6
  return n;                                    // 학교급 없이 숫자만 → 중1~중3 자리
}

/* ───── v71 · 학년순 정렬 도우미 — 학생 명단이 나오는 모든 곳에서 같은 규칙 ─────
 *  · 정렬 상태 GS[key] — '' (기본 순서) | 'asc' (학년 ↑) | 'desc' (학년 ↓). 칩을 누를 때마다 기본 → ↑ → ↓ → 기본.
 *  · 규칙은 v69 gradeSortKey() 그대로: 중1=1·중2=2·중3=3·고1=4·고2=5·고3=6,
 *    학년 미지정(99)은 ↑·↓ 모두 맨 아래, 같은 학년 안은 원래 순서(반/시간표 순서)를 지킵니다.
 *  · 설정은 localStorage['mj_gradesort_v71'] 에 기억해 새로고침·탭 이동 뒤에도 유지합니다.
 */
var GSKEY = 'mj_gradesort_v71';
var GS = {};        // 'lookup' | 'msg' | 'roster' | 'mp' | 'input' | 'gb' → '' | 'asc' | 'desc'
var GS_NO = null;   // v71 — 오늘의 수업 입력이 학년순일 때 화면 차례 번호 {이름: n} (아니면 null)
function gsLoad(){
  try {
    var o = JSON.parse(localStorage.getItem(GSKEY) || 'null');
    if (o && typeof o === 'object'){
      Object.keys(o).forEach(function(k){ if (o[k] === 'asc' || o[k] === 'desc') GS[k] = o[k]; });
    }
  } catch(e){}
}
function gsSave(){ try { localStorage.setItem(GSKEY, JSON.stringify(GS)); } catch(e){} }
function gsOf(key){ return GS[key] === 'desc' ? 'desc' : (GS[key] === 'asc' ? 'asc' : ''); }
/** 칩 한 번 누르면 기본 → 학년 ↑ → 학년 ↓ → 기본 */
function gsCycle(key){
  var cur = gsOf(key);
  var next = cur === '' ? 'asc' : (cur === 'asc' ? 'desc' : '');
  if (next) GS[key] = next; else delete GS[key];
  gsSave();
  return next;
}
function gsLabel(key){
  var cur = gsOf(key);
  return cur === 'asc' ? '학년순 ↑' : (cur === 'desc' ? '학년순 ↓' : '학년순');
}
function gsTitle(key){
  var cur = gsOf(key);
  return cur === 'asc' ? '학년 오름차순 (중1→중3→고1→고3) — 한 번 더 누르면 내림차순, 다시 누르면 기본 순서'
    : (cur === 'desc' ? '학년 내림차순 (고3→고1→중3→중1) — 한 번 더 누르면 기본 순서'
      : '누르면 학년 오름차순으로 정렬합니다 (중1→중3→고1→고3)');
}
function gsPaintBtn(b, key){
  if (!b) return;
  var cur = gsOf(key);
  b.textContent = gsLabel(key);
  if (b.classList && b.classList.toggle){
    b.classList.toggle('on', !!cur); b.classList.toggle('asc', cur === 'asc'); b.classList.toggle('desc', cur === 'desc');
  }
  if (b.setAttribute) b.setAttribute('aria-pressed', cur ? 'true' : 'false');
  b.title = gsTitle(key);
}
/** 화면의 학년순 칩 글자·상태를 지금 설정에 맞춥니다 */
function paintGsChips(){
  [['#gsLookup', 'lookup'], ['#gsRoster', 'roster']].forEach(function(p){ gsPaintBtn($(p[0]), p[1]); });
  $$('[data-gs]').forEach(function(b){
    if (b && b.dataset && b.dataset.gs) gsPaintBtn(b, b.dataset.gs);
  });
}
/** 목록 안에 그려 넣는 학년순 칩 HTML */
function gsChipHtml(key, cls){
  var cur = gsOf(key);
  return '<button type="button" class="' + (cls ? cls + ' ' : '') + 'gschip' + (cur ? ' on' : '') + '" data-gs="' + key + '"' +
    ' aria-pressed="' + (cur ? 'true' : 'false') + '" title="' + esc(gsTitle(key)) + '">' + esc(gsLabel(key)) + '</button>';
}
/** 그 선생님 반 학생의 학년 (다른 반 학생 목록에서도 씀 — stuGrade 는 지금 선생님 반만 봅니다) */
function gradeOfStu(name, teacher){
  var t = teacher || S.t;
  var m = ((S.schools || {})[t] || {})[name];
  return m ? String(m.grade || '') : '';
}
/** 이름 목록을 학년순으로 — dir '' 이면 그대로 복사본. 학년 미지정(99)은 ↑·↓ 모두 맨 아래, 동일 학년은 원래 순서 */
function gradeSortedList(names, dir, gradeOf){
  var arr = (names || []).slice();
  if (dir !== 'asc' && dir !== 'desc') return arr;
  var base = arr.map(function(n, i){
    var g = gradeOf ? gradeOf(n) : stuGrade(n);
    return { n: n, i: i, k: gradeSortKey(g) };
  });
  base.sort(function(a, b){
    if (a.k === 99 && b.k === 99) return a.i - b.i;
    if (a.k === 99) return 1;
    if (b.k === 99) return -1;
    if (a.k !== b.k) return dir === 'desc' ? (b.k - a.k) : (a.k - b.k);
    return a.i - b.i;
  });
  return base.map(function(x){ return x.n; });
}
/** 오늘의 수업 입력 줄 정렬 — 시간대 묶음(5시·7시·미지정·특강)은 그대로 두고 그 안에서만 학년순(보강 줄은 묶음 맨 뒤) */
function gradeSortedEntries(entries, dir){
  if (dir !== 'asc' && dir !== 'desc') return entries;
  var rows = entries.map(function(e, i){
    var grp = (e.s === '특강') ? 9 : slotRank(e.s);
    return { e: e, i: i, grp: grp, x: !!e.x, k: gradeSortKey(stuGrade(e.n)) };
  });
  rows.sort(function(a, b){
    if (a.grp !== b.grp) return a.grp - b.grp;
    if (a.x !== b.x) return a.x ? 1 : -1;
    if (a.k === 99 && b.k === 99) return a.i - b.i;
    if (a.k === 99) return 1;
    if (b.k === 99) return -1;
    if (a.k !== b.k) return dir === 'desc' ? (b.k - a.k) : (a.k - b.k);
    return a.i - b.i;
  });
  return rows.map(function(o){ return o.e; });
}
/** 일정 학년 → 화면 표기 ('2' → '2학년', '1·2' → '1·2학년', '전체' → '') */
function gradeTagOf(g){
  var s = String(g == null ? '' : g).trim();
  if (!s || s === '전체' || s === '공통') return '';
  return s + '학년';
}
/** 일정의 학년('1·2'·'전체')과 학생 학년('고2')이 맞는가 */
function gradeMatch(rowGrade, myGrade){
  var rg = String(rowGrade == null ? '' : rowGrade).trim();
  if (!rg || rg === '전체' || rg === '공통') return true;
  var n = gradeNum(myGrade);
  if (!n) return false;
  var nums = String(rg).match(/\d/g) || [];
  for (var i = 0; i < nums.length; i++) { if (+nums[i] === n) return true; }
  return false;
}
/** 학생 1명의 학교·학년 (학생DB J·K열) */
function stuInfo(name){
  var m = (S.schools || {})[S.t] || {};
  return m[name] || null;
}
function stuSchool(name){ var i = stuInfo(name); return i ? String(i.school || '') : ''; }
function stuGrade(name){ var i = stuInfo(name); return i ? String(i.grade || '') : ''; }
/** 📚 학교 1곳의 수학교과서·부교재 (학교교재 시트) — v29 */
function bookOf(school){
  var b = (S.books || {})[String(school || '')];
  return b || { book: '', sub: '', memo: '' };
}
/** '영동일고 · 고2' 작은 태그 */
function schTagHtml(name){
  var s = stuSchool(name), g = stuGrade(name);
  if (!s && !g) return '';
  return '<span class="schtag" title="학교·학년 (명단 관리에서 바꿀 수 있습니다)">' +
    esc(s || '학교 미지정') + (g ? ' · ' + esc(g) : '') + '</span>';
}
/** 등록된 학교 목록 (학사일정 + 학생 명단에서 모음) */
function examSchools(){
  var seen = {}, out = [];
  (S.exams || []).forEach(function(r){ if (r.school && !seen[r.school]) { seen[r.school] = 1; out.push(r.school); } });
  var m = (S.schools || {})[S.t] || {};
  Object.keys(m).forEach(function(n){ var s = m[n].school; if (s && !seen[s]) { seen[s] = 1; out.push(s); } });
  return out.sort();
}
/** 학교급 — 학교명(~중·여중·중학교 / ~고·외고·여고·고등학교) 우선, 이름으로 못 가리면 학년(중1~3·고1~3)으로 (v26) */
function schoolLevel(school, rows){
  var s = String(school || '');
  if (/중학교|여중|중등|중$/.test(s)) return '중';
  if (/고등학교|외고|여고|고등|고$/.test(s)) return '고';
  var mid = 0, high = 0;
  (rows || []).forEach(function(r){
    var g = String((r && r.grade) || '');
    if (/중/.test(g)) mid++;
    if (/고/.test(g)) high++;
  });
  if (mid && !high) return '중';
  if (high && !mid) return '고';
  return '';
}
/** 수학시험일 칸 → [{date, time, subject, text}] */
function parseMathItems(row){
  var raw = String((row && row.math) || '').trim();
  if (!raw) return [];
  var subs = String((row && row.subject) || '').split(/\s*[\/|;]\s*/).filter(function(x){ return x; });
  var year = String((row && row.start) || '').slice(0, 4) || String(new Date().getFullYear());
  var out = [];
  raw.split(/[,;\n]+/).forEach(function(part, i){
    var p = String(part).trim();
    if (!p) return;
    var d = '', t = '';
    var mf = p.match(/(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})/);
    if (mf) d = mf[1] + '-' + p2s(mf[2]) + '-' + p2s(mf[3]);
    else {
      var m2 = p.match(/(\d{1,2})[-.\/](\d{1,2})/);
      if (m2) d = year + '-' + p2s(m2[1]) + '-' + p2s(m2[2]);
    }
    var mt = p.match(/(\d{1,2}):(\d{2})/);
    if (mt) t = p2s(mt[1]) + ':' + mt[2];
    if (!d) return;
    var sub = subs[i] !== undefined ? subs[i] : (subs[subs.length - 1] || '');
    out.push({ date: d, time: t, subject: String(sub || '').trim(), text: p });
  });
  return out;
}
/** 일정 하나를 그 날짜 기준으로 — 기간·수학시험 거리 */
function examStateOf(row, date){
  var start = row.start || '', end = row.end || row.start || '';
  var math = parseMathItems(row);
  var mToday = null, mNext = null;
  math.forEach(function(it){
    var d = dayDiff(date, it.date);
    if (d === null) return;
    if (d === 0) mToday = it;
    if (d > 0 && (!mNext || d < mNext.d)) mNext = { d: d, item: it };
  });
  var toStart = dayDiff(date, start), toEnd = dayDiff(date, end);
  return {
    row: row, start: start, end: end, math: math, mToday: mToday, mNext: mNext,
    toStart: toStart, toEnd: toEnd, date: date,   // v70 — 시험 종료 후 3일 배지 계산에 date 사용
    during: (toStart !== null && toStart <= 0 && toEnd !== null && toEnd >= 0)
  };
}
/** v62 — 수학 시험일 하나의 과목 이름. 「미적분Ⅰ 1교시」→「미적분Ⅰ」처럼 교시는 뺍니다.
 *  과목 칸이 비어 있으면 빈 문자열을 돌려주고, 부르는 쪽이 예전처럼 「수학」으로 대신합니다. */
function mathSubjOf(it){
  var s = String((it && it.subject) || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  s = s.replace(/\s*\d+\s*교시/g, ' ').replace(/\s+/g, ' ').trim();   // 「… 1교시」·「2교시」
  s = s.replace(/^[\s·\/]+|[\s·\/]+$/g, '').trim();
  return s;
}
/** v70 — 그 시험(일정)의 마지막 시험일 — 종료일과 수학 시험일 중 더 늦은 날 */
function examLastDayOf(st){
  var last = (st && (st.end || st.start)) || '';
  ((st && st.math) || []).forEach(function(it){ if (it && it.date && it.date > last) last = it.date; });
  return last;
}
/** 그 날짜의 상태 → 배지 목록 [ {prio, cls, text, brief, tip} ]
 *  · 앞에서부터가 화면에 보여 줄 차례, prio 는 작을수록 급한 배지입니다.
 *  · v62 — 시험기간 중이면 「📝 시험기간」과 수학 D-day 배지 **두 개**를 함께 돌려줍니다(대개는 1개). */
function examTagsOf(st){
  var r = st.row || {};
  var date = st.date || '';
  var kind = r.kind || '정기고사';
  var title = String(r.title || '');
  var span = (st.start ? mdDot(st.start) : '') + (st.end && st.end !== st.start ? '~' + mdDot(st.end) : '');
  var tip = title + (span ? ' (' + span + ')' : '') + (r.grade ? ' · ' + r.grade + '학년' : '');
  function mline(it){ return it ? (mdDot(it.date) + (it.time ? ' ' + it.time : '') + (it.subject ? ' ' + it.subject : '')) : ''; }
  // v54 — 고3: 모의고사·대입 일정. 이름을 함께 보여 주고(예: 3월 학평 D-5), 긴 대입 기간은 「진행중」으로.
  if (kind === '고3'){
    var nm = mokItemOf(r).name;
    if (st.toStart === 0) return [{ prio: 1, cls: 'mok', text: '🧪 오늘 ' + nm, brief: '오늘 ' + nm, tip: tip }];
    if (st.during && st.toStart !== null && st.toStart < 0) return [{ prio: 5, cls: 'mok', text: '🧪 ' + nm + ' 진행중', brief: nm + ' 진행중', tip: tip }];
    if (st.toStart !== null && st.toStart > 0 && st.toStart <= 14) return [{ prio: 1, cls: 'mok', text: '🧪 ' + nm + ' D-' + st.toStart, brief: nm + ' D-' + st.toStart, tip: tip }];
    return [];
  }
  if (kind === '정기고사'){
    // v62 — 수학 시험 D-day 배지에 실제 과목명 (예: ⚡ 미적분Ⅰ D-1 · 🔥 오늘 기하). 비어 있으면 예전처럼 「수학」.
    var mathTag = null;
    if (st.mToday){
      var sT = mathSubjOf(st.mToday);
      mathTag = { prio: 0, cls: 'hot', text: '🔥 ' + (sT ? '오늘 ' + sT : '오늘 수학시험'),
        brief: (sT ? '오늘 ' + sT : '수학오늘'), tip: tip + ' · 수학 ' + mline(st.mToday) };
    } else if (st.mNext && st.mNext.d <= 3){
      var sN = mathSubjOf(st.mNext.item);
      mathTag = { prio: 1, cls: 'soon', text: '⚡ ' + (sN || '수학') + ' D-' + st.mNext.d,
        brief: (sN || '수학') + ' D-' + st.mNext.d, tip: tip + ' · 수학 ' + mline(st.mNext.item) };
    }
    var duringTag = st.during ? { prio: 2, cls: 'exam', text: '📝 시험기간', brief: '시험기간(~' + mdDot(st.end) + ')', tip: tip } : null;
    // v62 — 시험기간 중에는 「📝 시험기간」과 수학 D-day 를 나란히 (시험기간이 먼저, 그다음 수학)
    if (duringTag && mathTag) return [duringTag, mathTag];
    if (mathTag) return [mathTag];
    if (duringTag) return [duringTag];
    // v70 — 시험이 끝난 다음 날부터 3일간(종료일+1 ~ 종료일+3) 📝 시험종료 — 복귀 학생 구분
    //   · 진행 중 배지(시험기간·D-day)보다 뒤이고, 진행 중인 일정이 있으면 그 배지가 우선입니다.
    var examEnd = examLastDayOf(st);
    var afterN = examEnd ? dayDiff(examEnd, date) : null;   // date - 시험 종료일 (다음 날 = +1)
    if (afterN !== null && afterN >= 1 && afterN <= 3){
      return [{ prio: 4, cls: 'after', text: '📝 시험종료', brief: '시험종료',
        tip: tip + ' · ' + mdDot(examEnd) + ' 시험 종료' }];
    }
    // v51 — 시험 2주 전(D-14)부터 이름 옆에 뜹니다(예전에는 D-10부터)
    if (st.toStart !== null && st.toStart > 0 && st.toStart <= 14) return [{ prio: 3, cls: 'before', text: '📅 시험 D-' + st.toStart, brief: '시험 D-' + st.toStart, tip: tip }];
    return [];
  }
  if (kind === '휴업·행사'){
    var off = title.indexOf('재량휴업') >= 0 ? '재량휴업' : '휴업';
    if (st.during) return [{ prio: 2, cls: 'off', text: '🏠 ' + off, brief: off, tip: tip }];
    if (st.toStart !== null && st.toStart > 0 && st.toStart <= 3) return [{ prio: 5, cls: 'off', text: '🏠 ' + off + ' D-' + st.toStart, brief: off + ' D-' + st.toStart, tip: tip }];
    return [];
  }
  // 방학·개학
  if (title.indexOf('개학') >= 0){
    if (st.toStart === 0) return [{ prio: 4, cls: 'open', text: '🎒 오늘 개학', brief: '오늘 개학', tip: tip }];
    if (st.toStart !== null && st.toStart > 0 && st.toStart <= 3) {
      return [{ prio: 4, cls: 'open', text: (st.toStart === 1 ? '🎒 내일 개학' : '🎒 개학 D-' + st.toStart),
        brief: (st.toStart === 1 ? '내일 개학' : '개학 D-' + st.toStart), tip: tip }];
    }
    return [];
  }
  if (title.indexOf('졸업') >= 0 || title.indexOf('종업') >= 0){
    var gl = (title.indexOf('졸업') >= 0 && title.indexOf('종업') < 0) ? '졸업식' : '졸업·종업';
    if (st.during) return [{ prio: 3, cls: 'grad', text: '🎓 ' + gl, brief: gl, tip: tip }];
    if (st.toStart !== null && st.toStart > 0 && st.toStart <= 3) return [{ prio: 4, cls: 'grad', text: '🎓 ' + gl + ' D-' + st.toStart, brief: gl + ' D-' + st.toStart, tip: tip }];
    return [];
  }
  if (st.during) return [{ prio: 6, cls: 'vac', text: '🏖️ 방학중', brief: '방학중(~' + mdDot(st.end) + ')', tip: tip }];
  if (st.toStart !== null && st.toStart > 0 && st.toStart <= 7) return [{ prio: 6, cls: 'vac', text: '🏖️ 방학 D-' + st.toStart, brief: '방학 D-' + st.toStart, tip: tip }];
  return [];
}
/** 그 날짜의 상태 → 가장 급한 배지 하나 (prio 작을수록 우선) — 한 칸짜리 자리에서 씁니다 */
function examTagOf(st){
  var tags = examTagsOf(st), best = null;
  for (var i = 0; i < tags.length; i++){ if (!best || tags[i].prio < best.prio) best = tags[i]; }
  return best;
}
/** 학생 1명이 그 날짜에 해당하는 학사일정 배지 (급한 일정부터, 한 일정이 배지 2개일 수 있음) */
function studentExamTags(name, date){
  var school = stuSchool(name), grade = stuGrade(name);
  if (!school || !grade || !(S.exams || []).length) return [];
  var grps = [];
  (S.exams || []).forEach(function(r){
    if (r.school !== school) return;
    if (!gradeMatch(r.grade, grade)) return;
    var tags = examTagsOf(examStateOf(r, date));
    if (!tags.length) return;
    var prio = 99;
    tags.forEach(function(t){ if (t.prio < prio) prio = t.prio; });
    tags.forEach(function(t){ t.row = r; });
    grps.push({ prio: prio, tags: tags });
  });
  grps.sort(function(a, b){ return a.prio - b.prio; });
  var out = [];
  grps.forEach(function(g){ g.tags.forEach(function(t){ out.push(t); }); });
  return out;
}
/** v40 — 학생에게 연결됐지만 학사일정이 한 건도 없는 학교
 *  (배지·D-day·문자 일정 줄은 이런 학교를 조용히 건너뜁니다) */
function unregSchools(){
  var have = {};
  (S.exams || []).forEach(function(r){ if (r.school) have[String(r.school)] = 1; });
  var seen = {}, out = [];
  var all = S.schools || {};
  Object.keys(all).forEach(function(t){
    var m = all[t] || {};
    Object.keys(m).forEach(function(n){
      var s = String((m[n] || {}).school || '').trim();
      if (!s || have[s] || seen[s]) return;
      seen[s] = 1; out.push(s);
    });
  });
  return out.sort();
}
/** 📅 학사일정 탭 위의 작은 안내 — 학사일정 미등록 학교: ○○고 (v40) */
function paintExamUnreg(){
  var el = $('#examUnreg');
  if (!el) return;
  var list = unregSchools();
  if (!list.length){ el.classList.add('hidden'); el.innerHTML = ''; return; }
  el.classList.remove('hidden');
  el.innerHTML = '학사일정 미등록 학교: <b>' + list.map(esc).join('</b> · <b>') + '</b>' +
    '<span class="hint">학생 옆 배지·D-day는 이 학교를 조용히 건너뜁니다. 📅 학사일정에 일정을 넣으면 바로 나옵니다.</span>';
}
/** 학생 이름 옆 작은 배지 (없으면 '')
 *  v62 — 가장 급한 일정이 배지를 2개(📝 시험기간 + ⚡ 과목 D-1) 가지면 둘 다 나란히 붙입니다. */
function examBadgeHtml(name, date){
  var tags = studentExamTags(name, date);
  if (!tags.length) return '';
  var row = tags[0].row;
  var tip = tags.map(function(x){ return x.text + ' — ' + x.tip; }).join(' / ');
  var html = '';
  tags.forEach(function(t){
    if (t.row !== row) return;
    html += '<span class="exbadge ex-' + t.cls + '" title="' + esc(tip) + '">' + esc(t.text) + '</span>';
  });
  return html;
}
/** v51 — 🔍 학생별 진도 조회 **목록**의 이름 옆 아주 작은 배지 (오늘 기준)
 *  목록은 폭이 좁아 「D-2」처럼 짧게만 쓰고, 자세한 설명은 title 로 답니다.
 *  v62 — 아주 좁은 자리라 시험기간+D-day 가 겹쳐도 **가장 급한 하나**만 짧게 보여 줍니다.
 *  v63 — 이름 옆 배지와 똑같이, 가장 급한 일정이 배지를 2개(📝 시험기간 + ⚡ 과목 D-1) 가지면
 *        목록에서도 **둘 다** 나란히 보여 줍니다(예: 「시험중」「D-1」 · 시험 당일은 「시험중」「오늘」).
 *        고3 모의고사처럼 배지가 하나뿐인 일정은 예전처럼 하나만 나옵니다. */
function examMiniHtml(name, date){
  var tags = studentExamTags(name, date || todayYmd());
  if (!tags.length) return '';
  var row = tags[0].row;                     // 가장 급한 일정의 배지만 (다른 일정은 이름 옆 큰 배지에서)
  var html = '';
  tags.forEach(function(t){
    if (t.row !== row) return;
    var m = String(t.text).match(/D-(\d+)/);
    var short = (t.cls === 'hot') ? '오늘' : (t.cls === 'exam' ? '시험중' : (t.cls === 'after' ? '시험종료' : (m ? 'D-' + m[1] : '시험')));
    html += '<span class="exmini ex-' + t.cls + '" title="' + esc(t.tip) + '">' + esc(short) + '</span>';
  });
  return html;
}

/* ───── 입력 화면 상단 D-day 바 ───── */
function ddItemsFor(date){
  var out = [];
  (S.exams || []).forEach(function(r){
    var st = examStateOf(r, date);
    // v70 — 끝난 지 3일 안이면 「📝 시험종료」 로 함께 보이고, 그보다 오래된 일정은 examTagsOf 가 빈 목록
    var tags = examTagsOf(st);
    if (!tags.length) return;
    var tag = tags[0];
    tags.forEach(function(t){ if (t.prio < tag.prio) tag = t; });   // 대표는 가장 급한 배지
    tag.row = r; tag.st = st; tag.school = r.school; tag.grade = r.grade;
    tag.more = tags.filter(function(t){ return t !== tag; });       // v62 — 같은 일정의 나머지 배지(📝 시험기간 등)
    out.push(tag);
  });
  out.sort(function(a, b){
    if (a.prio !== b.prio) return a.prio - b.prio;
    var da = a.st.toStart === null ? 9999 : Math.abs(a.st.toStart);
    var db = b.st.toStart === null ? 9999 : Math.abs(b.st.toStart);
    if (da !== db) return da - db;
    return String(a.school) < String(b.school) ? -1 : (String(a.school) > String(b.school) ? 1 : 0);
  });
  return out;
}
function renderDday(){
  var bar = $('#ddayBar');
  if (!bar) return;
  var date = S.date || ymd(new Date());
  var items = ddItemsFor(date);
  if (!items.length){ bar.classList.add('hidden'); paintTopSum(); return; }   // v89g — 한 줄 요약 바 숫자도 맞춥니다
  bar.classList.remove('hidden');
  // 요약 줄 — 학교마다 가장 중요한 일정 하나
  var seenS = {}, byS = [];
  items.forEach(function(t){ if (!seenS[t.school]) { seenS[t.school] = 1; byS.push(t); } });
  var txt = byS.slice(0, 6).map(function(t){
    return '<b>' + esc(t.school) + '</b> <span' + (t.cls === 'hot' ? ' class="hot"' : '') + '>' + esc(t.brief) + '</span>';
  }).join('<span class="sep">·</span>') + (byS.length > 6 ? '<span class="sep">·</span>외 ' + (byS.length - 6) + '개교' : '');
  var head = $('#ddHead');
  if (head){
    head.innerHTML = '<span class="ddt">📝 학사일정 D-day</span><span class="ddn">' + byS.length + '</span>' +
      '<span class="ddtxt">' + txt + '</span><span class="ar">' + (S.ddOpen ? '▾' : '▸') + '</span>';
  }
  var body = $('#ddBody');
  if (body){
    body.innerHTML = items.map(function(t){
      var span = mdDot(t.st.start) + (t.st.end && t.st.end !== t.st.start ? '~' + mdDot(t.st.end) : '');
      return '<button class="ddchip ' + t.cls + '" data-act="ddopen" title="' + esc(t.tip) + '">' +
        '<b>' + esc(t.school) + '</b>' +
        (t.grade ? '<span class="g">' + esc(gradeTagOf(t.grade) || t.grade) + '</span>' : '') +
        '<span class="exm">' + esc(t.row.title) + ' ' + esc(span) + '</span>' +
        '<span class="st">' + esc(t.text) + '</span>' +
        (t.more || []).map(function(x){ return '<span class="st">' + esc(x.text) + '</span>'; }).join('') +
        '</button>';
    }).join('');
  }
  bar.classList.toggle('closed', !S.ddOpen);
  paintTopSum();   // v89g — 한 줄 요약 바 숫자(D-day 개교 수) 함께 맞춥니다
}
