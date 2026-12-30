/* 45-common.js
 * 🏫 학교·학년 선택 · 순번 이동 · 끌어서 순서 바꾸기 · 상단 표시 · 잠금 화면
 */
/* ───── 🏫 명단 관리: 학교·학년 선택 ───── */
function schoolSelectHtml(cur){
  var list = examSchools();
  if (cur && list.indexOf(cur) < 0) list = list.concat([cur]).sort();
  var opts = '<option value="">학교</option>';
  list.forEach(function(s){
    opts += '<option value="' + esc(s) + '"' + (s === cur ? ' selected' : '') + '>' + esc(s) + '</option>';
  });
  opts += '<option value="__new">✏️ 직접 입력...</option>';
  return '<select class="scsel' + (cur ? ' on' : '') + '" data-act="sch" title="학교 (등록된 학교 + 직접 입력)">' + opts + '</select>';
}
function gradeSelectHtml(cur){
  var opts = '<option value="">학년</option>';
  var list = GRADES.slice();
  if (cur && list.indexOf(cur) < 0) list.unshift(cur);
  list.forEach(function(g){
    opts += '<option value="' + esc(g) + '"' + (g === cur ? ' selected' : '') + '>' + esc(g) + '</option>';
  });
  return '<select class="grsel' + (cur ? ' on' : '') + '" data-act="gr" title="학년">' + opts + '</select>';
}
function setSchoolLocal(name, school, grade){
  var m = S.schools[S.t] || (S.schools[S.t] = {});
  var o = m[name] || (m[name] = { school: '', grade: '' });
  if (school !== null && school !== undefined) o.school = school;
  if (grade !== null && grade !== undefined) o.grade = grade;
  return o;
}
var SHQ = { pend: {}, busy: false, timer: null };
function queueSchool(name, school, grade){
  var key = S.t + '|' + name;
  var cur = (S.schools[S.t] || {})[name] || { school: '', grade: '' };
  SHQ.pend[key] = { teacher: S.t, name: name,
    school: school === null || school === undefined ? (cur.school || '') : school,
    grade: grade === null || grade === undefined ? (cur.grade || '') : grade };
  updateHeader();
  clearTimeout(SHQ.timer);
  SHQ.timer = setTimeout(pumpSchool, 420);
}
function pumpSchool(){
  if (SHQ.busy) return;
  var keys = Object.keys(SHQ.pend);
  if (!keys.length){ updateHeader(); return; }
  var job = SHQ.pend[keys[0]];
  delete SHQ.pend[keys[0]];
  SHQ.busy = true;
  updateHeader();
  call('apiSchoolSet', [{ teacher: job.teacher, name: job.name, school: job.school, grade: job.grade }], function(res){
    SHQ.busy = false;
    if (!res || !res.ok){
      toast('학교·학년 저장 실패: ' + ((res && res.message) || '알 수 없는 오류') + ' — 시트에서 다시 불러옵니다.', true);
      SHQ.pend = {};
      sync(true);
      return;
    }
    if (res.schools) S.schools = res.schools;
    renderDday();
    renderRows();
    paintTT();
    if (!$('#view-exam').classList.contains('hidden')) renderExams();
    updateHeader();
    pumpSchool();
  }, function(err){
    SHQ.busy = false;
    SHQ.pend = {};
    toast('학교·학년 저장 실패: ' + (err && err.message ? err.message : err) + ' — 시트에서 다시 불러옵니다.', true);
    sync(true);
  });
}
/** 명단 관리 한 줄의 학교·학년 셀렉트를 지금 값으로 다시 그림 */
function paintSchoolTags(row, name){
  var box = row ? row.querySelector('.tags') : null;
  if (!box) return;
  if (row) row.classList.remove('schedit');
  box.innerHTML = schoolSelectHtml(stuSchool(name)) + gradeSelectHtml(stuGrade(name));
}
/** 작은 ✓·✕ 버튼 — mousedown 기본동작을 막아 입력칸 blur 로 먼저 닫히지 않게 합니다 (v40) */
function tinyOkNo(okTitle, noTitle, onOk, onNo){
  var a = document.createElement('button'), b = document.createElement('button');
  a.type = 'button'; a.className = 'schok'; a.textContent = '✓'; a.title = okTitle;
  b.type = 'button'; b.className = 'schno'; b.textContent = '✕'; b.title = noTitle;
  [a, b].forEach(function(x){ x.addEventListener('mousedown', function(e){ e.preventDefault(); }); });
  a.addEventListener('click', onOk);
  b.addEventListener('click', onNo);
  return [a, b];
}
/** '✏️ 직접 입력...' — 셀렉트 자리에 입력칸(+ ✓·✕)을 띄웁니다. Enter/✓ 저장 · Esc/✕ 취소 (v40) */
function startSchoolInput(row, name, sel){
  var inp = document.createElement('input');
  inp.className = 'schin';
  inp.type = 'text';
  inp.maxLength = 30;
  inp.placeholder = '학교 이름';
  inp.value = stuSchool(name) || '';
  inp.title = '학교 이름을 쓰고 Enter 또는 ✓ (Esc 취소)';
  var btns = tinyOkNo('이 학교로 저장 (Enter)', '취소 (Esc)',
    function(){ finish(true); }, function(){ finish(false); });
  var box = document.createElement('span');
  box.className = 'schinbox';
  box.appendChild(inp); box.appendChild(btns[0]); box.appendChild(btns[1]);
  sel.parentNode.replaceChild(box, sel);
  if (row) row.classList.add('schedit');       // 그 줄만 학교 칸을 넓게 (학년 칸은 잠시 접음)
  try { inp.focus(); } catch(e){}
  var done = false;
  function finish(ok){
    if (done) return;
    done = true;
    var v = (inp.value || '').trim();
    if (ok && v){
      setSchoolLocal(name, v, null);
      queueSchool(name, v, null);
      toast(name + ' 학교를 ' + v + '(으)로 정했습니다.');
    }
    paintSchoolTags(row, name);
    paintExamUnreg();
  }
  inp.addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); finish(true); }
    else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); finish(false); }
  });
  inp.addEventListener('blur', function(){ setTimeout(function(){ finish(false); }, 120); });
}

/* ───── 🔢 번호 클릭 → 순번 입력해서 바로 이동 ───── */
function startNoEdit(tr){
  var name = tr.dataset.name;
  if (extraNames(S.date).indexOf(name) >= 0 && !inRoster(name, S.day)){
    toast('보강(오늘만) 학생은 순번이 없습니다.');
    return;
  }
  if (($('#q').value || '').trim()){ toast('검색을 지우고 순서를 바꿔 주세요.'); return; }
  var list = groupListOf(name);      // 같은 시간대 묶음 안에서의 자리 (v21)
  var i = list.indexOf(name);
  if (i < 0){ return; }
  if (list.length < 2){ toast('같은 시간대에 다른 학생이 없어 순서를 바꿀 수 없습니다.'); return; }
  var btn = tr.querySelector('.wno');
  if (!btn) return;
  var inp = document.createElement('input');
  inp.className = 'noedit';
  inp.type = 'text';
  inp.inputMode = 'numeric';
  inp.value = String(i + 1);
  inp.title = '1~' + list.length + ' 중 몇 번째로 옮길지 입력하고 Enter (Esc 취소)';
  btn.parentNode.replaceChild(inp, btn);
  try { inp.focus(); inp.select(); } catch(e){}
  toast(name + ' — ' + slotName(slotOf(name, S.day)) + ' 묶음 ' + list.length + '명 중 몇 번째로 옮길지 입력하세요.');
  var done = false;
  function restore(){
    var b2 = document.createElement('button');
    var no = groupNo(name);
    b2.className = 'wno' + (no ? '' : ' off');
    b2.dataset.act = 'no';
    b2.title = '클릭하여 이 시간대 안에서 순번 이동';
    b2.textContent = String(no || '–');
    if (inp.parentNode) inp.parentNode.replaceChild(b2, inp);
  }
  function finish(ok){
    if (done) return;
    done = true;
    var v = parseInt(inp.value, 10);
    restore();
    if (!ok || !isFinite(v)) return;
    v = Math.max(1, Math.min(list.length, v));
    if (v === i + 1) return;
    var grp = list.slice();
    grp.splice(i, 1);
    grp.splice(v - 1, 0, name);
    applyGroupOrder(grp);
    toast(name + ' 님을 ' + v + '번째로 옮겼습니다.');
  }
  inp.addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); finish(true); }
    else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); finish(false); }
  });
  inp.addEventListener('blur', function(){ setTimeout(function(){ finish(false); }, 60); });
}

/* ───── ⋮⋮ 끌어서 순서 바꾸기 (PC 마우스 · 모바일 터치) ───── */
var DND = { on: false, name: '', group: [], rows: [], idx: 0, y0: 0, moved: false, pid: null, el: null };

function onDragDown(e){
  var h = e.target.closest('.dh');
  if (!h || h.disabled) return;
  var tr = h.closest('tr');
  if (!tr || !tr.dataset.name) return;
  if (GS_NO){ toast('학년순 정렬 중에는 순서를 바꿀 수 없습니다. 학년순을 끄고 바꿔 주세요.'); return; }   // v71
  if (e.button !== undefined && e.button !== 0) return;
  if (($('#q').value || '').trim()){ toast('검색을 지우고 순서를 바꿔 주세요.'); return; }
  var name = tr.dataset.name;
  var group = groupListOf(name);
  if (group.length < 2){ toast('같은 시간대에 다른 학생이 없어 순서를 바꿀 수 없습니다.'); return; }
  DND.on = true; DND.name = name; DND.group = group; DND.rows = []; DND.idx = 0;
  DND.y0 = e.clientY; DND.moved = false; DND.pid = e.pointerId; DND.el = h;
  try { h.setPointerCapture(e.pointerId); } catch(err){}
  e.preventDefault();
}

function onDragMove(e){
  if (!DND.on || (DND.pid !== null && e.pointerId !== DND.pid)) return;
  if (!DND.moved){
    if (Math.abs(e.clientY - DND.y0) < 6) return;
    DND.moved = true;
    var tr0 = rowByName(DND.name);
    if (tr0) tr0.classList.add('dragging');
  }
  e.preventDefault();
  var rows = DND.group.map(rowByName).filter(function(r){
    return r && r.dataset.name !== DND.name && !r.classList.contains('hidden');
  });
  DND.rows = rows;
  var idx = rows.length;
  for (var i = 0; i < rows.length; i++){
    var r = rows[i].getBoundingClientRect();
    if (e.clientY < r.top + r.height / 2){ idx = i; break; }
  }
  DND.idx = idx;
  if (!rows.length) return;
  var ref = rows[Math.min(idx, rows.length - 1)];
  var box = ref.getBoundingClientRect();
  var y = idx < rows.length ? box.top : box.bottom;
  var line = $('#dndLine');
  line.style.left = box.left + 'px';
  line.style.width = box.width + 'px';
  line.style.top = (y - 1.5) + 'px';
  line.classList.add('on');
  // 가장자리에 가져가면 표를 조금씩 스크롤합니다
  var w = $('#tableWrap');
  if (w){
    var wb = w.getBoundingClientRect();
    if (e.clientY < wb.top + 52) w.scrollTop -= 14;
    else if (e.clientY > wb.bottom - 52) w.scrollTop += 14;
  }
}

function onDragUp(e){
  if (!DND.on) return;
  var moved = DND.moved, name = DND.name, idx = DND.idx;
  var group = DND.group.slice();
  var rows = DND.rows || [];
  cleanupDrag();
  if (!moved) return;
  var visible = rows.map(function(r){ return r.dataset.name; });
  // 화면에 보이는 줄 기준 위치를 전체 묶음 위치로 옮깁니다
  var rest = group.filter(function(n){ return n !== name; });
  var at;
  if (idx >= visible.length){
    at = rest.length;
    if (visible.length){ at = rest.indexOf(visible[visible.length - 1]) + 1; }
  } else {
    at = rest.indexOf(visible[idx]);
    if (at < 0) at = rest.length;
  }
  rest.splice(Math.max(0, Math.min(rest.length, at)), 0, name);
  if (rest.join('|') === group.join('|')){ renderRows(); return; }
  applyGroupOrder(rest);
  var g2 = groupListOf(name);
  toast(name + ' 님을 ' + (g2.indexOf(name) + 1) + '번째로 옮겼습니다.');
}

function cleanupDrag(){
  var tr = DND.name ? rowByName(DND.name) : null;
  if (tr) tr.classList.remove('dragging');
  $('#dndLine').classList.remove('on');
  try { if (DND.el && DND.pid != null) DND.el.releasePointerCapture(DND.pid); } catch(err){}
  DND.on = false; DND.name = ''; DND.moved = false; DND.pid = null;
  DND.el = null; DND.rows = []; DND.idx = 0; DND.group = [];
  updateHeader();
}

var OQ = { timer: null, busy: false, teacher: '', names: null };
function queueOrder(){
  OQ.teacher = S.t;
  OQ.names = (S.orders[S.t] || []).slice();
  clearTimeout(OQ.timer);
  OQ.timer = setTimeout(pushOrder, 450);
  updateHeader();
}
function pushOrder(){
  if (!OQ.names) return;
  if (OQ.busy){ clearTimeout(OQ.timer); OQ.timer = setTimeout(pushOrder, 350); return; }
  var teacher = OQ.teacher, names = OQ.names;
  OQ.busy = true;
  updateHeader();
  call('apiOrderSet', [{ teacher: teacher, names: names }], function(res){
    OQ.busy = false;
    if (!res || !res.ok){
      toast('순서 저장 실패: ' + ((res && res.message) || '알 수 없는 오류') + ' — 시트에서 다시 불러옵니다.', true);
      OQ.names = null;
      sync(true);
      return;
    }
    OQ.names = null;
    if (res.names && teacher === S.t){ S.orders[teacher] = res.names.slice(); sortDaysByOrder(); }
    updateHeader();
  }, function(err){
    OQ.busy = false;
    OQ.names = null;
    toast('순서 저장 실패: ' + (err && err.message ? err.message : err) + ' — 시트에서 다시 불러옵니다.', true);
    sync(true);
  });
}

function recOn(name, date, kind){
  kind = kind === '특강' ? '특강' : '';            // v55 — 정규 줄과 특강 줄은 따로 찾습니다
  var list = S.idx[name] || [];
  for (var i = 0; i < list.length; i++){
    if (list[i].date === date && (list[i].kind || '') === kind) return list[i];
    if (list[i].date < date) break;
  }
  return null;
}
function lastBefore(name, date){
  var list = S.idx[name] || [];
  for (var i = 0; i < list.length; i++){
    if (list[i].date < date) return list[i];
  }
  return null;
}
function statOf(name){ return S.stat[name] || null; }
function daysOf(name){
  var out = [];
  DAYS.forEach(function(d){ if ((S.days[d] || []).indexOf(name) >= 0) out.push(d); });
  return out;
}
function inRoster(name, day){ return !!day && (S.days[day] || []).indexOf(name) >= 0; }

/* ───── 🌱⏸️ 신입생 · 휴원생 (v37) ─────
 * 상태는 학생DB L열에 있습니다('신입' / '휴원'). 요일이 하나라도 있으면 재원생이라 상태를 쓰지 않고,
 * 비배정(요일 없음) 학생만 신입생·휴원생으로 나눕니다.
 * 상태 칸이 비어 있는 학생(명단 밖 · 예전 자료)은 누적기록으로 가립니다 — 1건 이상이면 휴원, 0건이면 신입.
 */
/** 그 선생님 반에서 그 학생의 수업 기록 건수 */
function recCountOf(name, teacher){
  teacher = teacher || S.t;
  var m = (S.sum || {})[teacher];
  if (m && m[name]) return Number(m[name].c || 0);
  if (teacher === S.t){ var st = statOf(name); return (st && st.count) || 0; }
  return ((S.byT || {})[teacher] || []).filter(function(r){ return r.name === name; }).length;
}
/** 학생 상태 — '신입' | '휴원' (상태 칸이 비어 있으면 기록으로 가림) */
function statusOf(name, teacher){
  teacher = teacher || S.t;
  var v = ((S.statuses || {})[teacher] || {})[name];
  if (v === '신입' || v === '휴원') return v;
  return recCountOf(name, teacher) > 0 ? '휴원' : '신입';
}
/** 그 선생님 반에서 요일이 하나도 없는(비배정) 학생인가 */
function unassignedOf(teacher, name){
  for (var i = 0; i < DAYS.length; i++){
    if (rosterOfDay(teacher, DAYS[i]).indexOf(name) >= 0) return false;
  }
  return true;
}
/** 보강 명단에서 빼는 학생인가 — 비배정 + 휴원생 (v37) */
function isWonStudent(name, teacher){
  teacher = teacher || S.t;
  return unassignedOf(teacher, name) && statusOf(name, teacher) === '휴원';
}
/** 명단에 이미 줄이 있는 학생인가 (요일·기록·상태 중 하나라도) — v37 */
function hasRosterRow(name){
  if (daysOf(name).length) return true;
  if (((S.statuses || {})[S.t] || {})[name]) return true;
  if (((S.startDates || {})[S.t] || {})[name]) return true;   // v114
  var st = statOf(name);
  return !!(st && st.count);
}
/** 명단 관리의 신입 ↔ 휴원 전환 칩 */
function statusChipHtml(name){
  var st = statusOf(name);
  var neu = st === '신입';
  return '<button type="button" class="chipst' + (neu ? '' : ' won') + '" data-act="st" data-st="' + st + '"' +
    ' title="' + (neu ? '누르면 ⏸️ 휴원생으로 바꿉니다' : '누르면 🌱 신입생으로 바꿉니다') + '">' + (neu ? '신입' : '휴원') + '</button>';
}
/** 오늘만(보강) 명단 — [{n:'이름', s:그 요일 1·2부 이름표|''}] (보강예약·새로고침 포함) */
function extraList(date){ return S.extra[S.t + '|' + date] || []; }
/** 그날 보강 학생 이름 전부 — 보강예약 + 누적기록 (v28) */
function extraNames(date){ return extraEntriesOn(date, dayOfDate(date) || S.day).map(function(e){ return e.n; }); }
/** 그 학생이 그날 보강인가 — [{n,s,x,src}] | null (정규 명단 학생은 null) */
function extraOf(name, date, day){
  var hit = null;
  extraEntriesOn(date, day || dayOfDate(date) || S.day).some(function(e){
    if (e.n === name){ hit = e; return true; }
    return false;
  });
  return hit;
}
function extraSlotOf(name, date){
  var e = extraOf(name, date);
  return e ? e.s : slotForDay('', dayOfDate(date) || S.day);   // 그 날짜 요일 이름표로 (v22)
}

/* ───────────────────────── 상단 표시 ───────────────────────── */
function queueBusy(){
  return SQ.busy || SQ.items.length > 0 || RQ.busy || Object.keys(RQ.pend).length > 0 ||
    OQ.busy || !!OQ.names || SLQ.busy || Object.keys(SLQ.pend).length > 0 || DND.on;
}
/* v50 — 헤더가 2줄이 되는 폭(태블릿·노트북)에서 main 이 화면 밖으로 밀리지 않게
   실제 헤더 높이를 --hdr 로 넘겨 줍니다. (main{height:calc(100vh - var(--hdr,60px))}) */
function setHdrH(){
  try {
    var h = document.querySelector('header.top');
    if (!h || !h.getBoundingClientRect) return;
    var v = Math.round(h.getBoundingClientRect().height);
    var de = document.documentElement;
    if (v > 0 && de && de.style && de.style.setProperty) de.style.setProperty('--hdr', v + 'px');
  } catch(e){}
}
function updateHeader(){
  var el = $('#syncInfo');
  if (queueBusy()){
    el.textContent = '저장 중…';
    el.classList.add('busy');
  } else {
    el.textContent = S.lastSync ? '동기화 ' + hm(new Date(S.lastSync)) : '';
    el.classList.remove('busy');
  }
  setHdrH();            // v50 — 동기화 시각 글자가 바뀌면 폭·높이가 달라질 수 있습니다
}

/* ───────────────────────── 첫 로딩 / 동기화 ───────────────────────── */
function prefTeacher(){
  try { return localStorage.getItem(TKEY) || ''; } catch(e){ return ''; }
}

/* ───────────────────────── v31 잠금 화면 ───────────────────────── */
function lockMsg(text, bad){
  var m = $('#lkmsg');
  if (!m) return;
  m.textContent = text || '';
  m.className = 'lkmsg' + (text ? (bad ? '' : ' ok') : '');
}
/* 앱 화면(헤더·본문·모달)을 통째로 떼었다 붙입니다.
 * 잠긴 동안에는 명단·기록이 화면(DOM)에 아예 남지 않게 하려는 것입니다.
 * iframe 안에서는 location.reload() 가 빈 화면이 되므로, 다시 그리지 않고 이렇게 잠급니다. */
var PRISTINE = null;
function pristineNodes(){
  if (!PRISTINE){
    PRISTINE = Array.prototype.slice.call(document.body.children).filter(function(el){
      return el.id !== 'lock' && el.tagName !== 'SCRIPT';
    });
  }
  return PRISTINE;
}
function detachApp(){
  pristineNodes().forEach(function(el){ if (el.parentNode) el.parentNode.removeChild(el); });
}
function attachApp(){
  pristineNodes().forEach(function(el){ if (!el.parentNode) document.body.appendChild(el); });
}
/** 잠그기 직전에 그려져 있던 명단·문자·일정 카드를 비웁니다(다시 열 때 옛 내용이 잠깐 보이지 않게). */
function clearAppViews(){
  ['#tbody', '#ttCards', '#ttGrid', '#examList', '#msgList', '#rosterList', '#groups', '#allStudents', '#detail', '#ddBody']
    .forEach(function(sel){ var el = $(sel); if (el) el.innerHTML = ''; });
  var te = $('#teacherSel'); if (te) te.innerHTML = '';
  var si = $('#syncInfo'); if (si) si.textContent = '';
  S.files = {}; S.fileUp = {}; S.filePub = {};   // v77 — 학생 자료함 목록도 함께 비웁니다(잠금 뒤 옛 목록이 남지 않게)
}
function lockShow(msg){
  document.body.classList.add('locked');
  detachApp();
  var lk = $('#lock'); if (lk) lk.classList.remove('hidden');
  var i = $('#pinInput');
  if (i){ i.value = ''; i.disabled = false; try { i.focus(); } catch(e){} }
  var b = $('#pinGo'); if (b){ b.disabled = false; b.textContent = '열기'; }
  lockMsg(msg || '', false);
}
function lockHide(){
  document.body.classList.remove('locked');
  attachApp();
  var lk = $('#lock'); if (lk) lk.classList.add('hidden');
}
/** 이 기기를 잠급니다 — 토큰을 지우고 앱 화면을 DOM 에서 떼어 냅니다(새로고침 없음). */
function lockNow(msg){
  tokClear();
  clearAppViews();
  lockShow(msg || '');
}
function lockTry(){
  var i = $('#pinInput'), b = $('#pinGo');
  var pin = ((i && i.value) || '').replace(/\s+/g, '');
  if (!pin){ lockMsg('비밀번호를 입력해 주세요.', true); if (i) i.focus(); return; }
  if (b){ b.disabled = true; b.textContent = '확인 중…'; }
  lockMsg('', false);
  /* v94 — PIN 인증 + 토큰 + 부팅 데이터(예비생 · 출력보관 포함)를 한 번의 왕복으로 받습니다.
     구서버(unknown_fn)면 예전처럼 apiVerifyPin → apiBootstrap 으로 안전하게 폴백합니다. */
  call('apiVerifyPinAndBoot', [pin, prefTeacher()], function(res){
    if (b){ b.disabled = false; b.textContent = '열기'; }
    if (res && res.ok && res.token){
      tokSet(res.token);
      try { authMetaSet(res.role || 'admin', res.authTeacher || ''); } catch (eAM3) {}   // v125 — 역할 저장(바뀌면 옛 화면 캐시 버림)
      lockMsg('', false);
      lockHide();
      startApp((res.bootstrap && res.bootstrap.ok) ? res.bootstrap : null);
      return;
    }
    if (res && res.ok === false && res.error === 'unknown_fn'){ lockTryOld(pin); return; }
    lockPinFail(res);
  }, function(){
    if (b){ b.disabled = false; b.textContent = '열기'; }
    lockMsg('연결에 실패했습니다. 잠시 뒤 다시 시도해 주세요.', true);
  });
}
/** v94 — 구서버 폴백: 예전 apiVerifyPin 으로 토큰만 받고 startApp() → loadBoot() 가 부팅을 받습니다 */
function lockTryOld(pin){
  var b = $('#pinGo');
  if (b){ b.disabled = true; b.textContent = '확인 중…'; }
  call('apiVerifyPin', [pin], function(res){
    if (b){ b.disabled = false; b.textContent = '열기'; }
    if (res && res.ok && res.token){
      tokSet(res.token);
      try { authMetaSet(res.role || 'admin', res.authTeacher || ''); } catch (eAM4) {}
      lockMsg('', false);
      lockHide();
      startApp();
      return;
    }
    lockPinFail(res);
  }, function(){
    if (b){ b.disabled = false; b.textContent = '열기'; }
    lockMsg('연결에 실패했습니다. 잠시 뒤 다시 시도해 주세요.', true);
  });
}
function lockPinFail(res){
  var i = $('#pinInput'), card = $('#lkcard');
  lockMsg((res && res.message) ? res.message : '비밀번호가 맞지 않습니다.', true);
  if (card){ card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
  if (i){ i.value = ''; i.focus(); }
}
function wireLock(){
  var i = $('#pinInput'), b = $('#pinGo'), l = $('#btnLock');
  if (i){
    i.addEventListener('keydown', function(e){
      if (e.key === 'Enter'){ e.preventDefault(); lockTry(); }
    });
    i.addEventListener('input', function(){ if ($('#lkmsg').textContent) lockMsg('', false); });
  }
  if (b) b.addEventListener('click', function(e){ e.preventDefault(); lockTry(); });
  if (l) l.addEventListener('click', function(){ lockNow('잠갔습니다. 비밀번호를 입력해 주세요.'); });
}
function init(){
  wireLock();
  if (!tokGet()){ lockShow(''); return; }   // 토큰이 없으면 잠금 화면만 보여 줍니다
  startApp();
}
var APPSTARTED = false;
var BOOTRETRY = 0;      // v32 — 요약(sum) 없는 경량 응답을 한 번 다시 받기 위한 표식
function startApp(preboot){
  if (APPSTARTED){ lockHide(); if (preboot && preboot.ok) bootAccept(preboot, false); else loadBoot(); return; }   // v94 — 다시 PIN 후 받은 부팅이 있으면 그대로 씁니다 · 잠갔다가 다시 연 경우
  APPSTARTED = true;
  lockHide();
  gsLoad();            // v71 — 학년순 정렬 설정
  ttAllPrefsLoad();    // v71 — 시간표 옆 전체 목록 설정
  buildDaySeg();
  buildNewDayChips();
  wire();
  paintGsChips();      // v71 — 학년순 칩 글자 맞춤
  try { mobFilterApply(); } catch (eMB0) {}   // v103 — 모바일 필터·도구 패널은 기본 닫힘(모바일 CSS만 적용 · PC 변화 0)
  try { var dd = localStorage.getItem(DDKEY); if (dd === '1') S.ddOpen = true; else if (dd === '0') S.ddOpen = false; } catch(e){}
  var today = new Date();
  S.date = ymd(today);
  S.day = dayOfDate(S.date);
  $('#dateInput').value = S.date;
  paintDaySeg();
  paintSlotF();
  memoApply();         // v98 — 🔒 교사 메모 열 기억된 상태(기본 접힘)를 표(table.grid.memo-off)에 반영
  setHdrH();
  window.addEventListener('resize', setHdrH);
  window.addEventListener('orientationchange', setHdrH);
  /* v94 — PIN 입력 1왕복으로 이미 받아 온 부팅 응답이 있으면 바로 그리고, 없으면(구서버 · 폴백) 예전처럼 loadBoot */
  if (preboot && preboot.ok){ histPreload(); bootAccept(preboot, false); }
  else loadBoot();
}
/** 받은 부팅 데이터로 화면을 한 번에 그립니다(캐시·신규 응답 모두). */
function paintBoot(res, keep){
  /* v51 — 앱을 열면 **항상 오늘**(기기 로컬 날짜)로 시작합니다.
     예전에는 저장해 둔 부팅본(res.today = 어제)이 그대로 들어와 열 때마다 「오늘」을 눌러야 했습니다.
     사용자가 날짜 칸·요일 버튼·보강 칩으로 고른 날짜는 keep 으로 그대로 지킵니다. */
  S.date = (keep && keep.date) || todayYmd();
  S.day = dayOfDate(S.date);
  var di = $('#dateInput'); if (di) di.value = S.date;
  if (!M.inited){ M.date = S.date; M.day = S.day; M.inited = true; }
  paintDaySeg();
  renderRows();
  buildLookup();
  fillDatalist();
  S.examDate = S.date;
  if ($('#examDate')) $('#examDate').value = S.date;
  renderExams();
  if (S.current) renderStudent(S.current, true);
  if (GB.open) renderGbModal();   // v71 — 동기화 뒤 보강 관리 모달도 최신으로
}

/** v32 — 지난번 화면을 먼저 그리고(0ms), 뒤에서 시트의 최신 상태로 조용히 맞춥니다. */
function loadBoot(){
  var cached = bootCacheGet();
  var painted = false;
  if (cached){
    try {
      applyBoot(cached);
      try { saveqApplyToCache(); } catch(eSQ0) {}   // v135 — 저장 실패로 임시 보관 중인 변경을 화면 초안으로 다시 얹습니다
      histRestore();              // v33 — 저장해 둔 전체 기록도 바로 메모리로(조회 0ms)
      nlazyRestore();             // v73 — 저장해 둔 개념노트 지연 묶음(진도율·학부모 링크)도 바로 메모리로
      try { prnRestore(); } catch(ePRc) {}   // v92 — 저장해 둔 🖨️ 출력보관 목록도 먼저 메모리로(첫 화면부터 배지 표시 · 서버 목록은 뒤에서)
      try { prosRestore(); } catch(ePSc) {}  // v94 — 저장해 둔 🎯 예비생·상담 목록도 먼저(오늘 상담 배지 · 탭 배지 0ms)
      paintBoot(cached);          // 기다리지 않고 바로 화면
      painted = true;
      var si = $('#syncInfo');
      if (si) si.textContent = '최신 상태 확인 중…';
    } catch(eCached){ painted = false; }
  }
  if (!painted) showEmpty('불러오는 중…');
  histPreload();                  // v38 — apiBootstrap 과 **동시에** 전체 기록도 받기 시작(응답을 기다리지 않음)
  var prnSnap = PRN.doneSeq || 0, prSnap = PR.doneSeq || 0;   // v94 — 응답 오는 사이 저장이 끝났으면 그 응답을 덮지 않게
  call('apiBootstrap', [prefTeacher()], function(res){
    if (!res || !res.ok){
      if (!painted){
        showEmpty('시트를 읽지 못했습니다. 「⟳ 동기화」를 눌러 다시 시도해 주세요.');
        toast('시트를 읽지 못했습니다.', true);
      }
      updateHeader();
      return;
    }
    bootAccept(res, painted, prnSnap, prSnap);
  }, function(err){
    if (!painted){
      showEmpty('불러오기 실패: ' + esc(err && err.message ? err.message : err));
      toast('불러오기 실패: ' + (err && err.message ? err.message : err), true);
    }
  });
}

/** v94 — 부팅 응답(apiBootstrap 또는 apiVerifyPinAndBoot.bootstrap)을 화면에 반영합니다(캐시·직접 응답 모두 이 길로). */
function bootAccept(res, painted, prnSnap, prSnap){
  var keep = painted ? { date: S.date } : null;
  applyBoot(res);
  try { saveqApplyToCache(res.teacher || S.t); } catch(eSQ1) {}   // v135 — 서버 응답 뒤에도 임시 보관 중인 변경을 화면 초안으로 다시 얹습니다
  histRestore();                // v33 — 서버 응답 전에 저장해 둔 이력부터
  if (HISTGOT) histIngest(HISTGOT);   // v38 — 부팅보다 먼저 도착해 있던 전체 기록을 다시 합칩니다
  nlazyRestore();               // v73 — 저장해 둔 개념노트 지연 묶음은 탭을 열 때 서버 호출 없이 바로 씁니다
  if (nlazyReady()) nlazyCacheSet();   // 옛 부팅 캐시(v72 이하)에서 온 묶음도 기기 캐시에 남겨 다음에 바로 쓰게
  bootCacheSet(res);
  if (res.slim && !res.sum && !BOOTRETRY){ BOOTRETRY = 1; loadBoot(); return; }   // 요약이 빠진 응답은 한 번만 다시
  paintBoot(res, keep);
  updateHeader();
  readyPing();
  bootAcceptExtras(res, prnSnap, prSnap);
  try { saveqBootKick(); } catch(eSQ2) {}   // v135 — 앱을 다시 열면 임시 큐 자동 재시도
}

/** v94 — 부팅 응답에 함께 온 🎯 예비생 · 🖨️ 출력보관 목록을 반영합니다.
 *  · 응답에 있으면 그걸로 끝(추가 apiProspectList · apiPrintedList 호출 없음 — 1왕복)
 *  · 구서버 응답처럼 없으면 예전처럼 조용히 따로 조회(prospectWarm · prnLoad). */
function bootAcceptExtras(res, prnSnap, prSnap){
  var t = res.teacher || S.t;
  var pItems = bootProspectsOf(res);
  if (pItems){
    try { if (!prospectBootApply(t, pItems, prSnap)) { try { prospectWarm(); } catch(e1){} } }
    catch(eP){ try { prospectWarm(); } catch(e2){} }
  } else {
    try { prospectWarm(); } catch (ePW) {}   // v88 — 🎯 오늘 상담 배지용 예비생 목록(첫 화면 뒤 조용히 · 구서버 폴백)
  }
  var pr = res.printed;
  if (pr && pr.ok && Array.isArray(pr.items)){
    try { if ((PRN.doneSeq || 0) === (prnSnap || 0)) prnSetItems(t, pr.items); } catch(eR){ try { prnLoad(false); } catch(e3){} }
  } else {
    try { prnLoad(false); } catch (ePRN) {}   // v91 — 🖨️ 출력보관 목록(구서버 폴백 · 읽기 전용)
  }
}
/** v94 — 부팅 응답의 예비생 목록을 꺼냅니다(배열 · {items} · {prospects} 모두 허용 · 없으면 null) */
function bootProspectsOf(res){
  var p = res && res.prospects;
  if (Array.isArray(p)) return p;
  if (p && Array.isArray(p.items)) return p.items;
  if (p && Array.isArray(p.prospects)) return p.prospects;
  return null;
}

/** PWA(GitHub Pages) 부모 창에 '화면 준비됨'을 알려 스플래시를 부드럽게 걷게 합니다. */
function readyPing(){
  try { if (window.parent && window.parent !== window) window.parent.postMessage({ mj: 'ready', v: 94 }, '*'); } catch(e){}
}

/** 시트에서 다시 불러오기 — 입력 중인 칸(초안)과 보고 있던 화면은 유지합니다. */
/** v33 — 동기화 응답에서 **그 선생님 몫만** 기존 상태에 반영합니다(다른 선생님 데이터·화면은 그대로). */
function mergeBootTeacher(res, t){
  if (!res || !res.ok) return false;
  if (res.role){ S.role = (res.role === 'teacher') ? 'teacher' : 'admin'; S.authTeacher = String(res.authTeacher || ''); }   // v125
  if (res.teachersMeta) S.teachersMeta = res.teachersMeta.slice();
  if (res.teachers && res.teachers.length) S.teachers = res.teachers.slice();
  if (S.role === 'teacher' && S.authTeacher) S.teachers = [S.authTeacher];
  if (!S.allDays[t]) S.allDays[t] = {};
  S.allDays[t] = (res.days || {})[t] || S.allDays[t] || {};
  S.slots[t] = (res.slots || {})[t] || {};
  S.orders[t] = (res.orders || {})[t] || [];
  S.schools[t] = (res.schools || {})[t] || {};
  S.startDates = S.startDates || {};
  S.startDates[t] = (res.startDates || {})[t] || S.startDates[t] || {};   // v114 — 📅 수업시작일
  if (res.sum){ S.sum = S.sum || {}; S.sum[t] = res.sum[t] || {}; S.adj[t] = {}; }
  if (res.extras){
    S.extras = (S.extras || []).filter(function(e){ return e.teacher !== t; })
      .concat(res.extras.filter(function(e){ return e.teacher === t; }));
  }
  if (res.today) S.today = res.today;
  if (res.miracleSched && res.miracleSched.length !== undefined){ S.miracleSched = res.miracleSched.slice(); try { if (typeof paintMmSched === 'function' && $('#mmWrap') && !$('#mmWrap').classList.contains('hidden')) paintMmSched(); } catch (eMM) {} }   // v149 — 🌅 미라클모닝 통합 일정표
  if (nlazyHasPack(res)) nlazyApplyBoot(res);   // v73 — 옛 모양 응답이면 반영, 새 응답이면 지연 묶음(S·로컬 캐시) 유지
  /* v58 — 📝 할일·자유 메모도 그 선생님 몫만 바꿔 끼웁니다 */
  if (res.todos || res.freeNotes){
    var todoPack = { todos: res.todos || [], notes: res.freeNotes || {} };
    S.todoByT[t] = todoPack;
    if (t === S.t){
      S.todos = todoPack.todos.slice();
      S.freeNotes = todoPack.notes;
      paintTodoBadge();
      if (CURTAB === 'todo'){ paintTodoList(); fnPaint(fnTyping()); }
    }
  }
  var recs = (res.records || []).filter(function(a){ return (a[4] || t) === t; });
  if (recs.length) mergeRecs(t, recs);
  S.dayLoad[t + '|' + (S.today || res.today || '')] = true;
  if (t === S.t){
    setTeacherInner(t);
    paintTeacherSel();
    try { paintRoleUi(); } catch (eRU2) {}
  }
  S.lastSync = Date.now();
  return true;
}

/** 시트에서 다시 불러오기 — 지금 선택된 선생님 한 명 분량만(입력 중인 칸·보던 화면은 유지). */
function sync(silent){
  if (queueBusy()){ toast('저장 중입니다. 잠시 후 다시 맞춰 주세요.'); return; }
  var btn = $('#btnSync');
  var who = S.t;
  if (!who) return;
  btn.disabled = true;
  syncLabel(true);
  var prnSnap = PRN.doneSeq || 0, prSnap = PR.doneSeq || 0;   // v94 — 응답 오는 사이 저장이 끝났으면 그 응답을 덮지 않게
  call('apiSync', [who], function(res){
    btn.disabled = false;
    syncLabel(false);
    if (!res || !res.ok){ toast('시트를 읽지 못했습니다.', true); return; }
    var keepDate = S.date, keepDay = S.day, keepCur = S.current;
    var hadLazy = nlazyReady();       // v73 — 개념노트 지연 묶음을 이미 쓰고 있었는지
    mergeBootTeacher(res, who);
    try { saveqApplyToCache(who); } catch(eSQ3) {}   // v135 — 임시 보관 중인 변경은 동기화 뒤에도 그대로
    S.files = {}; S.fileUp = {};       // v77 — ⟳ 동기화 때는 학생 자료함 목록도 새로 받아 옵니다
    if (hadLazy && !nlazyHasPack(res) && verOK(res.version)){   // v78 — 응답 버전(v73~v78) 이면 다시 받습니다
      S.noteLazy = 'idle';            // v73 — 동기화 때는 개념노트 묶음도 시트 최신으로 다시 받습니다
      nlazyEnsure();
    }
    S.date = keepDate || res.today;
    S.day = keepDay || dayOfDate(S.date);
    paintDaySeg();
    $('#dateInput').value = S.date;
    renderRows();
    buildLookup();
    fillDatalist();
    if (!$('#rosterModal').classList.contains('hidden')){ paintNewSchoolSel(); renderRoster(); }
    if (keepCur) renderStudent(keepCur, true);
    if (M.inited && !$('#view-msg').classList.contains('hidden') && !$('#msgList').contains(document.activeElement)) renderMsg();
    updateHeader();
    /* v94 — apiSync 응답(부팅 전체)에 함께 온 예비생·출력보관 목록으로 바로 맞춥니다(추가 왕복 없음) · 없으면 예전처럼 따로 조회 */
    var pItemsS = bootProspectsOf(res);
    if (pItemsS){ try { if (!prospectBootApply(res.teacher || who, pItemsS, prSnap)) { try { loadProspects(true); } catch(ePS0) {} } } catch (ePS) { try { loadProspects(true); } catch(ePS4) {} } }
    else { try { loadProspects(true); } catch (ePS5) {} }   // v88 — ⟳ 동기화 때 예비생·상담 목록도 최신으로(오늘 상담 배지)
    var prS = res.printed;
    if (prS && prS.ok && Array.isArray(prS.items)){
      try { if ((PRN.doneSeq || 0) === prnSnap) prnSetItems(res.teacher || who, prS.items); } catch (ePRN4) { try { prnLoad(true); } catch(ePRN5) {} }
    } else { try { prnLoad(true); } catch (ePRN2) {} }   // v91 — ⟳ 동기화 때 🖨️ 출력보관 목록도 최신으로(구서버 폴백)
    if (!silent) toast(who + ' 선생님 데이터만 다시 불러왔습니다. (' + hm(new Date()) + ')');
    histRefreshQuiet(who);      // v33 — 그 선생님 누적기록 전체도 새로 받아 둡니다
  }, function(err){
    btn.disabled = false;
    syncLabel(false);
    toast('불러오기 실패: ' + (err && err.message ? err.message : err), true);
  });
}
