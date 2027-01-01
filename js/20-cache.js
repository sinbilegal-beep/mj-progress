/* 20-cache.js
 * 부팅·이력 캐시 — S 에 선생님별로 나눠 담기, localStorage 캐시
 */
/* ───────────────────────── 캐시 ───────────────────────── */
/* ── v73 개념노트 지연 묶음 (apiNoteLinksAll) ───────────────────────
 * apiBootstrap 에서 뺀 개념노트 값(목차·진도·수정일시·단원 날짜 + 학부모 진도표 토큰 전체)을
 * 진도 조회·학부모 문자·시간표 「학원생 전체 목록」·명단 관리·개념노트 진도표를 열 때 한 번만 받아
 * S 와 localStorage['mj_nlazy_v73'] 에 둡니다. 한 번 받으면 다음부터는 서버를 다시 부르지 않습니다.
 * 받아 오는 동안 화면은 그대로 동작하고, 도착하면 지금 보고 있는 화면만 다시 그립니다.
 */
var NLZKEY = 'mj_nlazy_v73';
var NLZVER = 90;   // v122 — 학부모 진도표 토큰에 만료 시각(exp) — 기기에 캐시된 구 영구 토큰(v=89)을 버리고 한 번 새로 받습니다
/** 부팅 응답에 개념노트 묶음이 들어 있는가 (옛 캐시·옛 테스트 모양 판별) */
function nlazyHasPack(res){
  if (!res || typeof res !== 'object') return false;
  return res.bookToc !== undefined || res.bookProg !== undefined || res.noteLinksAll !== undefined;
}
/** pack 을 S 에 합칩니다 — apiNoteLinksAll 응답 또는 apiNoteBook 응답 */
function nlazyApply(pack){
  if (!pack || typeof pack !== 'object') return false;
  if (pack.bookToc && pack.bookToc.subjects) S.bookToc = pack.bookToc;
  if (pack.bookProg) S.bookProg = pack.bookProg;
  if (pack.bookProgAt) S.bookProgAt = pack.bookProgAt;
  if (pack.bookUnitAt) S.bookUnitAt = pack.bookUnitAt;
  if (pack.noteLinksAll) Object.keys(pack.noteLinksAll).forEach(function(t){ S.noteLinks[t] = pack.noteLinksAll[t] || {}; });
  if (pack.noteLinks && pack.teacher !== undefined) S.noteLinks[pack.teacher || S.t] = pack.noteLinks || {};
  return true;
}
/** 부팅 응답(applyBoot·mergeBootTeacher)에 개념노트 묶음이 들어 있으면 반영하고 «받은» 상태로 표시 */
function nlazyApplyBoot(res){
  if (!nlazyHasPack(res)) return false;
  nlazyApply({ bookToc: res.bookToc, bookProg: res.bookProg, bookProgAt: res.bookProgAt,
    bookUnitAt: res.bookUnitAt, noteLinksAll: res.noteLinksAll });
  if (res.noteLinks && (res.teacher || S.t)){
    var tt = res.teacher || S.t;
    var m = S.noteLinks[tt] || (S.noteLinks[tt] = {});
    Object.keys(res.noteLinks).forEach(function(n){ m[n] = res.noteLinks[n]; });
  }
  S.noteLazy = 'ready';
  return true;
}
function nlazyReady(){ return S.noteLazy === 'ready'; }
function nlazyCacheGet(){
  try {
    var o = JSON.parse(localStorage.getItem(NLZKEY) || 'null');
    if (!o || o.v !== NLZVER || !o.data) return null;
    return o.data;
  } catch(e){ return null; }
}
function nlazyCacheSet(){
  try {
    var data = {
      bookToc: S.bookToc || { subjects: [], units: {} },
      bookProg: S.bookProg || {},
      bookProgAt: S.bookProgAt || {},
      bookUnitAt: S.bookUnitAt || {},
      noteLinks: S.noteLinks || {}
    };
    localStorage.setItem(NLZKEY, JSON.stringify({ v: NLZVER, t: Date.now(), data: data }));
  } catch(e){}
}
function nlazyCacheClear(){ try { localStorage.removeItem(NLZKEY); } catch(e){} }
/** 저장해 둔 지연 묶음을 S 로 되살립니다(앱을 다시 열 때 0ms · 서버 호출 없음). */
function nlazyRestore(){
  if (nlazyReady()) return true;
  var d = nlazyCacheGet();
  if (!d) return false;
  if (!d.bookToc || !d.bookToc.subjects || !d.bookToc.subjects.length) return false;
  S.bookToc = d.bookToc;
  S.bookProg = d.bookProg || {};
  S.bookProgAt = d.bookProgAt || {};
  S.bookUnitAt = d.bookUnitAt || {};
  var stale = 0;
  if (d.noteLinks) Object.keys(d.noteLinks).forEach(function(t){
    var m = S.noteLinks[t] || (S.noteLinks[t] = {});
    var src = d.noteLinks[t] || {};
    Object.keys(src).forEach(function(n){
      if (pvTokAlive(src[n])) m[n] = src[n];     // v122 — 살아 있는 토큰만
      else stale++;                              // v122 — 만료·구 영구 토큰은 버림
    });
  });
  /* v122 — 기기에 캐시된 토큰에 만료됐거나 구 영구 토큰이 섞여 있으면 'ready' 로 찍지 않습니다.
     그러면 탭을 열 때 nlazyEnsure 가 apiNoteLinksAll 을 다시 받아 새 토큰으로 바꿉니다. */
  if (stale > 0) return false;
  S.noteLazy = 'ready';
  return true;
}
/** 지연 묶음을 받았을 때 — 기다리던 콜백을 깨우고, 지금 보고 있는 화면을 다시 그립니다. */
function nlazyFinish(ok){
  if (!ok) S.noteLazy = 'error';
  var w = S.noteWait || []; S.noteWait = [];
  w.forEach(function(f){ try { f(!!ok); } catch(e){} });
  if (ok) nlazyPaint();
}
/** 개념노트 지연 묶음을 한 번만 받아 옵니다. 이미 받았으면 cb(true) 를 바로 부릅니다. */
function nlazyEnsure(cb){
  if (typeof cb === 'function'){
    if (S.noteLazy === 'ready'){ cb(true); return; }
    S.noteWait.push(cb);
  }
  if (S.noteLazy === 'busy' || S.noteLazy === 'ready') return;
  S.noteLazy = 'busy';
  call('apiNoteLinksAll', [], function(res){
    if (!res || !res.ok || !nlazyHasPack(res)){ nlazyFinish(false); return; }
    nlazyApply(res);
    S.noteLazy = 'ready';
    nlazyCacheSet();
    nlazyFinish(true);
  }, function(){ nlazyFinish(false); });
}
/** 지연 묶음이 도착하면 지금 보고 있는 화면만 다시 그립니다(입력 중인 칸은 건드리지 않음). */
function nlazyPaint(){
  try {
    if (CURTAB === 'lookup' && S.current) renderStudent(S.current, true);
  } catch(e1){}
  try {
    if (!$('#view-msg').classList.contains('hidden')){
      var a = document.activeElement;
      var busy = a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT') && $('#msgList').contains(a);
      if (!busy) renderMsg();
      else {
        var holder = a.closest ? a.closest('.mcard') : null;
        var keep = holder ? holder.dataset.name : '';
        $$('#msgList .mcard').forEach(function(c){ if (c.dataset.name !== keep) repaintMsgCard(c.dataset.name); });
      }
    }
  } catch(e2){}
  try {
    if (!$('#view-tt').classList.contains('hidden')) paintTTAllList();
  } catch(e3){}
  try {
    if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
  } catch(e4){}
  try {
    if (NOTE.open) noteRender();
  } catch(e5){}
}
/** 첫 로딩·동기화 응답을 선생님별로 나눠 담습니다. 이후 선생님 전환은 서버 호출 없음. */
function applyBoot(res){
  S.boot = res;
  /* v125 — 역할(원장/선생님)·선생님 메타(서버가 정한 값). 없으면(구서버) 원장으로 봅니다 */
  S.role = (res.role === 'teacher') ? 'teacher' : 'admin';
  S.authTeacher = String(res.authTeacher || '');
  S.teachersMeta = (res.teachersMeta || []).slice();
  try { authMetaSet(S.role, S.authTeacher); } catch (eAM2) {}
  S.teachers = (res.teachers && res.teachers.length ? res.teachers : ['']).slice();
  if (S.role === 'teacher' && S.authTeacher){ S.teachers = [S.authTeacher]; res.teachers = S.teachers.slice(); }
  S.sum = res.sum || null;        // v32 — 학생별 요약(횟수·결석·최근일·월별 건수)
  S.slim = !!res.slim;            // v32 — 경량 부팅이면 조회 탭은 지연 로드
  S.adj = {};                     // v32 — 저장 보정값은 새 부팅에서 초기화
  S.histAll = {}; S.hmon = {}; S.histBusy = {};   // v32 — 받아 둔 학생 기록도 새로
  // v38 — 프리로드(apiHistAll)가 아직 진행 중이면 그 상태·대기 콜백은 그대로 둡니다.
  S.histFull = {}; S.histHv = ''; S.histPre = HISTBUSY ? 1 : 0; S.histDone = 0;
  if (!HISTBUSY) S.histWait = [];
  S.dayLoad = {};
  S.today = res.today || S.today;
  S.allDays = res.days || {};
  S.slots = res.slots || {};
  S.orders = res.orders || {};
  S.schools = res.schools || {};        // v24
  S.statuses = res.statuses || {};      // v37 — {선생님: {이름: '신입'|'휴원'}}
  S.startDates = res.startDates || {};  // v114 — 📅 {선생님: {이름: 'YYYY-MM-DD'}} 수업시작일
  S.specialMode = (res.specialMode === 'OFF') ? 'OFF' : 'ON';   // v55 — ❄️ 방학특강 모드
  S.special = res.special || {};                               // v55 — ❄️ {선생님: {이름: {on, days}}}
  S.specialSched = res.specialSched || {};                     // v110 — ❄️ 특강 일정표 {선생님: [{date, student, kind, status, memo}]}
  S.miracleSched = (res.miracleSched && res.miracleSched.length !== undefined) ? res.miracleSched.slice() : [];   // v149 — 🌅 미라클모닝 통합 일정표 [{date, name, teacher, status, memo}]
  try { paintSpMode(); } catch(eSp) {}
  S.exams = res.exams || [];            // v24 — 📅 학사일정
  S.books = res.books || {};            // v29 — 📚 학교교재 (학교 → {book, sub, memo})
  /* v73 — bookToc·bookProg·bookProgAt·bookUnitAt·noteLinks·noteLinksAll 은 apiNoteLinksAll 지연 응답으로 받습니다.
     부팅 응답에 아직 들어 있으면(옛 캐시 v72 이하·옛 테스트 모양) 한 번에 반영하고 «받은» 상태로 표시합니다. */
  nlazyApplyBoot(res);
  applyExtras(res.extras || []);        // v26 — 🕒 보강예약(오늘 이후)
  var rows = res.records || [];
  S.byT = {};
  S.teachers.forEach(function(t){ S.byT[t] = []; });
  for (var i = 0; i < rows.length; i++){
    var a = rows[i];
    var t = a[4] || (S.teachers[0] || '');
    if (!S.byT[t]) S.byT[t] = [];
    S.byT[t].push({ date: a[0], name: a[1], content: a[2], note: a[3], teacher: t, memo: a[5] || '', test: a[6] || '', kind: (a[7] === '특강' ? '특강' : '') });
  }
  Object.keys(S.byT).forEach(function(t){
    S.byT[t].sort(function(x, y){ return x.date < y.date ? 1 : (x.date > y.date ? -1 : 0); });
  });
  if (res.today) S.teachers.forEach(function(x){ S.dayLoad[x + '|' + res.today] = true; });
  setTeacherInner(res.teacher || S.t || S.teachers[0]);
  S.todoByT = {};                                             // v58 — 새 부팅에서는 지금 선생님 몫만 믿습니다
                                                              // (기기에 남아 있던 옛 부팅본의 다른 선생님 할일이 섞이지 않게)
  todoSetFrom(res);                                           // v58 — 📝 할일·자유 메모 (선생님이 정해진 뒤에 넣습니다)
  if (res.today) S.dayLoad[S.t + '|' + res.today] = true;
  paintTeacherSel();
  syncLabel(false);
  S.lastSync = Date.now();
  $('#sheetLink').href = res.sheetUrl || '#';
  try { paintRoleUi(); } catch (eRU) {}   // v125 — 원장/선생님 화면 분리
  updateHeader();
}

/** 선생님 하나를 고른 상태로 캐시를 맞춥니다(그리기는 부르는 곳에서). */
function setTeacherInner(t){
  if (S.teachers.indexOf(t) < 0) t = S.teachers[0] || '';
  S.t = t;
  var d = S.allDays[t] || {};
  S.days = {};
  DAYS.forEach(function(x){ S.days[x] = (d[x] || []).slice(); });
  sortDaysByOrder();
  S.recs = (S.byT[t] || []).slice();
  rebuildIndex();
  rebuildStudents();
}

function paintTeacherSel(){
  var sel = $('#teacherSel');
  if (!sel) return;
  var isT125 = (typeof authIsTeacher === 'function' && authIsTeacher());   // v125 — 선생님 역할은 본인 이름으로 고정
  var list125 = isT125 ? [S.authTeacher || S.t] : S.teachers;
  sel.innerHTML = list125.map(function(t){
    return '<option value="' + esc(t) + '"' + (t === S.t ? ' selected' : '') + '>' + esc(t) + '</option>';
  }).join('');
  sel.disabled = !!isT125;
  sel.title = isT125 ? '내 반 전용 — 본인 반으로 고정되어 있습니다' : '선생님을 바꾸면 그 선생님 반 학생과 기록만 보입니다';
  document.title = '엠앤제이 수업진도 관리 · ' + S.t + (isT125 ? ' · 내 반 전용' : '');
  syncLabel(false);
}
/** v33 — 동기화 버튼에 지금 선택된 선생님 이름을 보여 줍니다(그 선생님 데이터만 새로 받음). */
function syncLabel(busy){
  var b = $('#btnSync');
  if (!b) return;
  if (busy){
    b.textContent = '⟳ 불러오는 중…';
    b.title = (S.t || '') + ' 선생님 데이터를 시트에서 새로 읽는 중…';
  } else {
    b.textContent = '⟳ ' + (S.t || '') + ' 동기화';
    b.title = '지금 선택된 ' + (S.t || '') + ' 선생님의 데이터(명단·누적기록·보강·진도이력)만 시트에서 새로 불러옵니다';
  }
}

/** 상단에서 선생님 전환 — 캐시만 다시 그립니다(0ms). 고른 선생님은 이 PC에 기억합니다. */
function setTeacher(t){
  if (!t) return;
  if (typeof authIsTeacher === 'function' && authIsTeacher() && t !== S.authTeacher){ paintTeacherSel(); return; }   // v125 — 선생님 역할은 전환 불가
  if (t === S.t){ paintTeacherSel(); return; }
  var prevT = S.t;
  setTeacherInner(t);
  if (S.fnScope === prevT) S.fnScope = S.t;   // v58 — 개인 메모를 보고 있었으면 새 선생님 메모로
  todoSwitch(S.t);                            // v58 — 📝 할일·자유 메모도 그 선생님 것으로
  try { localStorage.setItem(TKEY, S.t); } catch(e){}
  paintTeacherSel();
  S.current = null;
  resetDetail();
  try { prnRestore(); } catch (ePRc) {}   // v92 — 저장해 둔 🖨️ 출력보관 목록으로 먼저 칠하고(서버 목록은 아래 prnLoad 가 뒤에서 맞춤)
  try { prosRestore(); } catch (ePSc) {}  // v94 — 저장해 둔 🎯 예비생·상담 목록으로 오늘 상담 배지를 먼저 칠하고(서버 목록은 아래 prospectWarm 이 뒤에서 맞춤)
  try { if (typeof saveqApplyToCache === 'function') saveqApplyToCache(S.t); } catch(eSQ) {}   // v135 — 임시 보관 중인 변경을 새 선생님 화면에도 반영
  renderRows();
  buildLookup();
  fillDatalist();
  if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
  if (!$('#view-msg').classList.contains('hidden')){ ensureMsgInit(); renderMsg(); }
  if (!$('#view-exam').classList.contains('hidden')) renderExams();
  if (GB.open) renderGbModal();   // v71 — 보강 관리 모달이 열려 있으면 새 선생님 기준으로
  try { prospectWarm(); } catch (ePW) {}   // v88 — 🎯 오늘 상담 배지용 예비생 목록(한 번만 조용히)
  try { prnLoad(false); } catch (ePRN) {}   // v91 — 🖨️ 출력보관 목록(선생님마다 한 번 조용히)
  toast(S.t + ' 화면으로 바꿨습니다.');
}

function resetDetail(){
  $('#detail').innerHTML = '<div class="ph">학생을 고르면<br>지금까지의 수업 기록이 시간순으로 나옵니다.</div>';
}

function rebuildIndex(){
  var idx = {};
  var i, r;
  for (i = 0; i < S.recs.length; i++){
    r = S.recs[i];
    (idx[r.name] || (idx[r.name] = [])).push(r);
  }
  var stat = {};
  Object.keys(idx).forEach(function(name){
    var list = idx[name];
    list.sort(function(a, b){ return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
    var absent = 0;
    for (var k = 0; k < list.length; k++){
      if (/결석/.test(list[k].note || '') || /결석/.test(list[k].content || '')) absent++;
    }
    stat[name] = {
      count: list.length,
      absent: absent,
      lastDate: list[0].date,
      lastContent: list[0].content,
      lastNote: list[0].note
    };
  });
  S.idx = idx;
  S.part = stat;
  applyStats();
}

/** v32 — 서버 요약(S.sum)에 방금 저장한 보정(S.adj)을 더해 화면 통계(S.stat)를 만듭니다.
 *  요약이 없는 응답(전체 기록 부팅)에서는 예전처럼 방금 받은 기록으로만 셉니다. */
function applyStats(){
  var sum = (S.sum && S.sum[S.t]) || null;
  var base = S.part || {};
  if (!sum){ S.stat = base; return; }
  var out = {};
  Object.keys(base).forEach(function(n){ out[n] = base[n]; });
  var adj = (S.adj && S.adj[S.t]) || {};
  Object.keys(sum).forEach(function(n){
    var sv = sum[n] || {}, p = base[n], d = adj[n] || {};
    var months = {};
    Object.keys(sv.m || {}).forEach(function(m){ months[m] = sv.m[m]; });
    Object.keys(d.m || {}).forEach(function(m){
      months[m] = (months[m] || 0) + d.m[m];
      if (months[m] <= 0) delete months[m];
    });
    out[n] = {
      count: Math.max(0, (sv.c || 0) + (d.c || 0)),
      absent: Math.max(0, (sv.a || 0) + (d.a || 0)),
      lastDate: sv.last || (p ? p.lastDate : '') || '',
      lastContent: p ? p.lastContent : '',
      lastNote: p ? p.lastNote : '',
      months: months
    };
  });
  S.stat = out;
}

/** 캐시에 기록 1건 반영(같은 선생님·날짜·이름·구분은 교체, 내용이 비면 삭제) — 서버 왕복 없이 */
function applyLocalRec(teacher, date, name, content, note, memo, test, kind){
  kind = kind === '특강' ? '특강' : '';            // v55 — 특강은 정규 기록과 섮이지 않게
  var list = S.byT[teacher] || (S.byT[teacher] = []);
  var out = [], prev = null;
  for (var i = 0; i < list.length; i++){
    var r = list[i];
    if (r.date === date && r.name === name && (r.kind || '') === kind){ prev = r; continue; }
    out.push(r);
  }
  var hasNow = !!((content || '').trim() || (note || '').trim() || (memo || '').trim() || (test || '').trim());
  adjStat(teacher, name, date, prev, hasNow ? { content: content, note: note } : null);
  if ((content || '').trim() || (note || '').trim() || (memo || '').trim() || (test || '').trim()){
    out.unshift({ date: date, name: name, content: (content || '').trim(), note: (note || '').trim(),
      memo: (memo || '').trim(), test: (test || '').trim(), teacher: teacher, kind: kind });
  }
  S.byT[teacher] = out;
  if (teacher === S.t){
    S.recs = out.slice();
    rebuildIndex();
    rebuildStudents();
  }
}

/** v32 — 저장으로 바뀐 횟수·결석·월별 건수를 요약 위에 더할 값으로 기록합니다. */
function adjStat(teacher, name, date, prev, next){
  if (!S.sum || !S.sum[teacher]) return;        // 요약이 없으면 rebuildIndex 통계로 충분
  var byT = S.adj[teacher] || (S.adj[teacher] = {});
  var d = byT[name] || (byT[name] = { c: 0, a: 0, m: {} });
  var was = !!prev, now = !!next;
  if (!was && now) d.c += 1;
  if (was && !now) d.c -= 1;
  var absWas = prev ? (/결석/.test(prev.note || '') || /결석/.test(prev.content || '')) : false;
  var absNow = next ? (/결석/.test(next.note || '') || /결석/.test(next.content || '')) : false;
  if (absNow && !absWas) d.a += 1;
  if (absWas && !absNow) d.a -= 1;
  var m = String(date || '').slice(0, 7);
  if (m && was !== now){
    d.m[m] = (d.m[m] || 0) + (now ? 1 : -1);
    if (!d.m[m]) delete d.m[m];
  }
}

function rebuildStudents(){
  var seen = {}, out = [];
  DAYS.forEach(function(d){
    (S.days[d] || []).forEach(function(n){ if (!seen[n]) { seen[n] = 1; out.push(n); } });
  });
  Object.keys(S.stat).forEach(function(n){ if (!seen[n]) { seen[n] = 1; out.push(n); } });
  // v37 — 상태만 잡힌(요일·기록 없는) 신입생·휴원생도 목록에 들어오게
  Object.keys((S.statuses || {})[S.t] || {}).forEach(function(n){ if (!seen[n]) { seen[n] = 1; out.push(n); } });
  // v114 — 시작일만 적힌 학생도
  Object.keys((S.startDates || {})[S.t] || {}).forEach(function(n){ if (!seen[n]) { seen[n] = 1; out.push(n); } });
  // 반 순서(순서 열)대로 — 명단 관리 번호와 같은 순서로 보이게 (v20)
  var rank = orderRank();
  out.sort(function(a, b){
    var ra = rank[a] === undefined ? 1e9 : rank[a];
    var rb = rank[b] === undefined ? 1e9 : rank[b];
    return ra - rb;
  });
  S.students = out;
}

/* ───── 📅 수업 시작일 (v114) ─────────────────────────────────────
 * 학생DB O열(수업시작일 'YYYY-MM-DD') — 비면 바로 시작.
 * 시작일이 있는 학생은 그 날짜 이전의 「오늘의 수업 입력 · 학부모 문자」 목록에서 숨습니다(시작일 당일부터 나옴).
 * 명단 관리에는 그대로 남고 이름 옆에 📅 1/4 시작 배지가 붙습니다. */
function startDateOf(name, teacher){
  teacher = teacher || S.t;
  return ((S.startDates || {})[teacher] || {})[name] || '';
}
/** '2027-01-04' → '1/4' */
function startDateLbl(sd){
  var m = String(sd || '').match(/^\d{4}-(\d{1,2})-(\d{1,2})$/);
  return m ? (Number(m[1]) + '/' + Number(m[2])) : String(sd || '');
}
/** 그 날짜(date)에 이 학생이 아직 시작 전인가 — 시작일이 있고 date < 시작일 */
function startBefore(name, date, teacher){
  if (!date) return false;
  var sd = startDateOf(name, teacher);
  return !!sd && date < sd;
}

/* ───── 🔢 학생 순서 · 🕙 시간대 (v22) ─────
 * 순서는 선생님 반마다 하나의 줄서기이고, 학생DB '순서' 열에 저장됩니다.
 * 요일 명단은 (1) 시간대(1부 → 2부 → 미지정) (2) 반 순서 로 정렬해 보여줍니다.
 * 시간대는 학생DB 요일 칸(C~H)에 그 요일 이름표로 저장되고, 'O' 는 '수업 있음 · 시간 미지정' 입니다.
 *   · 월~금: 1부 '5시' · 2부 '7시'   /   토: 1부 '10시' · 2부 '12시'
 */
function orderRank(){
  var rank = {};
  (S.orders[S.t] || []).forEach(function(n, i){ rank[n] = i; });
  return rank;
}
/** 시간대 값 → 부(部) — '5시'·'10시' = 1부, '7시'·'12시' = 2부, 그 밖(미지정) = 0 */
function slotPart(s){
  if (s === '5시' || s === '10시') return 1;
  if (s === '7시' || s === '12시') return 2;
  return 0;
}
/** 그 요일의 1부·2부 이름표 — 월~금 '5시'·'7시' / 토 '10시'·'12시' */
function partLabel(day, part){
  if (part === 1) return day === '토' ? '10시' : '5시';
  if (part === 2) return day === '토' ? '12시' : '7시';
  return '';
}
/** 그 요일의 이름표 두 개 — ['5시','7시'] 또는 ['10시','12시'] */
function partLabels(day){ return [partLabel(day, 1), partLabel(day, 2)]; }
/** 어떤 시간대 값이든 그 요일 기준 이름표로 ('5시' in 토 → '10시') */
function slotForDay(s, day){ var p = slotPart(s); return p ? partLabel(day, p) : ''; }
/** 시간대 필터 값을 그 요일에 맞는 이름표로 (같은 부(部)는 그대로 유지) */
function slotFForDay(f, day){
  if (!f || f === 'all' || f === '미지정' || f === '특강' || f === '미출력' || f === '미라클') return f || 'all';   // v91 — '미출력' · v157 — '미라클'(🌅 미라클모닝) 필터는 요일과 무관하게 그대로
  var p = slotPart(f);
  return p ? partLabel(day, p) : '미지정';
}
/** 시간대 정렬 순위 — 1부(0) → 2부(1) → 미지정(2) */
function slotRank(s){ var p = slotPart(s); return p ? p - 1 : 2; }
/** 그 요일의 이 학생 시간대 — 그 요일 이름표 | '' (미지정) */
function slotOf(name, day){
  if (!day) return '';
  var m = (S.slots[S.t] || {})[name];
  return (m && m[day]) ? slotForDay(m[day], day) : '';
}
/** 시간대 → 배지 색 class — 1부(5시·10시) 파랑, 2부(7시·12시) 주황 */
function slotClass(s){ var p = slotPart(s); return p === 1 ? 's5' : (p === 2 ? 's7' : ''); }
/** 요일 칩 class — 켜짐(1부/2부 색) · 꺼짐 */
function dchipClass(on, s){
  if (!on) return 'dchip';
  var p = slotPart(s);
  return 'dchip on' + (p === 1 ? ' s5' : (p === 2 ? ' s7' : ''));
}
/** 시간대 → 화면 이름표 */
function slotName(s){ return s || '시간 지정'; }
/** 순서대로 + 시간대 순으로 정렬한 요일별 명단을 S.days·S.allDays 에 함께 반영 */
function sortDaysByOrder(){
  var rank = orderRank();
  DAYS.forEach(function(d){
    var arr = (S.days[d] || []).slice().sort(function(a, b){
      var sa = slotRank(slotOf(a, d)), sb = slotRank(slotOf(b, d));
      if (sa !== sb) return sa - sb;
      var ra = rank[a] === undefined ? 1e9 : rank[a];
      var rb = rank[b] === undefined ? 1e9 : rank[b];
      return ra - rb;
    });
    S.days[d] = arr;
    if (S.allDays[S.t]) S.allDays[S.t][d] = arr;
  });
}
/* ───── 🕒 그날 보강(연동) — 보강예약 + 누적기록 (v28) ─────
 * 📋 오늘의 수업 입력 · 📩 학부모 문자 · 🕒 시간표가 같은 보강 학생을 보도록 한 곳에서 모읍니다.
 *   ① 보강예약에서 온 보강 (S.extra — '＋ 보강 추가'·'오늘만 학생 추가'·새로고침이 합쳐 둔 목록)
 *   ② 서버 보강예약 원본 (S.extras — 시간대가 더 정확할 때가 있음)
 *   ③ 누적기록에 이미 저장된 보강 — 그 날짜 요일에 정규 명단이 없는 학생의 기록
 * ✕로 뺀 보강은 이 PC에 기억해 두고(그 날짜에만) 다시 넣지 않습니다.
 */
var XKEY = 'mj_extra_x_v28';   // '선생님|날짜|이름' → 1 (그 날짜 목록에서 뺀 보강)
var XD = null;
function xdMap(){
  if (XD) return XD;
  XD = {};
  try {
    var raw = localStorage.getItem(XKEY);
    if (raw){
      var o = JSON.parse(raw) || {}, today = todayYmd();
      Object.keys(o).forEach(function(k){
        var p = k.split('|');
        if (p.length >= 2 && p[1] && p[1] >= today) XD[k] = 1;   // 지난 날짜 기억은 버립니다
      });
    }
  } catch(e){ XD = {}; }
  return XD;
}
function isXdOf(teacher, date, name){ return !!xdMap()[teacher + '|' + date + '|' + name]; }
function setXdOf(teacher, date, name, on){
  var m = xdMap(), k = teacher + '|' + date + '|' + name;
  if (on) m[k] = 1; else delete m[k];
  try { localStorage.setItem(XKEY, JSON.stringify(m)); } catch(e){}
}
/** 그 선생님 반 학생인가 — 지금 반은 S.days, 다른 반은 S.allDays 로 확인 */
function rosterHas(teacher, name, day){
  if (!day || !name) return false;
  if (teacher === S.t) return (S.days[day] || []).indexOf(name) >= 0;
  var m = (S.allDays || {})[teacher] || {};
  return (m[day] || []).indexOf(name) >= 0;
}

/* ───── v116 · 같은 날 정규 수업 + 보강 ─────────────────────────────────────
 * 보강이 정규 수업과 같은 날에 잡힐 수 있습니다(현님: "보강하는 날짜가 정규수업날이랑 같이 할 수도 있어").
 *  · 보강예약(보강예약 시트 · S.extra/S.extras)은 그 요일 정규 명단에 있는 학생도 받습니다.
 *  · 화면은 정규 1줄 그대로 두고 그 줄에 `+ 보강` 배지를 붙입니다(진도·테스트·숙제·출결·학부모 문자를 한 칸에 함께 기록).
 *  · 그 정규 줄을 출석으로 저장하면(누적기록에 출석 기록이 생기면) 그 보강은 자동으로 `보강완료` — 잡혀 있는 보강(미처리)에서 빠집니다.
 *  · 정규 명단에 없는 날짜의 보강은 예전 그대로 독립 보강 줄입니다(rec 기반 보강도 예전처럼 정규 명단 학생은 제외).
 */
/** v116 — 그 선생님·그 날짜·그 학생에게 직접 잡아 둔 보강예약이 있는가 (정규 수업일 포함) */
function extraReservedOn(teacher, date, name){
  teacher = teacher || S.t;
  if (!date || !name) return false;
  if (isXdOf(teacher, date, name)) return false;
  var hit = false;
  (S.extra[teacher + '|' + date] || []).forEach(function(e){ if (e && e.n === name) hit = true; });
  if (!hit) (S.extras || []).forEach(function(e){
    if (e && e.teacher === teacher && e.date === date && e.name === name) hit = true;
  });
  return !!hit;
}
/** v116 — 같은 날 정규 수업일 보강이 출석으로 저장되어 끝났는가 — 그 날짜 정규 기록이 있고 결석이 아님 */
function extraDoneFor(teacher, date, name){
  teacher = teacher || S.t;
  var list = (S.byT || {})[teacher] || [];
  for (var i = 0; i < list.length; i++){
    var r = list[i];
    if (!r || r.date !== date || r.name !== name || (r.kind || '') !== '') continue;
    return !(/결석/.test(r.note || '') || /결석/.test(r.content || ''));
  }
  return false;
}
/** v116 — 그 날짜 보강이 「그 요일 정규 수업이 있는 학생」의 보강인지 */
function extraSameDayReg(teacher, date, name){
  var wd = dayOfDate(date) || '';
  return !!wd && rosterHas(teacher || S.t, name, wd);
}
/** v116 — 보강예약이 잡혀 있는데 아직 보강완료가 아닌(처리할) 보강인지 */
function extraPendingMk(teacher, date, name){
  if (!extraReservedOn(teacher, date, name)) return false;
  if (extraSameDayReg(teacher, date, name) && extraDoneFor(teacher, date, name)) return false;
  return true;
}

/* ───── ❄️ 방학특강 (v55) ───────────────────────────────────────
 * 정규 수업(5시·7시 / 토 10시·12시)과 별개로, 신청한 학생만 정규 요일과 다른 요일에 오는
 * 방학특강(13:00~16:00)을 기록합니다. 학생DB M열(특강 Y/빈칸)·N열(특강요일 '월수금')에 저장되고,
 * 누적기록 H열(수업시간)에 '특강'으로 남아 정규 수업 진도와 섞이지 않습니다.
 * 모드를 끄면(OFF) 특강 버튼·명단의 특강 설정·시간표 특강 줄이 모두 숨고 기존 데이터는 그대로 남습니다.
 */
function spMode(){ return (S.specialMode || 'ON') !== 'OFF'; }
function spOf(name, teacher){
  teacher = teacher || S.t;
  var m = (S.special || {})[teacher] || {};
  return m[name] || null;
}
/** 그 선생님 반의 특강 학생 이름 (반 순서대로) */
function spNamesOf(teacher){
  teacher = teacher || S.t;
  var m = (S.special || {})[teacher] || {};
  var rank = {};
  ((S.orders || {})[teacher] || []).forEach(function(n, i){ rank[n] = i; });
  var out = Object.keys(m).filter(function(n){ return m[n] && m[n].on && (m[n].days || []).length; });
  out.sort(function(a, b){ var ra = rank[a] === undefined ? 1e9 : rank[a], rb = rank[b] === undefined ? 1e9 : rank[b]; return ra - rb; });
  return out;
}
function spOnDay(name, day, teacher){
  var sp = spOf(name, teacher);
  if (!sp || !sp.on) return false;
  return (sp.days || []).indexOf(day) >= 0;
}
/** v110 — ❄️ 특강 일정표: 그 선생님 목록 / 그 날짜 목록 (S.specialSched — 부팅 응답에 함께 옴) */
function spSchedOf(teacher){ return ((S.specialSched || {})[teacher || S.t] || []); }
function spSchedOn(date, teacher){
  var list = spSchedOf(teacher || S.t), out = [];
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].date === date) out.push(list[i]);
  return out;
}
/** 그날 특강 줄 — [{n, s:'특강', x, sp:true, sched?, skind?, sstatus?, smemo?}] (요일이 맞는 특강 수강생 + 오늘만 넣은 특강)
 * v110 — 그 날짜(date)에 ❄️ 특강 일정표(특강일정) 데이터가 1건이라도 있으면 요일 고정 S.special 대신
 *        날짜별 특강일정을 우선 사용합니다(유형·상태·메모는 entry.skind/sstatus/smemo).
 *        특강일정이 0건인 날짜는 예전처럼 S.special 요일 고정 목록을 그대로 씁니다(fallback 100% 보존). */
function specialEntries(day, date){
  var out = [], seen = {};
  if (!spMode() || !day) return out;
  var rank = orderRank();
  /* v110 — 날짜별 특강 일정표 우선 */
  if (date){
    var sched = spSchedOn(date, S.t);
    if (sched.length){
      sched.forEach(function(x){
        if (!x || !x.student || seen[x.student]) return;
        seen[x.student] = 1;
        out.push({ n: x.student, s: '특강', x: false, sp: true, sched: true,
          skind: (x.kind === '보강' ? '보강' : '정규'),
          sstatus: (x.status === '결석' ? '결석' : '예정'),
          smemo: x.memo || '' });
      });
      out.sort(function(a, b){
        var ra = rank[a.n] === undefined ? 1e9 : rank[a.n], rb = rank[b.n] === undefined ? 1e9 : rank[b.n];
        if (ra !== rb) return ra - rb;
        return a.n < b.n ? -1 : (a.n > b.n ? 1 : 0);
      });
      return out;
    }
  }
  var names = spNamesOf(S.t).filter(function(n){ return spOnDay(n, day) && !isWonStudent(n) && !startBefore(n, date); });
  names.sort(function(a, b){ var ra = rank[a] === undefined ? 1e9 : rank[a], rb = rank[b] === undefined ? 1e9 : rank[b]; return ra - rb; });
  names.forEach(function(n){ if (seen[n]) return; seen[n] = 1; out.push({ n: n, s: '특강', x: false, sp: true }); });
  function addEx(nm){
    nm = String(nm == null ? '' : nm).trim();
    if (!nm || seen[nm]) return;
    if (date && isXdOf(S.t, date, nm)) return;
    if (spOnDay(nm, day)) return;                 // 이미 위에 있습니다
    seen[nm] = 1;
    out.push({ n: nm, s: '특강', x: true, sp: true, src: 'res' });
  }
  (S.extra[S.t + '|' + date] || []).forEach(function(e){ if (e.s === '특강') addEx(e.n); });
  (S.extras || []).forEach(function(e){ if (e.teacher === S.t && e.date === date && e.slot === '특강') addEx(e.name); });
  return out;
}
/** 입력·문자 화면에 보일 전체 목록 — 정규 명단 + (정규 명단에 없는) 특강 학생 ([특강] 배지) */
function viewEntries(day, date){
  var out = dayEntries(day, date);
  if (!spMode()) return out;
  var seen = {};
  out.forEach(function(e){ seen[e.n] = 1; });
  specialEntries(day, date).forEach(function(e){ if (!seen[e.n]) out.push(e); });
  return out;
}
/** 그 선생님·그 날짜의 보강 — [{n, s, x:true, src:'res'|'rec', inReg, done}]
 *  v116 — 정규 명단 학생의 「같은 날 정규 수업 + 보강」도 포함합니다(inReg:true · rowFor 는 독립 줄 대신 + 보강 배지).
 *         누적기록(rec) 기반 보강은 예전처럼 그 요일 정규 명단에 없는 학생만입니다. */
function extraEntriesOn(date, day, teacher){
  teacher = teacher || S.t;
  day = day || dayOfDate(date) || '';
  var out = [], seen = {};
  function add(name, slot, src){
    name = String(name == null ? '' : name).trim();
    if (!name || seen[name]) return;
    if (date && isXdOf(teacher, date, name)) return;
    var inReg = rosterHas(teacher, name, day);
    if (src === 'rec' && inReg) return;             // 누적기록 기반 보강은 그 요일 정규 명단에 없는 학생만 (기존 그대로)
    seen[name] = 1;
    out.push({ n: name, s: (String(slot) === '특강' ? '특강' : slotForDay(slot || '', day)), x: true, src: src,
      inReg: inReg, done: (inReg && src === 'res') ? extraDoneFor(teacher, date, name) : false });
  }
  // ① 이 화면에서 넣은 보강 + 보강예약에서 합쳐 둔 목록
  (S.extra[teacher + '|' + date] || []).forEach(function(e){ add(e.n, e.s, 'res'); });
  // ② 서버 보강예약 원본 (시간대 보정)
  (S.extras || []).forEach(function(e){
    if (e.teacher === teacher && e.date === date) add(e.name, e.slot, 'res');
  });
  // ③ 누적기록에 저장된 보강 — 그 날짜 요일이 정규 명단에 없는 학생
  (S.byT[teacher] || []).forEach(function(r){
    if (r.date !== date) return;
    add(r.name, '', 'rec');
  });
  return out;
}
/** 그날 화면에 보이는 줄 전체 — [{n, s, x}] (x=보강). 1부 → 2부 → 미지정, 그룹 안은 반 순서. */
function dayEntries(day, date){
  var out = [], seen = {};
  (day && S.days[day] ? S.days[day] : []).forEach(function(n){
    if (seen[n]) return;
    if (startBefore(n, date)) return;   // v114 — 📅 수업 시작일 전이면 이 날짜 목록에서 숨김
    seen[n] = 1;
    out.push({ n: n, s: slotOf(n, day), x: false });
  });
  // v28 — 보강예약·누적기록의 보강도 같은 목록에 (정규 명단에 있으면 넣지 않으니 중복 줄이 없습니다)
  // v116 — 같은 날 정규 수업 + 보강(inReg)은 이미 정규 줄이 있으므로 여기서 건너뜁니다(1줄 유지 + rowFor 가 + 보강 배지).
  extraEntriesOn(date, day).forEach(function(e){
    if (seen[e.n]) return;
    seen[e.n] = 1;
    out.push(e);      // 같은 날 정규 줄이 이미 있으면 seen 에서 걸러 1줄 유지 · 시작일 전 등으로 정규 줄을 숨긴 날은 독립 보강 줄로 남습니다
  });
  out.sort(function(a, b){
    var d = slotRank(a.s) - slotRank(b.s);
    if (d) return d;
    if (a.x !== b.x) return a.x ? 1 : -1;
    return 0;      // 같은 묶음 안에서는 원래 순서(반 순서) 그대로 (sort 는 안정 정렬)
  });
  return out;
}
/** 지금 고른 시간대 필터에 이 학생이 맞는가 */
function slotFilterOk(s){
  if (S.slotF === 'all') return true;
  if (S.slotF === '미출력') return true;          // v91 · 1안 — 미출력 필터는 시간대와 상관없이 전체에서 거릅니다(renderRows 가 따로 거름)
  if (s === '특강') return S.slotF === '특강';      // v55 — 특강 줄은 「❄️ 특강」에서만
  if (S.slotF === '특강') return false;
  return slotRank(s) === slotRank(S.slotF === '미지정' ? '' : S.slotF);
}
/** 시간대 지정 값 바꾸기(화면만) + 정렬 다시 */
function setSlotLocal(name, day, slot){
  var m = S.slots[S.t] || (S.slots[S.t] = {});
  var o = m[name] || (m[name] = {});
  o[day] = slot;
  sortDaysByOrder();
}
/** 배지를 눌렀을 때 다음 값 — 미지정 → 1부 → 2부 → 1부 … (그 요일 이름표) */
function nextSlot(s, day){ var p = slotPart(s); return partLabel(day || S.day, p === 1 ? 2 : 1); }
/** 그 학생이 그날 속한 시간대 묶음(같은 시간대 학생들, 반 순서) */
function groupListOf(name){
  var s = slotOf(name, S.day);
  return (S.days[S.day] || []).filter(function(n){ return slotOf(n, S.day) === s; });
}
/** 입력 화면에서 보이는 번호 — 이 요일 그 시간대 묶음 안에서 1,2,3… (v23)
 *  화면에 늘어선 차례(묶음 머리 아래 줄 순서)와 1:1로 맞습니다. 없으면 0(–). */
function groupNo(name){
  if (!S.day || !name) return 0;
  var i = groupListOf(name).indexOf(name);
  return i < 0 ? 0 : i + 1;
}
/** 한 묶음 안에서 바뀐 순서를 반 순서(S.orders)에 반영 → 시트에 백그라운드 저장 */
function applyGroupOrder(groupOrder){
  var g = (S.orders[S.t] || []).slice();
  var keep = groupOrder.filter(function(n){ return g.indexOf(n) >= 0; });
  var pos = [];
  g.forEach(function(n, k){ if (keep.indexOf(n) >= 0) pos.push(k); });
  for (var k = 0; k < pos.length; k++) g[pos[k]] = keep[k];
  S.orders[S.t] = g;
  sortDaysByOrder();
  renderRows();
  queueOrder();
}
