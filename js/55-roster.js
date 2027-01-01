/* 55-roster.js
 * 👥 명단 관리 · 선생님 추가·이름 수정
 */
/* ───────────────────────── 명단 관리 (화면 먼저 + 큐 저장) ───────────────────────── */
var newDaysSel = [];   // [{d:'월', s:그 요일 1·2부 이름표|''}] — 새 학생 추가 바
var RQ = { pend: {}, busy: false, timer: null, toasting: false };

/** 요일 칩 한 번 누를 때마다 1부 → 2부 → 해제 (v22: 토요일은 10시 → 12시 → 해제) */
function cycleNewDay(d){
  var L = partLabels(d);
  var hit = null;
  newDaysSel.forEach(function(x){ if (x.d === d) hit = x; });
  if (!hit){ newDaysSel.push({ d: d, s: L[0] }); return; }
  var p = slotPart(hit.s);
  if (!p){ hit.s = L[0]; return; }
  if (p === 1){ hit.s = L[1]; return; }
  newDaysSel = newDaysSel.filter(function(x){ return x.d !== d; });
}
function newDaySelOf(d){
  var hit = null;
  newDaysSel.forEach(function(x){ if (x.d === d) hit = x; });
  return hit;
}
/** 요일 칩 내용 — 요일 + 시간 (배정 안 된 요일은 요일만) */
function dchipInner(d, s, on){
  return d + (on && s ? '<span class="sl">' + esc(s) + '</span>' : '');
}
/** 요일 칩 설명 — 그 요일 이름표로 (토요일은 10시·12시) */
function dchipTip(on, d, s){
  var L = partLabels(d);
  if (!on) return '눌러서 이 요일을 ' + L[0] + '로 추가';
  var p = slotPart(s);
  if (!p) return slotName(s) + ' — 누르면 ' + L[0] + '로 바뀝니다';
  if (p === 1) return slotName(s) + ' — 누르면 ' + L[1] + '로 바뀝니다';
  return slotName(s) + ' — 누르면 해제 (이 요일 빼기)';
}
function buildNewDayChips(){
  var wrap = $('#newDays');
  wrap.innerHTML = '';
  DAYS.forEach(function(d){
    var b = document.createElement('button');
    b.className = 'dchip'; b.type = 'button';
    b.dataset.day = d;
    b.addEventListener('click', function(){ cycleNewDay(d); paintNewDayChips(); });
    wrap.appendChild(b);
  });
  paintNewDayChips();
}
function paintNewDayChips(){
  $$('#newDays .dchip').forEach(function(b){
    var x = newDaySelOf(b.dataset.day);
    var on = !!x;
    var s = x ? (x.s || '') : '';
    b.className = dchipClass(on, s);
    b.innerHTML = dchipInner(b.dataset.day, s, on);
  });
}

function openRoster(){
  nlazyEnsure();             // v73 — 개념노트 지연 묶음을 미리 받아 둡니다(도착하면 열린 명단 관리 화면을 다시 그림)
  if (S.day && !newDaySelOf(S.day)) newDaysSel = [{ d: S.day, s: partLabel(S.day, 1) }];
  paintNewDayChips();
  $('#newName').value = '';
  if ($('#newStart')) $('#newStart').value = '';   // v114 — 📅 새 학생 수업 시작일 (선택)
  paintNewSchoolSel();
  S.rosterNewOpen = true;    // v37 — 모달을 열면 🌱 신입생은 펼치고 ⏸️ 휴원생은 접습니다
  S.rosterWonOpen = false;
  RSM.open = false;          // v114 — ⇄ 선생님 반 이동 섹션은 열 때마다 기본 접힘
  try { PINMG.open = false; PINMG.confirmName = ''; pinMsgShow('', ''); pinPaint(); } catch(ePin0) {}   // v125 — 🔒 선생님·PIN 관리도 기본 접힘
  renderRoster();
  paintSpMode();             // v55 — ❄️ 방학특강 모드 스위치 상태
  spPaintDirty();            // v56 — «변경 N명 · 닫으면 저장»
  // v85 — 열면 👥 재원생 명단 탭부터 · 🎯 예비생·상담 폼 옵션/기본값을 맞추고, 이번 선생님 목록을 조용히 읽어 배지 숫자를 채웁니다
  PR.tab = 'stu';
  paintRosterTabDom();
  paintProspectFormOptions();
  prospectFormReset();
  paintProspectBadge();
  loadProspects(true);
  $('#rosterModal').classList.remove('hidden');
}

/* ───── ❄️ 방학특강 모드 · 학생별 특강 요일 (v55) ─────
 * 모드(ON/OFF)는 설정 시트 specialMode 에, 학생별 특강은 학생DB M열(특강)·N열(특강요일)에 저장합니다.
 * 화면은 늘 먼저 바꾸고(낙관적), 서버에는 한 건씩 차례로 보냅니다.
 */
function paintSpMode(){
  var on = spMode();
  var bar = $('#spModeBar');
  var b = $('#spModeTog');
  var st = $('#spModeState');
  if (bar) bar.classList.toggle('on', on);
  if (b){ b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }
  if (st) st.textContent = on ? 'ON' : 'OFF';
}
function setSpecialMode(on){
  var mode = on ? 'ON' : 'OFF';
  if (spMode() === on) return;
  S.specialMode = mode;
  if (!on && S.slotF === '특강') S.slotF = 'all';
  if (!on && M.slotF === '특강') M.slotF = 'all';
  paintSpMode();
  renderRows();
  paintTT();
  if (!$('#view-msg').classList.contains('hidden')) renderMsg();
  call('apiSpecialModeSet', [{ mode: mode }], function(res){
    if (!res || !res.ok){
      S.specialMode = on ? 'OFF' : 'ON';
      paintSpMode(); renderRows(); paintTT();
      toast('방학특강 모드 저장 실패: ' + ((res && res.message) || '알 수 없는 오류'), true);
      return;
    }
    S.specialMode = (res.specialMode === 'OFF') ? 'OFF' : 'ON';
    paintSpMode();
    toast(S.specialMode === 'ON' ? '방학특강 모드를 켰습니다.' : '방학특강 모드를 꼈습니다. (기록은 그대로 남아 있습니다)');
  }, function(err){
    S.specialMode = on ? 'OFF' : 'ON';
    paintSpMode(); renderRows(); paintTT();
    toast('방학특강 모드 저장 실패: ' + (err && err.message ? err.message : err), true);
  });
}
/** 학생 한 명의 특강 설정 — 화면만 먼저 */
function setSpecialLocal(name, on, days){
  var m = S.special[S.t] || (S.special[S.t] = {});
  var ds = (days || []).slice().sort(function(a, b){ return DAYS.indexOf(a) - DAYS.indexOf(b); });
  if (on && ds.length) m[name] = { on: true, days: ds };
  else m[name] = { on: false, days: ds };      // 끄면 요일은 남겨 둔다 (다시 켜면 그대로)
}
/* ── v56 — 명단 관리 특강 설정: 누를 때는 화면만(0ms), 창을 닫을 때 1회 일괄 저장 ──
 *  - ❄️ 특강·특강 요일 칩을 누르면 그 학생 줄만 다시 그립니다(renderRoster 전체 다시 그리기 금지).
 *  - 바뀐 학생은 SPD.dirty 에 모아 두고, 닫는 순간(✕·배경 클릭·Esc) apiSpecialBatchSet 한 번으로 보냅니다.
 *  - 처음 값과 같아진 학생은 목록에서 빠지므로, 실제로 바뀐 게 없으면 서버를 부르지 않습니다. */
var SPD = { dirty: {}, busy: 0, seq: 0, back: null };
/** 아직 저장하지 않은 학생 수 */
function spDirtyCount(){ return Object.keys(SPD.dirty || {}).length; }
/** 두 특강 설정이 같은가 — {on, days} */
function spSame(a, b){
  if (!a || !b) return false;
  if (!!a.on !== !!b.on) return false;
  return (a.days || []).join('') === (b.days || []).join('');
}
/** 바뀐 학생 한 명 적어 두기 — prev 는 누르기 전 값.
 *  창을 연 뒤 **처음 값**을 계속 들고 있다가, 그 값으로 돌아오면 목록에서 뺍니다(저장할 것 없음). */
function spMarkDirty(name, prev, teacher){
  teacher = teacher || S.t;
  var key = teacher + '|' + name;
  var now = spOf(name, teacher) || { on: false, days: [] };
  var rec = SPD.dirty[key];
  var orig = rec ? rec.prev : { on: !!(prev && prev.on), days: ((prev && prev.days) || []).slice() };
  if (spSame(orig, now)){
    delete SPD.dirty[key];
  } else {
    SPD.dirty[key] = { t: teacher, name: name, on: !!now.on, days: (now.days || []).slice(), prev: orig };
  }
  spPaintDirty();
}
/** 모드 줄 오른쪽 작은 상태 — «변경 N명 · 닫으면 저장» / «저장 중…» / «✓ 저장됨» */
function spPaintDirty(txt){
  var el = $('#spDirty');
  if (!el) return;
  var n = spDirtyCount();
  var s = (txt == null) ? (n ? '변경 ' + n + '명 · 닫으면 저장' : '닫을 때 자동 저장') : txt;
  el.textContent = s;
  el.className = 'spdirty' + (/저장 중/.test(s) ? ' busy' : (/실패/.test(s) ? ' bad' : (/저장됨/.test(s) ? ' ok' : (n ? ' on' : ''))));
}
/** 저장 실패 — 보내기 전 값으로 화면을 되돌립니다 */
function spRevert(teacher, snap){
  S.special = S.special || {};
  var m = S.special[teacher] || (S.special[teacher] = {});
  Object.keys(snap || {}).forEach(function(key){
    var bar = key.indexOf('|');
    if (key.slice(0, bar) !== teacher) return;
    var name = key.slice(bar + 1), prev = snap[key];
    m[name] = { on: !!(prev && prev.on), days: ((prev && prev.days) || []).slice() };
  });
}
/** 닫을 때 한 번 — 선생님별로 모아 apiSpecialBatchSet 1회씩 (보통 1회) */
function specialFlush(){
  var dirty = SPD.dirty || {}, keys = Object.keys(dirty);
  if (!keys.length) return;
  var byT = {}, snap = {};
  keys.forEach(function(key){
    var r = dirty[key];
    snap[key] = r.prev;
    (byT[r.t] || (byT[r.t] = [])).push({ name: r.name, on: !!r.on, days: (r.days || []).slice() });
  });
  SPD.dirty = {};
  var seq = ++SPD.seq, teachers = Object.keys(byT), left = teachers.length;
  spPaintDirty('저장 중…');
  toast('❄️ 특강 설정을 저장하는 중...');
  teachers.forEach(function(t){
    var items = byT[t];
    SPD.busy++;
    call('apiSpecialBatchSet', [{ teacher: t, items: items }], function(res){
      SPD.busy = Math.max(0, SPD.busy - 1);
      if (!res || !res.ok){
        spRevert(t, snap);
        spPaintDirty('저장 실패');
        toast('❄️ 특강 설정 저장 실패: ' + ((res && res.message) || '알 수 없는 오류') + ' — 시트에서 다시 불러옵니다.', true);
        sync(true);
        return;
      }
      if (res.specials && seq === SPD.seq) S.special = res.specials;
      left--;
      if (left > 0) return;
      if (seq === SPD.seq) spFlushed();
    }, function(err){
      SPD.busy = Math.max(0, SPD.busy - 1);
      spRevert(t, snap);
      spPaintDirty('저장 실패');
      toast('❄️ 특강 설정 저장 실패: ' + (err && err.message ? err.message : err) + ' — 시트에서 다시 불러옵니다.', true);
      sync(true);
    });
  });
}
/** 저장이 끝난 뒤 — 메인 화면을 한 번만 다시 그립니다
 *  (renderRows 가 시간대 칩·시간표까지 함께 그리므로 따로 부르지 않습니다 — 같은 화면을 두 번 그리지 않게) */
function spFlushed(){
  spPaintDirty('✓ 저장됨');
  toast('❄️ 특강 설정을 저장했습니다.');
  renderRows();
  if (!$('#view-msg').classList.contains('hidden')) renderMsg();
  clearTimeout(SPD.back);
  SPD.back = setTimeout(function(){ SPD.back = null; if (!spDirtyCount()) spPaintDirty(); }, 1500);
}
/* ── v40 — 새 학생 추가 줄의 학교 '✏️ 직접 입력...' ──
 *   셀렉트를 입력칸(+ ✓·✕)으로 바꿔 그 자리에서 학교 이름을 적고, 추가를 누르면
 *   apiRosterSet(학생DB) 의 school 값으로 그대로 들어갑니다. */
var newSchCustom = '';   // '✏️ 직접 입력...'으로 적어 둔 학교 이름 (아직 학생DB에 저장 전)
var newSchEditing = false;   // 지금 새 학생 줄에 학교 입력칸이 떠 있는지
/** 새 학생 추가 줄의 학교 값 — 셀렉트(등록 학교) 또는 직접 입력칸 */
function newSchoolVal(){
  var sc = $('#newSch');
  if (sc) return sc.value === '__new' ? newSchCustom : (sc.value || '');
  var inp = $('#newSchIn');
  return inp ? (inp.value || '').trim() : newSchCustom;
}
/** 학교 셀렉트를 새로 만들어 그 자리에 끼웁니다 (직접 입력칸에서 돌아올 때) */
function mountNewSchSel(){
  var box = $('#newSchBox');
  if (!box || !box.parentNode) return null;
  var sc = document.createElement('select');
  sc.id = 'newSch';
  sc.title = '학교 (등록된 학교 + 직접 입력)';
  box.parentNode.replaceChild(sc, box);
  sc.addEventListener('change', onNewSchChange);
  return sc;
}
function onNewSchChange(){
  if (this.value === '__new') startNewSchoolInput();
}
/** 새 학생 추가 줄: '✏️ 직접 입력...' → 그 자리에 입력칸(+ ✓·✕) */
function startNewSchoolInput(){
  if (newSchEditing) return;
  var sel = $('#newSch');
  if (!sel) return;
  newSchEditing = true;
  var inp = document.createElement('input');
  inp.id = 'newSchIn';
  inp.className = 'schin';
  inp.type = 'text';
  inp.maxLength = 30;
  inp.placeholder = '학교 이름';
  inp.value = '';
  inp.title = '학교 이름을 쓰고 Enter 또는 ✓ (Esc 취소)';
  var btns = tinyOkNo('이 학교로 (Enter)', '취소 (Esc)',
    function(){ finish(true); }, function(){ finish(false); });
  var box = document.createElement('span');
  box.className = 'schinbox';
  box.id = 'newSchBox';
  box.appendChild(inp); box.appendChild(btns[0]); box.appendChild(btns[1]);
  sel.parentNode.replaceChild(box, sel);
  try { inp.focus(); } catch(e){}
  var done = false;
  function finish(ok){
    if (done) return;
    done = true;
    newSchEditing = false;
    var v = (inp.value || '').trim();
    newSchCustom = (ok && v) ? v : '';
    paintNewSchoolSel();                       // 셀렉트를 되살리고 적은 학교를 골라 둡니다
    if (newSchCustom) toast('학교를 ' + newSchCustom + '(으)로 정했습니다. 학생 이름을 넣고 추가를 누르세요.');
  }
  inp.addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); e.stopPropagation(); finish(true); }
    else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); finish(false); }
  });
  inp.addEventListener('blur', function(){ setTimeout(function(){ finish(false); }, 120); });
}
/** 학생을 추가한 뒤 새 학생 줄을 처음 상태로 */
function resetNewSchool(){
  newSchCustom = '';
  paintNewSchoolSel();
  if ($('#newSch')) $('#newSch').value = '';
  if ($('#newGr')) $('#newGr').value = '';
}

/** 새 학생 추가 줄의 학교·학년 셀렉트 (v24 · v40) */
function paintNewSchoolSel(){
  var sc = $('#newSch'), gr = $('#newGr');
  if (!sc) sc = mountNewSchSel();      // 직접 입력칸에서 돌아올 때 셀렉트를 되살립니다 (v40)
  if (sc){
    var list = examSchools();
    if (newSchCustom && list.indexOf(newSchCustom) < 0) list = list.concat([newSchCustom]);
    sc.innerHTML = '<option value="">학교</option>' + list.map(function(s){
      return '<option value="' + esc(s) + '">' + esc(s) + '</option>';
    }).join('') + '<option value="__new">✏️ 직접 입력...</option>';
    sc.value = newSchCustom || '';
  }
  if (gr){
    gr.innerHTML = '<option value="">학년</option>' + GRADES.map(function(g){
      return '<option value="' + esc(g) + '">' + esc(g) + '</option>';
    }).join('');
  }
}
function closeRoster(){
  var box = $('#rosterModal');
  if (box) box.classList.add('hidden');
  specialFlush();          // v56 — 바뀐 학생이 있을 때만 apiSpecialBatchSet 1회
}

function rosterOrder(){
  var seen = {}, order = [];
  DAYS.forEach(function(d){
    (S.days[d] || []).forEach(function(n){ if (!seen[n]) { seen[n] = 1; order.push(n); } });
  });
  Object.keys(S.stat).forEach(function(n){ if (!seen[n]) { seen[n] = 1; order.push(n); } });
  // v37 — 상태만 잡힌(요일·기록 없는) 신입생·휴원생도 목록에
  Object.keys((S.statuses || {})[S.t] || {}).forEach(function(n){ if (!seen[n]) { seen[n] = 1; order.push(n); } });
  // v114 — 수업시작일만 적힌 학생도
  Object.keys((S.startDates || {})[S.t] || {}).forEach(function(n){ if (!seen[n]) { seen[n] = 1; order.push(n); } });
  // 반 순서(순서 열)대로 — 요일 배정 학생이 먼저, 명단 밖 학생은 뒤에 (v20)
  var rank = orderRank();
  order.sort(function(a, b){
    var ra = rank[a] === undefined ? 1e9 : rank[a];
    var rb = rank[b] === undefined ? 1e9 : rank[b];
    return ra - rb;
  });
  return order;
}

/** v114 — 📅 수업 시작일 배지 (명단 관리 이름 옆 · 누르면 그 자리에서 바꾸기/지우기)
 *  미래 시작일은 연보라(.fut) · 이미 시작한 날짜는 차분한 회색(.past). */
function startDateBadgeHtml(name){
  var sd = startDateOf(name);
  if (!sd) return '';
  var fut = !!S.today && sd > S.today;
  return '<button type="button" class="rsd' + (fut ? ' fut' : ' past') + '" data-rsd="' + esc(name) + '" title="📅 수업 시작일 ' + esc(sd) + ' — 누르면 바꾸거나 지우기">📅 ' + esc(startDateLbl(sd)) + ' 시작</button>';
}

/** 명단 관리 한 줄 — 번호 · 이름 · 요일 칩(요일+시간) · 기록 수 · (비배정이면) 신입/휴원 칩 · 제외
 *  v55 — 방학특강 모드가 켜져 있으면 이름 아래에 ❄️ 특강 설정 한 줄을 더 그립니다.
 *  v114 — 📅 수업 시작일이 있으면 오른쪽 .rsp 칸에 배지를 붙입니다. */
function rosterRowEl(name, no){
  var days = daysOf(name);
  var st = statOf(name);
  var sdB = startDateBadgeHtml(name);
  var row = document.createElement('div');
  row.className = 'rrow' + (sdB ? ' has-sd' : '');
  row.dataset.name = name;
  row.innerHTML =
    '<span class="rno' + (no ? '' : ' off') + '">' + (no || '–') + '</span>' +
    '<span class="rn" title="' + esc(name) + '">' + esc(name) + '</span>' +
    '<span class="tags">' + schoolSelectHtml(stuSchool(name)) + gradeSelectHtml(stuGrade(name)) + '</span>' +
    '<div class="daypick">' + DAYS.map(function(d){
      var on = days.indexOf(d) >= 0;
      var s = on ? slotOf(name, d) : '';
      return '<button class="' + dchipClass(on, s) + '" data-day="' + d + '" title="' + dchipTip(on, d, s) + '">' + dchipInner(d, s, on) + '</button>';
    }).join('') + '</div>' +
    '<span class="rstat">' + (st && st.count ? st.count + '회' : '기록없음') + '</span>' +
    '<span class="rsp">' + sdB + (days.length ? '' : statusChipHtml(name)) + '</span>' +
    '<button class="rm" data-act="rm">제외</button>' +
    (spMode() ? specialSetHtml(name) : '');
  return row;
}

/** ❄️ 한 학생의 특강 설정 — 켜기/끄기 + 특강 요일 칩(월~토 복수 선택) (v55) */
function specialSetHtml(name){
  var sp = spOf(name) || { on: false, days: [] };
  var days = sp.days || [];
  var on = !!sp.on && days.length > 0;
  return '<div class="spset' + (on ? ' on' : '') + '">' +
    '<button type="button" class="sptog' + (on ? ' on' : '') + '" data-sp="1" aria-pressed="' + (on ? 'true' : 'false') + '" title="' +
      (on ? '누르면 방학특강을 끕니다 (고른 요일은 남겨 둡니다)' : '누르면 이 학생을 방학특강 수강생으로 표시합니다 (월~금으로 시작)') + '">❄️ 특강</button>' +
    '<div class="daypick spdays">' + DAYS.map(function(d){
      var onD = days.indexOf(d) >= 0;
      return '<button type="button" class="dchip spd' + (onD ? ' on' : '') + '" data-spday="' + d + '"' +
        ' title="' + d + '요일 방학특강 (13:00~16:00) — 누르면 넣고 빼기">' + d + '</button>';
    }).join('') + '</div>' +
    '<span class="spsumb">' + (on ? '특강 ' + days.join('·') + '요일' : '특강 안 함') + '</span>' +
  '</div>';
}

/** ❄️ 한 학생의 특강 설정 줄만 다시 그립니다 (v56 — 클릭 0ms, 전체 다시 그리기 없음) */
function paintSpecialRow(row, name){
  if (!row || !row.querySelector) return false;
  var set = row.querySelector('.spset');
  if (!set) return false;
  var sp = spOf(name) || { on: false, days: [] };
  var days = sp.days || [];
  var on = !!sp.on && days.length > 0;
  set.className = 'spset' + (on ? ' on' : '');
  var tog = set.querySelector('.sptog');
  if (tog){
    tog.className = 'sptog' + (on ? ' on' : '');
    if (tog.setAttribute) tog.setAttribute('aria-pressed', on ? 'true' : 'false');
    tog.title = on ? '누르면 방학특강을 끕니다 (고른 요일은 남겨 둡니다)'
      : '누르면 이 학생을 방학특강 수강생으로 표시합니다 (월~금으로 시작)';
  }
  $$('.spd', set).forEach(function(b){
    var onD = days.indexOf(b.dataset ? b.dataset.spday : '') >= 0;
    b.className = 'dchip spd' + (onD ? ' on' : '');
  });
  var smb = set.querySelector('.spsumb');
  if (smb) smb.textContent = on ? '특강 ' + days.join('·') + '요일' : '특강 안 함';
  return true;
}

/** 위: 요일이 배정된 재원생 / 아래: 반(요일) 미배정 학생 접기 (v17) */function renderRoster(){
  var wrap = $('#rosterList');
  var order = rosterOrder();
  wrap.innerHTML = '';
  paintGsChips();   // v71 — 학년순 칩 글자
  paintSpMode();                                                // v55 — 모드 스위치 상태도 함께
  try { rsmPaint(); } catch(eRsm) {}                          // v114 — ⇄ 선생님 반 이동 섹션(학생·선생님 목록)
  var cnt = $('#rosterCount');
  if (!order.length){
    if (cnt) cnt.innerHTML = '총 <b>0</b>명';
    wrap.innerHTML = '<div class="ph" style="padding:24px 0">아직 명단이 비어 있습니다.</div>';
    return;
  }
  var inR = [], out = [];
  order.forEach(function(name){ (daysOf(name).length ? inR : out).push(name); });
  // v71 — 학년순 정렬(↑/↓) — 재원생·신입생·휴원생 각 묶음 안에서만
  var rdir = gsOf('roster');
  if (rdir){
    inR = gradeSortedList(inR, rdir, function(n){ return stuGrade(n); });
    out = gradeSortedList(out, rdir, function(n){ return stuGrade(n); });
  }
  if (cnt) cnt.innerHTML = '총 <b>' + inR.length + '</b>명';
  var frag = document.createDocumentFragment();
  inR.forEach(function(name, i){ frag.appendChild(rosterRowEl(name, i + 1)); });
  // v37 — 비배정 학생을 🌱 신입생 / ⏸️ 휴원생 두 묶음으로
  var neu = [], won = [];
  out.forEach(function(name){ (statusOf(name) === '신입' ? neu : won).push(name); });
  rosterOutSection(frag, 'new', '🌱 신입생', neu, !!S.rosterNewOpen,
    '등록만 하고 요일을 아직 정하지 않은 학생입니다. 요일 칩을 누르면 위 재원생 명단으로 올라가고, 보강 학생 명단에도 나옵니다.');
  rosterOutSection(frag, 'won', '⏸️ 휴원생', won, !!S.rosterWonOpen,
    '요일이 없거나 쉬고 있는 학생입니다(과거 기록은 그대로). 요일 칩을 누르면 재원생으로 올라가고, 보강 학생 명단에서는 뺍니다.');
  wrap.appendChild(frag);
}

/** 비배정 학생 한 묶음 — 누르면 접기/펼치기 (v37) */
function rosterOutSection(frag, sec, label, names, open, note){
  if (!names.length) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'otoggle ' + sec;
  btn.id = 'rosterOutToggle-' + sec;
  btn.dataset.sec = sec;
  btn.innerHTML = '<span class="ar">' + (open ? '▾' : '▸') + '</span> ' + label + ' <b>' + names.length + '명</b> ' +
    (open ? '접기' : '펼쳐보기');
  frag.appendChild(btn);
  if (!open) return;
  var nt = document.createElement('div');
  nt.className = 'rout-note';
  nt.textContent = note;
  frag.appendChild(nt);
  names.forEach(function(name){
    var r = rosterRowEl(name, 0);   // 번호 없이 '–' — 재원생 번호와 섞이지 않게 (v20)
    r.classList.add('out-row');
    frag.appendChild(r);
  });
}

function paintRosterRow(row, name){
  var days = daysOf(name);
  $$('.dchip', row).forEach(function(b){
    var d = b.dataset.day;
    var on = days.indexOf(d) >= 0;
    var s = on ? slotOf(name, d) : '';
    b.className = dchipClass(on, s);
    b.title = dchipTip(on, d, s);
    b.innerHTML = dchipInner(d, s, on);
  });
  var st = statOf(name);
  var stat = row.querySelector('.rstat');
  if (stat) stat.textContent = st && st.count ? st.count + '회' : '기록없음';
}

/** 요일 칩·추가·제외를 화면에 먼저 반영 (시간대 포함, v21) */
function setRosterLocal(name, days, slotMap){
  DAYS.forEach(function(d){
    S.days[d] = (S.days[d] || []).filter(function(n){ return n !== name; });
  });
  days.forEach(function(d){
    if ((S.days[d] || []).indexOf(name) < 0) S.days[d].push(name);
  });
  S.allDays[S.t] = S.days;   // 선생님을 바꿨다 돌아와도 그대로
  var m = S.slots[S.t] || (S.slots[S.t] = {});
  var o = m[name] || (m[name] = {});
  DAYS.forEach(function(d){ if (days.indexOf(d) < 0) delete o[d]; });
  if (slotMap) Object.keys(slotMap).forEach(function(d){ o[d] = slotMap[d] || ''; });
  if (days.length) setStatusLocal(name, '');        // 재원생이 되면 상태는 비움 (v37)
  else setStatusLocal(name, '휴원');              // 요일을 모두 빼면 휴원생으로 (v37)
  rebuildStudents();
  sortDaysByOrder();
}

/** 🌱↔⏸️ 상태를 화면에 먼저 반영 (v37) — 빈 값이면 상태를 지움 */
function setStatusLocal(name, status){
  var m = S.statuses[S.t] || (S.statuses[S.t] = {});
  if (status) m[name] = status; else delete m[name];
  rebuildStudents();
}
var STQ = { pend: {}, busy: false };
/** 상태 저장 — 화면 먼저, 서버는 한 건씩 (v37) */
function queueStatus(name, status){
  STQ.pend[name] = status;
  pumpStatus();
}
function pumpStatus(){
  if (STQ.busy) return;
  var keys = Object.keys(STQ.pend);
  if (!keys.length) return;
  var name = keys[0], status = STQ.pend[name];
  delete STQ.pend[name];
  STQ.busy = true;
  call('apiSetStudentStatus', [{ teacher: S.t, name: name, status: status }], function(res){
    STQ.busy = false;
    if (!res || !res.ok){
      toast('상태 저장 실패: ' + ((res && res.message) || '알 수 없는 오류') + ' — 시트에서 다시 불러옵니다.', true);
      STQ.pend = {};
      sync(true);
      return;
    }
    if (res.statuses) S.statuses = res.statuses;
    if (res.orders) S.orders[S.t] = res.orders;
    if (res.schools) S.schools = res.schools;
    rebuildStudents(); sortDaysByOrder(); fillDatalist();
    if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
    paintTT();
    scheduleRowsRefresh();
    pumpStatus();
  }, function(err){
    STQ.busy = false;
    STQ.pend = {};
    toast('상태 저장 실패: ' + (err && err.message ? err.message : err) + ' — 시트에서 다시 불러옵니다.', true);
    sync(true);
  });
}

/** 명단이 바뀌면 뒤에 깔린 입력 화면 줄도 잠시 뒤 다시 그립니다(초안은 유지). */
var rowsRefreshTimer = null;
function scheduleRowsRefresh(){
  clearTimeout(rowsRefreshTimer);
  rowsRefreshTimer = setTimeout(function(){
    renderRows();
  }, 350);
}

function queueRoster(name, days, info){
  var teacher = S.t;
  var sm = {};
  days.forEach(function(d){ sm[d] = slotOf(name, d) || ''; });
  var job = { teacher: teacher, name: name, days: days.slice(), slots: sm };
  if (info){
    job.school = info.school || ''; job.grade = info.grade || '';
    if (info.status) job.status = info.status;      // v37 — 요일 없이 추가한 신입생
    if (info.purge) job.purge = true;                // v37 — 제외 버튼(줄까지 지움)
    if (info.startDate !== undefined) job.startDate = info.startDate;   // v114 — 📅 수업 시작일
  }
  RQ.pend[teacher + '|' + name] = job;
  updateHeader();
  if (!RQ.toasting){ RQ.toasting = true; toast('명단 저장 중…'); }
  clearTimeout(RQ.timer);
  RQ.timer = setTimeout(pumpRoster, 450);
}

function pumpRoster(){
  if (RQ.busy) return;
  var keys = Object.keys(RQ.pend);
  if (!keys.length){ updateHeader(); return; }
  var job = RQ.pend[keys[0]];
  delete RQ.pend[keys[0]];
  RQ.busy = true;
  updateHeader();
  call('apiRosterSet', [{ teacher: job.teacher, name: job.name, days: job.days, slots: job.slots || {},
      school: job.school, grade: job.grade, status: job.status, purge: job.purge, startDate: job.startDate }], function(res){
    RQ.busy = false;
    if (!res || !res.ok){
      toast('명단 저장 실패: ' + ((res && res.message) || '알 수 없는 오류') + ' — 시트에서 다시 불러옵니다.', true);
      RQ.pend = {}; RQ.toasting = false;
      sync(true);
      return;
    }
    if (!Object.keys(RQ.pend).length){
      RQ.toasting = false;
      toast(job.name + (job.days.length ? ' 요일 저장됨 (' + job.days.join('·') + ')'
        : (job.purge ? ' 님 명단 제외 저장됨' : ' 님은 ⏸️ 휴원생으로 내려갔습니다')));
      // 마지막 저장이 끝나면 시트가 준 최종 명단·시간대로 화면을 맞춥니다
      if (res.days && job.teacher === S.t){
        S.allDays[S.t] = res.days;
        DAYS.forEach(function(d){ S.days[d] = (res.days[d] || []).slice(); });
        if (res.slots) S.slots[S.t] = res.slots;
        if (res.schools) S.schools = res.schools;
        if (res.statuses) S.statuses = res.statuses;      // v37
        if (res.startDates) S.startDates = res.startDates;   // v114 — 📅 수업 시작일
        if (res.orders) S.orders[S.t] = res.orders;       // v37 — 줄을 새로 만든 경우
        rebuildStudents();
        sortDaysByOrder();
        fillDatalist();
        if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
        if (!$('#view-msg').classList.contains('hidden')) renderMsg();
        paintSlotF();
        paintTT();
      }
    }
    updateHeader();
    pumpRoster();
  }, function(err){
    RQ.busy = false;
    RQ.toasting = false;
    toast('명단 저장 실패: ' + (err && err.message ? err.message : err) + ' — 시트에서 다시 불러옵니다.', true);
    RQ.pend = {};
    sync(true);
  });
}

function onRosterClick(e){
  // v114 — 📅 수업 시작일 배지 → 그 자리에서 바꾸기/지우기 편집칸
  var rsd = e.target.closest('[data-rsd]');
  if (rsd){
    var rRow = rsd.closest('.rrow');
    if (rRow) rsdOpenEdit(rRow, rRow.dataset.name || rsd.dataset.rsd);
    return;
  }
  // v114 — 편집칸 버튼(저장 · 지우기 · 취소)
  var rsdAct = e.target.closest('[data-rsdact]');
  if (rsdAct){
    var edBox = rsdAct.closest('.rsdedit');
    var edRow = rsdAct.closest('.rrow');
    if (edBox && edRow) rsdActClick(edBox, edRow, rsdAct.dataset.rsdact);
    return;
  }
  // ❄️ 방학특강 모드 스위치 (v55)
  if (e.target.closest('#spModeTog')){
    setSpecialMode(!spMode());
    return;
  }
  // ❄️ 학생별 특강 켜기/끄기 (v55)
  var spt = e.target.closest('[data-sp]');
  var rrow0 = e.target.closest('.rrow');
  if (spt && rrow0){
    var nmSp = rrow0.dataset.name;
    var cur0 = spOf(nmSp) || { on: false, days: [] };
    var prevSp0 = { on: !!cur0.on, days: (cur0.days || []).slice() };   // v56 — 되돌림·저장 판단용
    var onNow = !!cur0.on && (cur0.days || []).length > 0;
    var ds0 = onNow ? (cur0.days || []).slice() : ['월', '화', '수', '목', '금'];
    setSpecialLocal(nmSp, !onNow, ds0);
    spMarkDirty(nmSp, prevSp0);
    paintSpecialRow(rrow0, nmSp);      // v56 — 그 줄만 즉시 (전체 다시 그리기·서버 호출·뒤 화면 갱신 없음)
    return;
  }
  // ❄️ 특강 요일 칩 (월~토 복수 선택)
  var spd = e.target.closest('[data-spday]');
  var rrow1 = e.target.closest('.rrow');
  if (spd && rrow1){
    var nmSd = rrow1.dataset.name;
    var cur1 = spOf(nmSd) || { on: false, days: [] };
    var prevSp1 = { on: !!cur1.on, days: (cur1.days || []).slice() };   // v56 — 되돌림·저장 판단용
    var ds1 = (cur1.days || []).slice();
    var d1 = spd.dataset.spday;
    var at1 = ds1.indexOf(d1);
    if (at1 >= 0) ds1.splice(at1, 1); else ds1.push(d1);
    setSpecialLocal(nmSd, ds1.length > 0, ds1);
    spMarkDirty(nmSd, prevSp1);
    if (!paintSpecialRow(rrow1, nmSd)) renderRoster();   // 줄을 못 찾았을 때만 전체 (v56)
    return;
  }
  // 🌱 신입생 / ⏸️ 휴원생 묶음 접기·펼치기 — 모달이 열려 있는 동안 펼침 상태를 기억합니다 (v37)
  var tog = e.target.closest('.otoggle');
  if (tog && tog.dataset && tog.dataset.sec){
    if (tog.dataset.sec === 'new') S.rosterNewOpen = !S.rosterNewOpen;
    else S.rosterWonOpen = !S.rosterWonOpen;
    renderRoster();
    return;
  }
  // 🌱↔⏸️ 상태 전환 칩
  var stb = e.target.closest('.chipst');
  var stRow = e.target.closest('.rrow');
  if (stb && stRow){
    var nmS = stRow.dataset.name;
    var next = statusOf(nmS) === '신입' ? '휴원' : '신입';
    setStatusLocal(nmS, next);
    renderRoster();
    queueStatus(nmS, next);
    scheduleRowsRefresh();
    toast(nmS + ' 님을 ' + (next === '신입' ? '🌱 신입생' : '⏸️ 휴원생') + '으로 바꿨습니다.');
    return;
  }
  var chip = e.target.closest('.dchip');
  var row = e.target.closest('.rrow');
  if (chip && row){
    var name = row.dataset.name;
    var day = chip.dataset.day;
    var L = partLabels(day);
    var days = daysOf(name).slice();
    var on = days.indexOf(day) >= 0;
    var cur = on ? slotOf(name, day) : null;     // null = 이 요일 미배정
    var p = on ? slotPart(cur) : 0;              // 1 = 1부, 2 = 2부, 0 = 미지정
    var sm = {};
    var msg = '';
    if (!on){                                    // 미배정 → 1부
      days.push(day);
      sm[day] = L[0];
      msg = name + ' ' + day + '요일을 ' + L[0] + ' 수업으로 넣었습니다.';
    } else if (!p){                              // 시간 미지정('O') → 1부
      sm[day] = L[0];
      msg = name + ' ' + day + '요일을 ' + L[0] + ' 수업으로 정했습니다.';
    } else if (p === 1){                         // 1부 → 2부
      sm[day] = L[1];
      msg = name + ' ' + day + '요일을 ' + L[1] + ' 수업으로 바꿨습니다.';
    } else {                                     // 2부 → 해제
      days = days.filter(function(x){ return x !== day; });
      msg = name + ' ' + day + '요일을 명단에서 뺐습니다. (누적기록은 그대로)';
    }
    days.sort(function(a, b){ return DAYS.indexOf(a) - DAYS.indexOf(b); });
    setRosterLocal(name, days, sm);
    queueRoster(name, days);
    toast(msg);
    // 배정/미배정이 바뀌면 목록을 다시 그립니다(펼침 상태는 그대로)
    if (!on || !days.length) renderRoster();
    else paintRosterRow(row, name);
    scheduleRowsRefresh();
    return;
  }
  var rmBtn = e.target.closest('[data-act="rm"]');
  if (rmBtn && row){
    var nm = row.dataset.name;
    if (!rmBtn.classList.contains('confirm')){
      rmBtn.classList.add('confirm');
      rmBtn.textContent = '정말 제외';
      rmBtn._t = setTimeout(function(){
        if (rmBtn.isConnected){ rmBtn.classList.remove('confirm'); rmBtn.textContent = '제외'; }
      }, 3000);
      return;
    }
    clearTimeout(rmBtn._t);
    setRosterLocal(nm, []);
    renderRoster();
    queueRoster(nm, [], { purge: true });     // v37 — 제외 버튼은 학생DB 줄까지 지웁니다
    scheduleRowsRefresh();
    toast(nm + ' 님을 명단에서 뺐습니다. (누적기록은 그대로)');
  }
}

function addNewStudent(){
  var nm = ($('#newName').value || '').trim();
  if (!nm){ toast('학생 이름을 입력해 주세요.'); return; }
  var existing = daysOf(nm);
  if (existing.length || hasRosterRow(nm)){
    toast('이미 명단에 있는 학생입니다. 아래에서 바꿔 주세요.');
    var row0 = $$('.rrow').filter(function(r){ return r.dataset.name === nm; })[0];
    if (row0) row0.scrollIntoView({block:'center'});
    return;
  }
  var sm = {};
  newDaysSel.forEach(function(x){ sm[x.d] = x.s || ''; });
  var days = newDaysSel.map(function(x){ return x.d; })
    .sort(function(a, b){ return DAYS.indexOf(a) - DAYS.indexOf(b); });
  var nSch = newSchoolVal();      // v40 — 등록 학교 또는 '✏️ 직접 입력...'으로 적은 학교
  var nGr = $('#newGr') ? ($('#newGr').value || '') : '';
  var nSd = ($('#newStart') && $('#newStart').value) ? String($('#newStart').value).trim() : '';   // v114 — 📅 수업 시작일 (선택)
  // v37 — 요일을 고르지 않고 추가하면 🌱 신입생으로 (나중에 요일을 넣으면 재원생으로 올라갑니다)
  if (!days.length){
    setStatusLocal(nm, '신입');
    if (nSch || nGr) setSchoolLocal(nm, nSch, nGr);
    if (nSd) setStartDateLocal(nm, nSd);
    S.orders[S.t] = (S.orders[S.t] || []).filter(function(x){ return x !== nm; }).concat([nm]);
    renderRoster();
    queueRoster(nm, [], { school: nSch, grade: nGr, status: '신입', startDate: nSd });
    scheduleRowsRefresh();
    $('#newName').value = '';
    if ($('#newStart')) $('#newStart').value = '';
    resetNewSchool();
    fillDatalist();
    toast(nm + ' 님을 🌱 신입생으로 추가했습니다.' + (nSd ? ' 📅 ' + startDateLbl(nSd) + '부터 수업 목록에 나옵니다.' : ' 요일은 나중에 정할 수 있습니다.'));
    return;
  }
  setRosterLocal(nm, days, sm);
  if (nSch || nGr) setSchoolLocal(nm, nSch, nGr);   // v24 — 학교·학년도 함께
  if (nSd) setStartDateLocal(nm, nSd);              // v114 — 📅 수업 시작일
  S.orders[S.t] = (S.orders[S.t] || []).filter(function(x){ return x !== nm; }).concat([nm]);   // 새 학생은 맨 뒤 번호 (v20)
  renderRoster();
  queueRoster(nm, days, { school: nSch, grade: nGr, startDate: nSd });
  scheduleRowsRefresh();
  $('#newName').value = '';
  if ($('#newStart')) $('#newStart').value = '';
  resetNewSchool();
  fillDatalist();
  var row2 = $$('.rrow').filter(function(r){ return r.dataset.name === nm; })[0];
  if (row2) row2.scrollIntoView({block:'center'});
  var label = days.map(function(d){ return d + (sm[d] ? sm[d] : ''); }).join('·');
  toast(nm + ' 님을 명단에 추가했습니다. (' + label + ')' + (nSd ? ' 📅 ' + startDateLbl(nSd) + '부터 수업 목록에 나옵니다.' : ''));
}

/* ───────────────────────── 선생님 추가 ───────────────────────── */
function openTeacherModal(){
  $('#newTeacher').value = '';
  $('#teacherModal').classList.remove('hidden');
  setTimeout(function(){ var el = $('#newTeacher'); if (el) el.focus(); }, 30);
}
function addTeacher(){
  var nm = ($('#newTeacher').value || '').trim();
  if (!nm){ toast('선생님 이름을 입력해 주세요.'); return; }
  if (S.teachers.indexOf(nm) >= 0){ toast('이미 등록된 선생님입니다.'); return; }
  var btn = $('#btnAddTeacher');
  btn.disabled = true; btn.textContent = '추가 중…';
  call('apiTeacherAdd', [{ name: nm }], function(res){
    btn.disabled = false; btn.textContent = '추가';
    if (!res || !res.ok){ toast((res && res.message) || '선생님을 추가하지 못했습니다.', true); return; }
    S.teachers = (res.teachers || S.teachers).slice();
    if (!S.allDays[nm]){ S.allDays[nm] = {}; DAYS.forEach(function(d){ S.allDays[nm][d] = []; }); }
    if (!S.orders[nm]) S.orders[nm] = [];
    if (!S.byT[nm]) S.byT[nm] = [];
    $('#teacherModal').classList.add('hidden');
    setTeacherInner(nm);
    try { localStorage.setItem(TKEY, nm); } catch(e){}
    paintTeacherSel();
    S.current = null;
    resetDetail();
    renderRows();
    buildLookup();
    fillDatalist();
    renderRoster();
    toast(nm + ' 선생님을 추가했습니다. 빈 명단에서 시작합니다.');
  }, function(err){
    btn.disabled = false; btn.textContent = '추가';
    toast('추가 실패: ' + (err && err.message ? err.message : err), true);
  });
}

/* ─────────────────── ✏️ 선생님 이름 수정 (v18) ─────────────────── */
/** 지금 선택된 선생님의 이름을 바꿉니다. 학생 명단·누적기록도 새 이름으로 함께 옮겨집니다. */
function openRenameModal(){
  var el = $('#renameTeacher');
  if (!S.t){ toast('선생님을 먼저 골라 주세요.'); return; }
  el.value = S.t;
  var uniq = {};
  DAYS.forEach(function(d){ (S.days[d] || []).forEach(function(x){ uniq[x] = 1; }); });
  var stu = Object.keys(uniq).length;
  var rec = 0;
  if (S.sum && S.sum[S.t]){
    Object.keys(S.sum[S.t]).forEach(function(n){ rec += (S.sum[S.t][n].c || 0); });
  } else {
    rec = (S.byT[S.t] || []).length;
  }
  $('#renameHint').innerHTML = '지금 <b>' + esc(S.t) + '</b> 선생님입니다. 이름을 바꾸면 이 선생님 반 학생 <b>' + stu +
    '명</b>의 명단과 지난 수업 기록 <b>' + rec + '건</b>이 새 이름으로 함께 옮겨집니다. (기록은 지워지지 않습니다)';
  $('#renameModal').classList.remove('hidden');
  setTimeout(function(){ el.focus(); try { el.select(); } catch(e){} }, 30);
}

function renameTeacher(){
  var nm = ($('#renameTeacher').value || '').trim();
  var old = S.t;
  if (!nm){ toast('새 이름을 입력해 주세요.', true); return; }
  if (nm === old){ $('#renameModal').classList.add('hidden'); toast('이름이 같아 바뀐 내용이 없습니다.'); return; }
  if (S.teachers.indexOf(nm) >= 0){ toast('이미 있는 선생님 이름입니다. 다른 이름을 써 주세요.', true); return; }
  var btn = $('#btnRenameTeacher');
  btn.disabled = true; btn.textContent = '저장 중…';
  call('apiRenameTeacher', [{ oldName: old, newName: nm }], function(res){
    btn.disabled = false; btn.textContent = '저장';
    if (!res || !res.ok){ toast((res && res.message) || '이름을 바꾸지 못했습니다.', true); return; }
    var wasCur = (S.t === old);
    applyRenameLocal(old, nm, res);
    $('#renameModal').classList.add('hidden');
    if (wasCur) toast('선생님 이름을 ' + old + ' → ' + nm + ' 으로 바꿨습니다. 명단·기록도 그대로 이어집니다.');
  }, function(err){
    btn.disabled = false; btn.textContent = '저장';
    toast('이름을 바꾸지 못했습니다: ' + (err && err.message ? err.message : err), true);
  });
}

/** 서버에서 이름이 바뀐 뒤 메모리 캐시(선생님 목록·요일 명단·기록·임시 저장 키)를 한 번에 옮깁니다. */
function applyRenameLocal(old, nm, res){
  var wasCur = (S.t === old);
  S.teachers = (res && res.teachers && res.teachers.length ? res.teachers :
    S.teachers.map(function(t){ return t === old ? nm : t; })).slice();
  if (S.teachers.indexOf(nm) < 0) S.teachers.push(nm);
  if (S.teachers.indexOf(old) >= 0) S.teachers = S.teachers.filter(function(t){ return t !== old; });

  // 요일 명단
  if (S.allDays[old]){ S.allDays[nm] = S.allDays[old]; delete S.allDays[old]; }
  else if (!S.allDays[nm]){ S.allDays[nm] = {}; DAYS.forEach(function(d){ S.allDays[nm][d] = []; }); }
  if (S.orders[old]){ S.orders[nm] = S.orders[old]; delete S.orders[old]; }
  if (S.slots[old]){ S.slots[nm] = S.slots[old]; delete S.slots[old]; }
  if (S.statuses && S.statuses[old]){ S.statuses[nm] = S.statuses[old]; delete S.statuses[old]; }   // v37
  if (S.startDates && S.startDates[old]){ S.startDates[nm] = S.startDates[old]; delete S.startDates[old]; }   // v114 — 📅 수업 시작일

  // v32 요약·보정
  if (S.sum && S.sum[old]){ S.sum[nm] = S.sum[old]; delete S.sum[old]; }
  if (S.adj && S.adj[old]){ S.adj[nm] = S.adj[old]; delete S.adj[old]; }

  // 누적기록
  var list = S.byT[old] || [];
  list.forEach(function(r){ r.teacher = nm; });
  S.byT[nm] = list;
  if (old !== nm) delete S.byT[old];

  // '선생님|날짜|이름' 꼴 임시 저장·입력 상태 키도 함께 옮깁니다
  [S.drafts, S.tx, S.msgs, S.msgV, S.msgCat, S.copied, RQ.pend].forEach(function(obj){
    if (!obj) return;
    Object.keys(obj).forEach(function(k){
      if (k.indexOf(old + '|') === 0){
        obj[nm + '|' + k.slice(old.length + 1)] = obj[k];
        delete obj[k];
      }
    });
  });
  (SQ.items || []).forEach(function(job){ if (job.teacher === old) job.teacher = nm; });

  setTeacherInner(S.t === old ? nm : S.t);
  try { localStorage.setItem(TKEY, S.t); } catch(e){}
  paintTeacherSel();
  renderRows();
  buildLookup();
  fillDatalist();
  if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
  if (!$('#view-msg').classList.contains('hidden')){ ensureMsgInit(); renderMsg(); }
  if (S.current){ renderStudent(S.current, true); }
  if (!wasCur) updateHeader();
}

/* ─────────────────── 🎯 예비생·상담 탭 (v85) ───────────────────
 * 👥 명단 관리 모달(#rosterModal) 안의 두 번째 탭.
 *  · 재원생 명단 탭(기존 그대로): ❄️ 방학특강 모드 · 요일/시간 칩 · 신입/휴원 · 특강 설정.
 *  · 예비생·상담 탭: 등록/수정 폼 · 상태 필터 칩 · 카드 목록(상담일 최신순) · 상태 빠른 변경 · ✏️ 수정 · 🗑 삭제 · ✅ 재원생 등록.
 *  · 목록은 서버 `예비생` 시트(apiProspectList)에서 이 탭을 열 때 지연 조회합니다(부팅 응답에는 넣지 않음).
 *  · ✅ 재원생 등록 → apiProspectConvert → 고른 선생님 반 학생DB 에 🌱 신입생으로 들어가고, 성공하면 예비생·상담 목록에서 그 줄이 지워집니다(v156) · 탭이 재원생 명단으로 바뀝니다.
 */
var PROSPECT_STATUSES = ['상담예정', '상담완료', '등록', '보류'];
var PROSPECT_GRADES = ['초등', '중1', '중2', '중3', '고1', '고2', '고3', '기타'];
var PR = { tab: 'stu', filter: '전체', editId: '', loaded: {}, busy: {}, err: {} };
var PR_HINT_STU = '요일을 누를 때마다 5시 → 7시 → 해제 순으로 바뀝니다 (토요일은 10시 → 12시 → 해제)';
var PR_HINT_PROS = '상담일 최신순 · 상태 칩으로 골라 봅니다. ✅ 재원생 등록을 누르면 고른 선생님 반 명단으로 들어가고, 성공하면 예비생·상담 목록에서 지워집니다.';

function prospectStatusCls(st){
  if (st === '상담완료') return 'done';
  if (st === '등록') return 'reg';
  if (st === '보류') return 'hold';
  return 'wait';
}
function prospectStatusOk(st){
  var v = String(st == null ? '' : st).trim();
  return PROSPECT_STATUSES.indexOf(v) >= 0 ? v : '';
}
/* ═════════════════ v94 · 🎯 예비생·상담 목록 기기 캐시 (Stale-While-Revalidate · 화면 전용) ═════════════════
 * 부팅 응답(apiBootstrap · apiVerifyPinAndBoot)에 함께 온 예비생 목록을 쓰고,
 * 워밍 새로고침 때는 기기에 저장해 둔 목록(mj_pros_v1)으로 오늘 상담 배지 · 탭 배지를 0ms 에 먼저 칠합니다.
 *  · 저장본은 S.prospects 가 바뀔 때마다(prApplyState · loadProspects · 부팅 응답) 갱신 · 🔒 잠금(tokClear) 때 지웁니다(보안).
 *  · 캐시로 칠해도 PR.loaded[t] 는 세우지 않습니다 — 서버 확인(부팅 응답의 prospects 또는 apiProspectList)이 오면 그 목록으로 교체. */
var PROSKEY = 'mj_pros_v1';
function prosCacheGet(){
  try {
    var raw = localStorage.getItem(PROSKEY);
    if (!raw) return null;
    var o = JSON.parse(raw);
    if (!o || o.v !== 94 || !o.items) return null;
    if (o.t && (Date.now() - o.t) > 7 * 24 * 3600 * 1000) return null;   // 7일 지난 저장본은 버림
    return o.items;
  } catch(e){ return null; }
}
function prosCacheSet(){
  try {
    var str = JSON.stringify({ v: 94, t: Date.now(), items: S.prospects || {} });
    if (str.length > 300000) return;
    localStorage.setItem(PROSKEY, str);
  } catch(e){}
}
function prosCacheClear(){ try { localStorage.removeItem(PROSKEY); } catch(e){} }
/** 기기에 저장해 둔 예비생 목록을 메모리로 먼저 올려 칠합니다(0ms) — 이미 서버에서 받은 선생님은 건드리지 않습니다 */
function prosRestore(){
  var items = prosCacheGet();
  if (!items) return false;
  var any = false;
  S.prospects = S.prospects || {};
  Object.keys(items).forEach(function(t){
    if (PR.loaded[t]) return;
    S.prospects[t] = (items[t] || []).map(function(x){ return prClone(x); });
    any = true;
  });
  if (any){
    try { paintProspectBadge(); } catch(e1){}
    try { paintTodayConsult(); } catch(e2){}
    if (PR.tab === 'pros') { try { renderProspectPane(); } catch(e3){} }
  }
  return any;
}
/** v94 — 부팅 응답에 함께 온 🎯 예비생 목록으로 그 선생님 몫을 맞춥니다(apiProspectList 응답과 같은 처리 · 추가 호출 없음).
 *  · 응답 오는 사이 저장·삭제가 끝났으면(doneSeq 가 달라졌으면) 그 응답을 덮지 않고 대기 작업만 다시 얹습니다. */
function prospectBootApply(t, items, snap){
  if (!t || !Array.isArray(items)) return false;
  PR.loaded[t] = true;
  PR.err[t] = '';
  if ((PR.doneSeq || 0) === (snap || 0)){
    prSetBase(t, items, null);
    if (prPendingOps(t).length) prApplyState(t);
    else {
      (S.prospects || (S.prospects = {}))[t] = items;
      try { prosCacheSet(); } catch(ePC) {}
      if (S.t === t){ paintProspectBadge(); if (PR.tab === 'pros') renderProspectPane(); try { paintTodayConsult(); } catch (eTC1) {} }
    }
  } else {
    if (prPendingOps(t).length) prApplyState(t);
    else if (S.t === t){ paintProspectBadge(); if (PR.tab === 'pros') renderProspectPane(); }
    if (S.t === t){ try { paintTodayConsult(); } catch (eTC2) {} }
  }
  return true;
}
function prospectListOf(t){
  var m = S.prospects || (S.prospects = {});
  return m[t || S.t] || [];
}
/** 목록 정렬 — 상담일 최신순(빈 날짜는 뒤), 같은 날이면 나중에 넣은 것(createdAt). 서버 prospectSortRows_ 와 같은 순서 */
function prospectSortList(list){
  return (list || []).slice().sort(function(a, b){
    var ad = a.consultDate || '', bd = b.consultDate || '';
    if (ad !== bd){ if (!ad) return 1; if (!bd) return -1; return ad < bd ? 1 : -1; }
    var ac = a.createdAt || '', bc = b.createdAt || '';
    if (ac !== bc) return ac < bc ? 1 : -1;
    var ai = String(a.id || ''), bi = String(b.id || '');
    return ai === bi ? 0 : (ai < bi ? 1 : -1);
  });
}
function prospectDateText(d){
  var m = String(d || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return String(d || '');
  var w = DOW[new Date(+m[1], +m[2] - 1, +m[3]).getDay()];
  return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) + ' (' + w + ')';
}
function prospectCounts(list){
  var c = { '전체': (list || []).length };
  PROSPECT_STATUSES.forEach(function(st){ c[st] = 0; });
  (list || []).forEach(function(it){
    var st = prospectStatusOk(it.status) || '상담예정';
    c[st] = (c[st] || 0) + 1;
  });
  return c;
}
/** 받침 여부에 따라 '으로' / '로' (상태 이름 뒤 조사) */
function prRoWord(w){
  var str = String(w || ''), c = str.charCodeAt(str.length - 1);
  return (c >= 0xAC00 && c <= 0xD7A3 && ((c - 0xAC00) % 28) > 0) ? '으로' : '로';
}
function prospectToday(){ return (typeof todayYmd === 'function' && todayYmd()) || S.today || ''; }
function prFormVal(id){ var el = $(id); return el ? String(el.value == null ? '' : el.value) : ''; }
function prFormSet(id, v){ var el = $(id); if (el) el.value = (v == null ? '' : String(v)); }

/* ── v86 — 🎯 예비생·상담 폼 학교: 등록 학교 셀렉트 + ✏️ 직접 입력... (재원생 명단 #newSch 와 같은 학교 목록 examSchools) ── */
var PR_SCH = { last: '' };            // 마지막으로 고른 학교 — '✏️ 직접 입력...'을 열 때 입력칸에 미리 채웁니다
/** 학교 셀렉트 옵션 — 학교(빈칸) · 등록 학교(examSchools) … · (지금 값이 목록에 없으면 함께) · ✏️ 직접 입력... */
function prospectSchoolOptionsHtml(cur){
  var list = (typeof examSchools === 'function') ? examSchools().slice() : [];
  var v = String(cur == null ? '' : cur).trim();
  if (v && v !== '__new' && list.indexOf(v) < 0) list = list.concat([v]);
  var h = '<option value="">학교</option>';
  list.forEach(function(s){ h += '<option value="' + esc(s) + '">' + esc(s) + '</option>'; });
  h += '<option value="__new">✏️ 직접 입력...</option>';
  return h;
}
/** 학교 셀렉트를 지금 값으로 다시 그리고, 직접 입력칸을 숨깁니다 */
function paintProspectSchoolSelect(cur){
  var v = String(cur == null ? '' : cur).trim();
  var sel = $('#prSchool');
  if (sel){
    sel.innerHTML = prospectSchoolOptionsHtml(v === '__new' ? '' : v);
    sel.value = (v === '__new') ? '__new' : v;
  }
  var inp = $('#prSchoolIn');
  if (inp){ inp.value = ''; inp.classList.add('hidden'); }
  PR_SCH.last = (v === '__new') ? '' : v;
}
/** 지금 폼의 학교 값 — 고른 등록 학교, 또는 '✏️ 직접 입력...'이면 입력칸 글자 */
function prospectSchoolVal(){
  var sel = $('#prSchool');
  if (sel && sel.value === '__new'){
    var inp = $('#prSchoolIn');
    return inp ? String(inp.value == null ? '' : inp.value).trim() : '';
  }
  return sel ? String(sel.value == null ? '' : sel.value).trim() : '';
}
/** 학교 셀렉트 change — '✏️ 직접 입력...'이면 입력칸을 띄우고(이전 학교 이름을 미리 채움), 다른 학교면 숨깁니다 */
function onProspectSchoolChange(){
  var sel = $('#prSchool');
  if (!sel) return;
  var custom = (sel.value === '__new');
  var inp = $('#prSchoolIn');
  if (inp){
    inp.classList.toggle('hidden', !custom);
    if (custom){
      inp.value = PR_SCH.last || '';
      try { inp.focus(); } catch(e){}
    } else {
      inp.value = '';
      PR_SCH.last = sel.value || '';
    }
  }
}
/** v86 — 응답의 todos 에서 이 예비생과 연결된 할일(id 'pr_' + id) 찾기 */
function prospectTodoIn(res, id){
  var list = (res && res.todos) || [];
  var tid = 'pr_' + id;
  for (var i = 0; i < list.length; i++) if (list[i].id === tid) return list[i];
  return null;
}


/* ── v87 — 낙관적 UI(Optimistic UI): 예비생 저장·상태 변경·삭제를 누르는 즉시 화면에 반영 ──
 *  · 화면 상태(S.prospects[t] · S.todoByT[t].todos · S.todos)는 "마지막 서버 확정본(PR.base) + 아직 서버가 답하지 않은
 *    작업들(PR.q)" 을 다시 계산해서 만듭니다.
 *  · 새 예비생은 임시 id('tmp_...')로 먼저 넣고, 서버가 진짜 id를 돌려주면 기다리던 작업·화면의 id를 바꿔 끼웁니다.
 *  · 서버 호출은 PR.q 에 차례대로 하나씩 보내, 빠르게 여러 건을 저장해도 순서가 어긋나지 않습니다.
 *  · 실패한 작업만 확정본에서 빼고 다시 계산하므로(롤백), 그 사이 성공한 다른 작업은 그대로 남습니다. */
PR.q = [];          // [{ seq, t, kind:'save'|'quick'|'delete', id, item, isNew }] — 서버 답을 기다리는 작업(보내는 중 포함)
PR.qBusy = false;   // 지금 서버 왕복 중인 작업이 있는지
PR.seq = 0;         // 작업 번호
PR.base = {};       // 선생님 → { prospects:[…], todos:[…] } 마지막 서버 확정본

function prClone(x){ return (x == null) ? x : JSON.parse(JSON.stringify(x)); }
function prCloneList(a){ return (a || []).map(prClone); }
function prNowText(){
  try { if (typeof todayYmd === 'function' && typeof hm === 'function') return todayYmd() + ' ' + hm(new Date()); } catch(e){}
  return '';
}
/** 확정본(PR.base[t])을 준비합니다 — 처음 쓸 때는 지금 화면의 목록(서버에서 받아 둔 그대로)을 확정본으로 삼습니다 */
function prEnsureBase(t){
  var b = PR.base[t];
  if (!b) b = PR.base[t] = { prospects: null, todos: null };
  if (!Array.isArray(b.prospects)) b.prospects = prCloneList(prospectListOf(t));
  if (!Array.isArray(b.todos)){
    var pack = S.todoByT ? S.todoByT[t] : null;
    var cur = pack ? (pack.todos || []) : ((t === S.t) ? (S.todos || []) : []);
    b.todos = prCloneList(cur);
  }
  return b;
}
/** 서버가 돌려준 목록으로 확정본을 맞춥니다 */
function prSetBase(t, prospects, todos){
  var b = prEnsureBase(t);
  if (Array.isArray(prospects)) b.prospects = prCloneList(prospects);
  if (Array.isArray(todos)) b.todos = prCloneList(todos);
  return b;
}
function prPendingOps(t){ return (PR.q || []).filter(function(op){ return op.t === t; }); }
/** 서버 prospectTodoTitle_ 와 같은 규칙 — '[예비생 상담] 이름 (학교 학년)' */
function prTodoTitleOf(it){
  var name = String((it && it.name) || '').trim();
  if (!name) return '';
  var meta = [];
  if (String((it && it.school) || '').trim()) meta.push(String(it.school).trim());
  if (String((it && it.grade) || '').trim()) meta.push(String(it.grade).trim());
  var s = '[예비생 상담] ' + name + (meta.length ? ' (' + meta.join(' ') + ')' : '');
  if (s.length > 200) s = s.slice(0, 200).replace(/\s+$/, '');
  return s;
}
/** 서버 prospectTodoMemo_ 와 같은 규칙 — 희망 · 연락처 · 메모 */
function prTodoMemoOf(it){
  var parts = [];
  var wish = String((it && it.wish) || '').trim();
  var phone = String((it && it.phone) || '').trim();
  var memo = String((it && it.memo) || '').replace(/\r\n?/g, '\n').trim();
  if (wish) parts.push('🕒 희망: ' + wish);
  if (phone) parts.push('📞 연락처: ' + phone);
  if (memo) parts.push('📝 메모: ' + memo);
  var s = parts.join('\n');
  if (s.length > 1000) s = s.slice(0, 1000).replace(/\s+$/, '');
  return s;
}
/** 확정 목록 위에 아직 서버가 답하지 않은 작업들을 차례대로 얹은 예비생 목록 */
function prReplayProspects(base, ops, t){
  var list = prCloneList(base);
  (ops || []).forEach(function(op){
    if (!op || op.t !== t) return;
    if (op.kind === 'delete'){
      list = list.filter(function(x){ return x.id !== op.id; });
      return;
    }
    var it = op.item;
    if (!it) return;
    var id = op.id || it.id;
    var hit = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id){ hit = list[i]; break; }
    if (hit){
      for (var k in it) if (k !== 'id' && Object.prototype.hasOwnProperty.call(it, k)) hit[k] = it[k];
      hit.id = id;
    } else if (op.isNew){
      var copy = prClone(it);
      copy.id = id;
      list.push(copy);
    }
  });
  return list;
}
/** 확정 할일 목록 위에 대기 중인 예비생 작업들의 할일 효과를 얹은 목록 (서버 syncProspectTodo_ 와 같은 규칙) */
function prReplayTodos(base, ops, t){
  var list = prCloneList(base);
  (ops || []).forEach(function(op){
    if (!op || op.t !== t) return;
    var tid = 'pr_' + op.id;
    if (op.kind === 'delete'){
      list = list.filter(function(x){ return x.id !== tid; });
      return;
    }
    var it = op.item || {};
    var st = prospectStatusOk(it.status) || '상담예정';
    var hit = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === tid){ hit = list[i]; break; }
    var stamp = it.updatedAt || prNowText();
    if (st === '상담예정'){
      var title = prTodoTitleOf(it);
      if (!title) return;
      var memo = prTodoMemoOf(it);
      var due = /^\d{4}-\d{2}-\d{2}$/.test(String(it.consultDate || '')) ? String(it.consultDate) : '';
      if (hit){
        hit.title = title; hit.memo = memo; hit.due = due;
        if (todoStatusOf(hit) === 'done'){ hit.status = 'todo'; hit.done = 0; hit.doneAt = ''; }
        hit.updated = stamp;
      } else {
        list.push({ id: tid, scope: t, title: title, memo: memo, due: due, star: 0,
          status: 'todo', done: 0, doneAt: '', created: stamp, updated: stamp });
      }
    } else if (hit && todoStatusOf(hit) !== 'done'){
      hit.status = 'done'; hit.done = 1; hit.doneAt = stamp; hit.updated = stamp;
    }
  });
  return list;
}
/** 확정본 + 대기 작업으로 화면 상태(S.prospects[t] · 할일)를 다시 계산해 그립니다 */
function prApplyState(t){
  if (!t) return;
  var b = PR.base[t];
  if (!b) return;
  var ops = prPendingOps(t);
  var plist = prReplayProspects(b.prospects || [], ops, t);
  var tlist = prReplayTodos(b.todos || [], ops, t);
  S.prospects = S.prospects || {};
  S.prospects[t] = plist;
  try { prosCacheSet(); } catch(ePC) {}   // v94 — 🎯 예비생 목록 기기 캐시에도 저장(다음에 열 때 0ms 로 먼저 표시)
  S.todoByT = S.todoByT || {};
  var pack = S.todoByT[t];
  if (!pack){
    var notes = (t === S.t && S.freeNotes) ? S.freeNotes : { '공통': '' };
    pack = S.todoByT[t] = { todos: tlist, notes: notes };
  } else {
    pack.todos = tlist;
  }
  if (t === S.t){
    S.todos = tlist;
    paintProspectBadge();
    paintTodoBadge();
    renderProspectPane();
    try { paintTodayConsult(); } catch (eTC) {}   // v88 — 🎯 오늘 상담 배지도 바로 갱신
    if (typeof CURTAB !== 'undefined' && CURTAB === 'todo') renderTodo();
  }
}
/** 임시 id → 서버가 준 진짜 id (대기 중인 작업 · 수정 중인 항목 · 확정본·화면에 남은 id) */
function prRemapId(t, oldId, newId){
  if (!oldId || !newId || oldId === newId) return;
  (PR.q || []).forEach(function(op){
    if (op.t !== t) return;
    if (op.id === oldId) op.id = newId;
    if (op.item && op.item.id === oldId) op.item.id = newId;
  });
  if (PR.editId === oldId) PR.editId = newId;
  var b = PR.base[t];
  if (b && Array.isArray(b.prospects)) b.prospects.forEach(function(x){ if (x.id === oldId) x.id = newId; });
  var pack = S.todoByT ? S.todoByT[t] : null;
  if (pack && Array.isArray(pack.todos)) pack.todos.forEach(function(x){ if (x.id === 'pr_' + oldId) x.id = 'pr_' + newId; });
  if (t === S.t && Array.isArray(S.todos)) S.todos.forEach(function(x){ if (x.id === 'pr_' + oldId) x.id = 'pr_' + newId; });
}
/** 작업 하나를 큐에 넣습니다 (화면은 호출부가 prApplyState 로 먼저 바꾸고, 서버로는 prPump 가 보냅니다) */
function prQueuePush(op){
  PR.seq = (PR.seq || 0) + 1;
  op.seq = PR.seq;
  PR.q = PR.q || [];
  PR.q.push(op);
}
/** 큐 머리 하나를 서버로 보냅니다 — 응답이 오면 확정본을 갱신하고 남은 대기 작업을 다시 얹습니다 */
function prPump(){
  if (PR.qBusy) return;
  if (!PR.q || !PR.q.length) return;
  var op = PR.q[0];
  PR.qBusy = true;
  var fn = (op.kind === 'delete') ? 'apiProspectDelete' : 'apiProspectSave';
  var args;
  if (op.kind === 'delete'){
    args = [op.t, op.id];
  } else {
    var payload = prClone(op.item);
    if (op.isNew) payload.id = '';   // 새 추가는 서버가 id 를 만들도록 빈 id 로 보냅니다(임시 id 는 화면·큐에서만)
    args = [op.t, payload];
  }
  call(fn, args, function(res){
    PR.qBusy = false;
    prQDone(op, res, null);
    prPump();
  }, function(err){
    PR.qBusy = false;
    prQDone(op, null, err || new Error('저장하지 못했습니다.'));
    prPump();
  });
}
/** 작업 응답 처리 — 성공: 확정본 + 임시 id 매핑 + 조용히 다시 그림 / 실패: 그 작업만 빼고 롤백 + 에러 토스트 */
function prQDone(op, res, err){
  var i = PR.q ? PR.q.indexOf(op) : -1;
  if (i >= 0) PR.q.splice(i, 1);
  var t = op.t;
  var ok = !err && res && res.ok;
  if (ok){
    PR.doneSeq = (PR.doneSeq || 0) + 1;   // v87 — 목록 조회 응답이 그사이 완료된 저장을 덮어쓰지 않게 하는 세대
    var b = PR.base[t] || (PR.base[t] = { prospects: null, todos: null });
    if (Array.isArray(res.prospects)) b.prospects = prCloneList(res.prospects);
    if (Array.isArray(res.todos)) b.todos = prCloneList(res.todos);
    if (op.isNew && res.item && res.item.id && res.item.id !== op.id) prRemapId(t, op.id, res.item.id);
    prApplyState(t);
    return;
  }
  // 실패 — 새로 추가하던 임시 id 라면 그 임시 id 에 기대어 줄 서 있던 뒤 작업(수정·삭제)도 함께 취소
  if (op.isNew && PR.q){
    for (var k = PR.q.length - 1; k >= 0; k--){
      if (PR.q[k].t === t && PR.q[k].id === op.id) PR.q.splice(k, 1);
    }
  }
  if (op.switchedFilter && PR.filter === '전체' && op.prevFilter) PR.filter = op.prevFilter;
  prApplyState(t);
  var msg = (res && res.message) || (err && err.message) || '알 수 없는 오류';
  toast((op.kind === 'delete' ? '예비생·상담 삭제 실패: ' : '예비생·상담 저장 실패: ') + msg, true);
}
/** v87 — 다른 경로(할일 저장·부팅 등)가 할일 목록을 새로 받았을 때: 확정본을 맞추고 대기 중인 예비생 작업 효과를 다시 얹습니다 */
function prAfterExternalTodos(t){
  if (!t) return;
  var b = PR.base[t];
  if (!b || !Array.isArray(b.todos)) return;
  var pack = S.todoByT ? S.todoByT[t] : null;
  var cur = pack ? (pack.todos || []) : ((t === S.t) ? (S.todos || []) : []);
  b.todos = prCloneList(cur);
  if (prPendingOps(t).length) prApplyState(t);
}

/** 폼의 학년·상태 선택지 (PROSPECT_GRADES · PROSPECT_STATUSES 와 같은 목록) */
function paintProspectFormOptions(){
  var gr = $('#prGrade');
  if (gr) gr.innerHTML = '<option value="">학년 선택</option>' + PROSPECT_GRADES.map(function(g){
    return '<option value="' + esc(g) + '">' + esc(g) + '</option>';
  }).join('');
  var st = $('#prStatus');
  if (st) st.innerHTML = PROSPECT_STATUSES.map(function(s){
    return '<option value="' + esc(s) + '">' + esc(s) + '</option>';
  }).join('');
  paintProspectSchoolSelect('');   // v86 — 학교 셀렉트: 등록 학교 + ✏️ 직접 입력...
}

/** 폼을 새 추가 상태로 되돌립니다 (수정 취소 포함) — 상담일은 오늘 날짜로 채웁니다 */
function prospectFormReset(fillDate){
  PR.editId = '';
  prFormSet('#prName', ''); paintProspectSchoolSelect(''); prFormSet('#prGrade', '');
  prFormSet('#prDate', fillDate === false ? '' : prospectToday());
  prFormSet('#prTime', '');   // v88 — 상담시간(선택 · 비우면 종일)
  prFormSet('#prWish', ''); prFormSet('#prPhone', ''); prFormSet('#prMemo', '');
  prFormSet('#prStatus', '상담예정');
  var f = $('#prForm'); if (f) f.classList.remove('edit');
  var ttl = $('#prFormTitle'); if (ttl) ttl.textContent = '➕ 예비생·상담 추가';
  var btn = $('#prSave'); if (btn){ btn.textContent = '➕ 추가'; btn.disabled = false; }
  var cancel = $('#prCancel'); if (cancel) cancel.classList.add('hidden');
  var note = $('#prFormNote'); if (note) note.innerHTML = '<i>*</i> 학생명은 꼭 적어 주세요';
}

/** 카드의 ✏️ 수정 — 그 항목을 폼에 채우고 수정 모드로 */
function prospectEdit(id){
  var it = null;
  prospectListOf().forEach(function(x){ if (x.id === id) it = x; });
  if (!it){ toast('예비생·상담 기록을 찾지 못했습니다.', true); return; }
  PR.editId = id;
  paintProspectFormOptions();
  prFormSet('#prName', it.name); paintProspectSchoolSelect(it.school || '');
  prFormSet('#prGrade', it.grade || ''); prFormSet('#prDate', it.consultDate || '');
  prFormSet('#prTime', it.consultTime || '');   // v88 — 상담시간
  prFormSet('#prWish', it.wish || ''); prFormSet('#prPhone', it.phone || '');
  prFormSet('#prMemo', it.memo || ''); prFormSet('#prStatus', prospectStatusOk(it.status) || '상담예정');
  var f = $('#prForm'); if (f) f.classList.add('edit');
  var ttl = $('#prFormTitle'); if (ttl) ttl.textContent = '✏️ 예비생·상담 수정 — ' + it.name;
  var btn = $('#prSave'); if (btn) btn.textContent = '💾 저장';
  var cancel = $('#prCancel'); if (cancel) cancel.classList.remove('hidden');
  var note = $('#prFormNote'); if (note) note.textContent = '고친 뒤 💾 저장을 누르세요.';
  var body = $('#prBody'); if (body){ try { body.scrollTop = 0; } catch(e){} }
  renderProspectPane();
}

/** 폼 저장 — 추가(PR.editId 없음) 또는 수정 — v87 낙관적 UI: 입력값 검사를 통과하면 서버 응답을 기다리지 않고
 *  화면(카드 목록·탭 배지·할일 배지·할일 뷰)부터 바로 바꾸고, 서버에는 큐로 차례대로 보냅니다.
 *  · 서버가 돌려준 확정 목록(res.prospects)과 확정 할일(res.todos)로는 조용히 동기화합니다.
 *  · 실패했을 때만 확정본으로 롤백하고 에러 토스트를 띄웁니다.
 *  · 저장 버튼은 서버 왕복 동안 잠그지 않아 바로 다음 예비생을 이어서 넣을 수 있습니다. */
function prospectFormSubmit(){
  var name = prFormVal('#prName').trim();
  if (!name){
    toast('학생 이름을 입력해 주세요.', true);
    try { if ($('#prName') && $('#prName').focus) $('#prName').focus(); } catch(e){}
    return;
  }
  var wasEdit = !!PR.editId;
  var t = S.t;
  var isNew = !wasEdit;
  var now = prNowText();
  var item = {
    id: PR.editId || '',
    name: name,
    school: prospectSchoolVal(),
    grade: prFormVal('#prGrade'),
    consultDate: prFormVal('#prDate'),
    consultTime: prFormVal('#prTime'),   // v88 — 상담시간(HH:MM · 비우면 종일)
    wish: prFormVal('#prWish').trim(),
    phone: prFormVal('#prPhone').trim(),
    memo: prFormVal('#prMemo'),
    status: prFormVal('#prStatus') || '상담예정'
  };
  prEnsureBase(t);
  if (isNew){
    item.id = 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    item.createdAt = now;
    item.updatedAt = now;
  } else {
    var cur = null;
    prospectListOf(t).forEach(function(x){ if (x.id === item.id) cur = x; });
    if (cur && !item.createdAt) item.createdAt = cur.createdAt || now;
    item.updatedAt = now;
  }
  var prevFilter = PR.filter;
  var switched = false;
  if (isNew && PR.filter !== '전체' && item.status !== PR.filter){ PR.filter = '전체'; switched = true; }
  var op = { t: t, kind: 'save', id: item.id, item: item, isNew: isNew, prevFilter: prevFilter, switchedFilter: switched };
  prQueuePush(op);
  // ── 낙관적 반영: 화면부터 즉시 ──
  prApplyState(t);
  prospectFormReset();
  renderProspectPane();
  var savedMsg = wasEdit ? (name + ' 님의 예비생·상담 기록을 수정했습니다.') : (name + ' 님을 예비생·상담에 추가했습니다.');
  if (item.status === '상담예정') savedMsg += wasEdit ? ' 📝 할일 목록도 맞췄습니다.' : ' 📝 할일 목록에도 넣었습니다.';
  toast(savedMsg);
  prPump();
}
/** v87 — plan.md 의 이름(prospectSave)으로도 부를 수 있게 하는 별칭 */
function prospectSave(){ prospectFormSubmit(); }

/** 카드 안 상태 칩 — 누르는 즉시 화면·할일에 반영(낙관적), 실패하면 되돌림 (v87 — 큐로 순서 보장) */
function prospectQuickStatus(id, st){
  st = prospectStatusOk(st);
  if (!st) return;
  var t = S.t;
  var it = null;
  prospectListOf(t).forEach(function(x){ if (x.id === id) it = x; });
  if (!it) return;
  var bef = prospectStatusOk(it.status) || '상담예정';
  if (bef === st) return;
  var nm = it.name;
  var item = prClone(it);
  item.status = st;
  item.updatedAt = prNowText();
  prEnsureBase(t);
  prQueuePush({ t: t, kind: 'quick', id: id, item: item });
  prApplyState(t);
  var stMsg = nm + ' 님 상태를 ' + st + prRoWord(st) + ' 바꿨습니다.';
  var curTodo = null;
  (S.todoByT && S.todoByT[t] ? (S.todoByT[t].todos || []) : []).forEach(function(x){ if (x.id === 'pr_' + id) curTodo = x; });
  if (st === '상담예정' && curTodo) stMsg += ' 📝 할일 목록에도 반영했습니다.';
  else if (st !== '상담예정' && curTodo && todoStatusOf(curTodo) === 'done') stMsg += ' 📝 할일은 완료 처리했습니다.';
  toast(stMsg);
  prPump();
}

/** 🗑 삭제 — 두 번째 누름(정말 삭제)에서 즉시 화면에서 지우고(낙관적) 서버 삭제는 백그라운드로 보냅니다.
 *  · 실패하면 확정본으로 롤백하고 에러 토스트를 띄웁니다. */
function prospectDelete(id){
  var t = S.t;
  var hadTodoBefore = (S.todos || []).some(function(x){ return x.id === 'pr_' + id; });
  prEnsureBase(t);
  prQueuePush({ t: t, kind: 'delete', id: id, item: null });
  if (PR.editId === id) prospectFormReset();
  prApplyState(t);
  toast('예비생·상담 기록을 삭제했습니다.' + (hadTodoBefore ? ' 📝 연결된 할일도 함께 지웠습니다.' : ''));
  prPump();
}

/** ✅ 재원생 등록 전환 응답으로 명단·시간표·조회 화면 상태를 한 번에 맞춥니다 (pumpRoster 성공 처리와 같은 갱신) */
function applyRosterSnapshot(t, res){
  if (!res) return;
  if (res.statuses) S.statuses = res.statuses;
  if (res.schools) S.schools = res.schools;
  if (res.specials) S.special = res.specials;
  if (res.startDates) S.startDates = res.startDates;   // v114 — 📅 수업 대작일
  if (t === S.t){
    if (res.days){
      S.allDays[S.t] = res.days;
      DAYS.forEach(function(d){ S.days[d] = (res.days[d] || []).slice(); });
    }
    if (res.slots) S.slots[S.t] = res.slots;
    if (res.orders) S.orders[S.t] = res.orders;
  } else {
    // v113 — 다른 선생님 반으로 등록한 경우: 그 선생님의 요일·시간·순서도 받아 두어 전환 직후 바로 맞게 보이게
    if (res.days){ S.allDays = S.allDays || {}; S.allDays[t] = res.days; }
    if (res.slots){ S.slots = S.slots || {}; S.slots[t] = res.slots; }
    if (res.orders){ S.orders = S.orders || {}; S.orders[t] = res.orders; }
  }
  rebuildStudents();
  sortDaysByOrder();
  fillDatalist();
  try { paintSlotF(); } catch(e){}
  try { paintTT(); } catch(e2){}
  if (!$('#view-msg').classList.contains('hidden') && typeof renderMsg === 'function') renderMsg();
  try { updateHeader(); } catch(e3){}
  scheduleRowsRefresh();
}

/** ✅ 재원생 등록 — 고른 선생님 반 학생DB(🌱 신입생)로 + 성공하면 예비생·상담 목록에서 그 줄 삭제(v156) + 👥 재원생 명단 탭으로 전환
 *  v113 — targetTeacher(카드의 선생님 select) 를 받아 apiProspectConvert([target, id]) 로 보냄.
 *  · 같은 선생님이면 기존 동작 그대로(재원생 명단 탭 전환 + 신입생 줄로 스크롤).
 *  · 다른 선생님이면 res.teacher 기준으로 캐시를 맞춘 뒤 그 선생님으로 전환하고 토스트로 분명히 안내.
 *  · v156 서버는 등록 성공 뒤 그 예비생 줄을 지웁니다 → res.prospects 에서 빠집니다(removed:true). 중복·실패면 줄을 유지합니다.
 *    같은 이름의 예비생이 더 남아 있으면 res.sameNameLeft 로 알리고 화면은 지우지 않은 채 안내만 합니다. */
function prospectConvert(id, targetTeacher, startDate){
  var it = null;
  prospectListOf().forEach(function(x){ if (x.id === id) it = x; });
  if (!it){ toast('예비생·상담 기록을 찾지 못했습니다.', true); return; }
  var target = targetTeacher || S.t;
  if (S.teachers && S.teachers.length && S.teachers.indexOf(target) < 0) target = S.t;
  var sd = String(startDate == null ? '' : startDate).trim();   // v114 — 📅 수업 시작일 (선택 · 빈 값이면 바로 시작)
  var key = 'conv|' + id;
  if (PR.busy[key]) return;
  PR.busy[key] = true;
  call('apiProspectConvert', [target, id, sd], function(res){
    delete PR.busy[key];
    if (!res || !res.ok){
      toast('재원생 등록 실패: ' + ((res && res.message) || '알 수 없는 오류'), true);
      return;
    }
    var t = res.teacher || target;
    // v115 — 다른 선생님(origTeacher)이 등록해 둔 예비생을 이 반으로 등록한 경우: 원래 선생님 쪽 목록·할일도 즉시 맞춥니다
    if (res.origTeacher && res.origTeacher !== t && Array.isArray(res.origProspects)){
      var ot = res.origTeacher;
      prEnsureBase(ot);
      prSetBase(ot, res.origProspects, Array.isArray(res.origTodos) ? res.origTodos : null);
      prApplyState(ot);
    }
    if (res.prospects){
      // v87 — 확정본으로 반영하고, 대기 중인 예비생 작업이 있으면 그 효과를 다시 얹습니다 (t 기준 캐시)
      prSetBase(t, res.prospects, Array.isArray(res.todos) ? res.todos : null);
      prApplyState(t);
    } else {
      todoApplyFromProspect(res);   // v86 — 재원생 등록으로 완료된 할일 즉시 반영 (res.teacher 기준)
    }
    paintProspectBadge();
    if (res.duplicate){
      renderProspectPane();
      toast(res.message || ('이미 ' + t + ' 선생님 반에 ' + it.name + ' 학생이 있습니다. 중복으로 추가하지 않았습니다.'), true);
      return;
    }
    applyRosterSnapshot(t, res);
    if (PR.editId === id) prospectFormReset();
    var switched = (t !== S.t);
    if (switched){
      // 다른 선생님 반에 등록 — 그 선생님으로 전환하고 캐시(S.prospects[t] · S.todoByT[t])는 t 기준 그대로 유지
      try { if (typeof setTeacher === 'function') setTeacher(t); } catch (eST) {}
    }
    S.rosterNewOpen = true;          // 🌱 신입생 묶음을 펴서 바로 요일·시간을 정할 수 있게
    setRosterTab('stu');
    var convMsg = switched
      ? ('✅ ' + it.name + ' 학생을 ' + t + ' 선생님 반에 등록했습니다. 🌱 신입생으로 들어갔으니 요일·시간을 정해 주세요.')
      : ('✅ ' + it.name + ' 님을 ' + t + ' 선생님 반에 재원생으로 등록했습니다. 🌱 신입생으로 들어갔으니 요일·시간을 정해 주세요.');
    var convTodo = prospectTodoIn(res, id);
    if (convTodo && todoStatusOf(convTodo) === 'done') convMsg += ' 📝 할일도 완료 처리했습니다.';
    if (res.removed === true) convMsg += ' 🎯 예비생·상담 목록에서 지웠습니다.';          // v156
    else if (res.removed === false && res.message) convMsg += ' ⚠️ ' + res.message;      // v156 — 학생 등록은 됐지만 예비생 줄을 지우지 못함
    if (Number(res.sameNameLeft) > 0) convMsg += ' ⚠️ 예비생·상담에 같은 이름이 ' + res.sameNameLeft + '건 더 남아 있으니 확인해 주세요.';   // v156
    if (sd) convMsg += ' 📅 ' + startDateLbl(sd) + '부터 수업 목록에 나옵니다.';   // v114
    toast(convMsg);
    setTimeout(function(){
      var row = null;
      $$('#rosterList .rrow').forEach(function(r){ if (!row && r.dataset.name === it.name) row = r; });
      if (row && row.scrollIntoView){ try { row.scrollIntoView({block:'center'}); } catch(e){} }
    }, 30);
  }, function(err){
    delete PR.busy[key];
    toast('재원생 등록 실패: ' + (err && err.message ? err.message : err), true);
  });
}

/* ───── v88 — 🎯 오늘 날짜 예비생 상담 배지 (오늘의 수업 입력 상단) ─────
 *  · 지금 보고 있는 날짜(S.date)와 상담일이 같고 상태가 '상담예정'인 예비생을 칩으로 띄웁니다.
 *  · 칩을 누르면 👥 명단 관리의 🎯 예비생·상담 탭이 바로 열립니다(openProspectTab).
 *  · 목록(S.prospects[S.t])은 첫 로딩 뒤 prospectWarm 이 조용히 한 번 받아 옵니다. */
function todayConsultList(date){
  var t = S.t, d = date || S.date;
  if (!t || !d) return [];
  var list = (S.prospects || {})[t] || [];
  return list.filter(function(it){
    return it && it.consultDate === d && (prospectStatusOk(it.status) || '상담예정') === '상담예정';
  }).sort(function(a, b){
    var ta = a.consultTime || '99:99', tb = b.consultTime || '99:99';
    if (ta !== tb) return ta < tb ? -1 : 1;
    var na = String(a.name || ''), nb = String(b.name || '');
    return na < nb ? -1 : (na > nb ? 1 : 0);
  });
}
function todayConsultLabel(it){
  if (!it) return '';
  var meta = [];
  if (it.school) meta.push(String(it.school));
  if (it.grade) meta.push(String(it.grade));
  var when = it.consultTime || '종일';
  return String(it.name || '') + ' (' + (meta.length ? meta.join(' ') + ' · ' : '') + when + ')';
}
/** v103 — 모바일 한 줄 상담 칩용 짧은 이름: `이혜강(정신여고1)` — 학교 끝 글자와 학년 첫 글자가 같으면(정신여고 + 고1) 한 번만 씁니다 */
function todayConsultShort(it){
  if (!it) return '';
  var sch = String(it.school || ''), gr = String(it.grade || '');
  if (sch && gr && sch.slice(-1) === gr.charAt(0)) gr = gr.slice(1);
  var meta = sch + gr;
  return String(it.name || '') + (meta ? '(' + meta + ')' : '');
}
function paintTodayConsult(){
  var bar = $('#todayConsultBar');
  if (!bar) return;
  var list = todayConsultList(S.date);
  if (!list.length){ bar.classList.add('hidden'); bar.innerHTML = ''; try { syncTopBars(); } catch (eTB0) {} return; }   // v99 — 통합 바도 함께 맞춤
  var html = '<span class="lab">🎯 오늘 상담</span>';
  list.forEach(function(it){
    html += '<button type="button" data-tcopen="1" data-tcid="' + esc(it.id) + '" title="' +
      esc('🎯 ' + todayConsultLabel(it) + ' — 누르면 🎯 예비생·상담 탭이 열립니다') + '">' +
      '<span class="tc-full">🎯 오늘 상담: ' + esc(todayConsultLabel(it)) + '</span>' +
      '<span class="tc-short">🎯 ' + esc(todayConsultShort(it)) + '</span></button>';   // v103 — PC 는 전체 문구 · 모바일은 짧은 1줄 칩
  });
  bar.innerHTML = html;
  bar.classList.remove('hidden');
  try { syncTopBars(); } catch (eTB1) {}   // v99 — 통합 바(#topBars) 표시 맞춤
}
/** 🎯 오늘 상담 배지 → 👥 명단 관리의 🎯 예비생·상담 탭 바로 열기 */
function openProspectTab(){
  openRoster();
  setRosterTab('pros');
}
/** v88 — 첫 화면 뒤 예비생 목록을 조용히 한 번 받아 둡니다(오늘 상담 배지용 · 이미 받았으면 서버 호출 없음) */
function prospectWarm(){
  try { if (S.t && typeof loadProspects === 'function') loadProspects(false); } catch (e) {}
}

/** 🎯 예비생·상담 목록 지연 조회 — force 면 다시 읽습니다(탭을 열 때마다 최신으로) */
function loadProspects(force){
  var t = S.t;
  if (!t) return;
  if (PR.busy[t]) return;
  if (!force && PR.loaded[t]) return;
  PR.busy[t] = true;
  PR.err[t] = '';
  var doneSnap = PR.doneSeq || 0;   // v87 — 조회 중에 저장·삭제가 끝나면 그 응답이 더 새롭습니다(목록 응답으로 덮어쓰지 않음)
  if (PR.tab === 'pros') renderProspectPane();
  call('apiProspectList', [t], function(res){
    PR.busy[t] = false;
    if (!res || !res.ok){
      PR.err[t] = (res && res.message) || '목록을 불러오지 못했습니다.';
      if (S.t === t){ paintProspectBadge(); if (PR.tab === 'pros') renderProspectPane(); }
      return;
    }
    // v87 — 확정본을 새로 받아 두고, 아직 답을 못 받은 작업이 있으면 그 효과를 다시 얹습니다
    PR.loaded[t] = true;
    PR.err[t] = '';
    if ((PR.doneSeq || 0) === doneSnap){
      prSetBase(t, res.prospects || [], null);
      if (prPendingOps(t).length) prApplyState(t);
      else {
        (S.prospects || (S.prospects = {}))[t] = res.prospects || [];
        try { prosCacheSet(); } catch(ePC2) {}   // v94 — 기기 캐시도 갱신
        if (S.t === t){ paintProspectBadge(); if (PR.tab === 'pros') renderProspectPane(); }
      }
      if (S.t === t) { try { paintTodayConsult(); } catch (eTC1) {} }   // v88 — 🎯 오늘 상담 배지
    } else {
      // 그사이 저장·삭제가 서버에서 끝났음 — 지금 화면(확정본 + 대기 작업)을 그대로 두고 다시 그립니다
      if (prPendingOps(t).length) prApplyState(t);
      else if (S.t === t){ paintProspectBadge(); if (PR.tab === 'pros') renderProspectPane(); }
      if (S.t === t) { try { paintTodayConsult(); } catch (eTC2) {} }
    }
  }, function(err){
    PR.busy[t] = false;
    PR.err[t] = (err && err.message) ? err.message : String(err || '목록을 불러오지 못했습니다.');
    if (S.t === t){ paintProspectBadge(); if (PR.tab === 'pros') renderProspectPane(); }
  });
}

/** 탭 옆 숫자 배지 — 이번 선생님의 예비생·상담 총 건수 */
function paintProspectBadge(){
  var el = $('#prosBadge');
  if (!el) return;
  var t = S.t;
  if (PR.err[t] && !PR.loaded[t]){ el.textContent = '!'; return; }
  var a = (S.prospects || {})[t];
  el.textContent = String(a ? a.length : 0);
}

/** 탭 표시(버튼 on · 패널 hidden · 재원생 전용(학년순·명단 수·❄️ 방학특강 모드 줄) 숨김 · 머리 힌트 글)만 맞춥니다 */
function paintRosterTabDom(){
  var tab = (PR.tab === 'pros' && !(typeof authIsTeacher === 'function' && authIsTeacher())) ? 'pros' : 'stu';   // v125 — 선생님 역할에는 예비생·상담 탭 없음
  var isPros = (tab === 'pros');
  var tabs = $('#rosterTabs');
  if (tabs){
    $$('[data-rtab]', tabs).forEach(function(b){
      var on = (b.dataset.rtab === tab);
      b.classList.toggle('on', on);
      if (b.setAttribute) b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  var pStu = $('#rPaneStu'), pPros = $('#rPanePros');
  if (pStu) pStu.classList.toggle('hidden', isPros);
  if (pPros) pPros.classList.toggle('hidden', !isPros);
  ['#gsRoster', '#rosterCount', '#spModeBar'].forEach(function(sel){
    var el = $(sel); if (el) el.classList.toggle('hidden', isPros);
  });
  var hint = $('#rosterHint');
  if (hint) hint.textContent = isPros ? PR_HINT_PROS : PR_HINT_STU;
}

/** 명단 관리 탭 전환 — 'stu'(👥 재원생 명단) | 'pros'(🎯 예비생·상담) */
function setRosterTab(tab){
  if (typeof authIsTeacher === 'function' && authIsTeacher()) tab = 'stu';   // v125 — 선생님 역할은 예비생·상담 탭으로 못 감
  var isPros = (tab === 'pros');
  PR.tab = isPros ? 'pros' : 'stu';
  paintRosterTabDom();
  if (!isPros){
    renderRoster();
    paintProspectBadge();
    return;
  }
  paintProspectBadge();
  if (!PR.busy[S.t]) loadProspects(true);          // 탭을 열 때마다 최신 목록으로 (불러오는 동안엔 받아 둔 목록을 그대로 보여 줍니다)
  renderProspectPane();
}

/** 상태별 필터 칩 HTML — 전체 · 상담예정 · 상담완료 · 등록 · 보류 (건수 포함) */
function prospectFilterHtml(list){
  var c = prospectCounts(list);
  var names = ['전체'].concat(PROSPECT_STATUSES);
  return names.map(function(n){
    var on = (PR.filter === n);
    return '<button type="button" class="prchip' + (on ? ' on' : '') + '" data-pf="' + esc(n) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      esc(n) + ' <b>' + (c[n] || 0) + '</b></button>';
  }).join('');
}

/** 예비생 카드 한 장 HTML */
function prospectCardHtml(it){
  var st = prospectStatusOk(it.status) || '상담예정';
  var meta = [];
  if (it.school) meta.push(it.school);
  if (it.grade) meta.push(it.grade);
  var h = '<div class="prcard' + (PR.editId === it.id ? ' editing' : '') + '" data-id="' + esc(it.id) + '">';
  h += '<div class="prtop">';
  h += '<span class="prname">' + esc(it.name) + '</span>';
  if (it.source === 'calendar') h += '<span class="prsrc cal" title="구글 캘린더(엠앤제이학원일정)에서 자동으로 가져온 상담">📅 캘린더</span>';   // v115 — 캘린더에서 가져온 상담 배지
  if (meta.length) h += '<span class="prmeta">' + esc(meta.join(' · ')) + '</span>';
  if (it.consultDate) h += '<span class="prdate">📅 ' + esc(prospectDateText(it.consultDate) + (it.consultTime ? ' ' + it.consultTime : '')) + '</span>';   // v88 — 상담시간도 함께
  h += '<span class="prbadge ' + prospectStatusCls(st) + '">' + esc(st) + '</span>';
  h += '</div>';
  if (it.wish) h += '<div class="prline"><span class="lb">🕒 희망</span><span>' + esc(it.wish) + '</span></div>';
  if (it.phone) h += '<div class="prline"><span class="lb">📞 연락처</span><span>' + esc(it.phone) + '</span></div>';
  if (it.memo) h += '<div class="prline"><span class="lb">📝 메모</span><span class="prmemotext">' + esc(it.memo) + '</span></div>';
  h += '<div class="prstatrow"><span class="lb">상태</span>' + PROSPECT_STATUSES.map(function(s){
    return '<button type="button" class="prstchip ' + prospectStatusCls(s) + (s === st ? ' on' : '') + '" data-pstat="' + esc(s) + '" aria-pressed="' + (s === st ? 'true' : 'false') + '" title="상태를 ' + esc(s) + '(으)로 바꿉니다">' + esc(s) + '</button>';
  }).join('') + '</div>';
  h += '<div class="practs">';
  h += '<button type="button" class="prbtn edit" data-pact="edit">✏️ 수정</button>';
  h += '<button type="button" class="prbtn del" data-pact="del">🗑 삭제</button>';
  h += '<span class="spacer"></span>';
  // v113 — 재원생으로 등록할 선생님 반 선택 (옵션: S.teachers · 기본값: 지금 선생님 S.t)
  var tsConv = (S.teachers && S.teachers.length) ? S.teachers : [S.t];
  h += '<select class="prconvt" data-pact-t="1" aria-label="재원생으로 등록할 선생님 반 선택" title="재원생으로 등록할 선생님 반 — 고른 뒤 ✅ 재원생 등록">';
  h += tsConv.map(function(tc){
    return '<option value="' + esc(tc) + '"' + (tc === S.t ? ' selected' : '') + '>' + esc(tc) + ' 선생님</option>';
  }).join('');
  h += '</select>';
  // v114 — 📅 수업 시작일 (선택 · 비우면 등록하자마자 수업 목록에 나옴)
  h += '<label class="prstartlab" title="📅 수업 시작일 (선택) — 비우면 등록하자마자 수업 목록에 나오고, 날짜를 고르면 그날부터 나옵니다">';
  h += '<span>📅 수업 시작일</span>';
  h += '<input type="date" class="prstartin" aria-label="수업 시작일 (선택 — 비우면 바로 시작)">';
  h += '</label>';
  h += '<button type="button" class="prbtn conv" data-pact="conv">✅ 재원생 등록</button>';
  h += '</div>';
  h += '</div>';
  return h;
}

/** 카드 목록 HTML (필터 적용 · 빈 상태/오류/불러오는 중 안내 포함) */
function prospectListHtml(list){
  var t = S.t;
  if (PR.err[t] && !PR.loaded[t]){
    return '<div class="phempty bad">목록을 불러오지 못했습니다: ' + esc(PR.err[t]) + '<div><button type="button" class="prbtn" data-pact="reload">↻ 다시 불러오기</button></div></div>';
  }
  if (list == null){
    return '<div class="phempty">불러오는 중…</div>';
  }
  if (!list.length){
    return '<div class="phempty">아직 등록한 예비생·상담이 없습니다.<br>위 폼에서 첫 예비생을 추가해 보세요.</div>';
  }
  var shown = (PR.filter === '전체') ? list : list.filter(function(it){ return (prospectStatusOk(it.status) || '상담예정') === PR.filter; });
  if (!shown.length){
    return '<div class="phempty">「' + esc(PR.filter) + '」 상태의 기록이 없습니다.<br>위 칩에서 <b>전체</b>를 눌러 모든 기록을 볼 수 있습니다.</div>';
  }
  return shown.map(prospectCardHtml).join('');
}

/** 예비생·상담 탭의 필터 칩과 카드 목록을 그립니다 */
function renderProspectPane(){
  if (PR.tab !== 'pros') return;
  var t = S.t;
  var loaded = !!PR.loaded[t];
  var list = loaded ? prospectSortList(prospectListOf(t)) : [];
  var fl = $('#prFilter');
  if (fl) fl.innerHTML = loaded ? prospectFilterHtml(list) : '';
  var lw = $('#prList');
  if (lw) lw.innerHTML = prospectListHtml(loaded ? list : null);
  paintProspectBadge();
}

/** 필터 칩 클릭 */
function onProspectFilterClick(e){
  var b = e.target && e.target.closest ? e.target.closest('[data-pf]') : null;
  if (!b) return;
  var f = b.dataset.pf || '전체';
  if (f !== '전체' && PROSPECT_STATUSES.indexOf(f) < 0) return;
  PR.filter = f;
  renderProspectPane();
}

/** 카드 목록 클릭 — 상태 칩·수정·삭제(두 번 눌러 확인)·✅ 재원생 등록·다시 불러오기 */
function onProspectClick(e){
  var tgt = e.target;
  if (!tgt || !tgt.closest) return;
  var reload = tgt.closest('[data-pact="reload"]');
  if (reload){ loadProspects(true); return; }
  var stBtn = tgt.closest('[data-pstat]');
  if (stBtn){
    var sc = stBtn.closest('.prcard');
    if (sc && sc.dataset.id) prospectQuickStatus(sc.dataset.id, stBtn.dataset.pstat);
    return;
  }
  var act = tgt.closest('[data-pact]');
  if (!act) return;
  var card = act.closest('.prcard');
  var id = card ? card.dataset.id : '';
  if (!id) return;
  var kind = act.dataset.pact;
  if (kind === 'edit'){ prospectEdit(id); return; }
  if (kind === 'conv'){
    // v113 — 같은 카드의 선생님 select 값을 읽어 그 선생님 반으로 등록 (없으면 지금 선생님 S.t)
    var tsel = card ? card.querySelector('select.prconvt') : null;
    var convT = (tsel && tsel.value) ? tsel.value : S.t;
    // v114 — 📅 수업 시작일 (선택 · 비어 있으면 바로 시작)
    var sdin = card ? card.querySelector('input.prstartin') : null;
    var convSd = (sdin && sdin.value) ? String(sdin.value).trim() : '';
    prospectConvert(id, convT, convSd);
    return;
  }
  if (kind === 'del'){
    if (!act.classList.contains('confirm')){
      act.classList.add('confirm');
      act.textContent = '정말 삭제';
      clearTimeout(act._t);
      act._t = setTimeout(function(){
        if (act.isConnected){ act.classList.remove('confirm'); act.textContent = '🗑 삭제'; }
      }, 3000);
      return;
    }
    clearTimeout(act._t);
    prospectDelete(id);
  }
}

/* ─────────────────── ❄️ 특강 신청 불러오기 (v90) ───────────────────
 * 🎯 예비생·상담 탭 상단의 `❄️ 특강 신청 불러오기` 버튼 → 겨울방학 특강 신청 현황 시트(`시트1`)에서
 * 새 신청을 읽어(#spModal) 보여 주고, 고른 학생을 `예비생`·`📝 할일`에 한 번에 넣습니다.
 *  · apiSpecialApplicants — 지금 선생님 반 학생DB(inRoster)·예비생(inProspect)에 이미 있는 신청은
 *    `이미 재원생` / `이미 예비생` 배지로 알리고 체크할 수 없습니다.
 *  · apiImportSpecialProspects — 성공 응답의 prospects·todos 로 화면을 즉시 맞춥니다
 *    (prSetBase → prApplyState — 저장·재원생 등록과 같은 경로로 카드 목록·탭 배지·할일 배지·할일 뷰까지).
 *  · 목록은 버튼을 누를 때마다 새로 읽습니다(시트를 앱 밖에서 바꿔도 최신).
 */
var SP = { open: false, busy: false, loaded: false, err: '', items: null, testSkipped: 0, sheetFound: null, sel: {}, importing: false, message: '' };

function spItemKey(it){ return String((it && (it.key || ('r' + it.row))) || ''); }
function spAlready(it){ return !!(it && (it.inRoster || it.inProspect)); }
function spSelectedItems(){
  var out = [];
  (SP.items || []).forEach(function(it){ if (!spAlready(it) && SP.sel[spItemKey(it)]) out.push(it); });
  return out;
}
function spSelectableCount(){
  var n = 0;
  (SP.items || []).forEach(function(it){ if (!spAlready(it)) n++; });
  return n;
}
function spBadgesHtml(it){
  var h = '';
  if (it.inRoster) h += '<span class="spbadge roster">✅ 이미 재원생</span>';
  if (it.inProspect) h += '<span class="spbadge pros">🎯 이미 예비생</span>';
  return h;
}
/** 특강 신청 카드 한 장 HTML — 체크박스 + 학생명 · 학교/학년 · 신청일시 · 이미 등록됨 배지 + 신청 강좌·시간·연락처·수강료·문의 */
function spCardHtml(it){
  var k = spItemKey(it);
  var dis = spAlready(it);
  var on = !dis && !!SP.sel[k];
  var meta = [];
  if (it.school) meta.push(it.school);
  if (it.gradeRaw || it.grade) meta.push(it.gradeRaw || it.grade);
  var h = '<label class="spcard' + (dis ? ' already' : '') + (on ? ' on' : '') + '" data-sk="' + esc(k) + '">';
  h += '<input type="checkbox" class="spck" data-sck="' + esc(k) + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + ' aria-label="' + esc(String(it.name || '') + ' 선택') + '">';
  h += '<span class="spmain">';
  h += '<span class="sptop2"><b class="spname">' + esc(it.name) + '</b>';
  if (meta.length) h += '<span class="spmeta">' + esc(meta.join(' · ')) + '</span>';
  if (it.appliedAt) h += '<span class="spwhen">📅 ' + esc(it.appliedAt) + '</span>';
  h += spBadgesHtml(it) + '</span>';
  if (it.courses) h += '<span class="spline"><i>❄️ 신청 강좌</i><span>' + esc(it.courses) + '</span></span>';
  if (it.timeSlot) h += '<span class="spline"><i>🕒 희망시간</i><span>' + esc(it.timeSlot) + '</span></span>';
  if (it.phone) h += '<span class="spline"><i>📞 연락처</i><span>' + esc(it.phone) + '</span></span>';
  if (it.fee) h += '<span class="spline"><i>💳 수강료</i><span>' + esc(it.fee) + '</span></span>';
  if (it.note) h += '<span class="spline"><i>💬 문의</i><span class="spnotetext">' + esc(it.note) + '</span></span>';
  h += '</span></label>';
  return h;
}
/** 모달 목록 영역 HTML — 오류 / 불러오는 중 / 빈 목록 / 카드 목록 */
function spListHtml(){
  if (SP.err) return '<div class="phempty bad">특강 신청을 불러오지 못했습니다: ' + esc(SP.err) + '<div><button type="button" class="prbtn" id="spmRetry">↻ 다시 불러오기</button></div></div>';
  if (!SP.loaded) return '<div class="phempty">특강 신청 목록을 불러오는 중…</div>';
  var items = SP.items || [];
  if (!items.length){
    var empty = '';
    if (SP.sheetFound === false) empty = esc(SP.message || '특강 신청 현황 시트를 찾지 못했습니다.');
    else empty = '새로 들어온 특강 신청이 없습니다.';
    return '<div class="phempty">' + empty + '</div>';
  }
  return items.map(spCardHtml).join('');
}
/** ❄️ 특강 신청 불러오기 모달 다시 그리기 — 목록 · 선택 수 · 안내 · 버튼 상태 */
function renderSpecialModal(){
  if (!SP.open) return;
  var items = SP.items || [];
  var selN = spSelectedItems().length;
  var selAll = spSelectableCount();
  var cnt = $('#spmCount');
  if (cnt) cnt.innerHTML = SP.loaded ? ('<b>' + items.length + '</b>건' + (selN ? ' · <b>' + selN + '</b>명 선택' : '')) : '';
  var lst = $('#spmList');
  if (lst) lst.innerHTML = spListHtml();
  var note = $('#spmNote');
  if (note){
    var bits = [];
    if (SP.loaded){
      var already = items.filter(spAlready).length;
      if (already) bits.push('이미 등록된 신청 ' + already + '건은 선택할 수 없습니다.');
      if (SP.testSkipped) bits.push('테스트로 보이는 신청 ' + SP.testSkipped + '건은 숨겼습니다.');
    }
    note.textContent = bits.join(' ');
  }
  var allBtn = $('#spmAll');
  if (allBtn){
    allBtn.disabled = !SP.loaded || !selAll;
    allBtn.textContent = (selAll && selN >= selAll) ? '전체 해제' : '전체 선택';
  }
  var imp = $('#spmImport');
  if (imp){
    imp.disabled = !selN || SP.importing;
    imp.textContent = SP.importing ? '불러오는 중…' : '선택한 학생 예비생으로 불러오기';
  }
}
function spModalOpen(){
  if (!S.t){ toast('선생님을 먼저 골라 주세요.', true); return; }
  SP.open = true; SP.sel = {}; SP.err = ''; SP.items = null; SP.loaded = false;
  SP.message = ''; SP.testSkipped = 0; SP.sheetFound = null; SP.importing = false; SP.busy = false;
  var m = $('#spModal'); if (m) m.classList.remove('hidden');
  renderSpecialModal();
  loadSpecialApplicants();
}
function spModalClose(){
  SP.open = false; SP.importing = false;
  var m = $('#spModal'); if (m) m.classList.add('hidden');
}
/** 특강 신청 목록 조회(apiSpecialApplicants) — 버튼을 누를 때마다 새로 읽습니다 */
function loadSpecialApplicants(){
  if (SP.busy) return;
  SP.busy = true; SP.err = ''; SP.loaded = false; SP.items = null;
  renderSpecialModal();
  var t = S.t;
  call('apiSpecialApplicants', [t], function(res){
    SP.busy = false;
    if (!res || !res.ok){
      SP.err = (res && res.message) || '특강 신청 목록을 불러오지 못했습니다.';
      SP.loaded = false; SP.items = null;
      renderSpecialModal();
      return;
    }
    SP.loaded = true;
    SP.items = (res.items || []).slice();
    SP.testSkipped = Number(res.testSkipped || 0) || 0;
    SP.sheetFound = (res.sheetFound !== false);
    SP.message = res.message || '';
    var keep = {};
    (SP.items || []).forEach(function(it){ var k = spItemKey(it); if (SP.sel[k] && !spAlready(it)) keep[k] = true; });
    SP.sel = keep;
    renderSpecialModal();
  }, function(err){
    SP.busy = false;
    SP.err = (err && err.message) ? err.message : String(err || '특강 신청 목록을 불러오지 못했습니다.');
    SP.loaded = false; SP.items = null;
    renderSpecialModal();
  });
}
/** 체크 한 명 켜기/끄기 — 이미 재원생·예비생인 신청은 켜지 않습니다 */
function spToggle(key, on){
  if (key == null) return;
  var k = String(key);
  var hit = null;
  (SP.items || []).forEach(function(it){ if (spItemKey(it) === k) hit = it; });
  if (!hit || spAlready(hit)){ SP.sel[k] = false; renderSpecialModal(); return; }
  SP.sel[k] = !!on;
  renderSpecialModal();
}
/** 전체 선택 ↔ 전체 해제 (선택할 수 있는 신청만) */
function spSelectAll(){
  if (!SP.loaded) return;
  var selN = spSelectedItems().length, selAll = spSelectableCount();
  if (selAll && selN >= selAll){
    SP.sel = {};
  } else {
    SP.sel = {};
    (SP.items || []).forEach(function(it){ if (!spAlready(it)) SP.sel[spItemKey(it)] = true; });
  }
  renderSpecialModal();
}
/** 선택한 학생 예비생·상담으로 불러오기 — apiImportSpecialProspects → 응답의 prospects·todos 로 즉시 반영 */
function spImportSelected(){
  if (SP.importing) return;
  var picked = spSelectedItems();
  if (!picked.length){ toast('불러올 학생을 먼저 체크해 주세요.', true); return; }
  var t = S.t;
  SP.importing = true;
  renderSpecialModal();
  call('apiImportSpecialProspects', [t, { items: picked }], function(res){
    SP.importing = false;
    if (!res || !res.ok){
      renderSpecialModal();
      toast('특강 신청 불러오기 실패: ' + ((res && res.message) || '알 수 없는 오류'), true);
      return;
    }
    var im = Number(res.imported || 0);
    var sk = (res.skipped || []).length;
    if (Array.isArray(res.prospects)){
      prEnsureBase(t);
      prSetBase(t, res.prospects, Array.isArray(res.todos) ? res.todos : null);
      prApplyState(t);
    }
    paintProspectBadge();
    if (PR.tab === 'pros') renderProspectPane();
    spModalClose();
    var msg = '❄️ 특강 신청 ' + im + '명을 예비생·상담으로 불러왔습니다.';
    if (im) msg += ' 📝 할일 목록에도 넣었습니다.';
    if (sk) msg += ' 이미 등록됐거나 테스트인 ' + sk + '명은 건너뛰었습니다.';
    toast(msg);
  }, function(err){
    SP.importing = false;
    renderSpecialModal();
    toast('특강 신청 불러오기 실패: ' + (err && err.message ? err.message : err), true);
  });
}
/** 목록 체크박스 change — data-sck 의 신청을 켜고 끕니다 */
function onSpListChange(e){
  var el = e && e.target;
  if (!el || typeof el.getAttribute !== 'function') return;
  var k = el.getAttribute('data-sck');
  if (k == null) return;
  spToggle(k, !!el.checked);
}
/** 목록 클릭 — 오류 칸의 「↻ 다시 불러오기」 */
function onSpListClick(e){
  var tgt = e && e.target;
  if (!tgt || !tgt.closest) return;
  if (tgt.closest('#spmRetry')) loadSpecialApplicants();
}

/* ─────────────────── v115 · 🔄 캘린더 상담 불러오기 ───────────────────
 * 🎯 예비생·상담 탭 상단의 `🔄 캘린더 상담 불러오기` 버튼 → apiProspectSyncCalendar.
 * 구글 캘린더(`엠앤제이학원일정`)에서 오늘 -7일~+60일 · 제목에 '상담' 이 들어간 일정을 읽어 예비생·상담으로 가져옵니다.
 *  · 응답의 prospects·todos 로 화면을 즉시 맞춥니다(prSetBase → prApplyState — 저장·재원생 등록과 같은 경로).
 *  · 서버는 15분마다 트리거로도 같은 일을 자동으로 합니다. */
var CALIMP = { busy: false };

function calImportBtnSet(busy){
  var b = $('#btnCalImport');
  if (!b) return;
  b.disabled = !!busy;
  b.textContent = busy ? '⏳ 불러오는 중…' : '🔄 캘린더 상담 불러오기';
}
/** 결과 토스트 문구 — `📅 캘린더에서 새 상담 1건 추가 · 1건 업데이트 (중복 2건 건너뜀)` · 없으면 안내 한 줄 */
function calImportToastMsg(res){
  var added = Number((res && res.added) || 0);
  var updated = Number((res && res.updated) || 0);
  var skipped = Number((res && res.skipped) || 0);
  if (!added && !updated) return '새로 가져올 상담 일정이 없습니다.';
  var parts = [];
  if (added) parts.push('새 상담 ' + added + '건 추가');
  if (updated) parts.push(updated + '건 업데이트');
  var msg = '📅 캘린더에서 ' + parts.join(' · ');
  if (skipped) msg += ' (중복 ' + skipped + '건 건너뜀)';
  return msg;
}
/** 🔄 캘린더 상담 불러오기 — 버튼 클릭 */
function calSyncProspect(){
  if (CALIMP.busy) return;
  var t = S.t;
  if (!t){ toast('선생님을 먼저 골라 주세요.', true); return; }
  CALIMP.busy = true;
  calImportBtnSet(true);
  call('apiProspectSyncCalendar', [t], function(res){
    CALIMP.busy = false;
    calImportBtnSet(false);
    if (!res || !res.ok){
      toast('캘린더 상담 불러오기 실패: ' + ((res && res.message) || '알 수 없는 오류'), true);
      return;
    }
    var tt = res.teacher || t;
    if (Array.isArray(res.prospects)){
      prEnsureBase(tt);
      prSetBase(tt, res.prospects, Array.isArray(res.todos) ? res.todos : null);
      prApplyState(tt);
    } else if (Array.isArray(res.todos)){
      todoApplyFromProspect(res);
    }
    if (tt === S.t){
      paintProspectBadge();
      if (PR.tab === 'pros') renderProspectPane();
      try { paintTodayConsult(); } catch (eTC) {}
    }
    toast(calImportToastMsg(res));
  }, function(err){
    CALIMP.busy = false;
    calImportBtnSet(false);
    toast('캘린더 상담 불러오기 실패: ' + (err && err.message ? err.message : err), true);
  });
}

/* ═══════════════ v114 — 📅 수업 시작일 + ⇄ 선생님 반 이동 (명단 관리) ═══════════════
 * ① 📅 수업 시작일: 학생DB O열(수업시작일 'YYYY-MM-DD'). 비면 바로 시작.
 *    · 명단 관리 이름 옆 배지(📅 1/4 시작) → 누르면 그 자리에서 바꾸기/지우기
 *    · 예비생 → 재원생 등록 카드의 📅 수업 시작일(date) · 새 학생 추가 줄의 📅 수업 시작일(date)
 *    · 시작일 이전 날짜의 「오늘의 수업 입력 · 학부모 문자」 목록에서는 자동으로 숨김(20-cache.js startBefore)
 * ② ⇄ 선생님 반 이동(명단 관리 하단 · 기본 접힘): 학생 1명을 다른 선생님 반으로 옮김(apiMoveStudentTeacher).
 */
function setStartDateLocal(name, sd){
  var m = S.startDates[S.t] || (S.startDates[S.t] = {});
  if (sd) m[name] = sd; else delete m[name];
  rebuildStudents();
}

/** 📅 시작일 저장 — 화면 먼저(낙관적), 서버 apiStudentStartDate, 실패면 되돌림 */
function saveStudentStartDate(name, sd, done){
  var t = S.t;
  var prev = startDateOf(name, t);
  var val = String(sd == null ? '' : sd).trim();
  setStartDateLocal(name, val);
  if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
  try { renderRows(); } catch(eR) {}
  call('apiStudentStartDate', [{ teacher: t, name: name, startDate: val }], function(res){
    if (!res || !res.ok){
      setStartDateLocal(name, prev);
      if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
      try { renderRows(); } catch(eR2) {}
      toast('수업 시작일 저장 실패: ' + ((res && res.message) || '알 수 없는 오류'), true);
      if (done) done(false);
      return;
    }
    if (res.startDates) S.startDates = res.startDates;
    else setStartDateLocal(name, res.startDate || '');
    if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
    try { renderRows(); } catch(eR3) {}
    toast(val ? ('📅 ' + name + ' 학생 수업 시작일을 ' + startDateLbl(val) + '로 정했습니다. 그 전 날짜의 수업 목록에는 나오지 않습니다.')
              : ('📅 ' + name + ' 학생 수업 시작일을 지웠습니다. 이제 모든 날짜에 나옵니다.'));
    if (done) done(true);
  }, function(err){
    setStartDateLocal(name, prev);
    if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
    try { renderRows(); } catch(eR4) {}
    toast('수업 시작일 저장 실패: ' + (err && err.message ? err.message : err), true);
    if (done) done(false);
  });
}

/** 📅 시작일 배지를 누르면 그 줄 안에 편집칸(input type=date + 저장·지우기·취소)을 펼칩니다 */
function rsdCloseEdit(){
  $$('.rsdedit').forEach(function(b){ if (b.parentNode) b.parentNode.removeChild(b); });
  $$('.rrow.sd-editing').forEach(function(r){ r.classList.remove('sd-editing'); });
}
function rsdOpenEdit(row, name){
  var wasOpen = !!(row && row.querySelector('.rsdedit'));
  rsdCloseEdit();
  if (wasOpen) return;   // 같은 배지를 다시 누르면 접기
  var sd = startDateOf(name);
  var box = document.createElement('div');
  box.className = 'rsdedit';
  box.dataset.rsdname = name;
  box.innerHTML =
    '<span class="lbl">📅 ' + esc(name) + ' 수업 시작일</span>' +
    '<input type="date" class="rsdin" value="' + esc(sd) + '" aria-label="' + esc(name) + ' 수업 시작일">' +
    '<button type="button" class="rsdbtn ok" data-rsdact="save">저장</button>' +
    '<button type="button" class="rsdbtn clr" data-rsdact="clear">지우기</button>' +
    '<button type="button" class="rsdbtn" data-rsdact="cancel">취소</button>' +
    '<span class="rsdhint">비우고 저장하면 시작일을 지웁니다</span>';
  row.appendChild(box);
  row.classList.add('sd-editing');
  try { if (typeof dtpSyncAll === 'function') dtpSyncAll(); } catch(eD) {}
}
function rsdActClick(box, row, act){
  var name = (box && box.dataset.rsdname) || (row && row.dataset.name) || '';
  if (!name) return;
  if (act === 'cancel'){ rsdCloseEdit(); return; }
  var inp = box ? box.querySelector('input.rsdin') : null;
  if (act === 'clear'){ saveStudentStartDate(name, '', function(ok){ if (ok) rsdCloseEdit(); }); return; }
  if (act === 'save'){
    var v = inp ? String(inp.value || '').trim() : '';
    saveStudentStartDate(name, v, function(ok){ if (ok) rsdCloseEdit(); });
  }
}

/* ───── ⇄ 선생님 반 이동 (명단 관리 하단 접힘 섹션) ───── */
var RSM = { open: false, busy: false, confirmName: '', confirmTo: '', timer: null };

function rsmEligible(){ return rosterOrder(); }
function rsmTargets(){
  var ts = (S.teachers && S.teachers.length) ? S.teachers : ((typeof ttTeacherList === 'function') ? ttTeacherList() : []);
  return (ts || []).filter(function(t){ return t && t !== S.t; });
}
function rsmSelName(){ var s = $('#rtmStu'); return s ? String(s.value || '') : ''; }
function rsmSelTo(){ var s = $('#rtmTo'); return s ? String(s.value || '') : ''; }
function rsmMsg(html, cls){
  var el = $('#rtmMsg');
  if (!el) return;
  el.className = 'rtmmsg' + (cls ? ' ' + cls : '');
  el.innerHTML = html || '';
}
function rsmPaintGo(){
  var b = $('#rtmGo');
  if (!b) return;
  var nm = rsmSelName(), to = rsmSelTo();
  var conf = !!RSM.confirmName && RSM.confirmName === nm && RSM.confirmTo === to;
  b.disabled = RSM.busy || !nm || !to;
  b.classList.toggle('confirm', conf);
  b.textContent = conf ? '⇄ 정말 이동' : '⇄ 반 이동';
}
function rsmResetConfirm(){
  RSM.confirmName = ''; RSM.confirmTo = '';
  if (RSM.timer){ clearTimeout(RSM.timer); RSM.timer = null; }
}
/** ⇄ 반 이동 섹션 그리기 — 접힘/펼침 · 학생(검색 거름)·다른 선생님 목록 */
function rsmPaint(){
  var body = $('#rtmBody');
  if (!body) return;
  body.classList.toggle('hidden', !RSM.open);
  var ar = $('#rtmAr');
  if (ar) ar.textContent = RSM.open ? '▾' : '▸';
  var tg = $('#rtmToggle');
  if (tg) tg.setAttribute('aria-expanded', RSM.open ? 'true' : 'false');
  var fromLbl = $('#rtmFromLbl');
  if (fromLbl) fromLbl.textContent = '(' + (S.t || '') + ' 선생님 반)';
  var sel = $('#rtmStu');
  if (sel){
    var q = ($('#rtmSearch') && $('#rtmSearch').value) || '';
    var names = rsmEligible().filter(function(n){ return mpMatch(n, q); });
    var cur = sel.value;
    sel.innerHTML = names.length
      ? names.map(function(n){ return '<option value="' + esc(n) + '">' + esc(n) + '</option>'; }).join('')
      : '<option value="">(맞는 학생 없음)</option>';
    if (names.indexOf(cur) >= 0) sel.value = cur;
    else if (names.length) sel.value = names[0];
    else sel.value = '';
  }
  var to = $('#rtmTo');
  if (to){
    var ts = rsmTargets();
    var curT = to.value;
    to.innerHTML = ts.length
      ? ts.map(function(t){ return '<option value="' + esc(t) + '">' + esc(t) + ' 선생님</option>'; }).join('')
      : '<option value="">(다른 선생님이 없습니다)</option>';
    if (ts.indexOf(curT) >= 0) to.value = curT;
    else if (ts.length) to.value = ts[0];
    else to.value = '';
  }
  rsmPaintGo();
}
function rsmToggleOpen(){
  RSM.open = !RSM.open;
  rsdCloseEdit();
  rsmPaint();
  if (!RSM.open) rsmResetConfirm();
  rsmMsg('');
  rsmPaintGo();
}
/** ⇄ 반 이동 — 첫 클릭은 확인(한 번 더), 두 번째 클릭에 apiMoveStudentTeacher 호출 */
function rsmGo(){
  if (RSM.busy) return;
  var name = rsmSelName(), to = rsmSelTo();
  var from = S.t;
  if (!name){ rsmMsg('옮길 학생을 골라 주세요.', 'warn'); return; }
  if (!to){ rsmMsg('이동할 선생님을 골라 주세요.', 'warn'); return; }
  var recEl = $('#rtmRecords');
  var moveRec = recEl ? !!recEl.checked : true;
  var isConf = RSM.confirmName === name && RSM.confirmTo === to;
  if (!isConf){
    RSM.confirmName = name; RSM.confirmTo = to;
    if (RSM.timer) clearTimeout(RSM.timer);
    RSM.timer = setTimeout(function(){ rsmResetConfirm(); rsmPaintGo(); rsmMsg(''); }, 5000);
    rsmPaintGo();
    rsmMsg('⚠️ <b>' + esc(name) + '</b> 학생을 <b>' + esc(from) + ' → ' + esc(to) + '</b> 선생님 반으로 옮깁니다' +
      (moveRec ? ' (누적기록·특강일정·보강예약·교재진도·자료함·출력보관도 함께)' : ' (학생 줄만 · 기존 기록은 ' + esc(from) + ' 선생님 반에 그대로)') +
      ' — 한 번 더 누르면 실행됩니다.', 'warn');
    return;
  }
  rsmResetConfirm();
  RSM.busy = true;
  rsmPaintGo();
  rsmMsg('옮기는 중…');
  call('apiMoveStudentTeacher', [{ teacher: from, name: name, toTeacher: to, moveRecords: moveRec }], function(res){
    RSM.busy = false;
    if (!res || !res.ok){
      rsmPaintGo();
      rsmMsg('반 이동 실패: ' + esc((res && res.message) || '알 수 없는 오류'), 'err');
      toast('반 이동 실패: ' + ((res && res.message) || '알 수 없는 오류'), true);
      return;
    }
    rsmApplySnapshot(res);
    var mv = res.moved || {};
    var parts = [];
    if (mv.records) parts.push('누적기록 ' + mv.records + '건');
    if (mv.sched) parts.push('특강일정 ' + mv.sched + '건');
    if (mv.extras) parts.push('보강예약 ' + mv.extras + '건');
    if (mv.noteProg) parts.push('교재진도 ' + mv.noteProg + '건');
    if (mv.files) parts.push('자료함 ' + mv.files + '건');
    if (mv.printed) parts.push('출력보관 ' + mv.printed + '건');
    var recTxt = res.moveRecords
      ? (parts.length ? ' · 함께 옮긴 기록: ' + parts.join(' · ') : ' · 함께 옮길 기록은 없었습니다')
      : ' · 기록은 옮기지 않았습니다';
    if (mv.schedSkipped) recTxt += ' · 특강일정 ' + mv.schedSkipped + '건은 ' + esc(to) + ' 선생님 반에 같은 날짜가 이미 있어 건너뛰었습니다';
    rsmMsg('✅ <b>' + esc(name) + '</b> 학생을 <b>' + esc(from) + ' → ' + esc(to) + '</b> 선생님 반으로 옮겼습니다.' + recTxt, 'ok');
    toast('✅ ' + name + ' 학생을 ' + to + ' 선생님 반으로 옮겼습니다.');
    try {
      if (typeof histRefreshQuiet === 'function'){
        histRefreshQuiet(S.t, function(){
          if (to !== S.t && typeof histRefreshQuiet === 'function'){ try { histRefreshQuiet(to); } catch(eH2) {} }
        });
      }
    } catch(eH) {}
  }, function(err){
    RSM.busy = false;
    rsmPaintGo();
    rsmMsg('반 이동 실패: ' + esc((err && err.message) ? err.message : String(err)), 'err');
    toast('반 이동 실패: ' + ((err && err.message) ? err.message : err), true);
  });
}
/** ⇄ 반 이동 응답(모든 선생님 스냅샷)을 화면 상태에 반영 */
function rsmApplySnapshot(res){
  if (!res) return;
  if (res.days) S.allDays = res.days;
  if (res.slots) S.slots = res.slots;
  if (res.orders) S.orders = res.orders;
  if (res.schools) S.schools = res.schools;
  if (res.statuses) S.statuses = res.statuses;
  if (res.specials) S.special = res.specials;
  if (res.startDates) S.startDates = res.startDates;
  var d = S.allDays[S.t] || {};
  DAYS.forEach(function(x){ S.days[x] = (d[x] || []).slice(); });
  S.recs = (S.byT[S.t] || []).slice();
  rebuildStudents();
  sortDaysByOrder();
  rebuildIndex();
  fillDatalist();
  try { paintSlotF(); } catch(e1) {}
  try { renderRows(); } catch(e2) {}
  try { paintTT(); } catch(e3) {}
  try { if (!$('#view-msg').classList.contains('hidden')) renderMsg(); } catch(e4) {}
  try { if (typeof paintTTAllList === 'function') paintTTAllList(); } catch(e5) {}
  try { updateHeader(); } catch(e6) {}
  if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
  scheduleRowsRefresh();
}

/* ═══════════════ v125 · 🔐 역할 화면 분리(원장 / 선생님) + 🔒 선생님·PIN 관리 ═══════════════
 *  - 원장(admin): 기존 화면 그대로 + 명단 관리 안 🔒 선생님·PIN 관리 접힘 섹션.
 *  - 선생님(teacher): 본인 반 전용 — 상단 선택기 고정 · '내 반 전용' 배지 ·
 *    📝 할일 · 🎯 예비생·상담 · ⇄ 반 이동 · 🔒 선생님·PIN 관리 · 시트 열기 · 선생님 추가/이름 수정 숨김.
 *    (화면 숨김일 뿐, 실제 데이터 격리·쓰기 차단은 전부 서버가 합니다) */
function paintRoleUi(){
  var isT = (typeof authIsTeacher === 'function') && authIsTeacher();
  var show = function(sel, on){
    var el = $(sel); if (!el) return;
    if (on) el.classList.remove('hidden'); else el.classList.add('hidden');
  };
  show('#btnTeacherAdd', !isT);
  show('#btnTeacherRename', !isT);
  show('#btnTeacherDelete', !isT);          // v152 — 🗑️ 선생님 삭제 (원장 전용)
  show('#btnRosterTeacherDelete', !isT);    // v152 — 🗑️ 선생님 삭제 (명단 관리 머리 · 원장 전용)
  show('#sheetLink', !isT);
  show('#tabTodo', !isT);
  if (isT && typeof CURTAB !== 'undefined' && CURTAB === 'todo'){ try { showTab('input'); } catch(e0) {} }
  show('#rtabPros', !isT);
  show('#rtMove', !isT);
  show('#pinSection', !isT);
  var rb = $('#roleBadge');
  if (rb){
    rb.classList.remove('hidden');
    rb.textContent = isT ? '내 반 전용' : '원장';
    if (isT) rb.classList.add('teacher'); else rb.classList.remove('teacher');
    rb.title = isT ? '내 반 전용 — 내 반 학생과 기록만 보입니다' : '원장 — 모든 반과 선생님·PIN 관리';
  }
  var sel = $('#teacherSel');
  if (sel){
    sel.disabled = !!isT;
    sel.title = isT ? '내 반 전용 — 본인 반으로 고정되어 있습니다' : '선생님을 바꾸면 그 선생님 반 학생과 기록만 보입니다';
  }
  if (!isT) pinPaint();
}

var PINMG = { open: false, busy: false, msg: '', msgKind: '', confirmName: '' };

function pinMsgShow(text, kind){
  PINMG.msg = text || ''; PINMG.msgKind = kind || '';
  var el = $('#pinMsg');
  if (!el) return;
  el.innerHTML = text || '';
  el.className = 'pinmsg' + (kind ? ' ' + kind : '');
}

/** 선생님·PIN 관리 목록 그리기 — 정현·민지애 원장 배지 · 추가 선생님 PIN 재설정/삭제 */
function pinPaint(){
  if (typeof authIsAdmin === 'function' && !authIsAdmin()) PINMG.open = false;
  var body = $('#pinBody'); if (body) body.classList.toggle('hidden', !PINMG.open);
  var ar = $('#pinAr'); if (ar) ar.textContent = PINMG.open ? '▾' : '▸';
  var tg = $('#pinToggle'); if (tg && tg.setAttribute) tg.setAttribute('aria-expanded', PINMG.open ? 'true' : 'false');
  var list = $('#pinList'); if (!list) return;
  var meta = S.teachersMeta || [];
  if (!meta.length){ list.innerHTML = '<div class="pinnone">선생님 목록을 불러오는 중…</div>'; return; }
  list.innerHTML = meta.map(function(m){
    var isAdm = (m.role === 'admin');
    var h = '<div class="pinrow ' + (isAdm ? 'admin' : 'teacher') + '" data-name="' + esc(m.name) + '">';
    h += '<span class="pinname">' + esc(m.name) + '</span>';
    h += '<span class="pbadge ' + (isAdm ? 'admin' : 'teacher') + '">' + (isAdm ? '원장' : '선생님') + '</span>';
    if (isAdm){
      h += '<span class="pinst on">공용 PIN</span>';
    } else {
      h += '<span class="pinst' + (m.hasPin ? ' on' : '') + '">' + (m.hasPin ? 'PIN 있음' : 'PIN 없음') + '</span>';
      h += '<input class="pinin" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="새 4자리 PIN" aria-label="' + esc(m.name) + ' 새 4자리 PIN">';
      h += '<button type="button" class="btn ghost mini pinsave" data-pinact="save" data-name="' + esc(m.name) + '">PIN 재설정</button>';
      h += '<button type="button" class="btn ghost mini pindel' + (PINMG.confirmName === m.name ? ' confirm' : '') + '" data-pinact="del" data-name="' + esc(m.name) + '">' + (PINMG.confirmName === m.name ? '정말 삭제' : '삭제') + '</button>';
    }
    h += '</div>';
    return h;
  }).join('');
  pinMsgShow(PINMG.msg, PINMG.msgKind);
}

function pinToggle(){
  if (typeof authIsAdmin === 'function' && !authIsAdmin()) return;
  PINMG.open = !PINMG.open;
  PINMG.confirmName = '';
  pinMsgShow('', '');
  pinPaint();
  if (PINMG.open) pinLoad();
}

/** 최신 선생님 메타 불러오기 (원장 전용 API) */
function pinLoad(){
  if (typeof authIsAdmin === 'function' && !authIsAdmin()) return;
  call('apiTeacherList', [], function(res){
    if (!res || !res.ok) return;
    if (res.teachersMeta) S.teachersMeta = res.teachersMeta.slice();
    if (res.teachers && res.teachers.length && authIsAdmin()){ S.teachers = res.teachers.slice(); paintTeacherSel(); }
    pinPaint();
  }, function(err){ pinMsgShow('선생님 목록을 불러오지 못했습니다: ' + esc((err && err.message) || err), 'err'); });
}

function pinAdd(){
  if (typeof authIsAdmin === 'function' && !authIsAdmin()) return;
  if (PINMG.busy) return;
  var nameEl = $('#pinNewName'), pinEl = $('#pinNewPin');
  var name = String((nameEl && nameEl.value) || '').trim();
  var pin = String((pinEl && pinEl.value) || '').replace(/\s+/g, '');
  if (!name){ pinMsgShow('새 선생님 이름을 입력해 주세요.', 'warn'); if (nameEl) nameEl.focus(); return; }
  if (!/^\d{4}$/.test(pin)){ pinMsgShow('PIN 은 숫자 4자리로 입력해 주세요.', 'warn'); if (pinEl) pinEl.focus(); return; }
  pinSave(name, pin, true);
}

/** PIN 저장 — apiSaveTeacherPin (새 선생님이면 추가 · 있으면 PIN 재설정) */
function pinSave(name, pin, isNew){
  if (typeof authIsAdmin === 'function' && !authIsAdmin()) return;
  if (PINMG.busy) return;
  PINMG.busy = true;
  call('apiSaveTeacherPin', [{ name: name, pin: pin }], function(res){
    PINMG.busy = false;
    if (!res || !res.ok){
      var m = (res && res.message) || '저장하지 못했습니다.';
      pinMsgShow(esc(m), 'err');
      toast(m, true);
      return;
    }
    if (res.teachersMeta) S.teachersMeta = res.teachersMeta.slice();
    if (res.teachers && res.teachers.length && authIsAdmin()){ S.teachers = res.teachers.slice(); paintTeacherSel(); }
    PINMG.confirmName = '';
    if (isNew){ var n = $('#pinNewName'); if (n) n.value = ''; var p = $('#pinNewPin'); if (p) p.value = ''; }
    pinPaint();
    pinMsgShow('🔒 ' + esc(name) + ' 선생님 ' + (isNew ? '추가 · PIN 설정 완료' : 'PIN 재설정 완료'), 'ok');
    toast(name + (isNew ? ' 선생님을 추가했습니다.' : ' 선생님 PIN 을 바꿨습니다.'));
  }, function(err){
    PINMG.busy = false;
    var m = (err && err.message) || String(err);
    pinMsgShow('저장하지 못했습니다: ' + esc(m), 'err');
    toast('저장하지 못했습니다: ' + m, true);
  });
}

/** 선생님 삭제 — 첫 클릭은 확인(한 번 더), 두 번째 클릭에 apiTeacherRemove */
function pinDeleteClick(name){
  if (typeof authIsAdmin === 'function' && !authIsAdmin()) return;
  if (PINMG.busy) return;
  if (PINMG.confirmName !== name){
    PINMG.confirmName = name;
    pinPaint();
    pinMsgShow('⚠️ <b>' + esc(name) + '</b> 선생님을 삭제하려면 <b>정말 삭제</b>를 한 번 더 누르세요. (학생·기록이 남아 있으면 삭제할 수 없습니다)', 'warn');
    return;
  }
  PINMG.confirmName = '';
  PINMG.busy = true;
  call('apiTeacherRemove', [{ name: name }], function(res){
    PINMG.busy = false;
    if (!res || !res.ok){
      pinPaint();
      var m = (res && res.message) || '삭제하지 못했습니다.';
      pinMsgShow(esc(m), 'err');
      toast(m, true);
      return;
    }
    if (res.teachers){ S.teachers = res.teachers.slice(); }
    S.teachersMeta = (S.teachersMeta || []).filter(function(m){ return m.name !== name; });
    if (authIsAdmin() && S.teachers.length && S.teachers.indexOf(S.t) < 0){ try { setTeacher(S.teachers[0]); } catch(eT) {} }
    paintTeacherSel();
    pinPaint();
    pinMsgShow('🗑️ ' + esc(name) + ' 선생님을 삭제했습니다.', 'ok');
    toast(name + ' 선생님을 삭제했습니다.');
    pinLoad();
  }, function(err){
    PINMG.busy = false;
    pinPaint();
    pinMsgShow('삭제하지 못했습니다: ' + esc((err && err.message) || err), 'err');
  });
}

/* ═══════════════ v152 · 🗑️ 선생님 삭제 (원장 전용 · 배정 학생 0명일 때만) ═══════════════
 *  · 상단 선생님 바의 `🗑️ 선생님 삭제`(#btnTeacherDelete) · 명단 관리 머리의 같은 버튼(#btnRosterTeacherDelete)
 *    → 지금 선택된 선생님(S.t)을 확인 모달(#teacherDeleteModal) 안에서 삭제합니다.
 *  · 원장(admin)만 보이고 누를 수 있습니다(선생님 계정은 버튼 숨김 + 서버도 forbidden).
 *  · 본인 계정(선생님DB 첫 줄 · 기본 선생님)은 「자기 자신은 삭제할 수 없습니다.」
 *  · 학생DB에 배정된 학생(재원생·신입생·휴원생)이 1명이라도 있으면 차단 안내
 *    → 「배정된 학생 N명이 있어요. 먼저 명단 관리에서 다른 선생님으로 옮긴 뒤 삭제해 주세요.」
 *  · 배정 학생 0명이면 확인 모달 → apiTeacherDelete({name}) → 선생님DB 행만 삭제(과거 기록 시트는 그대로). */
var TDELST = { open: false, name: '', blocked: false, busy: false, err: '' };

/** 그 선생님 반에 배정된 학생 이름 목록 — 요일 명단 · 신입/휴원 상태 · 수업 시작일 · 반 순서를 합칩니다 (v37·v114) */
function teacherStudentsOf(name){
  var seen = {}, out = [];
  var add = function(n){ if (n && !seen[n]){ seen[n] = 1; out.push(n); } };
  var ad = (S.allDays || {})[name] || {};
  DAYS.forEach(function(d){ (ad[d] || []).forEach(add); });
  if (name === S.t){ DAYS.forEach(function(d){ ((S.days || {})[d] || []).forEach(add); }); }
  Object.keys((S.statuses || {})[name] || {}).forEach(add);
  Object.keys((S.startDates || {})[name] || {}).forEach(add);
  ((S.orders || {})[name] || []).forEach(add);
  return out;
}

/** 본인 계정인가 — 선생님DB 첫 줄(기본 선생님 = 지금 로그인한 원장 본인 자리) */
function teacherIsSelf(name){
  return !!(S.teachers && S.teachers.length && name === S.teachers[0]);
}

/** 역할('admin'|'teacher') — teachersMeta 에 없으면 '' */
function teacherRoleOf(name){
  var meta = S.teachersMeta || [];
  for (var i = 0; i < meta.length; i++) if (meta[i].name === name) return meta[i].role || '';
  return '';
}

/** 삭제 가능 여부 · 안내 문구 — 본인 → 배정 학생 → 원장 계정 순서로 막고, 아니면 확인 문구 */
function teacherDeleteInfo(name){
  name = name || S.t || '';
  if (!name) return { blocked: true, kind: 'none', count: 0, who: '', msg: '선생님을 먼저 골라 주세요.', sub: '' };
  var who = name + ' 선생님';
  if (teacherIsSelf(name)){
    return { blocked: true, kind: 'self', count: 0, who: who, msg: '자기 자신은 삭제할 수 없습니다.',
      sub: '지금 로그인한 원장 본인 계정이라 목록에서 지울 수 없습니다.' };
  }
  var n = teacherStudentsOf(name).length;
  if (n > 0){
    return { blocked: true, kind: 'students', count: n, who: who,
      msg: '배정된 학생 ' + n + '명이 있어요. 먼저 명단 관리에서 다른 선생님으로 옮긴 뒤 삭제해 주세요.',
      sub: who + ' 반에 학생이 남아 있으면 삭제할 수 없습니다. (재원생·신입생·휴원생 모두)' };
  }
  if (teacherRoleOf(name) === 'admin'){
    return { blocked: true, kind: 'admin', count: 0, who: who, msg: name + ' 선생님은 원장 계정이라 삭제할 수 없습니다.',
      sub: '원장 계정은 실수로 잠기지 않게 삭제를 막아 두었습니다.' };
  }
  return { blocked: false, kind: 'ok', count: 0, who: who, msg: name + ' 선생님을 목록에서 삭제할까요?',
    sub: '(배정 학생 0명 · 과거 기록은 그대로 남습니다)' };
}

function teacherDeletePaint(){
  var info = teacherDeleteInfo(TDELST.name);
  TDELST.blocked = !!(info.blocked || TDELST.err);
  var whoEl = $('#teacherDeleteWho'), msgEl = $('#teacherDeleteMsg'), subEl = $('#teacherDeleteSub');
  var ok = $('#btnTeacherDeleteOk'), cancel = $('#btnTeacherDeleteCancel'), box = $('#teacherDeleteBox');
  if (whoEl) whoEl.innerHTML = info.who ? ('<span class="tdelname">' + esc(info.who) + '</span>' +
    (info.blocked ? '<span class="tdelbadge">삭제 불가</span>' : '<span class="tdelbadge ok">삭제 가능</span>')) : '';
  if (TDELST.err){
    if (msgEl) msgEl.innerHTML = esc(TDELST.err);
    if (subEl) subEl.innerHTML = '';
  } else {
    if (msgEl) msgEl.innerHTML = esc(info.msg);
    if (subEl) subEl.innerHTML = esc(info.sub);
  }
  if (box) box.className = 'tdelbox ' + ((TDELST.blocked || TDELST.err) ? 'blocked' : 'ok') + (info.kind ? ' k-' + info.kind : '');
  if (ok){
    if (TDELST.blocked || TDELST.err) ok.classList.add('hidden'); else ok.classList.remove('hidden');
    ok.disabled = false; ok.textContent = '🗑️ 삭제';
  }
  if (cancel) cancel.textContent = (TDELST.blocked || TDELST.err) ? '닫기' : '취소';
  if (ok && TDELST.open && !TDELST.blocked && !TDELST.err){ try { if (typeof ok.focus === 'function') ok.focus(); } catch(eFD){} }
}

function openTeacherDelete(name){
  if (typeof authIsAdmin === 'function' && !authIsAdmin()){ toast('원장님만 선생님을 삭제할 수 있습니다.', true); return; }
  var nm = String(name || S.t || '').trim();
  if (!nm){ toast('선생님을 먼저 골라 주세요.', true); return; }
  TDELST.open = true; TDELST.name = nm; TDELST.busy = false; TDELST.err = '';
  teacherDeletePaint();
  var m = $('#teacherDeleteModal'); if (m) m.classList.remove('hidden');
}

function closeTeacherDelete(){
  TDELST.open = false; TDELST.busy = false; TDELST.err = '';
  var m = $('#teacherDeleteModal'); if (m) m.classList.add('hidden');
}

/** 🗑️ 삭제 실행 — 확인 모달의 「🗑️ 삭제」 버튼 → apiTeacherDelete({name}) */
function confirmTeacherDelete(){
  if (!TDELST.open || TDELST.blocked || TDELST.busy || TDELST.err) return;
  if (typeof authIsAdmin === 'function' && !authIsAdmin()) return;
  var name = TDELST.name;
  var btn = $('#btnTeacherDeleteOk');
  TDELST.busy = true;
  if (btn){ btn.disabled = true; btn.textContent = '삭제 중…'; }
  call('apiTeacherDelete', [{ name: name }], function(res){
    TDELST.busy = false;
    if (!res || !res.ok){
      if (btn){ btn.disabled = false; btn.textContent = '🗑️ 삭제'; }
      var m = (res && res.message) || '삭제하지 못했습니다.';
      TDELST.err = m; TDELST.blocked = true;
      teacherDeletePaint();
      toast(m, true);
      return;
    }
    applyTeacherDeletedLocal(name, res);
    closeTeacherDelete();
    var h = (res && res.history) || {};
    var hist = (h.records || 0) + (h.special || 0) + (h.miracle || 0);
    toast(name + ' 선생님을 삭제했습니다.' + (hist ? ' (과거 기록 ' + hist + '건은 그대로 남아 있습니다)' : ''));
  }, function(err){
    TDELST.busy = false;
    if (btn){ btn.disabled = false; btn.textContent = '🗑️ 삭제'; }
    var m = '삭제하지 못했습니다: ' + ((err && err.message) || err);
    TDELST.err = m; TDELST.blocked = true;
    teacherDeletePaint();
    toast(m, true);
  });
}

/** 서버에서 지워진 뒤 화면 캐시 정리 — 선생님 목록·메모리 캐시에서만 빼고, 과거 기록 시트는 그대로 둡니다 */
function applyTeacherDeletedLocal(name, res){
  var list = (res && res.teachers && res.teachers.length) ? res.teachers.slice()
    : (S.teachers || []).filter(function(t){ return t !== name; });
  S.teachers = list;
  if (S.teachersMeta) S.teachersMeta = S.teachersMeta.filter(function(m){ return m.name !== name; });
  [S.allDays, S.orders, S.slots, S.statuses, S.startDates, S.sum, S.adj, S.byT].forEach(function(obj){
    if (obj && Object.prototype.hasOwnProperty.call(obj, name)) delete obj[name];
  });
  if (S.specialSched && S.specialSched[name]) delete S.specialSched[name];
  if (Object.prototype.toString.call(S.miracleSched) === '[object Array]') S.miracleSched = S.miracleSched.filter(function(x){ return x.teacher !== name; });
  if (S.ttF === name) S.ttF = '전체';
  var wasCur = (S.t === name);
  if (wasCur && S.teachers.length && S.teachers.indexOf(S.t) < 0){ try { setTeacher(S.teachers[0]); } catch(eT) {} }
  paintTeacherSel();
  if (typeof pinPaint === 'function') pinPaint();
  if (!wasCur){ renderRows(); buildLookup(); fillDatalist(); }
  if (!$('#rosterModal').classList.contains('hidden')) renderRoster();
}
