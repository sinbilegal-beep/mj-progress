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
  paintNewSchoolSel();
  S.rosterNewOpen = true;    // v37 — 모달을 열면 🌱 신입생은 펼치고 ⏸️ 휴원생은 접습니다
  S.rosterWonOpen = false;
  renderRoster();
  paintSpMode();             // v55 — ❄️ 방학특강 모드 스위치 상태
  spPaintDirty();            // v56 — «변경 N명 · 닫으면 저장»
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
  // 반 순서(순서 열)대로 — 요일 배정 학생이 먼저, 명단 밖 학생은 뒤에 (v20)
  var rank = orderRank();
  order.sort(function(a, b){
    var ra = rank[a] === undefined ? 1e9 : rank[a];
    var rb = rank[b] === undefined ? 1e9 : rank[b];
    return ra - rb;
  });
  return order;
}

/** 명단 관리 한 줄 — 번호 · 이름 · 요일 칩(요일+시간) · 기록 수 · (비배정이면) 신입/휴원 칩 · 제외
 *  v55 — 방학특강 모드가 켜져 있으면 이름 아래에 ❄️ 특강 설정 한 줄을 더 그립니다. */
function rosterRowEl(name, no){
  var days = daysOf(name);
  var st = statOf(name);
  var row = document.createElement('div');
  row.className = 'rrow';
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
    '<span class="rsp">' + (days.length ? '' : statusChipHtml(name)) + '</span>' +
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
      school: job.school, grade: job.grade, status: job.status, purge: job.purge }], function(res){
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
  // v37 — 요일을 고르지 않고 추가하면 🌱 신입생으로 (나중에 요일을 넣으면 재원생으로 올라갑니다)
  if (!days.length){
    setStatusLocal(nm, '신입');
    if (nSch || nGr) setSchoolLocal(nm, nSch, nGr);
    S.orders[S.t] = (S.orders[S.t] || []).filter(function(x){ return x !== nm; }).concat([nm]);
    renderRoster();
    queueRoster(nm, [], { school: nSch, grade: nGr, status: '신입' });
    scheduleRowsRefresh();
    $('#newName').value = '';
    resetNewSchool();
    fillDatalist();
    toast(nm + ' 님을 🌱 신입생으로 추가했습니다. 요일은 나중에 정할 수 있습니다.');
    return;
  }
  setRosterLocal(nm, days, sm);
  if (nSch || nGr) setSchoolLocal(nm, nSch, nGr);   // v24 — 학교·학년도 함께
  S.orders[S.t] = (S.orders[S.t] || []).filter(function(x){ return x !== nm; }).concat([nm]);   // 새 학생은 맨 뒤 번호 (v20)
  renderRoster();
  queueRoster(nm, days, { school: nSch, grade: nGr });
  scheduleRowsRefresh();
  $('#newName').value = '';
  resetNewSchool();
  fillDatalist();
  var row2 = $$('.rrow').filter(function(r){ return r.dataset.name === nm; })[0];
  if (row2) row2.scrollIntoView({block:'center'});
  var label = days.map(function(d){ return d + (sm[d] ? sm[d] : ''); }).join('·');
  toast(nm + ' 님을 명단에 추가했습니다. (' + label + ')');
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
