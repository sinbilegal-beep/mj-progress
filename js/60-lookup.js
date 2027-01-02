/* 60-lookup.js
 * 🔍 학생별 진도 조회 탭
 */
/* ───────────────────────── 조회 탭 ───────────────────────── */
function buildLookup(){
  var wrap = $('#groups');
  wrap.innerHTML = '';
  var all = gradeSortedList((S.students || []).slice(), gsOf('lookup'), function(n){ return stuGrade(n); });   // v71 — 학년순 ↑/↓
  var inR = [], out = [];
  all.forEach(function(n){ (dayTagsOf(n) ? inR : out).push(n); });
  wrap.appendChild(sectionTitle(S.t + ' 반 · ' + inR.length + '명'));
  inR.forEach(function(n){ wrap.appendChild(stuBtn(n)); });
  if (!all.length){
    var ph = document.createElement('div');
    ph.className = 'ph';
    ph.style.padding = '26px 10px';
    ph.style.fontSize = '13px';
    ph.innerHTML = '등록된 학생이 없습니다.<br>「👥 명단 관리」에서 학생을 추가해 주세요.';
    wrap.appendChild(ph);
  } else if (out.length){
    wrap.appendChild(outsideToggle());
    out.forEach(function(n){ wrap.appendChild(stuBtn(n)); });
  }
  updateLookupSearch();
  if (S.current) markCurrent();
  paintGsChips();   // v71 — 학년순 칩 글자
}
/** '명단 밖 학생'은 기본으로 접어 둡니다 — 검색어가 있으면 자동으로 펼처집니다. */
function outsideToggle(){
  var b = document.createElement('button');
  b.className = 'otoggle';
  b.id = 'outToggle';
  b.addEventListener('click', function(){
    S.outOpen = !S.outOpen;
    paintOutside();
  });
  return b;
}
function outsideOpen(){
  var q = $('#qLookup') ? ($('#qLookup').value || '').trim() : '';
  return !!S.outOpen || !!q;
}
function paintOutside(){
  var q = $('#qLookup') ? ($('#qLookup').value || '').trim() : '';
  var open = outsideOpen();
  var n = 0;
  $$('#groups .stu.out').forEach(function(el){
    n++;
    var match = mpMatch(el.dataset.name, q);       // v40 — 이름 일부 또는 초성
    el.classList.toggle('hidden', !open || !match);
  });
  var b = $('#outToggle');
  if (!b) return;
  b.innerHTML = '<span class="ar">' + (open ? '▾' : '▸') + '</span> 명단 밖 학생 <b>' + n + '명</b> ' +
    (open ? '접기' : '펼쳐보기') +
    (q && !S.outOpen ? '<span class="hint">검색 결과 포함</span>' : '');
  b.setAttribute('aria-expanded', open ? 'true' : 'false');
}
function sectionTitle(t){
  var el = document.createElement('div');
  el.className = 'gtitle';
  el.textContent = t;
  return el;
}
function stuBtn(name){
  var d = dayTagsOf(name);
  var b = document.createElement('button');
  b.className = 'stu' + (d ? '' : ' out');
  b.dataset.name = name;
  b.innerHTML = '<span class="n">' + esc(name) + '</span>' + examMiniHtml(name) +
    '<span class="d">' + esc(d ? d + '요일' : '') + '</span>' +
    '<span class="c">' + countLabel(name) + '</span>';
  b.addEventListener('click', function(){ selectStudent(name); });
  return b;
}
function dayTagsOf(name){
  return daysOf(name).join('');
}
function countLabel(name){
  var st = statOf(name);
  return st && st.count ? st.count + '회' : '';
}
function updateLookupCounts(){
  $$('#groups .stu').forEach(function(b){
    var c = b.querySelector('.c');
    if (c) c.textContent = countLabel(b.dataset.name);
    var d = b.querySelector('.d');
    if (d) d.textContent = dayTagsOf(b.dataset.name) ? dayTagsOf(b.dataset.name) + '요일' : '';
  });
}
function updateLookupSearch(){
  var q = ($('#qLookup').value || '').trim();
  $$('#groups .stu').forEach(function(b){
    if (b.classList.contains('out')) return;
    b.classList.toggle('hidden', !mpMatch(b.dataset.name, q));   // v40 — 이름 일부 또는 초성
  });
  paintOutside();
}
function markCurrent(){
  $$('#groups .stu').forEach(function(b){ b.classList.toggle('on', b.dataset.name === S.current); });
}
function selectStudent(name){
  S.current = name;
  S.mon = null;          // 학생을 바꾸면 그 학생의 가장 최근 월을 기본으로
  markCurrent();
  renderStudent(name);
}

/* ───── v88 — 학생 원클릭 이동 (🔍 진도 조회 · 📁 자료함 · 🔗 학부모 링크 복사) ─────
 *  · 오늘의 수업 입력 줄 · 시간표 옆 전체 목록 · 학생별 진도 조회 헤더 · 자료함 헤더에서 같은 버튼을 씁니다.
 *  · 🔍 진도 조회: 그 학생의 진도 조회로 이동(이미 있으면 맨 위로) · 📁 자료함: 진도 조회의 📁 학생 자료함으로 바로
 *    (자료함을 쓰는 반 FILE_TEACHERS 일 때만) · 🔗 학부모 링크 복사: 학부모 전용 진도표 주소(?p=)를 클립보드로 복사. */
function stuIsWon(name, teacher){
  teacher = teacher || S.t;
  if (!unassignedOf(teacher, name)) return false;
  return statusOf(name, teacher) === '휴원';
}
/** 🔍 진도 조회 · 📁 자료함 · 🔗 학부모 링크 복사 버튼 한 줄 — {icon:true} 면 아이콘만(좁은 표 칸용) */
function stuQaHtml(name, o){
  o = o || {};
  var ic = !!o.icon;
  var h = '<span class="sqacts' + (o.cls ? ' ' + o.cls : '') + '">';
  h += '<button type="button" class="sqbtn' + (ic ? ' icon' : '') + '" data-sq="lookup" data-name="' + esc(name) + '"' +
    ' title="' + esc(ic ? (name + ' 진도 조회로 이동') : (name + ' 학생 진도 조회 맨 위로 이동')) + '"' +
    ' aria-label="' + esc(name + ' 진도 조회') + '">' + (ic ? '🔍' : '🔍 진도 조회') + '</button>';
  if (fileVaultOn(o.teacher || S.t)){
    h += '<button type="button" class="sqbtn' + (ic ? ' icon' : '') + '" data-sq="files" data-name="' + esc(name) + '"' +
      ' title="' + esc(name + ' 학생 자료함 열기') + '"' +
      ' aria-label="' + esc(name + ' 자료함') + '">' + (ic ? '📁' : '📁 자료함') + '</button>';
  }
  h += '<button type="button" class="sqbtn' + (ic ? ' icon' : '') + '" data-sq="link" data-name="' + esc(name) + '"' +
    ' title="' + esc(name + ' 학부모 전용 진도표 링크 복사') + '"' +
    ' aria-label="' + esc(name + ' 학부모 링크 복사') + '">' + (ic ? '🔗' : '🔗 학부모 링크 복사') + '</button>';
  h += '</span>';
  return h;
}
/** 🔗 학부모 전용 진도표 링크(?p=)를 클립보드로 복사 — 진도 기록·토큰이 없거나 휴원생이면 안내만 */
function stuCopyParentLink(name, teacher){
  teacher = teacher || S.t;
  if (!name) return false;
  if (stuIsWon(name, teacher)){
    toast(name + ' 님은 휴원생이라 학부모 진도표 링크를 제공하지 않습니다.', true);
    return false;
  }
  var link = ttAllLinkFor(teacher, name);
  if (!link){
    if (!nlazyReady()){
      if (typeof nlazyEnsure === 'function') nlazyEnsure();
      toast(name + ' 학부모 진도표 링크를 불러오는 중입니다. 잠시 후 다시 눌러 주세요.');
      return false;
    }
    toast(name + ' 님은 개념노트 진도 기록이 아직 없어 학부모 진도표 링크가 없습니다.', true);
    return false;
  }
  writeClipboard(link, function(){
    toast(name + ' 학부모용 진도표 링크를 복사했습니다. 보낼 곳에 붙여넣기 하세요.');
  }, function(){
    toast('복사하지 못했습니다. 링크를 직접 선택해 복사해 주세요.', true);
  });
  return true;
}
/** 원클릭 이동 — action 'lookup' | 'files' | 'link' */
function stuQuickAct(action, name, teacher){
  if (!name) return;
  teacher = teacher || S.t;
  if (action === 'link'){ stuCopyParentLink(name, teacher); return; }
  if (action !== 'lookup' && action !== 'files') return;
  if (teacher !== S.t && (S.teachers || []).indexOf(teacher) >= 0) setTeacher(teacher);
  showTab('lookup');
  selectStudent(name);
  var jump = function(){
    try {
      if (action === 'files'){
        var fv = document.querySelector('#detail #fv');
        if (fv && typeof fv.scrollIntoView === 'function') fv.scrollIntoView({ block: 'start' });
        else if (fv && typeof fv.getBoundingClientRect === 'function') fv.scrollIntoView();
      } else {
        var dh = document.querySelector('#detail .dhead');
        if (dh && typeof dh.scrollIntoView === 'function') dh.scrollIntoView({ block: 'start' });
      }
    } catch (e) {}
  };
  if (typeof setTimeout === 'function') setTimeout(jump, 30); else jump();
}

/* ────────────── 월별 보기 도우미 (v14) ──────────────
 *  S.mon = 'YYYY-MM' : 그 달 기록 + 직전 달 마지막 7일을 이어서
 *  S.mon = 'all'     : 달별로 묶어서 전체
 */
function addDaysISO(dateStr, n){
  var d = new Date(+dateStr.slice(0,4), (+dateStr.slice(5,7)) - 1, (+dateStr.slice(8,10)) + n);
  return ymd(d);
}
/** 학생 기록이 있는 연-월 목록 (최신순) */
function monthsOf(name){
  var list = S.idx[name] || [], seen = {}, out = [];
  for (var i = 0; i < list.length; i++){
    var m = String(list[i].date || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(m) || seen[m]) continue;
    seen[m] = 1; out.push(m);
  }
  out.sort(function(a, b){ return a < b ? 1 : (a > b ? -1 : 0); });
  return out;
}
function recsBetween(name, a, b){
  return (S.idx[name] || []).filter(function(r){
    var d = String(r.date || '');
    return d >= a && d <= b;
  });
}
function monRecs(name, m){ return recsBetween(name, m + '-01', m + '-31'); }
/** 최근 연도면 '12월', 다른 연도면 '2025.12' */
function monLabel(m, yref){
  return (m.slice(0,4) === yref) ? (+m.slice(5,7)) + '월' : m.slice(0,4) + '.' + m.slice(5,7);
}
function monTitle(m){ return m.slice(0,4) + '년 ' + (+m.slice(5,7)) + '월'; }
function mdLabel(d){ return (+d.slice(5,7)) + '/' + d.slice(8,10); }
/** 해당 월 1일 기준 직전 7일 (예: 12월 → 11/24 ~ 11/30) */
function prevWeekRange(m){
  var first = m + '-01';
  return { start: addDaysISO(first, -7), end: addDaysISO(first, -1) };
}
/* ───── 📝 일일테스트 = 시험명 + 점수 (v19) ─────
   저장형식(G열): '시험명 | 점수' — 둘 중 하나만 있어도 되고, 한쪽만 있으면 구분자 없이 그 값만 저장합니다.
   예전에 단일 문자열로 저장된 기록('유사문제풀이 (40문항)')은 | 가 없으므로 통째로 시험명이 되고 점수는 빈 칸입니다. */
var TEST_SEP = ' | ';
function testJoin(name, score){
  var n = String(name == null ? '' : name).trim();
  var s = String(score == null ? '' : score).trim().replace(/\s*\|\s*/g, ' ');
  if (n && s) return n + TEST_SEP + s;
  return n || s;
}
function testSplit(v){
  var t = String(v == null ? '' : v).trim();
  if (!t) return { name: '', score: '' };
  var i = t.indexOf('|');
  if (i < 0) return { name: t, score: '' };
  var n = t.slice(0, i).trim(), s = t.slice(i + 1).trim();
  if (!n) return { name: s, score: '' };
  return { name: n, score: s };
}
/** 읽기 좋은 표시 — '시험명 · 점수' (한쪽만 있으면 그 값만) */
function testLabel(v){
  var p = testSplit(v);
  return p.name && p.score ? (p.name + ' · ' + p.score) : (p.name || p.score || '');
}
/** 타임라인용 — 시험명 + 점수 배지 */
function testHtml(v){
  var p = testSplit(v);
  if (!p.name && !p.score) return '';
  return (p.name ? esc(p.name) : '') + (p.score ? '<i class="tscore">' + esc(p.score) + '</i>' : '');
}
/** 이 줄의 일일테스트 두 칸을 저장형식 하나로 */
function testOf(tr){
  if (!tr) return '';
  var n = tr.querySelector('td.test .tp-n'), s = tr.querySelector('td.test .tp-s');
  return testJoin(n ? n.value : '', s ? s.value : '');
}

/** 📝 일일테스트가 기록된 수업인지 (v17 강조·필터) */
function isTestRec(r){ return !!(r && String(r.test || '').trim()); }
function tlItem(r){
  var hasTest = isTestRec(r);
  var isSp = (r && r.kind === '특강');
  var content = String((r && r.content) || '');
  var note = String((r && r.note) || '');
  var hasC = !!content.trim();
  var noteAbs = /결석/.test(note);
  var isAbs = !hasC && noteAbs;   // 진도 없이 「결석」만 있는 날
  /* v78 — 📘 진도 · 📝 테스트 라벨 카드형: 진도와 일일테스트를 같은 라벨 칩·같은 굵기로 나란히 보여 줍니다.
     (has-test 파란 그라데이션·이중 왼쪽 선·날짜 아래 📝 테스트 배지는 걷어냄 · 과제·내부메모는 보조 톤) */
  return '<div class="item' + (hasTest ? ' has-test' : '') + (isSp ? ' is-sp' : '') + (isAbs ? ' is-abs' : '') + '">' +
    '<div class="d">' + esc(String(r.date || '').replace(/-/g,'.')) +
      '<small>' + esc(DOW[(new Date(String(r.date).replace(/-/g,'/')).getDay())] || '') + '요일</small>' +
      (isSp ? '<span class="tbadge sp">[특강]</span>' : '') +
    '</div>' +
    '<div class="body">' +
      '<div class="trow prog"><span class="tlbl prog">📘 진도</span>' +
        (hasC ? '<div class="c">' + esc(content) + '</div>'
              : '<div class="c none">(진도 기록 없음)</div>') + '</div>' +
      (hasTest ? '<div class="trow test"><span class="tlbl test">📝 테스트</span><div class="it">' + testHtml(r.test) + '</div></div>' : '') +
      (note ? '<div class="trow sub"><div class="n' + (noteAbs ? ' abs' : '') + '">' + esc(note) + '</div></div>' : '') +
      (function(){ var lm = memoUserText(r.memo); return lm ? '<div class="trow sub"><div class="im"><b>🔒 내부메모(학부모 비공개)</b>' + esc(lm) + '</div></div>' : ''; })() +   /* v134 — 선생님이 직접 쓴 순수 메모만(시스템 태그 제외) */
    '</div>' +
  '</div>';
}

/** 캐시에서 즉시 그립니다. v33 은 전체 기록을 받아 두었으면 서버를 부르지 않습니다. */
function histLoaded(name, m){
  if (!S.slim) return true;
  if (S.histFull[S.t]) return true;      // v33 — 전체 이력 보유 = 모든 학생·월 즉시
  if (m === 'all') return !!S.histAll[name];
  return !!(S.hmon[name] && S.hmon[name][m]);
}
/** 학생 1명의 기록을 그 달(또는 전체)만 받아 옵니다. */
function fetchHist(name, m, cb){
  if (S.histFull[S.t]){ if (cb) cb(false); return; }       // v33 — 이미 전체 보유
  if (S.histPre){                                          // v33 — 프리로드 중: 그 응답을 기다립니다(중복 호출 없음)
    S.histWait.push(function(){ if (cb) cb(false); });
    return;
  }
  var k = name + '|' + m;
  if (S.histBusy[k]) return;
  S.histBusy[k] = 1;
  call('apiHist', [name, S.t, m], function(res){
    delete S.histBusy[k];
    if (res && res.ok){
      mergeRecs(S.t, res.records || []);
      if (m === 'all') S.histAll[name] = true;
      else { (S.hmon[name] || (S.hmon[name] = {}))[m] = true; }
      if (cb) cb(false);
    } else if (cb) cb(true);
  }, function(){ delete S.histBusy[k]; if (cb) cb(true); });
}
/** 받아 온 기록 배열([날짜,이름,진도,특이사항,선생님,메모,테스트])을 캐시에 합칩니다. */
function mergeRecs(teacher, arr){
  if (!arr || !arr.length) return;
  var list = S.byT[teacher] || (S.byT[teacher] = []);
  var seen = {}, add = [];
  for (var i = 0; i < arr.length; i++){
    var a = arr[i];
    var rec = { date: a[0], name: a[1], content: a[2], note: a[3], teacher: a[4] || teacher,
      memo: a[5] || '', test: a[6] || '', kind: (a[7] === '특강' ? '특강' : '') };
    seen[rec.date + '|' + rec.name + '|' + rec.kind] = 1;
    add.push(rec);
  }
  var out = list.filter(function(r){ return !seen[r.date + '|' + r.name + '|' + (r.kind || '')]; });
  add.forEach(function(r){ out.push(r); });
  out.sort(function(x, y){ return x.date < y.date ? 1 : (x.date > y.date ? -1 : 0); });
  S.byT[teacher] = out;
  if (teacher === S.t){ S.recs = out.slice(); rebuildIndex(); rebuildStudents(); }
}

/* ───── v33 전체 기록 프리로드 — 조회 탭 클릭·월 전환 0ms (v38: 부팅과 병렬로 출발) ─────
 * 앱이 첫 화면을 그린 직후 조용히 apiHistAll 을 한 번 불러 누적기록 전체를 메모리·
 * localStorage('mj_hist_v33')에 두고, 조회 탭은 거기서 바로 걸러 그립니다.
 * 이미 저장된 이력이 있으면 서버 응답을 기다리지 않고 먼저 복원하고, 뒤에서 다시 맞춥니다.
 */
function histRestore(){
  var c = histCacheGet();
  if (!c) return false;
  S.histHv = c.hv || '';
  Object.keys(c.recs || {}).forEach(function(t){
    // 오늘 기록은 부팅 데이터가 더 새것이므로 캐시 쪽 오늘 행은 버립니다
    var rows = (c.recs[t] || []).filter(function(a){ return String(a[0] || '') !== S.today; });
    if (rows.length) mergeRecs(t, rows);
    S.histFull[t] = true;
  });
  return true;
}
/** apiHistAll 응답을 선생님별로 메모리에 합칩니다. */
function histIngest(res, revAt){
  if (!res || !res.ok || !res.records) return false;
  /* v135 — 전체 이력 요청 뒤에 새로 저장·입력한 줄(ROWVER > revAt)은 늦게 온 응답으로 덮지 않습니다 */
  var keepH = [];
  if (revAt != null && typeof rowVerOf === 'function'){
    Object.keys(S.byT || {}).forEach(function(tt){
      (S.byT[tt] || []).forEach(function(r){
        if (rowVerOf(tt, r.date, r.name, r.kind) > revAt) keepH.push({ tt: tt, r: r });
      });
    });
  }
  var byT = {}, order = [];
  (res.records || []).forEach(function(a){
    var t = a[4] || S.t;
    if (!byT[t]){ byT[t] = []; order.push(t); }
    byT[t].push(a);
  });
  order.forEach(function(t){ mergeRecs(t, byT[t]); S.histFull[t] = true; });
  if (res.teacher) S.histFull[res.teacher] = true;
  if (res.hv) S.histHv = res.hv;
  keepH.forEach(function(x){ applyLocalRec(x.tt, x.r.date, x.r.name, x.r.content, x.r.note, x.r.memo, x.r.test, x.r.kind); });
  try { if (typeof saveqApplyToCache === 'function') saveqApplyToCache(); } catch(eSQH0) {}   // v135 — 전체 이력 응답으로도 임시 보관 중인 변경을 덮지 않습니다
  return true;
}
/** 한 선생님 기록을 받은 그대로 교체합니다(동기화·저장 뒤 조용한 최신화). */
function histReplaceTeacher(t, rows, revAt){
  var out = (rows || []).map(function(a){
    return { date: a[0], name: a[1], content: a[2], note: a[3], teacher: a[4] || t, memo: a[5] || '', test: a[6] || '', kind: (a[7] === '특강' ? '특강' : '') };
  });
  out.sort(function(x, y){ return x.date < y.date ? 1 : (x.date > y.date ? -1 : 0); });
  if (revAt != null && typeof rowVerOf === 'function'){   // v135 — 요청 뒤 새로 저장·입력한 줄은 옛 이력으로 덮지 않음
    var local = {};
    (S.byT[t] || []).forEach(function(r){
      if (rowVerOf(t, r.date, r.name, r.kind) > revAt) local[r.date + '|' + r.name + '|' + (r.kind || '')] = r;
    });
    var lk = Object.keys(local);
    if (lk.length){
      out = out.filter(function(r){ return !local[r.date + '|' + r.name + '|' + (r.kind || '')]; });
      lk.forEach(function(k){ out.push(local[k]); });
      out.sort(function(x, y){ return x.date < y.date ? 1 : (x.date > y.date ? -1 : 0); });
    }
  }
  S.byT[t] = out;
  S.histFull[t] = true;
  if (t === S.t){ S.recs = out.slice(); rebuildIndex(); rebuildStudents(); }
  try { if (typeof saveqApplyToCache === 'function') saveqApplyToCache(t); } catch(eSQH1) {}   // v135 — 서버 이력으로 교체한 뒤 임시 보관분을 초안으로 다시 얹습니다
}
function histWaitFlush(){
  var list = S.histWait || [];
  S.histWait = [];
  list.forEach(function(f){ try { f(); } catch(e){} });
}
/** v38 — 페이지를 열 때 apiHistAll 은 **한 번만**. 부팅 응답(applyBoot)이 상태를 새로 그려도 이 값은 남습니다. */
var HISTONCE = 0;
/** v38 — apiHistAll 요청이 아직 진행 중인가(applyBoot 가 지우지 않음 → 조회 탭이 응답을 기다립니다). */
var HISTBUSY = 0;
/** v38 — 부팅 응답보다 먼저 도착한 전체 기록. applyBoot 뒤에 한 번 더 합칩니다. */
var HISTGOT = null;
/** 첫 화면을 그리자마자 apiHistAll 을 시작합니다 — apiBootstrap 과 병렬이라 조회 탭도 곧바로 준비됩니다. */
function histPreload(){
  if (HISTONCE) return;                 // v38 — 이번 페이지 로드에서 이미 시작/완료
  HISTONCE = 1;
  if (S.histPre || S.histDone) return;
  S.histPre = 1;
  HISTBUSY = 1;
  setTimeout(histPreloadRun, 0);        // v38 — 60ms → 0ms (부팅 응답과 동시에 출발)
}
function histPreloadRun(){
  HISTBUSY = 1;
  var revAt = (typeof ROWVER_N !== 'undefined') ? ROWVER_N : 0;
  call('apiHistAll', [], function(res){
    HISTBUSY = 0;
    S.histPre = 0; S.histDone = 1;
    if (res && res.ok && res.records){
      HISTGOT = res;                    // v38 — 부팅 응답이 나중에 오면 다시 합칩니다
      histIngest(res, revAt);
      histCacheSet(res.hv);
      if ($('#histLoading') && S.current) renderStudent(S.current, true);   // 기다리던 화면이 있으면 바로
      try { paintSlotF(); } catch(ePS3) {}                                   // v123 — 전체 기록 도착 뒤 📋 과제 미완료 N 칩 숫자 맞춤
      try { if (typeof HWM !== 'undefined' && HWM.open) hwRenderModal(); } catch(eHW3) {}
    }
    histWaitFlush();
  }, function(){
    HISTBUSY = 0;
    S.histPre = 0; S.histDone = 1;
    histWaitFlush();
  });
}
/** 저장·동기화 뒤 — 그 선생님 기록을 서버에서 조용히 다시 받아 교체합니다. */
function histRefreshQuiet(t, done){
  var who = t || S.t;
  var revAt = (typeof ROWVER_N !== 'undefined') ? ROWVER_N : 0;
  call('apiHistAll', [who], function(res){
    if (res && res.ok && res.records){
      histReplaceTeacher(who, res.records, revAt);
      histCacheSet(res.hv);
      if (S.current) renderStudent(S.current, true);
      try { if (who === S.t) paintSlotF(); } catch(ePS4) {}                  // v123 — 📋 과제 미완료 N 칩 숫자 맞춤
      try { if (who === S.t && typeof HWM !== 'undefined' && HWM.open) hwRenderModal(); } catch(eHW4) {}
    }
    if (done) done();
  }, function(){ if (done) done(); });
}
/** 저장이 연달아 일어나도 서버는 한 번만 부르도록 잠깐 모아 둡니다. */
var HISTRQ = { t: '', timer: 0 };
function histRefreshSoon(t){
  HISTRQ.t = t || S.t;
  if (HISTRQ.timer) clearTimeout(HISTRQ.timer);
  HISTRQ.timer = setTimeout(function(){ HISTRQ.timer = 0; histRefreshQuiet(HISTRQ.t); }, 1200);
}
function monthsOfName(name){
  var st = statOf(name);
  var out;
  if (st && st.months){
    out = Object.keys(st.months).filter(function(m){ return /^\d{4}-\d{2}$/.test(m); });
  } else {
    out = monthsOf(name);
  }
  out.sort(function(a, b){ return a < b ? 1 : (a > b ? -1 : 0); });
  return out;
}
/** 그 달 건수 — 요약 값(있으면) 또는 받아 둔 기록에서 */
function monCountOf(name, m){
  var st = statOf(name);
  if (st && st.months && st.months[m] != null) return Math.max(0, st.months[m]);
  return monRecs(name, m).length;
}
/** 월 선택 칩 · '테스트만 보기' 버튼에 동작을 붙입니다. */
function bindStudentCtl(name){
  var testBtn = $('#testOnly');
  if (testBtn) testBtn.addEventListener('click', function(){
    S.tlOnlyTest = !S.tlOnlyTest;
    renderStudent(name, true);
    var box = $('#detail');
    if (box) box.scrollTop = 0;
  });
  $$('#detail .mchip').forEach(function(b){
    b.addEventListener('click', function(){
      var m = b.dataset.mon;
      if (m === S.mon) return;
      S.mon = m;
      renderStudent(name, true);
      var box = $('#detail');
      if (box) box.scrollTop = 0;
    });
  });
}

/* ── v50 · 조회 탭 상단 요약 (선택한 월 기준) ───────────────────────
 * 큰 카드 4개(총 수업·출석·결석·최근 수업)를 없애고 「12월 수업 4회 · 출석 3 · 결석 1 · 최근 12.11」
 * 한 줄로 보여 줍니다. 결석 숫자는 빨간 강조 없이 차분한 기본 톤입니다.
 * 개념노트(교재진도) 기록이 있는 학생은 같은 줄에 진도율 막대를 붙이고, 누르면 진도표 모달이 열립니다.
 */
/** 그 학생의 지금 선택된 월 요약 — {all, label, cnt, present, absent} */
function lkMonthSummary(name){
  var st0 = statOf(name);
  var all = (S.mon === 'all');
  var recs = all ? (S.idx[name] || []) : monRecs(name, S.mon);
  var cnt = all ? ((st0 && st0.count != null) ? st0.count : recs.length) : monCountOf(name, S.mon);
  var absent = 0;
  if (all && st0 && st0.absent != null) absent = st0.absent;
  else recs.forEach(function(r){ if (isAbsentRec(r)) absent++; });
  if (absent > cnt) absent = cnt;              // 요약값과 기록 수가 어긋나도 숫자가 뒤집히지 않게
  var months = monthsOfName(name);
  var yref = months.length ? months[0].slice(0, 4) : String(S.mon || '').slice(0, 4);
  /* v77 — 기록이 하나도 없는 학생(신입생 등)은 고를 달이 없어 S.mon 이 비어 있습니다(그때는 「0회」 요약만). */
  return { all: all, label: all ? '전체' : (S.mon ? monLabel(S.mon, yref) : ''), cnt: cnt, absent: absent,
    present: Math.max(0, cnt - absent), last: recs.length ? recs[0].date : '' };
}
/** 요약 바 왼쪽 — 「12월 수업 4회 · 출석 3 · 결석 1 · 최근 12.11」 */
function lkLineHtml(name){
  var s = lkMonthSummary(name);
  var last = s.last || ((S.idx[name] || [])[0] || {}).date || ((statOf(name) || {}).lastDate) || '';
  var lastTxt = last ? last.slice(5).replace('-', '.') : '—';
  return '<span class="lkmon">' + esc(s.label) + '</span> 수업 <b>' + s.cnt + '</b>회' +
    '<span class="lksep">·</span>출석 ' + s.present +
    '<span class="lksep">·</span>결석 ' + s.absent +
    '<span class="lksep">·</span>최근 ' + esc(lastTxt);
}
/** v51 — 개념노트 기록이 아직 없는 학생: 누적기록에서 **가장 최근 출석 수업의 진도**를 한 줄로.
 *  (결석 기록과 진도가 빈 기록은 건너뜁니다. 그것도 없으면 아무것도 그리지 않습니다.) */
function lkRecentHtml(name, why){
  var list = S.idx[name] || [];
  for (var i = 0; i < list.length; i++){
    var r = list[i];
    if (!r || isAbsentRec(r)) continue;
    var c = String(r.content || '').replace(/\s*\n+\s*/g, ' ').trim();
    if (!c) continue;
    if (c.length > 40) c = c.slice(0, 40).replace(/\s+$/, '') + '…';
    var ttl = why || '개념노트 진도표는 아직 없습니다 — 누적기록의 가장 최근 출석 수업 진도입니다';
    return '<span class="lkrec" title="' + esc(ttl) + '">' +
      '<span class="lkrlbl">📖 최근 진도:</span> ' + esc(c) + ' <span class="lkrd">(' + esc(String(r.date).slice(5).replace('-', '.')) + ')</span></span>';
  }
  return '';
}
/** 요약 바 오른쪽 — 개념노트 진도율 막대(누르면 진도표 모달). 기록이 없으면 최근 진도 칩 */
function lkNoteHtml(name){
  var r = noteRateOf(name);
  if (!r) return lkRecentHtml(name);      // v51 — 개념노트 기록이 없으면 「📖 최근 진도」 칩
  var subj = r.subject, st = r.stats, doneNo = 0, doneNm = '';
  noteUnits(subj).forEach(function(u){
    var s = noteStatusOf(name, subj, u.no), no = Number(u.no) || 0;
    if (s === 'done' && no >= doneNo){ doneNo = no; doneNm = u.mid; }   // v64 — 진행 중 단계 없이 「최근 완료」만
  });
  var now = doneNm ? '<span class="lknnow">최근 완료 ' + esc(doneNo + '. ' + doneNm) + '</span>' : '';
  var html = '<button type="button" class="lknote" data-noteopen="' + esc(name) + '"' +
    ' title="개념노트 진도표를 열어 단원 진도를 보거나 고칩니다">' +
    '<span class="lknlbl">📊 개념노트</span>' +
    '<span class="lknsbj">' + esc(subj) + '</span>' +
    '<span class="lknbar"><i style="width:' + st.pct + '%"></i></span>' +
    '<span class="lknpct">' + st.done + '/' + st.total + '단원 완료 · ' + st.pct + '%</span>' +
    now +
    '<span class="lkgo">›</span></button>';
  /* v52 — 그 과목을 100% 끝냈어도 지금 나가는 교재를 놓치지 않게, 최근 출석 수업 진도를 나란히 보여 줍니다.
     (이미 끝난 옛 과목만 보여서 「지금 무엇을 하고 있는지」가 사라지는 일을 막습니다) */
  if (st.pct === 100){
    var rec = lkRecentHtml(name, '개념노트 ' + subj + '는 100% 끝났습니다 — 누적기록의 가장 최근 출석 수업 진도를 함께 봅니다');
    if (rec) html += rec;
  }
  return html;
}

function renderStudent(name, silent){
  if (!name) return;
  S.current = name;
  var st0 = statOf(name);
  var list = (S.idx[name] || []).slice();
  var total = (st0 && st0.count != null) ? st0.count : list.length;
  var absentTotal = (st0 && st0.absent != null) ? st0.absent : 0;
  if (!st0){
    absentTotal = 0;
    list.forEach(function(r){ if (/결석/.test(r.note || '') || /결석/.test(r.content || '')) absentTotal++; });
  }
  var last = list.length ? list[0] : null;
  var lastDate = last ? last.date : ((st0 && st0.lastDate) || '');
  /* v50 — 월 칩을 그리기 전에 「지금 보는 달」을 먼저 확정합니다(요약 바가 그 달 기준으로 나오도록) */
  var months = monthsOfName(name);
  if (months.length && S.mon !== 'all' && months.indexOf(String(S.mon || '')) < 0) S.mon = months[0];
  var html =
    '<div class="dhead">' +
      '<h2>' + esc(name) + (schTagHtml(name) ? ' ' + schTagHtml(name) : '') +
        (examBadgeHtml(name, todayYmd()) ? ' ' + examBadgeHtml(name, todayYmd()) : '') + '</h2>' +
      (lastDate ? '' : '<div class="sub">아직 기록이 없습니다</div>') +
      '<button type="button" class="btn ghost mini noteopen" data-noteopen="' + esc(name) + '"' +
        ' title="개념노트 단원별 진도를 표시하고, 학부모 문자로 보낼 텍스트 표·이미지를 만듭니다">📊 개념노트 진도표</button>' +
    '</div>' +
    /* v88 — 🔍 진도 조회 · 📁 자료함 · 🔗 학부모 링크 복사 — 학생 이름 아래 한 줄 원클릭 이동 */
    '<div class="sqbar" id="stuQaBar">' + stuQaHtml(name) + '</div>' +
    /* v50 — 큰 카드 4개 → 선택한 월 기준 한 줄 요약 + 개념노트 진도율 */
    '<div class="lksum" id="lkSum">' +
      '<span class="lksline">' + lkLineHtml(name) + '</span>' +
      lkNoteHtml(name) +
    '</div>' +
    /* v123 — 📈 일일테스트 점수 추이 (점수 기록이 1건 이상일 때만 · SVG 꺾은선 + 평균·최근 배지) */
    (typeof testScoreTrendHtml === 'function' ? testScoreTrendHtml(name) : '') +
    /* v131 — 📄 오답노트 모음 (누적기록의 [오답노트: 시험지 | URL] 태그를 최신 날짜순으로 · 날짜·시험지명·📥 다운로드·🖨️ 출력) */
    (typeof dailyNoteVaultHtml === 'function' ? dailyNoteVaultHtml(name) : '') +
    fileVaultHtml(name);   // v77 — 📁 학생 자료함 (대상 반: 정현 · 민지애 · 학생을 고를 때 지연 로딩)

  if (!total && !list.length){
    html += '<div class="ph">아직 누적기록이 없습니다.<br>「오늘의 수업 입력」 탭에서 저장하면 여기에 쌓입니다.</div>';
    $('#detail').innerHTML = html;
    bindFileVault(name);   // v77 — 기록이 없어도 자료함은 보입니다
    return;
  }

  if (!months.length){   // 날짜가 없는 예상 밖 기록만 있을 때: 그냥 나열
    html += '<div class="tl">' + list.map(tlItem).join('') + '</div>';
    $('#detail').innerHTML = html;
    bindFileVault(name);   // v77
    return;
  }
  var yref = months[0].slice(0, 4);

  /* 1) 월 선택 칩 */
  html += '<div class="monbar"><span class="mlbl">월별</span>';
  months.forEach(function(m){
    html += '<button class="mchip' + (S.mon === m ? ' on' : '') + '" data-mon="' + m + '">' +
      esc(monLabel(m, yref)) + '<span class="mc">' + monCountOf(name, m) + '</span></button>';
  });
  html += '<button class="mchip all' + (S.mon === 'all' ? ' on' : '') + '" data-mon="all">전체<span class="mc">' +
    total + '</span></button>';
  html += '</div>';

  /* 1-1) v32 — 그 달 기록이 아직 없으면 받아 오는 동안 안내만 (칩은 먼저 그립니다) */
  var monSel = (S.mon === 'all') ? 'all' : S.mon;
  if (!histLoaded(name, monSel)){
    html += '<div class="ph" id="histLoading">기록을 불러오는 중…</div>';
    $('#detail').innerHTML = html;
    bindStudentCtl(name);
    bindFileVault(name);   // v77 — 자료함은 기록과 따로 지연 로딩
    fetchHist(name, monSel, function(err){
      if (S.current !== name) return;
      if (err){ var ph = $('#histLoading'); if (ph) ph.textContent = '기록을 불러오지 못했습니다. 월을 다시 눌러 주세요.'; return; }
      renderStudent(name, true);
    });
    return;
  }

  /* 2) 묶음 구성 */
  var groups = [], note = '';
  if (S.mon === 'all'){
    months.forEach(function(m){
      var items = monRecs(name, m);
      if (items.length) groups.push({ key: m, title: monTitle(m), items: items });
    });
    note = '<b>' + months.length + '개월</b> · 총 <b>' + total + '건</b>을 달별로 묶어 보여드립니다. (최신순)';
  } else {
    var cur = monRecs(name, S.mon);
    var pw = prevWeekRange(S.mon);
    var prev = recsBetween(name, pw.start, pw.end);
    var curAbs = 0;
    cur.forEach(function(r){ if (/결석/.test(r.note || '') || /결석/.test(r.content || '')) curAbs++; });
    groups.push({ key: S.mon, title: monTitle(S.mon), items: cur, sy: S.mon === months[0] ? '최근' : '' });
    if (prev.length) groups.push({ key: 'prev', title: '전월 마지막 주 이어보기', sub: mdLabel(pw.start) + '~' + mdLabel(pw.end), items: prev, ov: true });
    note = '<b>' + monTitle(S.mon) + '</b> ' + cur.length + '건' + (curAbs ? ' (결석 ' + curAbs + ')' : '') +
      ' <span class="dot">·</span> 전월 마지막 주 ' + (prev.length ? '<b class="ok">' + prev.length + '건</b>' : '기록 없음') +
      ' <span class="dot">·</span> 누적 ' + total + '회';
  }
  /* 2-1) 📝 일일테스트 강조 — 이 기간 테스트 건수 + '테스트만 보기' 필터 (v17) */
  var testN = 0;
  groups.forEach(function(g){ g.items.forEach(function(r){ if (isTestRec(r)) testN++; }); });
  html += '<div class="testbar">' +
    '<button type="button" class="testchip' + (S.tlOnlyTest ? ' on' : '') + '" id="testOnly" title="일일테스트 기록이 있는 수업만 모아 봅니다">📝 일일테스트만 보기</button>' +
    '<span class="testcnt">일일테스트 ' + (testN ? '<b>' + testN + '건</b>' : '<span class="zero">0건</span>') + '</span>' +
  '</div>';
  html += '<div class="monnote">' + note +
    (S.tlOnlyTest ? ' <span class="dot">·</span> <b>📝 일일테스트만 표시 중</b>' : '') + '</div>';

  /* 3) 타임라인 (달 묶음 + 전월 1주 겹침) — 필터가 켜져 있으면 테스트 기록만 */
  if (S.tlOnlyTest){
    groups.forEach(function(g){ g.items = g.items.filter(isTestRec); });
    groups = groups.filter(function(g){ return g.items.length > 0; });
  }
  if (!groups.length){
    html += '<div class="ph">이 기간에는 📝 일일테스트 기록이 없습니다.<br>「📝 일일테스트만 보기」를 다시 누르면 전체 진도가 보입니다.</div>';
  }
  groups.forEach(function(g){
    if (g.ov){
      html += '<div class="tlsep"><span class="ln"></span><span class="bd">↩ 전월 마지막 주 이어보기 · ' +
        esc(g.sub) + ' · ' + g.items.length + '건</span><span class="ln"></span></div>' +
        '<div class="tl ov">' + g.items.map(tlItem).join('') + '</div>';
    } else {
      html += '<div class="mgroup"><div class="gh">' + esc(g.title) +
        '<span class="gc">' + g.items.length + '건</span>' +
        (g.sy ? '<span class="sy">' + g.sy + '</span>' : '') +
        '</div><div class="tl">' + g.items.map(tlItem).join('') + '</div></div>';
    }
  });

  $('#detail').innerHTML = html;
  bindStudentCtl(name);
  bindFileVault(name);   // v77 — 📁 학생 자료함 배선(처음 선택이면 여기서 지연 로딩)
}

/* ───────────────────────── 학부모 문자 탭 ─────────────────────────
 * 입력 탭과 같은 메모리 캐시(S.recs)를 그대로 읽어 서버 호출 없이 즉시 만듭니다.
 *   M.date / M.day : 이 탭에서 보고 있는 날짜·요일 (기본 오늘)
 *   S.msgs        : '날짜|이름' → {t: 고친 문구, s: 만들 때의 기록 내용}
 *   S.copied      : '날짜|이름' → 복사한 학생 표시
 *   S.msgV        : '날짜|이름' → ↺ 다른 멘트로 넘긴 횟수
 *   S.msgCat      : '날짜|이름' → 카드에서 고른 문구 칩
 *   S.msgTone     : 위 툴바에서 고른 전체 문구 분위기 ('auto' | 'report' | 'growth' | 'exam' | 'hw')
 *
 * 중요: 🔒 교사 메모(rec.memo)는 학부모에게 나가는 문자에 절대 넣지 않습니다.
 *       문자에는 진도(rec.content)와 과제및특이사항(rec.note)만 들어갑니다.
 */
var M = { date: '', day: null, onlyFilled: false, inited: false, slotF: 'all' };

function isAbsentRec(rec){
  return !!rec && (/결석/.test(rec.note || '') || /결석/.test(rec.content || ''));
}
/** v60 — 결석 표시 상태
 *  · live : 지금 화면에서 결석인가 (결석 버튼 빨강 · 이름 취소선) — 저장 전 초안(S.drafts)이 있으면 초안을 봅니다.
 *  · saved: 시트에 결석으로 저장된 상태 (연한 빨강 줄 · 「✕ 결석 저장됨」 배지).
 *  결석을 눌러 해제한 뒤 아직 저장하지 않았으면 live=false · saved=true 로 남아,
 *  「수정 저장」을 누르면 둘 다 풀리면서 일반 수업(초록 ✓ 저장됨)으로 돌아갑니다. */
function absentStateOf(rec, draft){
  var dAbs = !!draft && (/결석/.test(draft.note || '') || /결석/.test(draft.content || ''));
  return { live: draft ? dAbs : isAbsentRec(rec), saved: !!(rec && isAbsentRec(rec)) };
}
/** 지금 그리고 있는 카드의 구분 — '특강' 이면 키 끝에 '|특강' 을 붙여 정규 카드와 섮이지 않게 (v55) */
var MSGK = '';
function msgKeyFor(date, name, kind){ return S.t + '|' + date + '|' + name + (kind === '특강' ? '|특강' : ''); }
function msgKeyOf(date, name){ return msgKeyFor(date, name, MSGK); }

/* ── v51 · 「발송 완료 ✓」 표시를 이 기기에 남깁니다 ─────────────────────
 * 예전에는 S.copied 가 메모리에만 있어 새로고침하면 「누구까지 보냈지?」가 사라졌습니다.
 * 지금은 '선생님|날짜|이름' 을 localStorage['mj_msg_sent_v51'] 에 적어 두어 앱을 다시 열어도 남습니다.
 * 실수로 누른 것은 카드의 「✓ 발송 완료」를 한 번 더 누르거나 위 요약 줄의 「↺ 초기화」로 지웁니다.
 */
var SENTKEY = 'mj_msg_sent_v51';
var SENTM = null;
function sentMap(){
  if (SENTM) return SENTM;
  SENTM = {};
  try {
    var raw = localStorage.getItem(SENTKEY);
    if (raw){
      var o = JSON.parse(raw) || {}, from = addDaysISO(todayYmd(), -60);   // 두 달 지난 표시는 버립니다
      Object.keys(o).forEach(function(k){
        var p = k.split('|');
        if (p.length >= 3 && p[1] && p[1] >= from) SENTM[k] = 1;
      });
    }
  } catch(e){ SENTM = {}; }
  return SENTM;
}
function sentSave(){ try { localStorage.setItem(SENTKEY, JSON.stringify(sentMap())); } catch(e){} }
/** 저장해 둔 표시를 메모리(S.copied)로 — 앱을 다시 열어도 카드에 그대로 남습니다 */
function sentLoad(){
  var m = sentMap();
  Object.keys(m).forEach(function(k){ S.copied[k] = true; });
}
/** 한 학생의 발송 표시 켜기/끄기 (저장본까지 함께) */
function sentSet(date, name, on){
  var k = S.t + '|' + date + '|' + name, m = sentMap();
  if (on){ m[k] = 1; S.copied[k] = true; }
  else { delete m[k]; delete S.copied[k]; }
  sentSave();
}
/** 문구가 바뀌어 「발송 완료」 표시를 거둘 때 — 저장본에서도 지웁니다 */
function unsent(key){
  delete S.copied[key];
  var m = sentMap();
  if (m[key]){ delete m[key]; sentSave(); }
}
/** 그 날짜의 표시를 모두 지웁니다 (실수로 눌렀을 때) */
function sentClearDate(date){
  var pref = S.t + '|' + date + '|', m = sentMap(), n = 0;
  Object.keys(m).forEach(function(k){ if (k.indexOf(pref) === 0){ delete m[k]; n++; } });
  Object.keys(S.copied).forEach(function(k){ if (k.indexOf(pref) === 0) delete S.copied[k]; });
  sentSave();
  return n;
}
/** 문구를 만들 때의 기록 상태 — 진도·특이사항·일일테스트가 바뀌면 고친 문구를 다시 만듭니다. */
function msgSrcOf(name, date){
  var rec = recOn(name, date, MSGK);
  var base = rec ? ((rec.content || '') + '\u0001' + (rec.note || '') + '\u0001' + (rec.test || '')) : '';
  // v39 — 전달 한 줄이나 일정 포함 여부가 바뀌면 고친 문구도 다시 만듭니다.
  // v43 — 진도율 포함 여부·진도 내용이 바뀌어도 다시 만듭니다.
  // v45 — 상세 진도표 링크 칩을 켜고 꾸어도 다시 만듭니다. · v122 — 고른 열람 기간(3·7·30일·상시)의 토큰이 바뀌어도 다시 만듭니다.
  // v116 — 같은 날 정규 수업 + 보강(정규 줄에 + 보강 배지) 여부가 바뀌면 문구도 다시 만듭니다.
  var wd0 = dayOfDate(date) || '';
  var mk0 = (MSGK !== '특강' && wd0 && inRoster(name, wd0) && extraOf(name, date, wd0)) ? '1' : '0';
  return base + '\u0002' + msgNoteOf(name, date) + '\u0002' + (msgSchOn(name, date) ? '1' : '0') +
    '\u0002' + (msgRateOn(name, date) ? noteRateLine(name) : '') +
    '\u0002' + (msgLinkOn(name, date) ? noteLinkUrl(name, date) : '') + '\u0002' + mk0;
}
/** 문자 탭의 학생 줄 — 입력 탭과 같은 목록 (보강예약·누적기록 보강 + v55 특강 포함) */
function msgEntries(date, day){ return viewEntries(day, date); }
function msgSlotOk(s){
  if (M.slotF === 'all') return true;
  if (s === '특강') return M.slotF === '특강';      // v55 — 특강 카드는 「❄️ 특강」에서만
  if (M.slotF === '특강') return false;
  return slotRank(s) === slotRank(M.slotF === '미지정' ? '' : M.slotF);
}
function buildMsgSlotF(){
  paintMsgSlotF();   // 칩은 날짜·요일에 맞춰 그립니다 (v22)
}
function paintMsgSlotF(){
  var wrap = $('#msgSlotF');
  if (!wrap) return;
  M.slotF = slotFForDay(M.slotF, M.day);   // 요일이 바뀌면 이름표도 그 요일 것으로 (v22)
  if (!spMode() && M.slotF === '특강') M.slotF = 'all';   // v55
  var L = partLabels(M.day);
  var entries = msgEntries(M.date, M.day);
  var c = slotCountsOf(entries.filter(function(e){ return e.s !== '특강'; }));
  var spN = spMode() ? specialEntries(M.day, M.date).length : 0;
  var html = slotChipHtml('all', '전체', entries.length, '', M.slotF)
    + slotChipHtml(L[0], L[0], c[1], 's5', M.slotF)
    + slotChipHtml(L[1], L[1], c[2], 's7', M.slotF);
  if (c[0] > 0 || M.slotF === '미지정') html += slotChipHtml('미지정', '미지정', c[0], '', M.slotF);
  if (spMode() && M.day) html += slotChipHtml('특강', '❄️ 특강', spN, 'sp', M.slotF);
  /* v157 — 🌅 미라클모닝: 정규반(시간대) · ❄️ 특강 옆에 나란히 · 선택 날짜 기준 정현 + 민지애 통합(선생님과 무관) */
  var mmN = (typeof mmOn === 'function') ? mmOn(M.date).length : 0;
  html += slotChipHtml('미라클', '🌅 미라클모닝', mmN, 'mm', M.slotF, '🌅 미라클모닝 ' + mmN + '명 — 정현 + 민지애 통합 · 누르면 이 날짜 미라클모닝 학생만');
  html += gsChipHtml('msg', 'mfchip');   // v71 — 학부모 문자 목록 학년순 정렬 칩
  wrap.innerHTML = html;
  /* v157 — 🌅 미라클모닝 필터에서는 이 카드에 쓰이지 않는 문구 분위기 · 「미입력 학생 제외」를 숨깁니다 (다른 필터에서는 그대로) */
  var viewEl = $('#view-msg');
  if (viewEl && viewEl.classList) viewEl.classList.toggle('mm-mode', M.slotF === '미라클');
}
/** 문자에 쓰는 날짜 — 「12.10(목)」 (해가 다르면 「2025.12.10(목)」) */
function msgDateShort(date){
  // 'YYYY-MM-DD' 만 숫자로 풀어 요일을 구합니다 (문자열 날짜 해석은 브라우저·엔진마다 다름)
  var p = String(date || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  var dow = p ? (DOW[new Date(+p[1], +p[2] - 1, +p[3]).getDay()] || '') : '';
  var md = date.slice(5,7) + '.' + date.slice(8,10);
  var y = date.slice(0,4);
  var head = (y === ymd(new Date()).slice(0,4)) ? md : (y + '.' + md);
  return head + (dow ? '(' + dow + ')' : '');
}
/** 문자용 일일테스트 표기 — 「시험명 (점수)」 (한쪽만 있으면 그 값만) · v121 — [클큐오답: …] · v130 [오답노트: …] 내부 태그는 지웁니다 */
function msgTestLabel(v){
  var p = testSplit(typeof clqStrip === 'function' ? clqStrip(v) : v);
  return p.name && p.score ? (p.name + ' (' + p.score + ')') : (p.name || p.score || '');
}
/** 결석 문자의 「• 내용 :」 — 오늘 진도와 과제를 한 줄로. 같은 말이 겹치면 긴 쪽만 남깁니다. */
function msgAbsentBody(content, note){
  var c = String(content || '').trim(), n = String(note || '').trim();
  var parts = [];
  if (c) parts.push(c);
  if (n && n !== c){
    var dup = false;
    for (var i = 0; i < parts.length; i++){
      if (parts[i].indexOf(n) >= 0 || n.indexOf(parts[i]) >= 0) dup = true;
    }
    if (!dup) parts.push(n);
    else if (n.length > c.length) parts = [n];
  }
  return parts.length ? parts.join(' / ') : '결석으로 수업에 참여하지 못했습니다.';
}

/* ── v39 — 카드에서 적는 「전달 한 줄」과 학교 학사일정 한 줄 ──
 *   • 안내 : 학부모님께서 확인하실 사항이 있으면 이 줄로 전달드립니다.
 *   • 일정 : 영동일고 2학기 기말고사 (D-3)
 * 두 줄 모두 학생마다 켜고 끌 수 있고, 이모지·느낌표 없이 차분한 합니다체를 유지합니다.
 */
/** 그 학생 문자에 적어 둔 「전달 한 줄」 (앞뒤 공백만 정리) */
function msgNoteOf(name, date){
  var m = S.msgNote || {};
  return String(m[msgKeyOf(date, name)] || '').replace(/\s+/g, ' ').trim();
}
/** 그 학생 문자에 학교 일정 줄을 넣을지 — 기본 포함, 카드 칩을 누르면 뺍니다 */
function msgSchOn(name, date){
  var m = S.msgSch || {};
  return m[msgKeyOf(date, name)] !== 0;
}
/** v43 — 그 학생 문자에 개념노트 진도율 줄을 넣을지 — 기본 포함, 카드 칩을 누르면 뺐니다 (기록 없는 학생은 안 나옴) */
function msgRateOn(name, date){
  var m = S.msgRate || {};
  return m[msgKeyOf(date, name)] !== 0;
}
/** 학사일정 하나의 상태를 문자용 말로 (배지의 이모지를 걷어낸 것) */
function msgSchStatus(st){
  if (st.mToday) return '오늘 수학시험';
  if (st.mNext && st.mNext.d <= 3) return 'D-' + st.mNext.d;
  if (st.during) return '시험기간';
  if (st.toStart !== null && st.toStart > 0 && st.toStart <= 10) return 'D-' + st.toStart;
  return '';
}
/** 그 날짜 기준 가장 가까운 정기고사 한 줄 — 「영동일고 2학기 기말고사 (오늘 수학시험)」
 *  방학·개학·휴업은 넣지 않습니다(학부모 문자에는 시험 일정만). 이미 끝난 일정도 뺍니다. */
function msgSchLine(name, date){
  var school = stuSchool(name), grade = stuGrade(name);
  if (!school || !grade || !(S.exams || []).length) return '';
  var best = null;
  (S.exams || []).forEach(function(r){
    if (r.school !== school || String(r.kind || '') !== '정기고사') return;
    if (!gradeMatch(r.grade, grade)) return;
    var st = examStateOf(r, date);
    if (st.toEnd !== null && st.toEnd < 0) return;
    var status = msgSchStatus(st);
    if (!status) return;
    var prio = st.mToday ? 0 : (st.mNext && st.mNext.d <= 3 ? 1 : (st.during ? 2 : 3));
    var gap = st.mToday ? 0 : (st.mNext && st.mNext.d <= 3 ? st.mNext.d : (st.during ? 0 : (st.toStart || 0)));
    if (!best || prio < best.prio || (prio === best.prio && gap < best.gap)){
      best = { prio: prio, gap: gap, row: r, status: status };
    }
  });
  if (!best) return '';
  var title = String(best.row.title || '').replace(/\s+/g, ' ').trim();
  return (school + (title ? ' ' + title : '') + ' (' + best.status + ')').trim();
}

/* ── 문구 사전 (v27 · 2안 「원장님 직접 톡형」 · 담백한 합니다체) ──
 * 학부모님께 카톡·문자로 그대로 보내는 문구입니다.
 *   안녕하세요, 엠앤제이수학학원입니다.
 *   {이름} 학생 {날짜} {첫인사}
 *
 *   • 출결 : 출석 / • 진도 : … / • 일일테스트 : 시험명 (점수) / • 과제 : …
 *
 *   {맺음말}
 * 결석은 「• 내용 : 오늘 진도 / 과제」 한 줄과 보강 안내로, 미입력은 「기록 정리 중」 안내 한 줄로 보냅니다.
 * 「평안하십니까」·「~한 것으로 확인되었습니다」 같은 딱딱한 말투, 과한 인사말, AI 같은 문장은 쓰지 않습니다.
 * 학생의 수업 태도·이해도를 지어내지 않습니다. 🔒 교사 메모(rec.memo)는 절대 넣지 않습니다.
 * 학생마다 해시로 다른 첫인사·맺음말이 잡히고, ↺ 다른 멘트는 그 문장을 한 칸씩 넘깁니다.
 */
var MSG_CATS = {
  report: {
    label:'학습 리포트', emoji:'📋', state:'present', tip:'오늘 수업·과제를 담백하게 정리',
    lead:[
      '수업 내용 전달드립니다.',
      '수업 내용 공유드립니다.',
      '학습 현황 안내드립니다.',
      '수업 내용과 과제 안내드립니다.',
      '오늘 수업 내용과 과제 정리해서 알려드립니다.'
    ],
    close:[
      '문의 사항 있으시면 언제든 연락 주시기 바랍니다. 감사합니다.',
      '가정에서도 확인 부탁드립니다. 감사합니다.',
      '궁금한 점 있으시면 편히 연락 주십시오. 감사합니다.',
      '확인하시고 더 필요한 부분 있으시면 연락 주시기 바랍니다. 감사합니다.',
      '오늘도 감사합니다. 문의 사항 있으시면 연락 주십시오.'
    ]
  },
  growth: {
    label:'집중·성장', emoji:'📈', state:'present', tip:'수업 참여·과제 이행을 꾸준히 기록',
    lead:[
      '수업 참여와 과제 이행 안내드립니다.',
      '학습 태도와 진도 전달드립니다.',
      '이번 수업 참여 내용 공유드립니다.',
      '수업 흐름과 과제 진행 안내드립니다.',
      '학생 학습 현황 전달드립니다.'
    ],
    close:[
      '학습 습관은 꾸준히 살펴보고 있습니다. 문의 사항 있으시면 연락 주시기 바랍니다. 감사합니다.',
      '과제 이행은 학원에서 계속 확인하겠습니다. 가정에서도 확인 부탁드립니다. 감사합니다.',
      '수업 태도는 학원에서 계속 지도하겠습니다. 궁금한 점 있으시면 편히 연락 주십시오.',
      '상담이 필요하시면 언제든 말씀해 주시기 바랍니다. 감사합니다.',
      '다음 수업에서도 같은 부분을 이어서 확인하겠습니다. 문의 사항 있으시면 연락 주십시오.'
    ]
  },
  exam: {
    label:'시험 대비', emoji:'🔥', state:'present', tip:'시험 범위·남은 기간을 기준으로',
    lead:[
      '수업 내용과 시험 대비 계획 전달드립니다.',
      '시험 범위 기준으로 진도와 과제 안내드립니다.',
      '수업 내용과 남은 기간 계획 공유드립니다.',
      '시험 대비 진행 상황 안내드립니다.',
      '수업 내용과 시험 대비 사항 정리해서 알려드립니다.'
    ],
    close:[
      '시험 범위와 남은 기간에 맞춰 수업 계획을 조정하겠습니다. 문의 사항 있으시면 연락 주시기 바랍니다. 감사합니다.',
      '오답 문항은 시험 전까지 다시 확인하겠습니다. 학교 시험 일정이 확인되면 알려 주십시오. 감사합니다.',
      '부족한 단원은 남은 기간에 우선해서 지도하겠습니다. 궁금한 점 있으시면 연락 주십시오.',
      '시험 전 마지막 수업에서 범위를 다시 확인하겠습니다. 가정에서도 확인 부탁드립니다. 감사합니다.',
      '시험 일정과 범위가 확정되면 다시 안내드리겠습니다. 문의 사항 있으시면 연락 주시기 바랍니다.'
    ]
  },
  hw: {
    label:'과제·오답', emoji:'📝', state:'present', tip:'과제 확인과 오답 점검 중심',
    lead:[
      '수업 내용과 과제 현황 전달드립니다.',
      '과제와 오답 정리 상황 안내드립니다.',
      '오늘 수업 내용과 과제 공유드립니다.',
      '과제 제출과 오답 정리 현황 알려드립니다.',
      '수업 내용과 다음 수업 준비 사항 안내드립니다.'
    ],
    close:[
      '과제는 다음 수업 전까지 마칠 수 있도록 지도하겠습니다. 문의 사항 있으시면 연락 주시기 바랍니다. 감사합니다.',
      '오답은 풀이 과정까지 남기도록 지도하고 있습니다. 가정에서도 확인 부탁드립니다. 감사합니다.',
      '과제는 다음 수업 시작 전에 다시 확인하겠습니다. 궁금한 점 있으시면 편히 연락 주십시오.',
      '과제 분량과 난이도는 학생에 맞춰 조정하겠습니다. 문의 사항 있으시면 연락 주시기 바랍니다. 감사합니다.',
      '다음 수업에서 오답 문항을 다시 풀어 보도록 하겠습니다. 확인 부탁드립니다. 감사합니다.'
    ]
  },
  makeup: {
    label:'보강 안내', emoji:'📅', state:'absent', tip:'결석 안내와 보강 일정',
    lead:[
      '수업 결석 안내드립니다.',
      '결석 안내와 보강 일정 전달드립니다.',
      '수업 결석 사항 알려드립니다.',
      '결석한 수업 내용 안내드립니다.',
      '결석 처리된 수업 안내드립니다.'
    ],
    close:[
      '빠진 진도는 보강으로 진행할 예정이니 가능하신 요일과 시간 알려주시면 일정 잡겠습니다.',
      '보강 일정은 편하신 요일과 시간 알려주시면 맞춰서 잡겠습니다.',
      '빠진 부분은 보강으로 채워 드릴 예정입니다. 가능하신 시간 알려주시면 일정 잡겠습니다.',
      '보강 원하시는 요일과 시간 알려주시면 일정 잡아서 안내드리겠습니다.',
      '결석한 부분은 보강으로 진행하겠습니다. 편하신 시간 알려주시면 맞춰 드리겠습니다.'
    ]
  },
  examsch: {
    label:'시험 일정', emoji:'🔥', state:'absent', tip:'시험을 앞둔 결석 안내',
    lead:[
      '시험 대비 수업 결석 안내드립니다.',
      '결석한 수업의 시험 범위 진도 안내드립니다.',
      '시험 대비 수업 결석 사항 알려드립니다.',
      '결석한 시험 대비 수업 안내드립니다.',
      '수업 결석과 시험 범위 진도 안내드립니다.'
    ],
    close:[
      '시험 범위와 이어지는 부분이라 이번 주 안에 보강을 잡는 것이 좋겠습니다. 가능하신 요일과 시간 알려주시면 일정 잡겠습니다.',
      '빠진 진도는 시험 전까지 보강으로 채우겠습니다. 편하신 시간 알려주시면 일정 잡겠습니다.',
      '시험 일정과 남은 기간을 고려해 보강 순서를 정하겠습니다. 가능하신 시간 알려 주시기 바랍니다. 감사합니다.',
      '놓친 부분은 보강 때 다시 설명드리겠습니다. 가능하신 요일과 시간 알려주시면 일정 잡겠습니다.',
      '보강 일정이 정해지면 시험 대비 계획도 함께 안내드리겠습니다. 문의 사항 있으시면 연락 주십시오.'
    ]
  },
  selfstudy: {
    label:'자습·과제', emoji:'📝', state:'absent', tip:'결석한 날의 자습·과제 안내',
    lead:[
      '수업 결석 안내와 자습 범위 전달드립니다.',
      '결석한 수업의 자습 범위 안내드립니다.',
      '결석한 수업의 과제와 자습 안내드립니다.',
      '자습과 과제 범위 안내드립니다.',
      '결석한 수업의 대체 학습 안내드립니다.'
    ],
    close:[
      '자습 범위는 보강 때 함께 확인하겠습니다. 문의 사항 있으시면 연락 주시기 바랍니다. 감사합니다.',
      '해당 단원은 다음 수업에서 다시 설명드리겠습니다. 궁금한 점 있으시면 연락 주십시오.',
      '과제 분량은 학생 상황에 맞춰 조정하겠습니다. 편하실 때 연락 주시기 바랍니다. 감사합니다.',
      '빠진 부분은 보강으로 진행하겠습니다. 가능하신 요일과 시간 알려주시면 일정 잡겠습니다.',
      '자습 내용은 보강 때 확인하고 부족한 부분을 채우겠습니다. 문의 사항 있으시면 연락 주십시오.'
    ]
  },
  blank: {
    label:'기록 정리', emoji:'✍️', state:'blank', tip:'오늘 기록이 아직 없을 때',
    lead:[
      '수업 기록 정리 중입니다.',
      '수업 기록을 정리하고 있습니다.',
      '수업 내용을 정리하고 있습니다.',
      '수업 기록을 마무리하고 있습니다.'
    ],
    close:[
      '확인되는 대로 안내드리겠습니다.',
      '확인이 끝나는 대로 안내드리겠습니다.',
      '정리되는 대로 바로 안내드리겠습니다.',
      '확인 후 다시 연락드리겠습니다.'
    ]
  }
};

/* 툴바 문구 분위기 → 출결 여부에 따라 쓸 문구 칩 */
var MSG_TONE_MAP = {
  auto: null,
  report: { present:'report', absent:'makeup' },
  growth: { present:'growth', absent:'makeup' },
  exam:   { present:'exam',   absent:'examsch' },
  hw:     { present:'hw',     absent:'selfstudy' }
};
var MSG_TONES = [
  { id:'auto',   label:'✨ 자동(학생별 다양)' },
  { id:'report', label:'📋 학습 리포트' },
  { id:'growth', label:'📈 집중·성장' },
  { id:'exam',   label:'🔥 시험 대비' },
  { id:'hw',     label:'📝 과제·오답' }
];
var MSG_PRESENT_CATS = ['report', 'growth', 'exam', 'hw'];
var MSG_ABSENT_CATS  = ['makeup', 'examsch', 'selfstudy'];
var MSG_TONE_KEY = 'mj_msg_tone_v16';

function hash31_(t){
  var x = 0;
  for (var i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) >>> 0;
  return x;
}
function msgStateOf(rec){
  if (!rec) return 'blank';
  return isAbsentRec(rec) ? 'absent' : 'present';
}
function msgCatPool(st){
  return st === 'absent' ? MSG_ABSENT_CATS : (st === 'present' ? MSG_PRESENT_CATS : ['blank']);
}
function msgToneNow(){
  return Object.prototype.hasOwnProperty.call(MSG_TONE_MAP, S.msgTone) ? S.msgTone : 'auto';
}
function msgToneLabel(tone){
  for (var i = 0; i < MSG_TONES.length; i++){ if (MSG_TONES[i].id === tone) return MSG_TONES[i].label; }
  return tone;
}
function loadMsgTone(){
  try {
    var t = localStorage.getItem(MSG_TONE_KEY);
    if (t && Object.prototype.hasOwnProperty.call(MSG_TONE_MAP, t)) S.msgTone = t;
  } catch(e){}
}
function msgDefaultCat(name, date, st){
  if (st === 'blank') return 'blank';
  var map = MSG_TONE_MAP[msgToneNow()];
  if (map && map[st]) return map[st];
  var pool = msgCatPool(st);
  return pool[hash31_(msgKeyOf(date, name)) % pool.length];
}
function msgCatOf(name, date, rec){
  var st = msgStateOf(rec);
  var pool = msgCatPool(st);
  var c = S.msgCat[msgKeyOf(date, name)];
  if (c && pool.indexOf(c) >= 0) return c;
  return msgDefaultCat(name, date, st);
}
function msgShift(key){
  var v = S.msgV[key];
  return typeof v === 'number' ? v : 0;
}
function msgPickAt(arr, key, salt, shift){
  return arr[(hash31_(key + '|' + salt) + shift) % arr.length];
}

/** 학생 1명 문자 본문 — 2안 「원장님 직접 톡형」(합니다체) (v27).
 *  안녕하세요, 엠앤제이수학학원입니다.
 *  {이름} 학생 {날짜} {첫인사}
 *
 *  • 출결 : 출석 / • 진도 : … / • 일일테스트 : 시험명 (점수) / • 과제 : …
 *
 *  {맺음말}
 *  결석은 「• 내용 : …」 한 줄과 보강 안내, 미입력은 「기록 정리 중입니다. 확인되는 대로 안내드리겠습니다.」 한 줄입니다.
 *  shift(↺ 다른 멘트 횟수)를 바꾸면 첫인사·맺음말이 함께 다음 문장으로 넘어갑니다.
 *  🔒 교사 메모(rec.memo)는 절대 넣지 않습니다. */
function buildMsgAt(name, date, shift){
  var rec = recOn(name, date, MSGK);
  var st = msgStateOf(rec);
  var cat = msgCatOf(name, date, rec);
  var C = MSG_CATS[cat] || MSG_CATS.report;
  var key = msgKeyOf(date, name);
  var s = typeof shift === 'number' ? shift : msgShift(key);
  // v121 — 🔒 교사 메모(rec.memo)는 원래 이 함수에서 쓰지 않습니다. 진도·과제·일일테스트 칸에 [클큐오답: …] 태그가
  //        (v130 [오답노트: …] 태그도) 섞여 들어가도 학부모 문자에는 나가지 않도록 clqStrip 으로 지웁니다.
  var cs = (typeof clqStrip === 'function') ? clqStrip : function(x){ return String(x == null ? '' : x).trim(); };
  var content = rec ? cs(String(rec.content || '').trim()) : '';
  var note = rec ? cs(String(rec.note || '').trim()) : '';
  var test = rec ? cs(String(rec.test || '').trim()) : '';
  var day = msgDateShort(date);
  var lead = msgPickAt(C.lead, key, 'h', s);
  var closing = msgPickAt(C.close, key, 'c', s);
  var who = name + ' 학생 ' + day + ' ';
  var L = [];
  L.push('안녕하세요, 엠앤제이수학학원입니다.');
  // v39 — 원장님이 카드에서 적은 「전달 한 줄」과, 그 날짜 기준 학교 시험 일정 한 줄
  var noteLine = msgNoteOf(name, date);
  var schLine = msgSchOn(name, date) ? msgSchLine(name, date) : '';
  // v43 — 이미 기록된 개념노트 진도율 한 줄 (기록이 없거나 칩을 끄면 빈 문자열)
  var rateLine = msgRateOn(name, date) ? noteRateLine(name) : '';
  // v45 — 칩을 켰을 때만 들어가는 학부모용 상세 진도표 주소 한 줄 (기본 OFF) · v122 — 고른 기간의 만료 시각 포함 토큰 + 기간 안내
  var linkLine = msgLinkOn(name, date) ? noteLinkLine(name, date) : '';
  if (st === 'blank'){
    if (!noteLine && !schLine && !rateLine && !linkLine){
      // 아직 기록이 없는 학생은 항목 없이 「정리 중」 안내 한 줄만 보냅니다.
      L.push(who + lead + ' ' + closing);
      return L.join('\n');
    }
    L.push(who + lead);
    L.push('');
    if (rateLine) L.push(rateLine);
    if (linkLine) L.push(linkLine);          // v45 — 「• 개념노트 :」 바로 아래
    if (schLine) L.push('• 일정 : ' + schLine);
    if (noteLine) L.push('• 안내 : ' + noteLine);
    L.push('');
    L.push(closing);
    return L.join('\n');
  }
  L.push(who + lead);
  L.push('');
  if (rec && rec.kind === '특강') L.push('• 구분 : 방학특강');   // v55 — 특강 수업 기록은 문자에서도 구분
  // v116 — 같은 날 정규 수업 + 보강이면 출석 문자에 한 줄로 간결하게 알립니다(정규 카드 1건 · 중복 2건 없음)
  var mkDay = dayOfDate(date) || '';
  if (st === 'present' && MSGK !== '특강' && mkDay && inRoster(name, mkDay) && extraOf(name, date, mkDay)) L.push('• 구분 : 정규 수업 + 보강');
  if (st === 'absent'){
    L.push('• 내용 : ' + msgAbsentBody(content, note));
    if (rateLine) L.push(rateLine);
    if (linkLine) L.push(linkLine);    // v45 — 결석 문자에도 칩을 켰으면
  } else {
    L.push('• 출결 : 출석');
    L.push('• 진도 : ' + (content || '수업 내용은 정리 후 다시 안내드리겠습니다.'));
    if (rateLine) L.push(rateLine);    // v43 — 「• 개념노트 : 공통수학1 5/9단원 완료 (56%)」
    if (linkLine) L.push(linkLine);    // v45 — 「• 상세 진도표 : https://…/?p=토큰」
    if (test) L.push('• 일일테스트 : ' + msgTestLabel(test));   // 값이 있을 때만 한 줄로 붙입니다
    L.push('• 과제 : ' + (note || '별도 과제 없음'));
  }
  if (schLine) L.push('• 일정 : ' + schLine);     // v39 — 학교 시험 일정이 있을 때만
  if (noteLine) L.push('• 안내 : ' + noteLine);   // v39 — 원장님이 적었을 때만
  L.push('');
  L.push(closing);
  return L.join('\n');
}

function buildMsg(name, date){
  return buildMsgAt(name, date, msgShift(msgKeyOf(date, name)));
}

/** 고친 문구가 있고 기록이 그대로면 고친 문구, 아니면 지금 분위기·칩으로 새로 만든 문구 */
function msgTextOf(name, date){
  var m = S.msgs[msgKeyOf(date, name)];
  if (m && m.s === msgSrcOf(name, date)) return m.t;
  return buildMsg(name, date);
}

function ensureMsgInit(){
  if (M.inited) return;
  M.date = S.date || ymd(new Date());
  M.day = dayOfDate(M.date);
  loadMsgTone();
  M.inited = true;
}
function buildMsgDaySeg(){
  var seg = $('#msgDaySeg');
  seg.innerHTML = '';
  DAYS.forEach(function(d){
    var b = document.createElement('button');
    b.textContent = d; b.dataset.day = d;
    b.addEventListener('click', function(){
      M.day = d;
      M.date = dateForDay(d, M.date);
      renderMsg();
    });
    seg.appendChild(b);
  });
}
function paintMsgDaySeg(){
  $$('#msgDaySeg button').forEach(function(b){ b.classList.toggle('on', b.dataset.day === M.day); });
}
function paintMsgToneChips(){
  var bar = $('#msgToneBar');
  if (!bar) return;
  $$('#msgToneBar [data-tone]').forEach(function(b){
    b.classList.toggle('on', b.dataset.tone === msgToneNow());
  });
}

/** v71 — 학부모 문자 학생 목록 학년순 — 전체(시간대 묶음) 보기에서는 묶음 순서(5시·7시·미지정·특강)를 지키고 묶음 안에서만 정렬 */
function msgGradeSorted(list){
  var dir = gsOf('msg');
  if (dir !== 'asc' && dir !== 'desc') return list;
  var wrapSlot = (M.slotF === 'all');
  var rows = list.map(function(x, i){
    var grp = x.kind === '특강' ? 9 : slotRank(x.slot);
    return { x: x, i: i, grp: grp, k: gradeSortKey(stuGrade(x.name)) };
  });
  rows.sort(function(a, b){
    if (wrapSlot && a.grp !== b.grp) return a.grp - b.grp;
    if (a.k === 99 && b.k === 99) return a.i - b.i;
    if (a.k === 99) return 1;
    if (b.k === 99) return -1;
    if (a.k !== b.k) return dir === 'desc' ? (b.k - a.k) : (a.k - b.k);
    return a.i - b.i;
  });
  return rows.map(function(o){ return o.x; });
}
function msgSummaryData(){
  ensureMsgInit();
  /* v157 — 🌅 미라클모닝 필터: 선택 날짜의 미라클모닝 학생만 · 정현 + 민지애 통합(지금 고른 선생님과 무관) */
  if (M.slotF === '미라클'){
    var allm = (typeof mmDayStudents === 'function' ? mmDayStudents(M.date) : []).map(function(x){
      return { name: x.name, slot: '미라클', kind: '미라클', teacher: x.teacher, mstat: x.status, mmemo: x.memo, rec: { mm: 1 } };
    });
    return { all: allm, shown: allm, copiedN: 0, blankN: 0, mm: true };
  }
  var base = msgEntries(M.date, M.day).filter(function(e){ return msgSlotOk(e.s); });
  var all = msgGradeSorted(base.map(function(e){ var k = (e.s === '특강' ? '특강' : ''); return { name: e.n, slot: e.s, kind: k, rec: recOn(e.n, M.date, k) }; }));
  var shown = all.filter(function(x){ return !(M.onlyFilled && !x.rec); });
  var copiedN = shown.filter(function(x){ return !!S.copied[msgKeyFor(M.date, x.name, x.kind)]; }).length;
  var blankN = all.length - all.filter(function(x){ return !!x.rec; }).length;
  return { all: all, shown: shown, copiedN: copiedN, blankN: blankN };
}
function updateMsgSum(){
  var sum = $('#msgSum');
  if (!sum) return;
  var d = msgSummaryData();
  var lab = (M.date === todayYmd()) ? '오늘' : mdDot(M.date);
  if (d.mm){   // v157 — 🌅 미라클모닝 필터 요약 (정현 + 민지애 통합)
    sum.innerHTML = '<span class="msumt">🌅 ' + esc(lab) + ' 미라클모닝</span> <b>' + d.shown.length + '</b>명 <span class="dot">·</span>정현 + 민지애 통합';
    return;
  }
  sum.innerHTML = '<span class="msumt">' + esc(lab) + ' 문자</span> <b>' + d.copiedN + '</b> / ' + d.shown.length + '명 완료' +
    (d.copiedN ? '<button type="button" class="msumreset" data-msentclear="1" title="이 날짜의 「발송 완료」 표시를 모두 지웁니다">↺ 초기화</button>' : '') +
    (M.onlyFilled && d.blankN ? '<span class="dot">·</span>미입력 ' + d.blankN + '명 숨김' : '');
}

/** v39 — 카드 상단 도구 줄: 「일정 포함」 칩(그 날짜에 시험 일정이 있을 때만) + 전달 한 줄 입력 */
function msgToolsHtml(name, date){
  var line = msgSchLine(name, date);
  var chip = '';
  if (line){
    var on = msgSchOn(name, date);
    chip = '<button type="button" class="chipsch' + (on ? ' on' : '') + '" data-msch="1" aria-pressed="' +
      (on ? 'true' : 'false') + '" title="' + esc(line) + ' — 누르면 이 학생 문자에서 일정 줄을 ' +
      (on ? '뺍니다' : '다시 넣습니다') + '">' + (on ? '📅 일정 포함' : '📅 일정 제외') + '</button>';
  }
  var rchip = '';
  var rate = noteRateOf(name);            // v43 — 교재진도 기록이 없는 학생에게는 칩도 나오지 않습니다
  if (rate){
    var ron = msgRateOn(name, date);
    rchip = '<button type="button" class="chipsch' + (ron ? ' on' : '') + '" data-mrate="1" aria-pressed="' +
      (ron ? 'true' : 'false') + '" title="' + esc(rate.text) + ' — 누르면 이 학생 문자에서 개념노트 진도율 줄을 ' +
      (ron ? '뺍니다' : '다시 넣습니다') + '">' + (ron ? '📊 진도율 포함' : '📊 진도율 제외') + '</button>';
  }
  var lchip = rate ? '' : noteLazyChipHtml();   // v73 — 개념노트 지연 묶음이 도착하기 전 잠깐 보여 주는 안내 칩
  return '<div class="msgtools">' + chip + rchip + noteLinkChipHtml(name, date) + lchip +
    '<input type="text" class="msgnote" maxlength="120" spellcheck="false" autocomplete="off" value="' +
    esc(msgNoteOf(name, date)) + '" placeholder="전달 한 줄 (선택) — 적으면 문구 안에 &quot;• 안내 : …&quot;로 들어갑니다"' +
    ' title="전달 한 줄을 적으면 문자 본문에 「• 안내 : …」 줄이 들어갑니다 (복사에도 그대로)">' +
    '</div>' +
    noteLinkDaysHtml(name, date);   // v122 — 🔗 진도표 링크를 켰을 때만: 3일 / 7일(기본) / 30일 / 상시
}

/** 카드 안 문구 칩 (출석·결석에 따라 다른 칩, 미입력은 안내 문구) */
function msgCatChipsHtml(name, date, rec){
  var st = msgStateOf(rec);
  if (st === 'blank') return '';
  var cur = msgCatOf(name, date, rec);
  var pool = msgCatPool(st);
  return '<div class="mcat"><span class="mcatlbl">문구</span>' +
    pool.map(function(id){
      var c = MSG_CATS[id];
      return '<button class="chipcat' + (id === cur ? ' on' : '') + '" data-mcat="' + id + '" title="' +
        esc(c.tip || c.label) + '">' + c.emoji + ' ' + c.label + '</button>';
    }).join('') + '</div>';
}

function msgCardHtml(name, date, rec, kind){
  MSGK = (kind === '특강' || (rec && rec.kind === '특강')) ? '특강' : '';   // v55 — 특강 카드는 키·본문이 따로
  var isSp = (MSGK === '특강');
  var absent = isAbsentRec(rec);
  var state = !rec ? '' : (absent ? 'absent' : 'present');
  var stateLabel = !rec ? '미입력' : (absent ? '결석' : '출석');
  var text = msgTextOf(name, date);
  var edited = text !== buildMsg(name, date);
  var copied = !!S.copied[msgKeyOf(date, name)];
  // v116 — 같은 날 정규 수업 + 보강: 정규 카드 1장 그대로 두고 + 보강 배지만 붙입니다(중복 2건 없음).
  var mkDay = dayOfDate(date) || M.day || '';
  var mkOn = !isSp && !!mkDay && inRoster(name, mkDay) && !!extraOf(name, date, mkDay);
  var isExtra = isSp ? false : (!!extraOf(name, date, M.day) && !mkOn);
  var slot = isSp ? '특강' : (isExtra ? extraSlotOf(name, date) : slotOf(name, M.day));
  var tip = rec
    ? dshort(date) + ' 기록' + (absent ? ' · 결석' : '') + (rec.test ? ' · 📝 일일테스트 포함' : '') + (memoHasUserText(rec.memo) ? ' · 🔒 내부메모 있음(문자 제외)' : '')
    : '오늘 기록 없음 — 진도를 입력하면 자동으로 채워집니다';
  return '<article class="mcard' + (copied ? ' copied' : '') + (rec ? '' : ' blank') + (isSp ? ' is-sp' : '') + '" data-name="' + esc(name) + '" data-kind="' + (isSp ? '특강' : '') + '">' +
    '<div class="mhead2">' +
      '<span class="mname">' + esc(name) + '</span>' +
      schTagHtml(name) +
      '<span class="sbadge ' + (isSp ? 'sp' : slotClass(slot)) + '">' + esc(slotName(slot)) + '</span>' +
      '<span class="mstate ' + state + '">' + stateLabel + '</span>' +
      (isSp ? '<span class="tag-sp">[특강]</span>' : '') +
      (mkOn ? '<span class="tag-mk" title="정규 수업일 · 이 날 정규 줄에 보강 포함 — 출결·진도·과제를 한 건으로 보냅니다">+ 보강</span>' : '') +
      (isExtra ? '<span class="tag-extra">보강</span>' : '') +
      '<span class="medited' + (edited ? '' : ' hidden') + '">수정함</span>' +
      '<button type="button" class="mchk" data-mact="unsent" title="누르면 이 학생의 「발송 완료」 표시를 지웁니다 (문자 내용은 그대로)">✓ 발송 완료</button>' +
    '</div>' +
    msgToolsHtml(name, date) +
    msgCatChipsHtml(name, date, rec) +
    '<textarea class="msgtext" spellcheck="false">' + esc(text) + '</textarea>' +
    '<div class="mfoot2">' +
      '<span class="mtip" title="' + esc(tip) + '">' + esc(tip) + '</span>' +
      '<span class="spacer"></span>' +
      '<button class="btnreset" data-mact="reset" title="같은 분위기에서 인사말·맺음말을 다음 문장으로 바꿉니다 (직접 고친 문구는 사라집니다)">↺ 다른 멘트</button>' +
      '<button class="btncopy" data-mact="copy">📋 복사</button>' +
    '</div>' +
  '</article>';
}

function sizeMsgText(ta){
  if (!ta) return;
  ta.style.height = 'auto';
  ta.style.height = Math.min(560, Math.max(170, ta.scrollHeight + 2)) + 'px';
}

function renderMsg(){
  ensureMsgInit();
  sentLoad();                 // v51 — 기기에 남아 있는 「발송 완료」 표시를 먼저 불러옵니다
  $('#msgDate').value = M.date;
  paintTodayBtns();
  paintMsgDaySeg();
  paintMsgSlotF();
  paintMsgToneChips();
  paintExJump();
  var wrap = $('#msgList');
  var empty = $('#msgEmpty');
  var d = msgSummaryData();
  updateMsgSum();
  if (!d.all.length){
    wrap.innerHTML = '';
    empty.classList.remove('hidden');
    if (M.slotF === '미라클'){   // v157 — 그 날짜에 미라클모닝 학생이 없을 때
      empty.innerHTML = '<div class="emptybox"><div class="big"><span class="tname">' + esc(spDateTitle(M.date)) + '</span> 미라클모닝 학생이 없습니다.</div>' +
        '<div class="sub">🌅 미라클모닝 탭에서 그 날짜에 학생을 넣거나, 위 날짜를 바꿔 보세요.</div></div>';
      return;
    }
    empty.innerHTML = !S.students.length
      ? '<div class="emptybox"><div class="big"><span class="tname">' + esc(S.t) + '</span> 선생님 반에 등록된 학생이 없습니다.</div>' +
        '<div class="sub">상단 <b>👥 명단 관리</b>에서 학생을 추가해 주세요.</div>' +
        '<button class="btn primary" data-act="openroster">👥 명단 관리 열기</button></div>'
      : (M.slotF !== 'all'
          ? esc(M.slotF) + ' 시간대 학생이 없습니다. 「전체」를 눌러 보세요.'
          : (M.day ? esc(M.day) + '요일 명단이 없습니다.' : '일요일은 수업이 없습니다.') +
            ' 「오늘의 수업」에서 날짜를 바꾸거나 「👥 명단 관리」에서 학생을 추가해 주세요.');
    return;
  }
  if (!d.shown.length){
    wrap.innerHTML = '';
    empty.classList.remove('hidden');
    empty.textContent = '표시할 학생이 없습니다. 「미입력 학생 제외」를 풀면 미입력 학생까지 보입니다.';
    return;
  }
  empty.classList.add('hidden');
  var html = '', lastKey = null;
  if (M.slotF === '미라클'){   // v157 — 🌅 미라클모닝 학생 카드 (공용 편집칸 그대로 · 정현+민지애 통합)
    html += msgGroupMmHtml(d.shown.length);
    d.shown.forEach(function(x){ html += mmSmsCardHtml(x.name, M.date, x.teacher, x.mstat, x.mmemo); });
    wrap.innerHTML = html;
    $$('#msgList [data-mmsprev]').forEach(mmSmsFit);   // v158 — 직접 수정 칸(<textarea>) 높이를 내용에 맞춥니다
    return;
  }
  d.shown.forEach(function(x){
    if (M.slotF === 'all'){
      var k = (x.kind === '특강') ? 'sp' : slotRank(x.slot);
      if (k !== lastKey){
        var cnt = d.shown.filter(function(z){ return (x.kind === '특강') ? z.kind === '특강' : (z.kind !== '특강' && slotRank(z.slot) === k); }).length;
        html += (x.kind === '특강') ? msgGroupSpHtml(cnt) : msgGroupHtml(k, cnt);
        lastKey = k;
      }
    }
    html += msgCardHtml(x.name, M.date, x.rec, x.kind);
  });
  wrap.innerHTML = html;
  $$('#msgList textarea.msgtext').forEach(sizeMsgText);
}

/** 🕙 문자 탭의 1부·2부 묶음 머리 (v22) */
function msgGroupHtml(rank, cnt){
  var cls = rank === 0 ? 'g5' : (rank === 1 ? 'g7' : 'g0');
  var ic = groupIcon(rank, M.day);
  var ttl = groupTitle(rank, M.day);
  return '<div class="mgrp ' + cls + '"><i class="ic">' + ic + '</i><span>' + ttl + '</span>' +
    '<span class="cnt">' + cnt + '명</span><span class="ln"></span></div>';
}
/** ❄️ 특강 카드 묶음 머리 (v55) */
function msgGroupSpHtml(cnt){
  return '<div class="mgrp gsp"><i class="ic">❄️</i><span>방학특강</span>' +
    '<span class="cnt">' + cnt + '명</span><span class="ln"></span><span class="hint">13:00~16:00</span></div>';
}
/** v157 — 🌅 미라클모닝 카드 묶음 머리 (정현 + 민지애 통합 · 09:00~12:00) */
function msgGroupMmHtml(cnt){
  return '<div class="mgrp gmm"><i class="ic">🌅</i><span>미라클모닝</span>' +
    '<span class="cnt">' + cnt + '명</span><span class="ln"></span><span class="hint">09:00~12:00 · 정현 + 민지애 통합</span></div>';
}
/** v157 — 📩 학부모 문자 탭 🌅 미라클모닝 필터의 학생 카드 — 담당 선생님 차분한 배지 + 공용 편집칸(같은 localStorage) */
function mmSmsCardHtml(name, date, teacher, status, memo){
  var st = (typeof mmNormStat === 'function') ? mmNormStat(status) : (status || '예정');
  var sc = (typeof mmStatCls === 'function') ? mmStatCls(st) : 'plan';
  var tch = teacher || ((typeof mmTeacherOf === 'function') ? mmTeacherOf(name) : '');
  return '<article class="mcard mmcard" data-name="' + esc(name) + '" data-kind="미라클" data-mmdate="' + esc(date) + '">' +
    '<div class="mhead2">' +
      '<span class="mname">' + esc(name) + '</span>' +
      '<span class="sbadge mmtb" title="' + esc(tch ? (tch + ' 선생님 반') : '정현 + 민지애 통합') + '">' + esc(tch || '통합') + '</span>' +
      '<span class="mmcard-st mms-' + esc(sc) + '" title="미라클모닝 상태 — 🌅 미라클모닝 탭에서 바꿉니다">' + esc(st) + '</span>' +
      (memo ? '<span class="mmcard-memo" title="미라클모닝 메모">' + esc(memo) + '</span>' : '') +
      '<span class="mmcard-tag">🌅 미라클모닝</span>' +
    '</div>' +
    mmSmsEditorHtml(date, name, { mode: 'card' }) +
  '</article>';
}

/** 카드 한 장만 다시 그립니다(스크롤·다른 카드의 고친 문구 유지). */
function repaintMsgCard(name){
  var cards = $$('#msgList .mcard');
  for (var i = 0; i < cards.length; i++){
    if (cards[i].dataset.name !== name) continue;
    var kind = cards[i].dataset.kind === '특강' ? '특강' : '';
    var tmp = document.createElement('div');
    tmp.innerHTML = msgCardHtml(name, M.date, recOn(name, M.date, kind), kind);
    var el = tmp.firstChild;
    cards[i].parentNode.replaceChild(el, cards[i]);
    sizeMsgText(el.querySelector('textarea.msgtext'));
    break;
  }
  updateMsgSum();
}

/** 툴바 문구 분위기 — 전체 카드를 한 번에 바꿉니다. */
function setMsgTone(tone){
  if (!Object.prototype.hasOwnProperty.call(MSG_TONE_MAP, tone)) return;
  S.msgTone = tone;
  try { localStorage.setItem(MSG_TONE_KEY, tone); } catch(e){}
  var pref = S.t + '|';
  [S.msgCat, S.msgV, S.msgs, S.copied].forEach(function(map){
    Object.keys(map).forEach(function(k){ if (k.indexOf(pref) === 0) delete map[k]; });
  });
  var sm = sentMap();
  Object.keys(sm).forEach(function(k){ if (k.indexOf(pref) === 0) delete sm[k]; });   // v51 — 저장본도
  sentSave();
  var wrapEl = $('#msgList') ? $('#msgList').closest('.msgwrap') : null;
  var sc = wrapEl ? wrapEl.scrollTop : 0;
  renderMsg();
  if (wrapEl) wrapEl.scrollTop = sc;
  toast(tone === 'auto'
    ? '문구 분위기를 「자동(학생별 다양)」으로 바꿨습니다.'
    : '전체 문구를 「' + msgToneLabel(tone) + '」 분위기로 새로 만들었습니다. (직접 고친 문구도 새로 만들어집니다)');
}

function writeClipboard(text, ok, fail){
  // 1) 클릭 안에서 바로 되는 동기 방식(가장 확실)
  try{
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    var done = document.execCommand('copy');
    document.body.removeChild(ta);
    if (done){ ok(); return; }
  } catch(err){ /* 아래 방식으로 */ }
  // 2) Clipboard API
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(ok, function(){ fail(); });
  } else fail();
}

function copyMsg(name, card, btn){
  MSGK = (card && card.dataset.kind === '특강') ? '특강' : '';
  var text = msgTextOf(name, M.date);
  writeClipboard(text, function(){
    sentSet(M.date, name, true);        // v51 — 새로고침해도 남습니다
    card.classList.add('copied');
    btn.classList.add('done');
    btn.textContent = '✓ 복사됨';
    clearTimeout(btn._t);
    btn._t = setTimeout(function(){ btn.classList.remove('done'); btn.textContent = '📋 복사'; }, 1600);
    updateMsgSum();
    toast(name + ' 학부모님 문자를 복사했습니다. 보낼 곳에 붙여넣기 하세요.');
  }, function(){
    toast('복사하지 못했습니다. 카드 안 문구를 직접 선택해 복사해 주세요.', true);
  });
}
