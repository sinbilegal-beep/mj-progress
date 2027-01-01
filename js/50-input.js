/* 50-input.js
 * 📋 오늘의 수업 입력 탭 — 시간대 칩 · 줄 그리기 · 저장 · 결석 · 보강
 */
/* ───────────────────────── 입력 탭 ───────────────────────── */
function buildDaySeg(){
  var seg = $('#daySeg');
  seg.innerHTML = '';
  DAYS.forEach(function(d){
    var b = document.createElement('button');
    b.textContent = d; b.dataset.day = d;
    b.addEventListener('click', function(){ setDay(d); });
    seg.appendChild(b);
  });
  buildMsgDaySeg();
  buildMsgSlotF();
}

/* ───── 🕙 시간대 필터 칩 (입력 탭 · 문자 탭) ───── */
/** 시간대별 인원 — {1: 1부 인원, 2: 2부 인원, 0: 미지정} */
function slotCountsOf(entries){
  var c = { 1: 0, 2: 0, 0: 0 };
  entries.forEach(function(e){ c[slotPart(e.s)] += 1; });
  return c;
}
function slotChipHtml(val, label, n, cls, cur, tip){
  return '<button class="mfchip' + (cur === val ? ' on ' + cls : '') + '" data-filter="' + (val === '' ? '미지정' : val) + '" ' +
    'title="' + esc(tip || (label + ' ' + n + '명')) + '">' + esc(label) + '<span class="n">' + n + '</span></button>';
}
function paintSlotF(){
  var wrap = $('#slotF');
  if (!wrap) return;
  S.slotF = slotFForDay(S.slotF, S.day);   // 요일이 바뀌면 이름표도 그 요일 것으로 (v22)
  if (!spMode() && S.slotF === '특강') S.slotF = 'all';   // v55 — 모드를 끄면 특강 화면에서 밖으로
  var L = partLabels(S.day);
  var entries = viewEntries(S.day, S.date);
  var c = slotCountsOf(entries.filter(function(e){ return e.s !== '특강'; }));
  var spN = spMode() ? specialEntries(S.day, S.date).length : 0;   // v55
  var html = slotChipHtml('all', '전체', entries.length, '', S.slotF)
    + slotChipHtml(L[0], L[0], c[1], 's5', S.slotF)
    + slotChipHtml(L[1], L[1], c[2], 's7', S.slotF);
  if (c[0] > 0 || S.slotF === '미지정') html += slotChipHtml('미지정', '미지정', c[0], '', S.slotF);
  if (spMode() && S.day) html += slotChipHtml('특강', '❄️ 특강', spN, 'sp', S.slotF);
  if (spMode() && S.slotF === '특강') html += '<button type="button" class="mfchip spgo" data-spgo="1" title="시간표 탭의 ❄️ 특강 일정표로 이동 — 날짜별로 학생을 넣고 결석·메모를 바꿉니다">❄️ 특강 일정표 열기 →</button>';   // v110
  /* v91 · 1안 — 🖨️ 미출력 N: 오늘 수업 목록 중 결석 저장됨 제외 · 출력됨 배지가 없는 학생만 걸러 보기(누르면 다시 누르거나 전체로 복귀) */
  if (S.day){
    var needN = (typeof prnNeedCount === 'function') ? prnNeedCount() : 0;
    html += '<button type="button" class="mfchip pn' + (S.slotF === '미출력' ? ' on' : '') + '" data-filter="미출력" title="' +
      esc('오늘 출력할 학생만 보기 — 🖨️ 출력됨 배지가 없고 결석 저장되지 않은 학생 ' + needN + '명') + '">🖨️ 미출력<span class="n">' + needN + '</span></button>';
  }
  /* v123 — 📋 과제 미완료 N: 학생별 가장 최근 [과제: …] 태그가 미완료·부분인 학생 목록 모달(#hwModal) 열기 (교사 메모 기준 · 학부모 문자 미노출) */
  var hwN = (typeof hwCount === 'function') ? hwCount() : 0;
  html += '<button type="button" class="mfchip hwlist' + (HWM.open ? ' on' : '') + '" data-hwlist="1" aria-haspopup="dialog" title="' +
    esc('과제 미완료 목록 — 최근 과제 체크가 미완료·부분인 학생 ' + hwN + '명을 날짜·과제 내용과 함께 모아 봅니다') + '">📋 과제 미완료<span class="n">' + hwN + '</span></button>';
  html += gsChipHtml('input', 'mfchip');   // v71 — 입력 줄 학년순 정렬 칩
  html += memoChipHtml();                  // v98 — 🔒 교사 메모 열 펼치기/접기 토글 칩 (오늘 메모 있는 학생 수 N 포함)
  wrap.innerHTML = html;
  var all = $('#btnAll');
  if (all) all.textContent = (S.slotF === 'all' ? '전체 일괄 저장' : S.slotF + ' 일괄 저장');
  try { mobFilterBadge(); } catch (eMB) {}   // v103 — 모바일 필터 버튼의 적용 개수 표시도 함께 맞춤
}
/* ═════════════════ v98 · 🔒 교사 메모 열 평소 접기 (화면 전용 · 서버/시트 변경 없음) ═════════════════
 *   · PC(≥769px): 기본 접힘 — 오늘의 수업 입력 표에서 🔒 교사 메모 열(th + td + col)을 display:none 으로 숨기고,
 *     비어 있던 13%(약 182px)를 핵심 4열(지난 수업 · 오늘 진도 · 과제 · 일일테스트)이 나눠 가집니다(CSS `table.grid.memo-off`).
 *   · 상태는 localStorage['mj_memo_open'] === '1' 이면 펼침 — 기본은 접힘('0'/없음). 툴바 필터 줄의 `🔒 교사 메모 N` 칩으로 즉시 전환.
 *   · 숨김은 CSS 뿐이라 textarea 값은 DOM 에 그대로 남습니다 — 접힌 채 선택 저장 · 전체 일괄 저장 · 수정 저장 · Ctrl+Enter 를 해도
 *     기존 교사 메모 값은 절대 지워지거나 빈 문자열로 덮어써지지 않습니다.
 *   · N = 오늘 목록 학생 중 저장된 교사 메모가 있는 학생 수(접혀 있어도 메모 있는 학생을 놓치지 않게 칩에 표시).
 *   · 모바일(≤768px): 접힘 상태에선 빈 교사 메모 칸만 숨기고, 값이 있는 메모(tr.has-memo)는 카드에 그대로 보입니다. */
var MEMO_KEY = 'mj_memo_open';
var MEMO_OPEN = false;
function memoOpenLoad(){
  try { MEMO_OPEN = localStorage.getItem(MEMO_KEY) === '1'; } catch(e){ MEMO_OPEN = false; }
  return MEMO_OPEN;
}
function memoOpenSave(on){
  MEMO_OPEN = !!on;
  try { localStorage.setItem(MEMO_KEY, MEMO_OPEN ? '1' : '0'); } catch(e){}
  return MEMO_OPEN;
}
/** 🔒 교사 메모 칩의 숫자 — 오늘 목록 학생 중 저장된 교사 메모(선생님이 직접 쓴 글)가 있는 학생 수
 *  v134 — [클큐오답] · [오답노트] · [과제] 시스템 태그만 있는 메모는 세지 않습니다. */
function memoCount(){
  var entries = viewEntries(S.day, S.date) || [];
  var seen = {}, n = 0;
  for (var i = 0; i < entries.length; i++){
    var e = entries[i];
    var kind = (e.s === '특강') ? '특강' : '';
    var rec = recOn(e.n, S.date, kind);
    if (!rec || !memoHasUserText(rec.memo)) continue;
    if (seen[e.n]) continue;
    seen[e.n] = 1; n++;
  }
  return n;
}
/** 툴바 필터 줄의 🔒 교사 메모 토글 칩 — 펼치면 on · 메모 있는 학생이 있으면 숫자 N 을 함께 표시 */
function memoChipHtml(){
  var n = memoCount();
  var ttl = (MEMO_OPEN ? '🔒 교사 메모 열 접기' : '🔒 교사 메모 열 펼치기') +
    ' — 학부모 비공개 · 오늘 저장된 메모 ' + n + '명';
  return '<button type="button" class="mfchip memo' + (MEMO_OPEN ? ' on' : '') + '" data-memotog="1" aria-pressed="' +
    (MEMO_OPEN ? 'true' : 'false') + '" title="' + esc(ttl) + '">' +
    '<span class="ml-f">🔒 교사 메모</span><span class="ml-s">🔒 메모</span>' +
    (n > 0 ? '<span class="n">' + n + '</span>' : '') + '</button>';
}
/** 표에 지금 상태를 반영 — 접힘이면 table.grid.memo-off (열 숨김 + 핵심 4열 확장) · 펼치면 제거 */
function memoApply(){
  var tbl = $('#inputGrid');
  if (tbl && tbl.classList) tbl.classList.toggle('memo-off', !MEMO_OPEN);
  var b = $('#slotF [data-memotog]');
  if (b && b.setAttribute) b.setAttribute('aria-pressed', MEMO_OPEN ? 'true' : 'false');
  if (MEMO_OPEN) $$('#tbody tr:not(.grprow)').forEach(autoSizeRow);   // 숨겨 둔 교사 메모 칸 높이를 펼칠 때 다시 잽니다
}
/** 🔒 교사 메모 칩 누름 — 펼침/접힘을 뒤집고 기기에 기억(localStorage['mj_memo_open']) + 칩 글자·상태 갱신 */
function memoToggle(){
  memoOpenSave(!MEMO_OPEN);
  memoApply();
  paintSlotF();
  return MEMO_OPEN;
}
memoOpenLoad();   // 앱을 열 때 기억해 둔 상태(기본 접힘)로 시작

/* ═════════════════ v134 · 🔒 교사 메모에는 선생님이 직접 쓴 글만 (화면 전용 · 서버/시트 변경 없음)
 *   · F열 누적기록 `교사 메모` 에는 선생님이 쓴 글과 앱이 넣은 시스템 태그가 함께 저장됩니다:
 *       [클큐오답: 시험지 | 3, 7, 11] · [오답노트: 시험지 | https://…] · [과제: 완료|부분|미완료]
 *   · v134 부터 교사 메모 textarea 에는 **선생님이 직접 쓴 글(순수 메모)만** 보여 줍니다(접힘·펼침 모두 · 시스템 태그는 절대 표시하지 않음).
 *     시스템 태그는 줄(tr)의 `_memoTags` 에 조용히 보관해 두고, 저장할 때(F열 저장 문자열) 순수 메모 뒤에 다시 합쳐
 *     기존 태그가 절대 날아가거나 유실되지 않게 합니다(무손실 병합 · rowMemoFull / rowMemoSet).
 *   · 접힘(기본) 상태에서는 시스템 태그만 있는 메모를 `tr.has-memo` 로 세지 않아 카드에 교사 메모 칸 자체가 나오지 않습니다.
 *     선생님이 직접 쓴 글이 있을 때만 모바일 카드에 표시되고, 토글을 펼치면 모든 줄의 메모 칸을 편집·확인할 수 있습니다.
 *   · `#dailyModal` 의 오답번호 기록 · 🧹 초기화 · 과제 3칩 같은 시스템 태그 조작은 전체 메모(rowMemoFull)에서
 *     태그만 바꾼 뒤 다시 순수 메모/시스템 태그로 나눠 넣습니다 — 기존 동작(다른 메모 · 다른 태그 보존) 그대로.
 *   · 학부모 문자 · 진도 링크 쪽은 기존 clqStrip 그대로(변경 없음).
 */
var MEMO_SYS_TAG_RE_SRC = '\\[(?:클큐오답|오답노트|과제):[^\\]]*\\]';
/** 메모 글 하나를 순수 메모(text)와 시스템 태그(tags)로 나눕니다 — [{text, tags}] */
function memoSplit(memo){
  var s = String(memo == null ? '' : memo);
  if (!s) return { text: '', tags: '' };
  var tags = [], re = new RegExp(MEMO_SYS_TAG_RE_SRC, 'g');
  var marked = s.replace(re, function(m){ tags.push(m); return '\u0001'; });
  if (!tags.length) return { text: s.replace(/^\s+|\s+$/g, ''), tags: '' };
  var lines = marked.split('\n'), out = [];
  for (var i = 0; i < lines.length; i++){
    var line = lines[i];
    if (line.indexOf('\u0001') >= 0){
      line = line.replace(/\u0001/g, ' ').replace(/[ \t]{2,}/g, ' ').replace(/^ +| +$/g, '');
      if (!line) continue;          // 태그만 있던 줄은 통째로 빠짐
    } else {
      line = line.replace(/[ \t]+$/g, '');
    }
    out.push(line);
  }
  while (out.length && !out[0].trim()) out.shift();
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return { text: out.join('\n'), tags: tags.join('\n') };
}
/** 순수 메모(text)와 시스템 태그(tags)를 다시 F열 저장 문자열로 합칩니다(무손실 병합) */
function memoJoin(text, tags){
  var t = String(text == null ? '' : text).replace(/^\s+|\s+$/g, '');
  var g = String(tags == null ? '' : tags).replace(/^\s+|\s+$/g, '');
  if (!t) return g;
  if (!g) return t;
  return t + '\n' + g;
}
/** 메모 글에서 시스템 태그만 뽑아 배열로 — 순서 그대로 */
function memoTagLines(memo){
  var out = [], s = String(memo == null ? '' : memo), re = new RegExp(MEMO_SYS_TAG_RE_SRC, 'g'), m;
  while ((m = re.exec(s))) out.push(m[0]);
  return out;
}
/** 저장된 교사 메모(F열) 중 선생님이 직접 쓴 순수 메모 글만 — 시스템 태그 제거 */
function memoUserText(memo){ return memoSplit(memo).text; }
/** 선생님이 직접 쓴 교사 메모가 있는지 — 시스템 태그만 있으면 false */
function memoHasUserText(memo){ return !!memoUserText(memo); }
/** 줄의 교사 메모 textarea */
function rowMemoEl(tr){ return (tr && tr.querySelector) ? tr.querySelector('td.memo textarea') : null; }
/** 줄 textarea 에 보이는 순수 메모 글 */
function rowMemoText(tr){ var ta = rowMemoEl(tr); return ta ? String(ta.value || '') : ''; }
/** 줄에 조용히 보관 중인 시스템 태그 */
function rowMemoTags(tr){ return (tr && tr._memoTags != null) ? String(tr._memoTags) : ''; }
/** 줄의 전체 교사 메모(F열 저장 문자열) = 순수 메모 + 보관 중인 시스템 태그(중복 태그는 하나로) */
function rowMemoFull(tr){
  var sp = memoSplit(rowMemoText(tr));
  var tags = memoTagLines(sp.tags), hid = memoTagLines(rowMemoTags(tr));
  for (var i = 0; i < hid.length; i++){ if (tags.indexOf(hid[i]) < 0) tags.push(hid[i]); }
  return memoJoin(sp.text, tags.join('\n'));
}
/** 줄에 전체 교사 메모(F열 저장 문자열)를 넣습니다 — textarea 에는 순수 메모만, 시스템 태그는 `_memoTags` 로 */
function rowMemoSet(tr, full){
  var sp = memoSplit(full);
  if (tr) tr._memoTags = sp.tags;
  var ta = rowMemoEl(tr);
  if (ta) ta.value = sp.text;
  return sp;
}

/* ═════════════════ v103 — 📱 모바일(≤768px) 상단 2줄 · 필터·도구 접기 · 하단 고정 저장 바 (화면 전용 · 서버/시트 변경 없음)
 *   · 상단 1줄: 날짜(라벨 숨김) · 오늘 · 🔍(#mobSearchBtn) · 필터 ▾(#mobFilterBtn) / 2줄: 월~토
 *   · 필터·도구 패널(#slotF · 검색 · 보강 추가 · 보강 관리)은 모바일 기본 닫힘 — #view-input 에 .mob-open 이 있을 때만 CSS 로 보입니다.
 *   · 🔍 을 누르면 패널을 열고 검색칸(#q)에 바로 포커스를 줍니다. 필터 ▾ 은 열기/닫기 토글.
 *   · 필터·검색·학년순·메모 등 기본이 아닌 조건이 켜져 있으면 필터 버튼에 `필터 · N` 표시(.has).
 *   · 저장 바(#btnSel · #btnAll)는 DOM·이벤트를 그대로 두고 모바일 CSS 로만 화면 하단에 고정합니다. */
var MOBOPEN = false;
function mobFilterCount(){
  var n = 0;
  try { if (S.slotF && S.slotF !== 'all') n++; } catch(e1) {}
  try { if (typeof gsOf === 'function' && gsOf('input')) n++; } catch(e2) {}
  var q = $('#q'); if (q && String(q.value || '').trim()) n++;
  try { if (typeof MEMO_OPEN !== 'undefined' && MEMO_OPEN) n++; } catch(e3) {}
  return n;
}
/** 필터 버튼의 표시 — 조건이 켜져 있으면 `.has` + `필터 · N` */
function mobFilterBadge(){
  var b = $('#mobFilterBtn');
  if (!b || !b.classList) return 0;
  var n = mobFilterCount();
  b.classList.toggle('has', n > 0);
  var s = $('#mobFilterN');
  if (s) s.textContent = n > 0 ? (' · ' + n) : '';
  if (b.setAttribute) b.setAttribute('aria-label', n > 0 ? ('필터·도구 펼치기 — 적용 중 ' + n + '개') : '필터·도구 펼치기');
  return n;
}
/** 지금 패널 열림 상태를 화면(#view-input.mob-open) · 버튼 aria 에 반영 */
function mobFilterApply(){
  var v = $('#view-input');
  if (v && v.classList) v.classList.toggle('mob-open', !!MOBOPEN);
  var b = $('#mobFilterBtn');
  if (b && b.setAttribute) b.setAttribute('aria-expanded', MOBOPEN ? 'true' : 'false');
  var s = $('#mobSearchBtn');
  if (s && s.setAttribute) s.setAttribute('aria-expanded', MOBOPEN ? 'true' : 'false');
  mobFilterBadge();
  return !!MOBOPEN;
}
/** 필터 ▾ 토글 (open 을 주면 그 상태로) */
function mobFilterToggle(open){
  MOBOPEN = (open === undefined) ? !MOBOPEN : !!open;
  return mobFilterApply();
}
/** 🔍 — 패널을 열고 검색칸에 바로 포커스 */
function mobSearchOpen(){
  MOBOPEN = true;
  mobFilterApply();
  var q = $('#q');
  if (q){ try { q.focus(); } catch(e1) {} try { if (q.select) q.select(); } catch(e2) {} }
  return true;
}
function mobPanelIsOpen(){ var v = $('#view-input'); return !!(v && v.classList && v.classList.contains('mob-open')); }

function paintDaySeg(){
  $$('#daySeg button').forEach(function(b){ b.classList.toggle('on', b.dataset.day === S.day); });
}
function dateForDay(day, base){
  var d = new Date(String(base || S.date).replace(/-/g,'/'));
  var dow = d.getDay();
  var toMonday = (dow === 0) ? 1 : 1 - dow;
  var monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + toMonday);
  var idx = DAYS.indexOf(day);
  return ymd(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx));
}
/** 서버 호출 없이 0ms 전환 — 캐시에서 바로 그립니다. (v32: 그 날짜 기록이 없으면 apiDay 로 한 번) */
function setDay(day){
  S.day = day;
  S.date = dateForDay(day);
  $('#dateInput').value = S.date;
  paintDaySeg();
  S.slotF = slotFForDay(S.slotF, day);          // 필터도 그 요일 이름표로 (v22)
  if (!$('#extraBar').classList.contains('hidden')){ extraSlotSel = ''; buildExtraSlotChips(); }
  renderRows();
  ensureDay(S.date);
  var first = $('#tbody textarea');
  if (first) first.focus();
}

/* ── v32 지연 로드 — 그 날짜·그 학생 기록만 서버에서 받아 옵니다 ──
 * 경량 부팅은 오늘 기록 + 학생별 직전 1건만 들고 있으므로, 다른 날짜로 가거나
 * 조회 탭에서 지난 달을 열면 그때 필요한 만큼만 받아 캐시에 합칩니다.
 */
function dayLoaded(date, teacher){
  teacher = teacher || S.t;
  if (!S.slim) return true;
  // 오늘·앞으로 날짜는 부팅 데이터(오늘 기록 + 학생별 직전 1건)로 충분합니다.
  if (date && S.today && date >= S.today) return true;
  return !!S.dayLoad[teacher + '|' + date];
}
function ensureDay(date, cb){
  var teacher = S.t;
  if (!date || dayLoaded(date, teacher)){ if (cb) cb(false); return; }
  var k = teacher + '|' + date;
  if (S.dayBusy[k]){ if (cb) cb(false); return; }
  S.dayBusy[k] = 1;
  var revAt = (typeof ROWVER_N !== 'undefined') ? ROWVER_N : 0;
  call('apiDay', [date, teacher], function(res){
    delete S.dayBusy[k];
    if (res && res.ok){
      /* v135 — apiDay 요청 뒤에 새로 저장·입력한 줄(ROWVER > revAt)은 늦게 온 응답으로 덮지 않습니다 */
      var keep = [];
      if (typeof ROWVER !== 'undefined' && typeof rowSaveKey === 'function'){
        (S.byT[teacher] || []).forEach(function(r){
          if (r.date === date && (ROWVER[rowSaveKey(teacher, date, r.name, r.kind)] || 0) > revAt) keep.push(r);
        });
      }
      mergeDay(teacher, date, res);
      keep.forEach(function(r){ applyLocalRec(teacher, date, r.name, r.content, r.note, r.memo, r.test, r.kind); });
      try { if (typeof saveqApplyToCache === 'function') saveqApplyToCache(teacher); } catch(eSQD) {}   // v135 — 임시 보관 중인 변경을 초안으로 다시 얹습니다
      S.dayLoad[k] = 1;
      afterDayLoad(date);
      if (cb) cb(false);
    } else if (cb) cb(true);
  }, function(){ delete S.dayBusy[k]; if (cb) cb(true); });
}
/** apiDay 응답({last, today})을 기록 캐시에 합칩니다(같은 날짜·이름·구분은 새 값으로 교체).
 *  v55 — 특강 기록은 키 끝에 '\u0001특강'이 붙어 옵니다(같은 날 정규·특강을 모두 들을 때). */
function mergeDay(teacher, date, res){
  var list = S.byT[teacher] || (S.byT[teacher] = []);
  var add = [], seen = {};
  function pushKey(key, o, dt){
    if (!o) return;
    var kind = String(key).indexOf('\u0001') >= 0 ? '특강' : '';
    var nm = String(key).split('\u0001')[0];
    add.push({ date: dt, name: nm, content: o.content || '', note: o.note || '',
      memo: o.memo || '', test: o.test || '', teacher: teacher, kind: kind });
  }
  Object.keys(res.today || {}).forEach(function(k){ pushKey(k, res.today[k], date); });
  Object.keys(res.last || {}).forEach(function(k){ var o = res.last[k]; if (o && o.date) pushKey(k, o, o.date); });
  add.forEach(function(a){ seen[a.date + '|' + a.name + '|' + a.kind] = 1; });
  var out = list.filter(function(r){ return !seen[r.date + '|' + r.name + '|' + (r.kind || '')]; });
  add.forEach(function(a){ out.push(a); });
  out.sort(function(x, y){ return x.date < y.date ? 1 : (x.date > y.date ? -1 : 0); });
  S.byT[teacher] = out;
  if (teacher === S.t){ S.recs = out.slice(); rebuildIndex(); rebuildStudents(); }
}
/** 그 날짜 기록을 받아 온 뒤 화면만 다시 그립니다(입력 중 초안은 그대로). */
function afterDayLoad(date){
  if (!date || S.date === date){
    renderRows();
    if (S.current) renderStudent(S.current, true);
  }
  if ((!date || M.date === date) && !$('#view-msg').classList.contains('hidden')) renderMsg();
  if (!$('#view-lookup').classList.contains('hidden')) updateLookupCounts();
  paintTT();
}
function showEmpty(msg){
  var el = $('#emptyDay');
  el.classList.remove('hidden');
  el.textContent = msg;
  $('#tbody').innerHTML = '';
}
/** 빈 반·빈 요일 안내 (버튼 포함) */
function showEmptyBox(html){
  var el = $('#emptyDay');
  el.classList.remove('hidden');
  el.innerHTML = html;
  $('#tbody').innerHTML = '';
}
function emptyStateHtml(){
  var btn = '<button class="btn primary" data-act="openroster">👥 명단 관리 열기</button>';
  if (!S.day){
    return '<div class="emptybox"><div class="big">일요일은 수업이 없습니다.</div>' +
      '<div class="sub">다른 요일을 골라 주세요.</div></div>';
  }
  if (!S.students.length){
    return '<div class="emptybox">' +
      '<div class="big"><span class="tname">' + esc(S.t) + '</span> 선생님 반에 등록된 학생이 없습니다.</div>' +
      '<div class="sub">상단 <b>👥 명단 관리</b>에서 학생을 추가해 주세요.<br>학생을 넣으면 요일별 명단과 오늘의 수업 입력이 바로 열립니다.</div>' +
      btn + '</div>';
  }
  return '<div class="emptybox">' +
    '<div class="big">' + esc(S.day) + '요일 명단이 비어 있습니다.</div>' +
    '<div class="sub"><b>👥 명단 관리</b>에서 ' + esc(S.day) + '요일 학생을 추가해 주세요.</div>' +
    btn + '</div>';
}

/** 🕙 묶음 머리줄 — 요일에 맞는 이름표·아이콘 (v22) */
function groupIcon(rank, day){
  if (rank === 2) return '🕘';
  var s = partLabel(day, rank + 1);
  return s === '10시' ? '🕙' : (s === '12시' ? '🕛' : (s === '7시' ? '🕖' : '🕔'));
}
function groupTitle(rank, day){
  if (rank === 2) return '시간 미지정';
  return partLabel(day, rank + 1) + ' 수업';
}
/** 🕙 1부 · 2부 묶음 머리줄 (표 한 줄 전체) */
function groupRowEl(rank, cnt){
  var tr = document.createElement('tr');
  tr.className = 'grprow g' + (rank === 0 ? '5' : (rank === 1 ? '7' : '0'));
  tr.dataset.grp = String(rank);
  var L = partLabels(S.day);
  var ic = groupIcon(rank, S.day);
  var ttl = groupTitle(rank, S.day);
  var hint = rank === 2 ? '<span class="hint">배지를 누르면 ' + L[0] + '·' + L[1] + '로 바뀝니다</span>' : '';
  tr.innerHTML = '<td colspan="8"><div class="gin"><i class="ic">' + ic + '</i>' +
    '<span class="ttl">' + ttl + '</span><span class="cnt">' + cnt + '명</span>' +
    '<span class="ln"></span>' + hint + '</div></td>';
  return tr;
}
/** ❄️ 특강 묶음 머리줄 (v55) — 정규 수업 묶음과 나란히, 맨 아래에 */
function groupRowSp(cnt){
  var tr = document.createElement('tr');
  tr.className = 'grprow gsp';
  tr.dataset.grp = 'sp';
  tr.innerHTML = '<td colspan="8"><div class="gin"><i class="ic">❄️</i>' +
    '<span class="ttl">방학특강</span><span class="cnt">' + cnt + '명</span>' +
    '<span class="ln"></span><span class="hint">13:00~16:00 · 정규 수업과 따로 저장됩니다</span></div></td>';
  return tr;
}

/* ───── 🕒 보강 바로가기 (v28) ─────
 * 시간표에서 보강을 잡아 두면 그 날짜가 이번 주가 아닐 때가 많습니다(예: 12.18 금·12.19 토).
 * 그럴 때 날짜를 일일이 치지 않아도 한 번에 그 날짜 입력으로 갈 수 있게, 앞으로 잡힌 보강 날짜를 칩으로 보여 줍니다.
 */
function exJumpList(curDate){
  var today = todayYmd(), byDate = {}, order = [];
  function push(date, name, slot, explicit){
    if (!date || date < today) return;
    var nm = String(name == null ? '' : name).trim();
    if (!nm || isXdOf(S.t, date, nm)) return;
    var wd = dayOfDate(date) || '';
    var inReg = rosterHas(S.t, nm, wd);
    if (inReg && !explicit) return;            // 누적기록 기반 보강은 그 요일 정규 명단 학생이면 제외 (기존 그대로)
    if (inReg && extraDoneFor(S.t, date, nm)) return;   // v116 — 같은 날 정규 수업 + 보강이 출석 저장으로 보강완료면 보강 예정에서 뺌
    var arr = byDate[date] || (byDate[date] = []);
    if (!arr.some(function(x){ return x.n === nm; })) arr.push({ n: nm, s: slotForDay(slot || '', wd), mk: inReg });
  }
  Object.keys(S.extra || {}).forEach(function(k){
    var p = k.split('|');
    if (p[0] !== S.t || !p[1]) return;
    (S.extra[k] || []).forEach(function(x){ push(p[1], x.n, x.s, true); });
  });
  (S.extras || []).forEach(function(e){ if (e.teacher === S.t) push(e.date, e.name, e.slot, true); });
  (S.byT[S.t] || []).forEach(function(r){ push(r.date, r.name, '', false); });
  Object.keys(byDate).sort().forEach(function(d){
    if (d === curDate) return;                 // 지금 보고 있는 날짜는 빼고
    order.push({ date: d, names: byDate[d] });
  });
  return order;
}
function paintExJump(){
  [['#exJump', S.date], ['#msgExJump', M.date]].forEach(function(p){
    var bar = $(p[0]);
    if (!bar) return;
    var list = exJumpList(p[1]);
    if (!list.length){ bar.classList.add('hidden'); bar.innerHTML = ''; return; }
    var html = '<span class="lab">🕒 보강</span>';
    list.slice(0, 6).forEach(function(it){
      var d = it.date, wd = dayOfDate(d) || '', first = it.names[0];
      var who = it.names.length > 1 ? (first.n + ' 외 ' + (it.names.length - 1) + '명') : first.n;
      html += '<button data-exjump="' + esc(d) + '" title="' +
        esc(mdDot(d) + '(' + wd + ') 보강 — 누르면 그 날짜 입력으로 이동합니다') + '">' +
        '<span class="d">' + esc(mdDot(d)) + '(' + esc(wd) + ')</span>' +
        '<span class="n">' + esc(who) + (it.names.length === 1 && first.s ? ' · ' + esc(first.s) : '') + '</span></button>';
    });
    if (list.length > 6) html += '<span class="lab">외 ' + (list.length - 6) + '일</span>';
    bar.innerHTML = html;
    bar.classList.remove('hidden');
  });
  paintGangboMiss();      // v51 — 이번 달 결석 중 보강이 아직 없는 학생 한 줄
}
/* ───── v51 · 이번 달 결석 중 「보강 미정」 ─────────────────────────────
 * 이번 달 누적기록에 결석이 있는데, 그 결석일 **뒤로** 보강예약(보강예약 시트 + 이 화면에서
 * 넣은 보강)도 없고 보강 수업 기록(그 요일 정규 명단에 없는 학생의 기록)도 아직 없는 학생을
 * 조용히 한 줄로만 알려 줍니다. 강제 팝업·모달은 쓰지 않고, 없으면 줄 자체를 숨깁니다.
 * 보강을 무조건 잡으라고 하는 것이 아니라 「깜빡하지 않게」 보여 주는 용도입니다.
 */
function monthAbsencesOf(teacher, ym){
  var out = [];
  (S.byT[teacher] || []).forEach(function(r){
    if (!r.date || String(r.date).slice(0, 7) !== ym) return;
    if (isAbsentRec(r)) out.push({ name: r.name, date: r.date });
  });
  return out;
}
/** 그 결석일 뒤에 보강이 잡혔거나 보강 수업이 기록됐는가 */
function gangboAfter(teacher, name, date){
  var hit = false;
  (S.extras || []).forEach(function(e){
    if (e.teacher === teacher && e.name === name && e.date && e.date >= date) hit = true;
  });
  if (!hit){
    Object.keys(S.extra || {}).forEach(function(k){
      if (hit) return;
      var p = k.split('|');
      if (p[0] !== teacher || !(p[1] >= date)) return;
      (S.extra[k] || []).forEach(function(x){ if (x.n === name) hit = true; });
    });
  }
  if (!hit) (S.byT[teacher] || []).forEach(function(r){
    if (hit || r.name !== name || !r.date) return;
    if (r.date <= date) return;                         // 결석일 자신·그 이전 기록은 보강이 아닙니다
    var wd = dayOfDate(r.date);
    if (wd && !rosterHas(teacher, name, wd)) hit = true; // 그 요일 정규 명단에 없으면 보강 수업
  });
  return hit;
}
/** 이번 달 결석(보강 미정) — [{n:이름, d:마지막 결석일}] (반 순서) */
function gangboMissList(){
  var ym = todayYmd().slice(0, 7);
  var last = {}, order = [];
  monthAbsencesOf(S.t, ym).forEach(function(a){
    if (last[a.name] === undefined) order.push(a.name);
    if (!last[a.name] || a.date > last[a.name]) last[a.name] = a.date;
  });
  var out = [];
  order.forEach(function(n){
    if (!gangboAfter(S.t, n, last[n])) out.push({ n: n, d: last[n] });
  });
  return out;
}
/** v53 — 이 줄을 접어 둘지(기본) 펼쳤는지. 화면을 새로 열면 항상 접힌 채로 시작하고,
 *  입력·저장으로 이 줄을 다시 그려도 보고 있던 상태를 그대로 둡니다. */
var GBOPEN = false;
function paintGangboMiss(){
  var el = $('#gbMiss');
  if (!el) return;
  var list = gangboMissList();
  if (!list.length){ GBOPEN = false; el.classList.add('hidden'); el.classList.remove('open'); el.innerHTML = ''; paintTopSum(); return; }
  el.classList.remove('hidden');
  if (GBOPEN) el.classList.add('open'); else el.classList.remove('open');
  el.innerHTML = '<button type="button" class="gbtog" data-gbtoggle="1" aria-expanded="' + (GBOPEN ? 'true' : 'false') + '"' +
      ' title="' + (GBOPEN ? '누르면 결석 학생 명단을 접습니다' : '누르면 결석 학생 명단이 펼쳐집니다') + '">' +
      '<span class="lab">🧩 이번 달 결석(보강 미정)</span>' +
      '<span class="cnt">' + list.length + '명</span>' +
      '<span class="ar">' + (GBOPEN ? '▴' : '▾') + '</span>' +
    '</button>' +
    '<button type="button" class="gbmng" data-gbopen="1" title="보강 미정 학생과 잡혀 있는 보강 일정을 한눈에 보고 예약·취소합니다">📋 보강 관리</button>' +   // v71
    '<div class="gbnames">' + list.map(function(x){
      return '<button type="button" data-gbname="' + esc(x.n) + '" title="' +
        esc(mdDot(x.d) + ' 결석 — 이 뒤로 보강이 없습니다. 누르면 ' + x.n + ' 학생 진도 조회로 갑니다') + '">' +
        esc(x.n) + '</button>';
    }).join('<span class="sep">·</span>') + '</div>';
  paintTopSum();   // v89g — 한 줄 요약 바 숫자도 함께 맞춥니다
}
/** v53 — 머리 칩을 누를 때마다 접기 ↔ 펼치기 (화살표도 ▾ / ▴ 로 바뀝니다) */
function toggleGbMiss(){
  GBOPEN = !GBOPEN;
  paintGangboMiss();
}

/* ───── v89g · 1안 — 상단 3줄 띠(보강 예정 · 이번 달 결석(보강 미정) · 학사일정 D-day)를 한 줄 요약 바로 접기 ─────
 * 평소에는 요약 한 줄만 두고(기본 접힘) 수업 입력 표가 바로 위로 올라오게 합니다.
 * 「펼치기」를 누르면 기존 3줄 띠(#topStrips)가 부드럽게 펼쳐지고, 칩을 누르면 그 띠의 상세까지 열어 줍니다.
 * 펼침 상태(TOPOPEN)는 화면을 다시 그려도 그대로 두고, 새로 열면 항상 접힌 채로 시작합니다. */
var TOPOPEN = false;
/** 요약 바 숫자 — 보강 날짜 수 · 결석(보강 미정) 명수 (v155 — 학사일정 D-day 학교 수는 요약 바에서 뺐습니다 · 📅 학사일정 탭에 그대로) */
function topSumCounts(){
  var ex = exJumpList(S.date).length;
  var gb = gangboMissList().length;
  return { ex: ex, gb: gb };
}
/* v99 — 상단 통합 요약 바(#topBars): 오늘 상담(#todayConsultBar)과 요약 띠(#topSum)를 한 줄에 묶은 상자.
 *  둘 다 숨김이면 상자도 숨겨 빈 줄이 남지 않게 합니다(PC 에서는 한 줄 · 모바일은 기존 두 줄 그대로).
 *  paintTopSum · paintTodayConsult 가 끝날 때마다 이 함수를 불러 맞춥니다. */
function syncTopBars(){
  var box = $('#topBars');
  if (!box || !box.classList) return;
  var tc = $('#todayConsultBar'), ts = $('#topSum');
  var any = !!((tc && !tc.classList.contains('hidden')) || (ts && !ts.classList.contains('hidden')));
  box.classList.toggle('hidden', !any);
}
/* v99 — ⌨ 단축키 안내 칩(#kbdChip)의 다크 말풍선 고정 토글 · 닫기
 *  평소에는 CSS :hover / :focus-visible 로만 보이고, 누르면 .open 으로 고정(다시 누르면 닫힘 · 바깥 클릭 · Esc 닫힘) */
function kbdTipToggle(force){
  var c = $('#kbdChip');
  if (!c || !c.classList) return false;
  var on = (force === undefined) ? !c.classList.contains('open') : !!force;
  c.classList.toggle('open', on);
  if (c.setAttribute) c.setAttribute('aria-expanded', on ? 'true' : 'false');
  return on;
}
function kbdTipClose(){ return kbdTipToggle(false); }
function paintTopSum(){
  var bar = $('#topSum'), strips = $('#topStrips');
  if (!bar || !strips) return;
  var c = topSumCounts();
  var any = !!(c.ex || c.gb);                       // v155 — 보강 예정 · 미정결석이 있을 때만 요약 바가 보입니다(D-day 줄 제거)
  bar.classList.toggle('hidden', !any);
  strips.classList.toggle('hidden', !any);
  if (!any){ TOPOPEN = false; strips.classList.add('closed'); syncTopBars(); return; }
  var ex = $('#tsEx'), gb = $('#tsGb'), dd = $('#tsDd'), tog = $('#tsTog');
  if (ex){
    ex.classList.toggle('hidden', !c.ex);
    ex.innerHTML = '🕒 보강 <b>' + c.ex + '</b>';
    ex.title = c.ex ? ('보강 예정 ' + c.ex + '일 — 누르면 보강 날짜를 펼칩니다' + (TOPOPEN ? ' (다시 누르면 접힘)' : '')) : '';
  }
  if (gb){
    gb.classList.toggle('hidden', !c.gb);
    gb.innerHTML = '🧩 미정결석 <b>' + c.gb + '</b>';
    gb.title = c.gb ? ('이번 달 결석(보강 미정) ' + c.gb + '명 — 누르면 이름을 펼칩니다') : '';
  }
  if (dd){                                          // v155 — D-day 칩은 쓰지 않습니다(🔒 늘 숨김 · DOM 은 남겨 둠) — 일정은 📅 학사일정 탭에 그대로
    dd.classList.add('hidden');
  }
  bar.classList.toggle('open', TOPOPEN);
  strips.classList.toggle('closed', !TOPOPEN);
  if (tog){
    tog.innerHTML = (TOPOPEN ? '접기' : '펼치기') + ' <span class="ar">' + (TOPOPEN ? '▴' : '▾') + '</span>';
    tog.setAttribute('aria-expanded', TOPOPEN ? 'true' : 'false');
    tog.title = TOPOPEN ? '상단 띠(보강 · 미정결석 · D-day)를 접습니다' : '상단 띠(보강 · 미정결석 · D-day)를 펼칩니다';
  }
  syncTopBars();   // v99 — 상담 배지·요약 띠 중 하나라도 보이면 통합 바를 보여 주고, 둘 다 숨김이면 통합 바도 숨김
}
/** 펼치기 ↔ 접기 (open 을 주면 그 상태로) */
function toggleTopStrips(open){
  TOPOPEN = (open === undefined) ? !TOPOPEN : !!open;
  paintTopSum();
}

/* ───── v71 · 📋 보강 관리 모달 — 보강 미정 학생과 잡혀 있는 보강을 한눈에 ─────
 * 왼쪽: 이번 달 누적기록 결석 뒤로 보강(보강예약·보강 수업)이 아직 없는 학생 (gangboMissList 와 같은 규칙).
 *       학생마다 날짜·시간대를 고르고 「예약」 → addExtraFor(apiExtraAdd) 로 보강예약에 바로 저장합니다.
 * 오른쪽: 지금 잡혀 있는 보강 일정(S.extras — 오늘 이후 · 지금 선생님 반). 「취소」로 바로 뺍니다.
 */
var GB = { open: false, date: '' };
/** 보강 기본 날짜 — 내일(일요일이면 월요일), 결석일보다 앞서지 않게 */
function gbDefaultDate(absDate){
  var d = addDaysISO(todayYmd(), 1);
  if (!dayOfDate(d)) d = addDaysISO(d, 1);
  if (absDate && absDate > d) d = absDate;
  if (!dayOfDate(d)) d = addDaysISO(d, 1);
  return d;
}
/** 그 날짜 요일에 맞는 보강 시간대 옵션 (월~금 5시·7시 / 토 10시·12시 / 미지정) */
function gbSlotOptionsHtml(date, want){
  var day = dayOfDate(date) || '';
  var L = day ? partLabels(day) : [];
  var list = L.concat(['']);
  var has = (want === undefined || want === null) ? (L[0] || '') : (list.indexOf(want) >= 0 ? want : '');
  return list.map(function(s){
    return '<option value="' + esc(s) + '"' + (s === has ? ' selected' : '') + '>' + esc(s || '미지정') + '</option>';
  }).join('');
}
/** 보강 미정 학생 — 학년순(gb) 설정이 있으면 학년순 */
function gbMissSorted(){
  var list = gangboMissList();
  var dir = gsOf('gb');
  if (dir !== 'asc' && dir !== 'desc') return list;
  var map = {}, order = [];
  list.forEach(function(x){ map[x.n] = x; order.push(x.n); });
  return gradeSortedList(order, dir, function(n){ return stuGrade(n); }).map(function(n){ return map[n]; });
}
/** v116 — 그 학생·그 날짜가 정규 수업일인지 — 「보강 관리」 예약 줄에 안내 문구를 붙입니다 */
function gbNoteFor(name, date){
  var day = dayOfDate(date) || '';
  return (day && rosterHas(S.t, name, day)) ? '정규 수업일 · 이 날 줄에 보강 배지 표시' : '';
}
/** v116 — 같은 날 정규 수업일 보강이 출석 저장으로 끝났는지(보강완료) */
function gbExtraDone(e){
  return extraSameDayReg(S.t, e.date, e.name) && extraDoneFor(S.t, e.date, e.name);
}
/** 지금 잡혀 있는 보강 일정 (오늘 이후 · 지금 선생님 반) — 날짜 → 시간대 → 이름 순 · all=true 면 보강완료 포함 */
function gbExtrasSorted(all){
  var today = todayYmd();
  var out = (S.extras || []).filter(function(e){
    return e && e.teacher === S.t && e.date && e.date >= today;
  }).slice().sort(function(a, b){
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    var sa = (a.slot === '특강') ? 9 : slotRank(a.slot || ''), sb = (b.slot === '특강') ? 9 : slotRank(b.slot || '');
    if (sa !== sb) return sa - sb;
    return String(a.name) < String(b.name) ? -1 : (String(a.name) > String(b.name) ? 1 : 0);
  });
  if (!all) out = out.filter(function(e){ return !gbExtraDone(e); });   // v116 — 미처리(잡혀 있는 보강)에서 보강완료는 뺍니다
  return out;
}
function gbRowHtml(x){
  var d = GB.date || gbDefaultDate(x.d);
  var note = gbNoteFor(x.n, d);
  return '<div class="gbrow" data-name="' + esc(x.n) + '">' +
    '<div class="gbwho"><b>' + esc(x.n) + '</b><span class="gbabs">' + esc(mdDot(x.d)) + ' 결석</span></div>' +
    '<div class="gbnote' + (note ? '' : ' hidden') + '">' + esc(note) + '</div>' +
    '<input type="date" class="gbdate" value="' + esc(d) + '" aria-label="' + esc(x.n + ' 보강 날짜') + '" title="보강 날짜 (오늘 이후 · 일요일 제외)">' +
    '<select class="gbslot" aria-label="' + esc(x.n + ' 보강 시간') + '" title="보강 시간대 (고른 날짜 요일 기준)">' + gbSlotOptionsHtml(d) + '</select>' +
    '<button type="button" class="btn primary mini gbbook" data-gbbook="1" title="' + esc(x.n + ' 님의 보강을 이 날짜·시간에 예약합니다' + (note ? ' — 정규 수업일이면 그 정규 줄에 + 보강 배지로 표시됩니다' : '')) + '">예약</button>' +
  '</div>';
}
function gbExRowHtml(e, done){
  var wd = dayOfDate(e.date) || e.day || '';
  var when = mdDot(e.date) + (wd ? '(' + wd + ')' : '') + ' · ' + (e.slot ? e.slot : '시간 미지정');
  if (done){
    return '<div class="gbrow gbex done" data-name="' + esc(e.name) + '" data-date="' + esc(e.date) + '"' +
      ' title="' + esc(e.name + ' 님 ' + mdDot(e.date) + ' 보강 — 그 날 정규 줄을 출석으로 저장해 보강완료되었습니다') + '">' +
      '<div class="gbwho"><b>' + esc(e.name) + '</b><span class="gbwhen"><span class="d">' + esc(when) + '</span></span></div>' +
      '<span class="gbdone">보강완료</span>' +
    '</div>';
  }
  return '<div class="gbrow gbex" data-name="' + esc(e.name) + '" data-date="' + esc(e.date) + '">' +
    '<div class="gbwho"><b>' + esc(e.name) + '</b><span class="gbwhen"><span class="d">' + esc(when) + '</span></span></div>' +
    (extraSameDayReg(S.t, e.date, e.name) ? '<span class="gbmk">정규 수업일 · + 보강</span>' : '') +
    '<button type="button" class="btn ghost mini gbcancel" data-gbcancel="1" title="' + esc(e.name + ' 님의 ' + mdDot(e.date) + ' 보강 예약을 취소합니다') + '">취소</button>' +
  '</div>';
}
function gbBodyHtml(){
  var miss = gbMissSorted();
  var allEx = gbExtrasSorted(true);
  var exs = allEx.filter(function(e){ return !gbExtraDone(e); });
  var dones = allEx.filter(gbExtraDone);
  var left = miss.length
    ? miss.map(gbRowHtml).join('')
    : '<div class="gbempty">이번 달 결석 중 보강이 아직 없는 학생이 없습니다.</div>';
  var right = (exs.length || dones.length)
    ? exs.map(function(e){ return gbExRowHtml(e, false); }).join('') +
      (dones.length ? '<div class="gbdoneh">보강완료 <span class="n">' + dones.length + '건</span></div>' +
        dones.map(function(e){ return gbExRowHtml(e, true); }).join('') : '')
    : '<div class="gbempty">잡혀 있는 보강 일정이 없습니다.<br>보강을 잡으면 여기에 나옵니다.</div>';
  return '<div class="gbcols">' +
    '<section class="gbcol" aria-label="보강 미정">' +
      '<div class="gbcolh"><b>보강 미정</b><span class="n">' + miss.length + '명</span>' + gsChipHtml('gb') + '</div>' +
      '<div class="gblist">' + left + '</div>' +
    '</section>' +
    '<section class="gbcol" aria-label="잡혀 있는 보강">' +
      '<div class="gbcolh"><b>잡혀 있는 보강</b><span class="n">' + exs.length + '건</span></div>' +
      '<div class="gblist">' + right + '</div>' +
    '</section>' +
  '</div>';
}
function renderGbModal(){
  var body = $('#gbBody');
  if (!body) return;
  body.innerHTML = gbBodyHtml();
  var foot = $('#gbFoot');
  if (foot) foot.textContent = S.t + ' 선생님 반 · 이번 달(' + todayYmd().slice(0, 4) + '.' + todayYmd().slice(5, 7) + ') 결석 기준 — 왼쪽 학생 옆에서 날짜·시간을 고르고 「예약」을 누르면 보강예약에 바로 저장됩니다. 같은 날 정규 수업일에도 보강을 잡을 수 있고(그 정규 줄에 + 보강 배지), 그 날 정규 줄을 출석으로 저장하면 아래 「보강완료」로 넘어갑니다. 오른쪽 「취소」는 그 보강예약을 뺍니다(누적기록은 그대로).';
  paintGsChips();
}
function openGbModal(){
  GB.open = true; GB.date = '';
  var m = $('#gbModal');
  if (m) m.classList.remove('hidden');
  renderGbModal();
  paintGsChips();
}
function closeGbModal(){
  GB.open = false;
  var m = $('#gbModal');
  if (m) m.classList.add('hidden');
}
/** 학생 줄의 날짜가 바뀌면 그 요일 이름표로 시간대 선택지를 다시 채웁니다 */
function gbFillSlot(row){
  if (!row) return;
  var di = row.querySelector('.gbdate'), se = row.querySelector('.gbslot');
  if (!di || !se) return;
  var day = dayOfDate(di.value) || '';
  var L = day ? partLabels(day) : [];
  var list = L.concat(['']);
  var cur = se.value || '';
  var has = list.indexOf(cur) >= 0 ? cur : (L[0] || '');
  se.innerHTML = list.map(function(s){
    return '<option value="' + esc(s) + '"' + (s === has ? ' selected' : '') + '>' + esc(s || '미지정') + '</option>';
  }).join('');
  se.value = has;
  var note = row.querySelector('.gbnote');
  if (note){
    var txt = gbNoteFor(row.dataset.name || '', di.value);
    note.textContent = txt;
    note.classList.toggle('hidden', !txt);
  }
}
/** 「예약」 — 그 학생 옆에서 바로 보강 날짜·시간을 잡아 보강예약(apiExtraAdd)에 저장 */
function gbBookRow(btn){
  var row = btn ? btn.closest('.gbrow') : null;
  if (!row) return;
  var name = row.dataset.name || '';
  var di = row.querySelector('.gbdate'), se = row.querySelector('.gbslot');
  var date = di ? String(di.value || '') : '';
  if (!date){ toast('보강 날짜를 골라 주세요.', true); return; }
  if (date < todayYmd()){ toast('지난 날짜에는 보강을 넣을 수 없습니다.', true); return; }
  var day = dayOfDate(date);
  if (!day){ toast('일요일은 수업이 없습니다. 다른 날짜를 골라 주세요.', true); return; }
  var slot = se ? slotForDay(se.value || '', day) : '';
  var sameDayReg = rosterHas(S.t, name, day);          // v116 — 정규 수업일에도 보강 예약 가능
  addExtraFor(S.t, date, name, slot, function(){
    renderGbModal();
    toast(name + ' 님을 ' + mdDot(date) + '(' + day + ')' + (slot ? ' ' + slot : '') + ' 보강으로 예약했습니다.' +
      (sameDayReg ? ' 정규 줄에 + 보강 배지로 표시됩니다.' : ''));
  });
  renderGbModal();     // 화면 먼저 — 보강 미정에서 빠지고 잡혀 있는 보강으로 올라갑니다
  paintGangboMiss();
}
/** 「취소」 — 잡혀 있는 보강예약을 뺍니다 (누적기록은 그대로) */
function gbCancelRow(btn){
  var row = btn ? btn.closest('.gbrow') : null;
  if (!row) return;
  var name = row.dataset.name || '', date = row.dataset.date || '';
  if (!name || !date) return;
  removeExtra(S.t, date, name);
  renderGbModal();
  paintGangboMiss();
}

/** 보강 날짜 칩 → 그 날짜의 입력/문자 화면으로 (지금 보고 있는 탭에 맞춰) */
function jumpToDate(date){
  if (!date) return;
  var wd = dayOfDate(date);
  if (!wd){ toast('일요일은 수업이 없습니다.'); return; }
  if (CURTAB === 'msg'){
    M.date = date; M.day = wd;
    var md = $('#msgDate'); if (md) md.value = date;
    renderMsg();
    ensureDay(date);
  } else {
    S.date = date; S.day = wd;
    var di = $('#dateInput'); if (di) di.value = date;
    paintDaySeg();
    renderRows();
    ensureDay(date);
  }
  toast(mdDot(date) + '(' + wd + ') 보강 날짜로 이동했습니다.');
}

/* ── v35 「오늘」 버튼 — 지금 보고 있는 날짜를 오늘로 되돌립니다 ─────────────
 * 입력 탭·학부모 문자 탭·학사일정 탭의 날짜 칸 바로 옆에 있고, 이미 오늘이면
 * 버튼을 흐리게(disabled) 두어 지금이 오늘임을 알 수 있게 합니다.
 */
function goToday(kind){
  var t = todayYmd();
  if (kind === 'msg'){
    if (M.date === t) return;
    M.date = t; M.day = dayOfDate(t);
    var md = $('#msgDate'); if (md) md.value = t;
    renderMsg();
    ensureDay(t);
    return;
  }
  if (kind === 'exam'){
    if (S.examDate === t) return;
    S.examDate = t;
    renderExams();
    return;
  }
  if (S.date === t) return;
  S.date = t; S.day = dayOfDate(t);
  var di = $('#dateInput'); if (di) di.value = t;
  paintDaySeg();
  S.slotF = slotFForDay(S.slotF, S.day);      // 요일이 바뀌면 시간대 필터 이름표도 그 요일 것으로
  if (!$('#extraBar').classList.contains('hidden')){ extraSlotSel = ''; buildExtraSlotChips(); }
  renderRows();
  ensureDay(t);
}
/** 세 화면의 「오늘」 버튼을 지금 날짜에 맞춰 흐리게/진하게 바꿉니다. */
function paintTodayBtns(){
  var t = todayYmd();
  [['#btnTodayInput', S.date], ['#btnTodayMsg', M.date], ['#btnTodayExam', S.examDate]].forEach(function(p){
    var b = $(p[0]);
    if (b) b.disabled = (p[1] === t);
  });
}

function renderRows(){
  var tb = $('#tbody');
  try { rowMenuClose(); } catch (eRM) {}   // v92 — 줄을 다시 그리면 열려 있던 ⋮ 메뉴는 닫습니다(붙어 있던 줄이 사라짐)
  paintExJump();
  try { paintTodayConsult(); } catch (eTC) {}   // v88 — 🎯 오늘 날짜 예비생 상담 배지
  paintTodayBtns();
  var all = viewEntries(S.day, S.date);                    // v55 — 전체에는 특강 학생도 함께
  var entries = (S.slotF === '특강')
    ? (spMode() ? specialEntries(S.day, S.date) : [])
    : all.filter(function(e){ return slotFilterOk(e.s); });
  if (S.slotF === '미출력') entries = entries.filter(function(e){ return prnNeedPrint(e.n, e.s === '특강' ? '특강' : ''); });   // v91 · 1안
  // v71 — 학년순 정렬(시간대 묶음 안) + 화면 차례 번호 GS_NO
  var gsDir = gsOf('input');
  GS_NO = null;
  if (gsDir){
    entries = gradeSortedEntries(entries, gsDir);
    GS_NO = {};
    var gsCnt = {};
    entries.forEach(function(e){
      if (e.s === '특강' || e.x) return;
      var gk = slotRank(e.s);
      gsCnt[gk] = (gsCnt[gk] || 0) + 1;
      GS_NO[e.n] = gsCnt[gk];
    });
  }
  tb.innerHTML = '';
  if (!entries.length){
    if (!all.length){
      showEmptyBox(emptyStateHtml());
    } else if (S.slotF === '특강'){
      showEmptyBox('<div class="emptybox"><div class="big">' + esc(S.day || '') + '요일 특강 학생이 없습니다.</div>' +
        '<div class="sub"><b>❄️ 특강 일정표</b>에서 이 날짜에 학생을 넣거나, <b>👥 명단 관리</b>에서 학생 이름 아래 <b>❄️ 특강</b>을 켜고 ' + esc(S.day || '') + '요일을 골라 주세요.<br>' +
        '오늘만 특강으로 오는 학생은 <b>＋ 오늘만 학생 추가(보강)</b>에서 시간을 <b>특강</b>으로 넣으면 됩니다.</div>' +
        '<button class="btn primary" data-spgo="1">❄️ 특강 일정표 열기 →</button> ' +
        '<button class="btn ghost" data-act="openroster">👥 명단 관리 열기</button></div>');
    } else if (S.slotF === '미출력'){   // v91 · 1안 — 오늘 출력할 학생이 없을 때
      showEmptyBox('<div class="emptybox"><div class="big">오늘 🖨️ 출력할 학생이 없습니다.</div>' +
        '<div class="sub">' + esc(S.day || '') + '요일 학생 모두 <b>🖨️ 출력됨</b> 배지가 있거나 <b>결석 저장됨</b>입니다.<br>' +
        '새로 출력할 학생이 생기면 학생 줄의 <b>⋮ 메뉴 → 🖨️ 출력됨 표시</b>나 개념노트 진도표의 <b>🖨️ 세트</b>로 보관해 주세요.</div>' +
        '<button class="btn primary" data-act="allslot">전체로 보기</button></div>');
    } else {
      showEmptyBox('<div class="emptybox"><div class="big">' + esc(S.slotF) + ' 시간대 학생이 없습니다.</div>' +
        '<div class="sub">' + esc(S.day || '') + '요일 명단에 ' + esc(S.slotF) + ' 학생이 없습니다.<br>' +
        '학생 이름 옆 <b>배지</b>를 눌러 시간대를 정하거나 <b>전체</b>로 보세요.</div>' +
        '<button class="btn primary" data-act="allslot">전체로 보기</button></div>');
    }
    paintSlotF();
    try { paintSaveGuard(); } catch (eSG0) {}
    return;
  }
  $('#emptyDay').classList.add('hidden');
  var frag = document.createDocumentFragment();
  var showHead = (S.slotF === 'all');
  var lastKey = null;
  entries.forEach(function(e, i){
    if (showHead){
      var key = (e.s === '특강') ? 'sp' : slotRank(e.s);
      if (key !== lastKey){
        frag.appendChild(e.s === '특강'
          ? groupRowSp(entries.filter(function(z){ return z.s === '특강'; }).length)
          : groupRowEl(key, entries.filter(function(z){ return z.s !== '특강' && slotRank(z.s) === key; }).length));
        lastKey = key;
      }
    }
    frag.appendChild(rowFor(e.n, i, entries.length, e.s === '특강', e));
  });
  tb.appendChild(frag);
  $$('#tbody tr:not(.grprow)').forEach(autoSizeRow);
  applySearch();
  updateSelCount();
  paintSlotF();
  renderDday();
  paintTT();      // v26 — 🕒 시간표 탭이 보이면 함께 갱신
  try { prnPaintRows(); } catch (ePR) {}   // v91 — 줄을 새로 그린 뒤에도 보관 배지(색·글자)를 지금 상태로 맞춥니다
  try { paintSaveGuard(); } catch (eSG0b) {}   // v135 — 미저장 경고 띠 · 재시도 배지
}

/** 입력 칸 자동 높이 (한 줄로 시작해 내용이 늘면 늘어남) */
function autoSizeTa(el){
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.max(32, el.scrollHeight + 2) + 'px';
}
function autoSizeRow(tr){
  if (!tr) return;
  $$('textarea', tr).forEach(autoSizeTa);
}

/** v71 — 그 날짜 이전의 최근 기록 n건 (날짜 내림차순 → 최신이 먼저). 추가 서버 호출 없이 S.idx 캐시만 씁니다. */
function recentBefore(name, date, n){
  var list = S.idx[name] || [], out = [];
  for (var i = 0; i < list.length && out.length < n; i++){
    if (list[i].date < date) out.push(list[i]);
  }
  return out;
}
/** v71 — 직전 수업 한 건(작은 블록) — 날짜 · 진도 · 과제/특이사항 (최신 것만 테스트·메모도 함께)
 *  v134 — 🔒 내부메모에는 선생님이 직접 쓴 순수 메모만(시스템 태그 [클큐오답]·[오답노트]·[과제] 제외) */
function lastRecHtml(r, older){
  var lm = memoUserText(r.memo);
  return '<div class="lrec' + (older ? ' older' : '') + '">' +
    '<div class="ld">' + esc(dshort(r.date)) + (r.kind === '특강' ? ' · 특강' : '') + (older ? ' <span class="old">이전</span>' : '') + '</div>' +
    (r.content ? '<div class="lc">' + esc(r.content) + '</div>' : '') +
    (r.note ? '<div class="ln">' + esc(r.note) + '</div>' : '') +
    (!older && r.test ? '<div class="lt" title="' + esc(testLabel(r.test)) + '">📝 테스트 · ' + esc(testLabel(r.test)) + '</div>' : '') +
    (!older && lm ? '<div class="lm" title="' + esc(lm) + '">🔒 내부메모 · ' + esc(lm) + '</div>' : '') +
  '</div>';
}
/** v131 — 지난 수업 칸 「📥 직전 오답노트」 — 오늘 줄 제외(S.date 이전) 누적기록에서 가장 최근 [오답노트: 시험지명 | URL] 1건.
 *  · Drive 파일 ID 가 있으면 `📥 직전 오답노트`(uc?export=download · 바로 다운로드) · 아니면 `📄 직전 오답노트`(새 탭).
 *  · 여러 건이면 `+N건` 버튼 — 누르면 🔍 학생별 진도 조회 「오답노트 모음」으로 이동(onRowAction act='lnoteopen'). */
function lastNoteHtml(name){
  if (typeof dailyNoteVaultList !== 'function') return '';
  var all = dailyNoteVaultList(name).filter(function(x){ return x.date && String(x.date) < String(S.date); });
  if (!all.length) return '';
  var nx = all[0], ndl = nx.dl || '';
  var dts = nx.date ? nx.date.slice(5).replace('-', '.') : '';
  var nm = nx.test || '오답노트';
  return '<div class="lnote" data-lnote>' +
    (ndl
      ? '<a class="lnote-dl" href="' + esc(ndl) + '" download rel="noopener" title="' + esc('직전 오답노트 · ' + nm + ' (' + dts + ') — Google Drive에서 바로 다운로드') + '">📥 직전 오답노트</a>'
      : '<a class="lnote-dl" target="_blank" rel="noopener" href="' + esc(nx.view) + '" title="' + esc('직전 오답노트 · ' + nm + ' (' + dts + ') — 새 탭에서 엽니다') + '">📄 직전 오답노트</a>') +
    '<span class="lnote-t" title="' + esc(nm + ' · ' + dts) + '">' + esc(nm) + ' <b>' + esc(dts) + '</b></span>' +
    (all.length > 1 ? '<button type="button" class="lnote-more" data-act="lnoteopen" title="학생별 진도 조회 오답노트 모음으로 이동">+' + all.length + '건</button>' : '') +
    '</div>';
}
/** v71 — 지난 수업 칸: 직전 수업 1~2건(날짜·진도·과제/특이사항)을 작게 쌓아 보여 줍니다. 최신 1건이 맨 위. · v131 📥 직전 오답노트 */
function lastCellHtml(name){
  var recs = recentBefore(name, S.date, 6).filter(function(r){
    return !!(r.content || r.note || r.test || memoUserText(r.memo));   // v134 — 시스템 태그만 있는 기록은 건너뜀
  }).slice(0, 2);
  var lnote = lastNoteHtml(name);
  if (recs.length){
    var latest = recs[0];
    var html = recs.map(function(r, i){ return lastRecHtml(r, i > 0); }).join('');
    html += '<button class="copy" data-act="copy"' + (latest.content ? '' : ' disabled') + '>↩ 지난 진도 그대로</button>';
    return html + lnote;
  }
  return '<div class="lc none">이전 기록 없음</div>' +
    '<button class="copy" data-act="copy" disabled>↩ 지난 진도 그대로</button>' + lnote;
}

/* ═════════════════ v91 · 🖨️ 출력됨 · ↪️ 이어서 보관 배지 (학생별 · 다음 수업에도 자동 표시 · 1안 + 2안 + 3안) ═════════════════
 * 개념노트를 미리 출력해 두었는데 결석·과제 미비로 진도를 못 나간 경우(🖨️ 출력됨), 또는 진도를 절반만 나간 날(↪️ 이어서)
 * 다음 수업 줄에 그 내용이 자동으로 따라오게 보관합니다. 서버 시트 `출력보관` 은 (선생님, 학생, 종류) 마다 1건.
 *  · 평소: v89g 흐린 톤과 어울리는 조용한 작은 버튼 두 개 — `🖨️ 출력` · `↪️ 이어서` (학생 줄 .who .row2)
 *  · 보관 중: 청록 배지 `🖨️ 출력됨 · 내용` · 앰버 칩 `↪️ 이어서 · 내용` (같은 학생이 둘 다 가질 수 있음 · 결석 빨강과 구분)
 *  · 누르면 작은 팝오버(#prnPop):
 *      🖨️ 출력됨 — 저장(보관) · 수정 · ✅ 사용 완료(해제)
 *      ↪️ 이어서 — 저장/수정 저장 · ↪️ 오늘 진도에 넣기(오늘 진도 칸에 쏙) · ✅ 완료(해제)
 *  · 1안: 시간대 필터 줄에 `🖨️ 미출력 N` 칩 — 오늘 수업 목록 중 결석 저장됨 제외 · 출력됨 배지 없는 학생 수 · 누르면 그것만 걸러 보기
 *  · 2안: 🖨️ 출력됨 배지가 있는 학생이 실제 진도(비결석)를 저장하면 「사용 완료로 해제할까요?」 확인 — 예→해제·진도 저장, 아니오→유지
 *         결석으로 저장할 때는 절대 묻지 않고, ↪️ 이어서는 자동으로 묻지 않습니다(수동 완료(해제)만).
 *  · 3안: 개념노트 진도표 `🖨️ 세트` 합본 PDF 성공 시 70-note.js 가 prnAutoRecord 로 printed 만 자동 기록(cont 는 건드리지 않음).
 */
var PRN = {
  items: {},     // 선생님 → [{student, kind:'printed'|'cont', label, printedDate, updatedAt}]
  loaded: {},    // 선생님 → true (목록 받음)
  busy: {},      // 선생님 → true (목록 요청 진행 중)
  doneSeq: 0,    // 저장·해제 응답이 올 때마다 올라감 — 늦게 온 목록 응답이 새 저장을 덮지 않게
  pop: { open: false, name: '', kind: 'printed', editing: false, busy: false }
};
var PRN_KIND = {
  printed: { key: 'printed', label: '출력됨', icon: '🖨️', btn: '🖨️ 출력', popTitle: '🖨️ 출력됨 보관', release: '✅ 사용 완료(해제)' },
  cont: { key: 'cont', label: '이어서', icon: '↪️', btn: '↪️ 이어서', popTitle: '↪️ 이어서 보관', release: '✅ 완료(해제)' }
};
/** kind 정리 — 'cont' 만 cont, 나머지는 'printed' 기본 */
function prnKindOf(k){ return k === 'cont' ? 'cont' : 'printed'; }
/** 그 학생의 보관 항목(기본 kind printed) — 없으면 null */
function prnOf(name, teacher, kind){
  teacher = teacher || S.t;
  kind = prnKindOf(kind);
  var list = (PRN.items || {})[teacher] || [];
  for (var i = 0; i < list.length; i++) if (list[i].student === name && prnKindOf(list[i].kind) === kind) return list[i];
  return null;
}
/** 서버가 돌려준 목록으로 그 선생님 몫을 교체하고 줄 표시 · 미출력 칩 숫자를 다시 칠합니다 */
function prnSetItems(teacher, items){
  if (!PRN.items) PRN.items = {};
  PRN.items[teacher] = (items || []).map(function(x){ return { student: String(x.student == null ? '' : x.student), kind: prnKindOf(x.kind),
    label: String(x.label == null ? '' : x.label), printedDate: String(x.printedDate == null ? '' : x.printedDate),
    updatedAt: String(x.updatedAt == null ? '' : x.updatedAt) }; });
  PRN.loaded[teacher] = true;
  try { prnCacheSet(); } catch (ePC) {}   // v92 — 기기 캐시에도 곧바로 저장(다음에 열 때 0ms 로 먼저 표시)
  prnPaintRows();
  try { if (RM && RM.open) rowMenuRefresh(); } catch(eRM2) {}   // v92 — ⋮ 메뉴가 열려 있으면 ✓·내용도 맞춤
  try { if (S.t === teacher) paintSlotF(); } catch(eP) {}
}
/* ═════════════════ v92 · 🖨️ 출력보관 목록 기기 캐시 (Stale-While-Revalidate · 화면 전용) ═════════════════
 * 앱을 다시 열면 지난번 보관 목록으로 배지를 0ms 에 먼저 칠하고, 서버 목록(apiPrintedList)은 뒤에서 조용히 맞춥니다.
 *  · 저장본은 서버 목록·저장/해제 응답(prnSetItems) 때마다 갱신 · 🔒 잠금(tokClear) 때 지웁니다(보안).
 *  · 캐시로 칠해도 PRN.loaded[t] 는 세우지 않습니다 — 뒤에서 서버 목록을 반드시 다시 받습니다(응답이 오면 그 목록으로 교체). */
var PRNKEY = 'mj_prn_v1';
function prnCacheGet(){
  try {
    var raw = localStorage.getItem(PRNKEY);
    if (!raw) return null;
    var o = JSON.parse(raw);
    if (!o || o.v !== 92 || !o.items) return null;
    if (o.t && (Date.now() - o.t) > 7 * 24 * 3600 * 1000) return null;   // 7일 지난 저장본은 버림
    return o.items;
  } catch(e){ return null; }
}
function prnCacheSet(){
  try {
    var str = JSON.stringify({ v: 92, t: Date.now(), items: PRN.items || {} });
    if (str.length > 300000) return;
    localStorage.setItem(PRNKEY, str);
  } catch(e){}
}
function prnCacheClear(){ try { localStorage.removeItem(PRNKEY); } catch(e){} }
/** 기기에 저장해 둔 보관 목록을 메모리로 먼저 올려 칠합니다(0ms) — 이미 서버에서 받은 선생님은 건드리지 않습니다 */
function prnRestore(){
  var items = prnCacheGet();
  if (!items) return false;
  var any = false;
  Object.keys(items).forEach(function(t){
    if (PRN.loaded[t]) return;
    PRN.items[t] = (items[t] || []).map(function(x){ return { student: String(x.student == null ? '' : x.student), kind: prnKindOf(x.kind),
      label: String(x.label == null ? '' : x.label), printedDate: String(x.printedDate == null ? '' : x.printedDate),
      updatedAt: String(x.updatedAt == null ? '' : x.updatedAt) }; });
    any = true;
  });
  if (any){ try { prnPaintRows(); } catch(eR0) {} }
  return any;
}
/** 🖨️ 출력보관 목록 지연 조회 — force 면 다시 읽습니다(⟳ 동기화). 읽기 전용이라 시트를 바꾸지 않습니다 */
function prnLoad(force){
  var t = S.t;
  if (!t) return;
  if (PRN.busy[t]) return;
  if (!force && PRN.loaded[t]) return;
  PRN.busy[t] = true;
  var snap = PRN.doneSeq || 0;
  call('apiPrintedList', [t], function(res){
    PRN.busy[t] = false;
    if (!res || !res.ok) return;
    if ((PRN.doneSeq || 0) !== snap) return;   // 그사이 저장·해제 응답이 더 새롭습니다
    prnSetItems(t, res.items || []);
  }, function(){ PRN.busy[t] = false; });
}
/* ═════════════════ v93 · 짧은 코드형 칩 압축 (화면 전용 — 저장된 원본 label·팝오버·오늘 진도에 넣기는 그대로 전체 글자) ═════════════════ */
/** 글자 표시 폭 — 한글·한자·이모지=2, 영숫자·기호=1 */
function prnTextW(ch){ return ch.charCodeAt(0) >= 0x1100 ? 2 : 1; }
/** 4자리 단원 코드(0101~9999) 찾기 — `0201.원과 직선` · `대수 0103.로그` · `중3-2 0101.삼각비` (페이지 `p.1200`·연도 `2026년` 은 코드로 안 봅니다) */
function prnCodeOf(raw){
  var re = /(^|[^0-9])([0-9]{4})(?=$|[^0-9])/g, mm;
  while ((mm = re.exec(raw))){
    var code = mm[2], idx = mm.index + mm[1].length, before = raw.slice(0, idx), after = raw.slice(idx + 4);
    if (code >= '0101' && !/[pP]\.?\s*$/.test(before) && !/[.,]/.test(mm[1]) && !/^(년|월|일)/.test(after))
      return { code: code, idx: idx, end: idx + 4 };
    if (re.lastIndex === mm.index) re.lastIndex++;
  }
  return null;
}
/** `↪️ 이어서` 코드 뒤에 붙일 짧은 꼬리 — 쪽수(`p.12~` · `p.12~15`) 우선, 없으면 예제(`예제3` · `유제2` · `심화1`) */
function prnContTail(rest){
  rest = String(rest || '');
  var pg = rest.match(/[pP]\.?\s*[0-9]+(?:\s*[~\-–]\s*[0-9]*)?/);
  var ex = rest.match(/(?:예제|유제|문제|심화|기본|연습)\s*[0-9]+(?:\s*[-~]\s*[0-9]+)?/);
  var tail = '';
  if (pg) tail = pg[0].replace(/^[pP]\.?\s*/, 'p.');
  else if (ex) tail = ex[0].replace(/\s+/g, '');
  return tail.replace(/\s*([~\-–])\s*/g, '$1');
}
/** 코드가 없는 자유 글자 — 앞쪽 핵심만 남기고 잘라 `…` (한글 9자 정도 폭 · 단어 끝에서 자르기 우선) */
function prnTrimFree(raw){
  // `[개념노트] 확률과통계 …` · `[문제풀이] …` 같은 머리표는 빼고 핵심 글자부터 (머리표만 남는 글은 그대로)
  var tg = raw.match(/^[\[［(（][^\]］)）]{1,12}[\]］)）]\s*/);
  if (tg && raw.slice(tg[0].length).trim()) raw = raw.slice(tg[0].length).trim();
  var LIM = 18, acc = 0, i, cut = 0;
  for (i = 0; i < raw.length; i++){
    var w = prnTextW(raw.charAt(i));
    if (acc + w > LIM) break;
    acc += w; cut = i + 1;
  }
  if (cut >= raw.length) return raw;
  var budget = LIM - 2, acc2 = 0, end = 0, sp = -1;
  for (i = 0; i < raw.length; i++){
    var w2 = prnTextW(raw.charAt(i));
    if (acc2 + w2 > budget) break;
    acc2 += w2; end = i + 1;
    if (raw.charAt(i) === ' ') sp = i;
  }
  var head = (sp >= 3) ? raw.slice(0, sp) : raw.slice(0, end);
  head = head.replace(/[\s.,:;·~\-]+$/, '');
  if (!head) head = raw.slice(0, end);
  return head + '…';
}
/** v94 — 맨 앞 머리표(`[개념노트]` · `[문제풀이]` · `[시험대비]` …) 떼기 (여러 개 · 뒤가 비면 그대로) */
function prnStripTag(raw){
  var s = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
  for (var i = 0; i < 3; i++){
    var tg = s.match(/^[\[［(（][^\]］)）]{1,14}[\]］)）]\s*/);
    if (!tg || !s.slice(tg[0].length).trim()) break;
    s = s.slice(tg[0].length).trim();
  }
  return s;
}
/** v94 — 과목 약칭표 (긴 이름이 먼저 · 공백·괄호 변형 허용)
 *   대수(심화)→대심 · 공통수학1·2→공수1·2 · 미적분1·2→미적1·2 · 확률과통계→확통 · 대수·기하 · 중1·중2-1·중2-2·중3-1·중3-2 */
var PRN_SUBJ = [
  [/대수\s*\(\s*심화\s*\)/, '대심'], [/대수\s*심화/, '대심'],
  [/공통\s*수학\s*1/, '공수1'], [/공통\s*수학\s*2/, '공수2'],
  [/미적분\s*1/, '미적1'], [/미적분\s*2/, '미적2'],
  [/확률과\s*통계/, '확통'], [/확통/, '확통'],
  [/대수/, '대수'], [/기하/, '기하'],
  [/중\s*3\s*[-–]\s*2/, '중3-2'], [/중\s*3\s*[-–]\s*1/, '중3-1'],
  [/중\s*2\s*[-–]\s*2/, '중2-2'], [/중\s*2\s*[-–]\s*1/, '중2-1'],
  [/중\s*1/, '중1'], [/중\s*3/, '중3'], [/중\s*2/, '중2']
];
/** 글 안 어디든 과목 이름을 찾아 약칭으로 — {abbr, start, end} 또는 null (앞 규칙부터 = 긴 이름 우선) */
function prnSubjFind(txt){
  for (var i = 0; i < PRN_SUBJ.length; i++){
    var m = PRN_SUBJ[i][0].exec(txt);
    if (m) return { abbr: PRN_SUBJ[i][1], start: m.index, end: m.index + m[0].length };
  }
  return null;
}
/** 쪽수(`p.12~`)·예제(`예제3` · `유제2` · `심화3`) 꼬리를 글에서 모두 걷어 냅니다 — 단원명만 남기려고 */
function prnTailClean(txt){
  return String(txt || '')
    .replace(/[pP]\.?\s*[0-9]+(?:\s*[~\-–]\s*[0-9]*)?/g, ' ')
    .replace(/(?:예제|유제|문제|심화|기본|연습)\s*[0-9]+(?:\s*[-~]\s*[0-9]+)?/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
/** v94 — 단원명 다듬기 (한글 5자 · 폭 10 안에서)
 *   `집합의 뜻` → `집합` · `원의 방정식` → `원의 방정식` · `로그의 뜻과 성질` → `로그` · 긴 제목은 단어 경계/글자 예산에서 잘라 `…` */
function prnUnitShort(text){
  function nw(t){ var w = 0; for (var i = 0; i < t.length; i++) if (t.charAt(i) !== ' ') w += prnTextW(t.charAt(i)); return w; }
  function clean(t){
    var prev = null;
    while (t && t !== prev){
      prev = t;
      t = t.replace(/\s+/g, ' ').trim();
      t = t.replace(/(?:^|\s)의?\s*뜻$/, '').trim();                                 // `집합의 뜻` → `집합의`
      t = t.replace(/[\s,.:;·~\-]+$/, '').trim();
      t = t.replace(/([가-힣])(?:의|과|와|및|은|는|이|가|을|를|에|로|으로)$/, '$1');      // 끊겨 남은 조사 꼬리
    }
    return t;
  }
  var t = clean(String(text == null ? '' : text));
  if (!t) return '';
  if (nw(t) <= 10) return t;
  var words = t.split(' '), acc = '', accW = 0, cut = false, i, ww;
  for (i = 0; i < words.length; i++){
    ww = nw(words[i]);
    if (acc && accW + ww > 10){ cut = true; break; }
    if (!acc && ww > 10){ acc = ''; break; }
    acc = acc ? (acc + ' ' + words[i]) : words[i];
    accW += ww;
  }
  if (acc){
    var c2 = clean(acc);
    if (c2) return c2 === acc ? (c2 + (cut ? '…' : '')) : c2;
  }
  var out = '', w2 = 0;
  for (i = 0; i < t.length; i++){
    var cw = prnTextW(t.charAt(i));
    if (w2 + cw > 10) break;
    out += t.charAt(i); w2 += cw;
  }
  out = clean(out) || out;
  return out + '…';
}
/** v94 — 보관 배지에 보여 줄 짧은 칩 글자 (아이콘 포함 · 저장되는 원본은 그대로)
 *   규칙 — 항상 `아이콘 + 과목 약칭 + 단원명` (1안):
 *     `[개념노트] 공통수학2 집합의 뜻` → `🖨️ 공수2 집합` · `[개념노트] 대수(심화) 지수` → `🖨️ 대심 지수`
 *     `[개념노트] 확률과통계 중복순열` → `🖨️ 확통 중복순열` · `0301.부정적분` (과목 없음) → `🖨️ 부정적분`
 *   이어서(`cont`)는 뒤에 쪽수/예제 꼬리 — `↪️ 공수2 집합 p.12~` · `↪️ 원과 직선 예제3`
 *   과목·코드 둘 다 없는 자유 글자는 v93 그대로 앞쪽 핵심만 `🖨️ 일차부등식…`
 *   (전체 내용은 말풍선 data-tip · 팝오버 · 오늘 진도에 넣기에서 원본 그대로) */
function prnShortLabel(label, kind){
  kind = prnKindOf(kind);
  var K = PRN_KIND[kind];
  var raw = String(label == null ? '' : label).replace(/\s+/g, ' ').trim();
  if (!raw) return K.icon + ' ' + K.label;
  var body = prnStripTag(raw);
  var tail = (kind === 'cont') ? prnContTail(body) : '';
  var work = prnTailClean(body);
  var sj = prnSubjFind(work);
  var cd0 = prnCodeOf(work);
  if (!sj && !cd0) return K.icon + ' ' + prnTrimFree(raw);       // 과목·코드 없음 — v93 자유 글자 규칙 그대로
  var subj = '';
  if (sj){
    subj = sj.abbr;
    work = (work.slice(0, sj.start) + ' ' + work.slice(sj.end)).replace(/\s+/g, ' ').trim();
  }
  var cd = sj ? prnCodeOf(work) : cd0;                        // 과목을 뗀 뒤 자리로 다시 찾음
  var unitTxt = work;
  if (cd){
    var after = work.slice(cd.end).replace(/^[\s.:：·\-–—]+/, '').trim();
    var before = work.slice(0, cd.idx).replace(/[\s.:：·\-–—]+$/, '').trim();
    unitTxt = after || before;
    if (!unitTxt && !subj) return K.icon + ' ' + cd.code;       // 이름 없이 코드만 있는 라벨 — 코드 그대로
  }
  var unit = unitTxt ? prnUnitShort(unitTxt) : '';
  var txt = (subj && unit) ? (subj + ' ' + unit) : (unit || subj);
  if (!txt) return K.icon + ' ' + prnTrimFree(raw);
  if (tail) txt += ' ' + tail;
  return K.icon + ' ' + txt;
}
/** 배지에 마우스를 올리면 즉시 뜨는 말풍선 글자 — `🖨️ 출력됨 · 0201.원과 직선` (전체 원본 그대로) */
function prnFullTip(label, kind){
  kind = prnKindOf(kind);
  var K = PRN_KIND[kind];
  return K.icon + ' ' + K.label + ' · ' + (String(label == null ? '' : label).trim() || '내용 없음');
}
/** v94 — 마우스 호버 기기(PC)인가 — 다크 말풍선(data-tip)이 즉시 뜨는 기기에서는 기본 title 툴팁까지 겹쳐 뜨지 않게 뺍니다 */
var PRN_HOVER = null;
function prnHoverDev(){
  if (PRN_HOVER !== null) return PRN_HOVER;
  try { PRN_HOVER = !!(window.matchMedia && window.matchMedia('(hover: hover)').matches); } catch(e){ PRN_HOVER = false; }
  return PRN_HOVER;
}
/** v94 — 보관 배지의 툴팁 속성 — PC(hover:hover)는 data-tip 말풍선 + aria-label 만(중복 title 없음) · 모바일(터치)은 title 도 그대로 */
function prnTipAttrs(tip){
  var full = String(tip == null ? '' : tip);
  if (prnHoverDev()) return ' aria-label="' + esc(full) + '"';
  return ' title="' + esc(full) + '" aria-label="' + esc(full) + '"';
}
/** v94 — 보관 배지의 긴 안내 글(기록일 + 누르면 할 일) */
function prnLongTip(core, printedDate, kind){
  return core + (printedDate ? ' · 기록일 ' + printedDate : '') +
    (kind === 'cont' ? ' · 누르면 수정 · 오늘 진도에 넣기 · 완료(해제)' : ' · 누르면 수정 · 사용 완료(해제)');
}
/** 버튼 하나 HTML — 보관 중이면 색 배지(출력됨=청록 · 이어서=앰버), 아니면 조용한 작은 버튼 */
function prnBtnHtml(name, kind){
  kind = prnKindOf(kind);
  var K = PRN_KIND[kind], base = 'prnbtn' + (kind === 'cont' ? ' cont' : '');
  var it = prnOf(name, null, kind);
  if (it){
    var lb = it.label || '';
    var core = prnFullTip(lb, kind);
    var tip = prnLongTip(core, it.printedDate, kind);
    return '<button type="button" class="' + base + ' on" data-prn="1" data-kind="' + kind + '" data-name="' + esc(name) + '" data-tip="' + esc(core) + '"' + prnTipAttrs(tip) + '>' +
      '<span class="ptag">' + esc(prnShortLabel(lb, kind)) + '</span></button>';
  }
  var quietTip = (kind === 'cont') ? '진도가 절반만 나간 날 — 다음 수업 줄에 「↪️ 이어서 · 내용」 칩으로 따라오게 보관합니다'
                                   : '미리 출력해 둔 수업준비를 보관합니다 — 다음 수업 줄에도 「🖨️ 출력됨」으로 표시됩니다';
  return '<button type="button" class="' + base + '" data-prn="1" data-kind="' + kind + '" data-name="' + esc(name) + '" title="' + esc(quietTip) + '">' + K.btn + '</button>';
}
/** 학생 줄 보관 버튼 HTML — 조용한 `🖨️ 출력` · `↪️ 이어서` 두 개 (보관 중이면 각각 색 배지)
 *  v93 — 두 칩을 한 묶음(.prngrp)으로 — 같은 학생이 둘 다 보관 중이면 좁은 화면에서도 한 줄에 나란히(줄바꿈은 묶음째로) */
function prnBadgeHtml(name){
  var any = !!(prnOf(name, null, 'printed') || prnOf(name, null, 'cont'));
  return '<span class="prngrp' + (any ? ' on' : '') + '">' + prnBtnHtml(name, 'printed') + prnBtnHtml(name, 'cont') + '</span>';
}
/** 보관 버튼 하나를 지금 상태로 맞춥니다(줄 전체를 다시 그리지 않고 글자·색만 바꿈) */
function prnPaintBtn(b, name, kind){
  if (!b) return;
  kind = prnKindOf(kind);
  var K = PRN_KIND[kind], base = 'prnbtn' + (kind === 'cont' ? ' cont' : '');
  var it = prnOf(name, null, kind);
  if (it){
    var lb = it.label || '';
    var core = prnFullTip(lb, kind);
    b.className = base + ' on';
    b.innerHTML = '<span class="ptag">' + esc(prnShortLabel(lb, kind)) + '</span>';
    var fullTip = prnLongTip(core, it.printedDate, kind);
    b.setAttribute('data-tip', core);   // v93 — PC 에서 마우스를 올리면 즉시 뜨는 전체 내용 말풍선
    b.setAttribute('aria-label', fullTip);   // v94 — 접근성용 이름은 항상 유지
    b.title = prnHoverDev() ? '' : fullTip;   // v94 — PC(hover:hover)에서는 다크 말풍선과 겹치는 기본 title 툴팁을 뺍니다
  } else {
    b.className = base;
    b.innerHTML = K.btn;
    b.title = (kind === 'cont') ? '진도가 절반만 나간 날 — 다음 수업 줄에 「↪️ 이어서 · 내용」 칩으로 따라오게 보관합니다'
                                : '미리 출력해 둔 수업준비를 보관합니다 — 다음 수업 줄에도 「🖨️ 출력됨」으로 표시됩니다';
    b.setAttribute('data-tip', '');
  }
}
/** 한 줄의 보관 버튼(출력됨 · 이어서)을 지금 상태로 맞춥니다 */
function prnPaintRow(tr){
  if (!tr || !tr.dataset || !tr.querySelector) return;
  var name = tr.dataset.name;
  prnPaintBtn(tr.querySelector('.prnbtn[data-kind="printed"]'), name, 'printed');
  prnPaintBtn(tr.querySelector('.prnbtn[data-kind="cont"]'), name, 'cont');
  var g = tr.querySelector ? tr.querySelector('.prngrp') : null;
  if (g) g.classList.toggle('on', !!(tr.querySelector('.prnbtn.on')));   // v93 — 보관 중인 칩이 있을 때만 묶음 표시
}
/** 입력 표의 모든 학생 줄 보관 표시를 다시 칠합니다 */
function prnPaintRows(){
  $$('#tbody tr').forEach(function(tr){ if (tr.classList.contains('grprow')) return; prnPaintRow(tr); });
}
/** 팝오버 입력칸 기본값 — 오늘 진도 칸 내용(있으면) → [이어서는 직전 수업 진도] → 다음 개념노트 단원 → 최근 뽑은 단원 */
function prnDefaultLabel(name, kind){
  kind = prnKindOf(kind);
  var tr = rowByName(name);
  if (tr && tr.querySelector){
    var ta = tr.querySelector('td.today textarea');
    var v = ta ? String(ta.value || '').trim() : '';
    if (v) return v.replace(/\s*\n+\s*/g, ' / ').slice(0, 80);
  }
  if (kind === 'cont'){
    try {
      var recs = recentBefore(name, S.date, 1);
      if (recs.length && recs[0].content) return String(recs[0].content).replace(/\s*\n+\s*/g, ' / ').slice(0, 80);
    } catch(eR0){}
  }
  try {
    var nx = (typeof notePrepNextUnit === 'function') ? notePrepNextUnit(name) : null;
    if (nx && nx.title) return String(nx.title);
  } catch(e){}
  try {
    var rc = (typeof notePrepRecentLoad === 'function') ? notePrepRecentLoad() : [];
    if (rc && rc.length && rc[0].title) return String(rc[0].title);
  } catch(e2){}
  return '';
}
/** 팝오버 버튼·안내 글을 지금 상태에 맞춥니다 */
function prnPaintPop(){
  var pop = PRN.pop || {};
  var el = $('#prnPop');
  if (!el) return;
  if (!pop.open){ el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  var kind = prnKindOf(pop.kind), K = PRN_KIND[kind];
  var it = prnOf(pop.name, null, kind);
  var editing = (kind === 'cont') || !it || !!pop.editing;   // 이어서는 바로 편집 · 출력됨은 보관 중이면 「수정」을 눌러야 열림
  var inp = $('#prnLabel');
  if (inp) inp.disabled = !editing || !!pop.busy;
  var title = $('#prnTitle'); if (title) title.textContent = K.popTitle;
  var save = $('#prnSave'), rel = $('#prnRelease'), edit = $('#prnEdit'), toT = $('#prnToToday');
  if (save){
    save.classList.toggle('hidden', !editing);
    save.disabled = !!pop.busy;
    save.textContent = pop.busy ? '저장 중…' : (it ? '수정 저장' : (kind === 'cont' ? '저장' : '저장(보관)'));
  }
  if (rel){
    rel.classList.toggle('hidden', !it);
    rel.disabled = !!pop.busy;
    rel.textContent = K.release;
    rel.classList.toggle('cont', kind === 'cont');
  }
  if (edit) edit.classList.toggle('hidden', !it || !!pop.editing || kind === 'cont');
  if (toT) toT.classList.toggle('hidden', !(kind === 'cont' && it));
  var st = $('#prnState');
  if (st) st.textContent = it ? (K.icon + ' ' + K.label + ' · ' + (it.label || '')) : '아직 보관하지 않았습니다';
  var hint = $('#prnHint');
  if (hint) hint.textContent = (kind === 'cont')
    ? (it ? ('기록일 ' + (it.printedDate || '-') + ' · 다음 수업 줄에도 이 칩이 따라옵니다. 「↪️ 오늘 진도에 넣기」로 오늘 진도 칸에 바로 넣거나 「✅ 완료(해제)」로 지웁니다.')
          : '진도가 절반만 나간 날 적어 두면, 다음 수업 줄에도 「↪️ 이어서 · 내용」 칩으로 따라옵니다.')
    : (it ? ('기록일 ' + (it.printedDate || '-') + ' · 사용을 마쳤으면 「✅ 사용 완료(해제)」로 바로 지웁니다.')
          : '단원이나 메모를 적고 저장(보관)하면 이 학생 줄에 「🖨️ 출력됨」 배지가 다음 수업에도 표시됩니다.');
}
/** 학생 줄의 보관 버튼(🖨️ 출력/출력됨 · ↪️ 이어서) 클릭 → 작은 팝오버를 엽니다 */
function prnOpenPop(name, kind){
  if (!name) return;
  try { rowMenuClose(); } catch (eRM1) {}   // v92 — ⋮ 메뉴를 통해 열 때도 메뉴는 닫힘
  kind = prnKindOf(kind);
  var it = prnOf(name, null, kind);
  var pop = PRN.pop || (PRN.pop = {});
  pop.open = true; pop.name = name; pop.kind = kind; pop.busy = false; pop.editing = !it;   // 출력됨 보관 중이면 처음엔 읽기 상태 — 「수정」
  var el = $('#prnPop');
  if (!el) return;
  var who = $('#prnWho'); if (who) who.textContent = name;
  var inp = $('#prnLabel');
  if (inp) inp.value = it ? (it.label || '') : prnDefaultLabel(name, kind);
  prnPaintPop();
  if ((!it || kind === 'cont') && inp && inp.focus){ try { inp.focus(); if (inp.select) inp.select(); } catch(e0){} }
  /* 개념노트 목차·진도(nlazy)가 아직 안 왔으면 조용히 받아서, 입력칸이 빈 값일 때만 기본값으로 채워 줍니다 */
  if (!it && inp && !String(inp.value || '').trim() && typeof nlazyEnsure === 'function'){
    try {
      nlazyEnsure(function(ok){
        if (!ok) return;
        var pop2 = PRN.pop || {};
        if (!pop2.open || pop2.name !== name || pop2.kind !== kind) return;
        var in2 = $('#prnLabel');
        if (in2 && !String(in2.value || '').trim()){
          var dv = prnDefaultLabel(name, kind);
          if (dv) in2.value = dv;
        }
      });
    } catch(eL) {}
  }
}
/** 팝오버 닫기 */
function prnClosePop(){
  PRN.pop = { open: false, name: '', kind: 'printed', editing: false, busy: false };
  var el = $('#prnPop'); if (el) el.classList.add('hidden');
}
/** 「수정」 — 보관 중인 내용을 입력칸에서 고칠 수 있게 엽니다 */
function prnPopEdit(){
  var pop = PRN.pop || {};
  if (!pop.open || !prnOf(pop.name, null, pop.kind)) return;
  pop.editing = true;
  prnPaintPop();
  var inp = $('#prnLabel');
  if (inp && inp.focus){ try { inp.focus(); if (inp.select) inp.select(); } catch(e1){} }
}
/** 저장(보관) · 수정 저장 — apiPrintedSave(active:true · 종류별) → 돌아온 목록으로 화면 즉시 반영 */
function prnPopSave(){
  var pop = PRN.pop || {};
  if (!pop.open || pop.busy) return;
  var name = pop.name, kind = prnKindOf(pop.kind), K = PRN_KIND[kind];
  var inp = $('#prnLabel');
  var label = inp ? String(inp.value || '').trim() : '';
  if (!label){
    toast((kind === 'cont' ? '이어 할 내용을' : '보관할 단원이나 메모를') + ' 입력해 주세요.', true);
    if (inp && inp.focus){ try { inp.focus(); } catch(e0){} }
    return;
  }
  var t = S.t;
  pop.busy = true; prnPaintPop();
  call('apiPrintedSave', [t, { student: name, kind: kind, label: label, active: true, printedDate: todayYmd() }], function(res){
    pop.busy = false;
    if (!res || !res.ok){ toast((res && res.message) || '보관 표시를 저장하지 못했습니다.', true); prnPaintPop(); return; }
    PRN.doneSeq = (PRN.doneSeq || 0) + 1;
    prnSetItems(res.teacher || t, res.items || []);
    pop.open = false; prnPaintPop();
    toast(K.icon + ' ' + K.label + ' · ' + label + ' — ' + name + ' 줄에 표시했습니다.');
  }, function(err){
    pop.busy = false; prnPaintPop();
    toast('보관 표시 저장 실패: ' + ((err && err.message) || '네트워크 오류'), true);
  });
}
/** ✅ 사용 완료(해제) · ✅ 완료(해제) — 원탭으로 그 종류의 보관만 지웁니다(다른 종류는 그대로) */
function prnPopRelease(){
  var pop = PRN.pop || {};
  if (!pop.open || pop.busy) return;
  var name = pop.name, kind = prnKindOf(pop.kind), K = PRN_KIND[kind];
  var t = S.t;
  pop.busy = true; prnPaintPop();
  call('apiPrintedSave', [t, { student: name, kind: kind, active: false }], function(res){
    pop.busy = false;
    if (!res || !res.ok){ toast((res && res.message) || '보관 표시를 해제하지 못했습니다.', true); prnPaintPop(); return; }
    PRN.doneSeq = (PRN.doneSeq || 0) + 1;
    prnSetItems(res.teacher || t, res.items || []);
    pop.open = false; prnPaintPop();
    toast(name + ' 님의 ' + K.icon + ' ' + K.label + ' 표시를 해제했습니다.');
  }, function(err){
    pop.busy = false; prnPaintPop();
    toast('해제 실패: ' + ((err && err.message) || '네트워크 오류'), true);
  });
}
/** ↪️ 오늘 진도에 넣기 — 이어서 내용을 지금(오늘) 진도 입력칸에 쏙 넣고 초안으로 저장해 둡니다 */
function prnPopToToday(){
  var pop = PRN.pop || {};
  if (!pop.open || !pop.name) return;
  var kind = prnKindOf(pop.kind);
  var inp = $('#prnLabel');
  var label = inp ? String(inp.value || '').trim() : '';
  if (!label){ var it = prnOf(pop.name, null, 'cont'); label = it ? (it.label || '') : ''; }
  if (!label){ toast('오늘 진도에 넣을 내용이 없습니다.', true); return; }
  var name = pop.name;
  var tr = rowByName(name);
  var dk = k2(S.date, name);
  if (tr && tr.querySelector){
    var ta = tr.querySelector('td.today textarea');
    if (ta){
      if (typeof todayCommit === 'function') todayCommit(tr, ta, label, label.length);
      else ta.value = label;
      if (ta.focus){ try { ta.focus(); } catch(e0){} }
    } else S.drafts[dk] = { content: label, note: '', test: '', memo: rowMemoFull(tr) };
  } else {
    S.drafts[dk] = { content: label, note: '', test: '', memo: '' };
  }
  prnClosePop();
  toast('↪️ 오늘 진도 칸에 넣었습니다 — ' + label);
}
/** v94b — 🖨️ 세트 자동 보관 라벨 — `과목명 + ' ' + 단원코드.단원명` (예: `대수` + `0101.지수` → `대수 0101.지수` → 칩 `🖨️ 대수 지수`).
 *  · 이미 과목명(또는 약칭)이 앞에 붙어 있으면 중복으로 붙이지 않습니다(`대수 0101.지수` · `대심 0101.지수` 그대로).
 *  · 과목이 비어 있으면 단원 문자열 그대로(구버전 동작 그대로). */
function prnAutoLabel(subject, unitTitle){
  var s = String(subject == null ? '' : subject).replace(/\s+/g, ' ').trim();
  var u = String(unitTitle == null ? '' : unitTitle).replace(/\s+/g, ' ').trim();
  if (!s) return u;
  if (!u) return s;
  var dup = false;
  try {
    var u2 = prnStripTag(u);
    var sj = prnSubjFind(u2);                           // `대수 0101.지수` · `대수(심화) 0101.지수` · `대심 0101.지수` · `미적1 0301.부정적분`
    if (sj && sj.start === 0) dup = true;
    if (!dup){
      var uc = u2.replace(/\s+/g, ''), sc = s.replace(/\s+/g, '');
      var sAb = prnSubjFind(s);                        // 과목의 약칭(`대수(심화)` → `대심` · `미적분1` → `미적1` · `공통수학2` → `공수2` · `확률과통계` → `확통`)
      var abc = sAb ? String(sAb.abbr).replace(/\s+/g, '') : '';
      if (uc.indexOf(sc) === 0 || (abc && uc.indexOf(abc) === 0)) dup = true;   // 공백만 다른 과목명·약칭이 이미 앞에
    }
  } catch (e){}
  return dup ? u : (s + ' ' + u);
}
/** 3안 — 개념노트 진도표 `🖨️ 세트` 합본 PDF 성공 시 printed 만 자동 보관(cont 는 절대 건드리지 않음).
 *  실패·오류 때는 호출하지 않습니다(70-note.js notePrepHandle 합본 성공 콜백). cb(ok) */
function prnAutoRecord(student, label, cb){
  var name = String(student == null ? '' : student).trim();
  var lb = String(label == null ? '' : label).trim();
  var t = S.t;
  if (!name || !lb || !t){ if (cb) cb(false); return; }
  call('apiPrintedSave', [t, { student: name, kind: 'printed', label: lb, active: true, printedDate: todayYmd() }], function(res){
    if (!res || !res.ok){ if (cb) cb(false); return; }
    PRN.doneSeq = (PRN.doneSeq || 0) + 1;
    prnSetItems(res.teacher || t, res.items || []);
    toast('🖨️ 출력됨 표시됨 — ' + name + ' 줄 · ' + lb);
    if (cb) cb(true);
  }, function(){ if (cb) cb(false); });
}
/** 진도 저장과 함께 조용히 해제(2안 확인에서 「예」를 고른 경우) */
function prnReleaseQuiet(name, kind){
  var t = S.t, k = prnKindOf(kind), K = PRN_KIND[k];
  if (!name || !t) return;
  call('apiPrintedSave', [t, { student: name, kind: k, active: false }], function(res){
    if (!res || !res.ok) return;
    PRN.doneSeq = (PRN.doneSeq || 0) + 1;
    prnSetItems(res.teacher || t, res.items || []);
    toast(name + ' 님의 ' + K.icon + ' ' + K.label + ' 표시를 해제했습니다.');
  }, function(){});
}
/** 오늘 출력이 필요한 학생인가 — 🖨️ 출력됨 배지 없음 + 결석으로 저장된 줄 아님(1안 🖨️ 미출력 N) */
function prnNeedPrint(name, kind){
  if (prnOf(name, null, 'printed')) return false;
  var rec = recOn(name, S.date, kind || '');
  var draft = draftOf(S.date, name);
  if (absentStateOf(rec, draft).saved) return false;
  return true;
}
/** 🖨️ 미출력 N — 오늘 수업 목록(현재 선생님·요일) 중 출력됨 배지가 없고 결석 저장되지 않은 학생 수 */
function prnNeedCount(){
  var entries = viewEntries(S.day, S.date) || [];
  var n = 0;
  for (var i = 0; i < entries.length; i++){
    var e = entries[i];
    if (prnNeedPrint(e.n, e.s === '특강' ? '특강' : '')) n++;
  }
  return n;
}

/* ═════════════════ v92 · ⋮ 학생 줄 메뉴 (평소 숨긴 🖨️ 출력 · ↪️ 이어서 보관 열기 · 화면 전용) ═════════════════
 * v91 의 조용한 `🖨️ 출력` · `↪️ 이어서` 버튼은 평소에는 숨기고(공간 차지 0) 보관 중 배지(.on)만 항상 보이게 했습니다.
 *  · PC(마우스 있는 기기 · ≥769px): 학생 줄에 마우스를 올리거나 입력 중(:focus-within)일 때만 조용히 나타남(CSS)
 *  · 모바일(≤768px · hover 없음): 줄 오른쪽 ⋮ 버튼 → 이 메뉴에서 `🖨️ 출력됨 표시` · `↪️ 이어서 표시`
 *    (이미 보관 중이면 `🖨️ 출력됨 관리` · `↪️ 이어서 관리` + ✓ + 내용)
 *  · 메뉴는 문서에 하나(#rowMenu)만 두고, 누른 줄의 ⋮ 버튼 옆에 붙여 엽니다. 항목을 누르면 기존 팝오버(#prnPop)가 열립니다.
 */
var RM = { open: false, name: '' };
/** ⋮ 메뉴 안 글 — 학생 이름 + 두 항목(🖨️ 출력됨 · ↪️ 이어서) — 보관 중이면 ✓ 와 내용 */
function rowMenuHtml(name){
  var h = '<div class="rmhead">' + esc(name) + ' <span>보관 표시 열기 · 관리</span></div>';
  ['printed', 'cont'].forEach(function(kind){
    var K = PRN_KIND[kind], it = prnOf(name, null, kind);
    var ttl = K.icon + ' ' + K.label + (it ? ' 관리' : ' 표시');
    var sub = it ? (it.label || '내용 없음')
      : (kind === 'cont' ? '아직 보관 안 함 · 진도가 절반만 나간 날' : '아직 보관 안 함 · 미리 출력해 둔 단원');
    h += '<button type="button" class="rmitem' + (kind === 'cont' ? ' cont' : '') + (it ? ' on' : '') + '" role="menuitem" data-rmk="' + kind + '">' +
      '<span class="rmic">' + K.icon + '</span>' +
      '<span class="rmtxt"><span class="rmttl">' + ttl + '</span><span class="rmsub">' + esc(sub) + '</span></span>' +
      (it ? '<span class="rmck">✓</span>' : '') + '</button>';
  });
  h += '<div class="rmhint">보관 중인 표시는 줄에 배지로 항상 보입니다. 여기서 열어 내용을 고치거나 해제할 수 있습니다.</div>';
  return h;
}
/** ⋮ 메뉴를 누른 줄 옆에 붙여 엽니다 — btn 은 누른 .rmbtn (없으면 자리만 잡지 않고 가운데) */
function rowMenuOpen(name, btn){
  name = String(name == null ? '' : name);
  if (!name) return;
  var el = $('#rowMenu');
  if (!el) return;
  RM.open = true; RM.name = name;
  el.innerHTML = rowMenuHtml(name);
  el.classList.remove('hidden');
  $$('#tbody tr .rmbtn.on').forEach(function(b){ b.classList.remove('on'); });
  if (btn && btn.classList) btn.classList.add('on');
  try {
    var rc = (btn && btn.getBoundingClientRect) ? btn.getBoundingClientRect() : null;
    if (rc && typeof window !== 'undefined'){
      var vw = window.innerWidth || 390, vh = window.innerHeight || 800;
      var mw = el.offsetWidth || 268, mh = el.offsetHeight || 168;
      var left = rc.right - mw;                                   // 오른쪽 끝을 ⋮ 버튼 오른쪽에 맞춤
      if (left + mw > vw - 8) left = vw - 8 - mw;
      if (left < 8) left = 8;
      var top = rc.bottom + 6;
      if (top + mh > vh - 8) top = rc.top - mh - 6;               // 아래가 좁으면 위로 펼침
      if (top < 8) top = 8;
      el.style.left = Math.round(left) + 'px'; el.style.top = Math.round(top) + 'px';
    }
  } catch (eP) {}
}
/** ⋮ 버튼 누름 — 같은 학생이면 닫고, 다른 학생이면 그 줄 옆에 새로 엽니다 */
function rowMenuToggle(name, btn){
  if (RM.open && RM.name === name){ rowMenuClose(); return; }
  rowMenuOpen(name, btn);
}
/** ⋮ 메뉴 닫기 — ⋮ 버튼의 눌림 표시(.on)도 지웁니다 */
function rowMenuClose(){
  RM.open = false; RM.name = '';
  var el = $('#rowMenu');
  if (el){ el.classList.add('hidden'); el.innerHTML = ''; }
  $$('#tbody tr .rmbtn.on').forEach(function(b){ b.classList.remove('on'); });
}
/** 메뉴가 열려 있는 동안 보관 목록이 바뀌면(동기화 등) 글만 다시 칠합니다 */
function rowMenuRefresh(){
  if (!RM.open) return;
  var el = $('#rowMenu');
  if (!el) return;
  el.innerHTML = rowMenuHtml(RM.name);
}
/** 메뉴 항목 선택 — `🖨️ 출력됨` · `↪️ 이어서` → 메뉴를 닫고 기존 팝오버(#prnPop)를 엽니다 */
function rowMenuPick(kind){
  var name = RM.name;
  kind = prnKindOf(kind);
  rowMenuClose();
  if (name) prnOpenPop(name, kind);
}
/** 줄 오른쪽 ⋮ 메뉴 버튼 HTML — 평소 옅게, PC 는 줄 hover/입력 중에 또렷하게(CSS) */
function rowMenuBtnHtml(name){
  return '<button type="button" class="rmbtn" data-act="rowmenu" data-name="' + esc(name) + '" aria-haspopup="menu" aria-label="' + esc(name) + ' 보관 메뉴" title="더보기 — 🖨️ 출력됨 · ↪️ 이어서 보관 열기">⋮</button>';
}

function rowFor(name, idx, total, isSpRow, entry){
  var isSp = !!isSpRow;                                    // v55 — ❄️ 특강 줄
  var sched = (isSp && entry && entry.sched) ? entry : null;   // v110 — 날짜별 특강 일정표 항목(유형·상태·메모)
  var rec = recOn(name, S.date, isSp ? '특강' : '');
  var draft = draftOf(S.date, name);
  var content = draft ? draft.content : (rec ? rec.content : '');
  var note = draft ? draft.note : (rec ? rec.note : '');
  var memo = draft ? (draft.memo || '') : (rec ? (rec.memo || '') : '');
  var test = draft ? (draft.test || '') : (rec ? (rec.test || '') : '');
  var tp = testSplit(test);
  var wprev = (typeof dailyWrongLatest === 'function') ? dailyWrongLatest(memo) : null;   // v121 — 오늘 클큐 오답번호 미리보기
  var nprev = (typeof dailyNoteLatest === 'function') ? dailyNoteLatest(memo) : null;      // v130 — 오늘 오답노트 배지
  var exOn = isSp ? null : extraOf(name, S.date, S.day);
  // v116 — 독립 보강 줄(entry.x)과 같은 날 정규 수업 + 보강(exOn)을 구분합니다.
  //   정규 줄(entry.x=false)에 같은 날 보강예약이 있으면 mk — 정규 1줄 그대로 + `+ 보강` 배지(진도·테스트·과제·출결·문자를 한 칸에 기록)
  var isExtra = !!(entry && entry.x);
  var mk = (!isSp && !isExtra && exOn) ? exOn : null;
  var mkTip = mk ? ('정규 수업일 · 이 날 줄에 보강 배지 표시' + (mk.s ? ' (' + mk.s + ' 보강)' : ' (보강 시간 미지정)') +
    (mk.done ? ' — 출석으로 저장되어 보강완료' : '') + '. 진도·테스트·과제·출결은 이 줄에 함께 기록됩니다. ✕를 누르면 이 날 보강만 뺍니다.') : '';
  var pending = !!S.tx[k2(S.date, name)];
  var absState = absentStateOf(rec, draft);      // v60 — 결석 표시(지금 화면 / 저장됨)
  /* v135 — 서버 저장이 확인된 줄만 「저장됨」 배지 (저장 중 · 입력 미저장 · 임시 큐면 숨김) */
  var dirty0 = dirtyOfVals(content, note, memo, test, rec);
  var queued0 = (typeof saveqHas === 'function') && saveqHas(S.t, S.date, name, isSp ? '특강' : '');
  var confirmed0 = !!rec && !pending && !dirty0 && !queued0;
  // 🕙 시간대 배지 — 이 요일 시간(1부/2부, 토요일은 10시/12시). 누르면 1부 ↔ 2부 (v22)
  var slot = isSp ? '특강' : (isExtra ? exOn.s : slotOf(name, S.day));
  var no = (isSp || isExtra) ? 0 : ((GS_NO && GS_NO[name]) ? GS_NO[name] : groupNo(name));   // 이 시간대 묶음 안에서 1,2,3… (v23 · v71 학년순이면 화면 차례)
  var canDrag = !isSp && !isExtra && !GS_NO && groupListOf(name).length > 1;   // v71 — 학년순 정렬 중에는 순서 끌기 잠금
  var tr = document.createElement('tr');
  tr.dataset.name = name;
  tr.dataset.slot = slot;
  tr.dataset.kind = isSp ? '특강' : '';                   // v55 — 저장할 때 수업시간 = 특강
  if (isSp) tr.classList.add('is-sp');
  if (sched && sched.sstatus === '결석') tr.classList.add('sp-abs');     // v110 — 특강일정 「결석」
  if (sched && sched.skind === '보강') tr.classList.add('sp-makeup');    // v110 — 특강일정 「보강」
  if (rec) tr.classList.add('has-rec');
  if (absState.live) tr.classList.add('absent');                  // v60 — 이름 취소선·흐린 톤
  if (absState.saved && confirmed0) tr.classList.add('absent-saved');   // v60 · v135 — 서버 저장이 확인된 결석 줄만
  if (S.sel[k2(S.date, name)]) tr.classList.add('checked');
  if (mk) tr.classList.add('has-mk');                             // v116 — 같은 날 정규 수업 + 보강(+ 보강 배지)
  var memoSp = memoSplit(memo);                              // v134 — textarea 에는 순수 메모만 · 시스템 태그는 _memoTags 로 보관
  tr._memoTags = memoSp.tags;
  if (memoSp.text) tr.classList.add('has-memo');             // v98 · v134 — 선생님이 직접 쓴 메모가 있는 줄만(시스템 태그만이면 숨김 유지 · 펼침 높이 재기)
  tr.innerHTML =
    '<td class="c-chk">' +
      '<input type="checkbox" class="rowchk"' + (S.sel[k2(S.date, name)] ? ' checked' : '') + '>' +
    '</td>' +
    '<td class="who">' +
      '<div class="whohead">' +
        '<button class="wno' + (no ? '' : ' off') + '" data-act="no" title="' +
          (isSp ? '방학특강 줄은 정규 순번과 따로 셈합니다' : (isExtra ? '보강 학생은 순번이 없습니다' : '클릭하여 이 시간대 안에서 순번 이동')) + '">' + (no ? no : '–') + '</button>' +
        '<div class="nm">' + esc(name) + '</div>' +
        (sched && sched.smemo ? '<span class="tag-spmemo" title="특강 일정 메모 — ❄️ 특강 일정표에서 바꿉니다">' + esc(sched.smemo) + '</span>' : '') +
        (isSp
          ? '<button class="sbadge sp" data-act="spinfo" title="방학특강 (13:00~16:00) — 정규 수업과 따로 저장됩니다. 특강 요일은 명단 관리에서 바꿉니다">특강</button>'
          : '<button class="sbadge ' + slotClass(slot) + '" data-act="slot" title="' +
            (isExtra ? '오늘만 적용되는 시간대 — 누르면 ' + partLabels(S.day).join(' ↔ ') + '로 바뀝니다'
                     : '누르면 이 요일 시간대가 ' + partLabels(S.day).join(' → ') + '로 바뀝니다') +
            '">' + esc(slotName(slot)) + '</button>') +
        '<button class="dh" data-act="drag" title="' +
          (isSp ? '방학특강 줄은 순서를 바꿀 수 없습니다' : (isExtra ? '보강 학생은 순서를 바꿀 수 없습니다' : (canDrag ? '끌어서 순서 바꾸기' : '같은 시간대 학생이 없어 순서를 바꿀 수 없습니다'))) +
          '"' + (canDrag ? '' : ' disabled') + ' aria-label="순서 끌어놓기">⋮⋮</button>' +
      '</div>' +
      /* v108 — 2줄 .row2: 왼쪽 .r2l (결석 · 저장됨 …) …… 오른쪽 .r2r (🔍 📁 🔗 ⋮) 한 줄 고정
         · 3줄 🖨️ 출력됨(.prngrp)은 r2l·r2r 뒤 단독 줄(flex-basis 100%) — 2줄로 올라가지 않습니다 */
      '<div class="row2">' +
        '<div class="r2l">' +
          examBadgeHtml(name, S.date) +
          '<button class="abs' + (absState.live ? ' on' : '') + '" data-act="abs">결석</button>' +
          '<span class="badge-saved' + ((absState.saved && confirmed0) ? ' abs-saved' : '') + (confirmed0 ? '' : ' hidden') + '" title="' +
            (confirmed0 ? (absState.saved ? '결석으로 저장된 줄입니다' : '오늘 진도가 저장되어 있습니다') : '아직 시트에 저장이 끝나지 않은 줄입니다') + '">' +
            (confirmed0 ? (absState.saved ? '✕ 결석 저장됨' : '저장됨') : '') + '</span>' +
          (mk ? '<span class="mkgrp"><span class="tag-mk' + (mk.done ? ' done' : '') + '" title="' + esc(mkTip) + '">' + (mk.done ? '보강완료' : '+ 보강') + '</span>' +
            '<button type="button" class="rmx mkrx" data-act="rmmk" title="이 날 보강만 빼기 — 정규 수업 줄은 그대로 둡니다">✕</button></span>' : '') +
          (isSp ? '<span class="tag-sp">[특강]</span>' : '') +
          (sched && sched.skind === '보강' ? '<span class="tag-spkind">보강</span>' : '') +
          (sched && sched.sstatus === '결석' ? '<span class="tag-spabs">특강 결석</span>' : '') +
          (isExtra ? '<span class="tag-extra">' + (isSp ? '오늘만' : '보강') + '</span><button class="rmx" data-act="rmextra" title="오늘 목록에서 빼기">✕</button>' : '') +
        '</div>' +
        '<div class="r2r">' +
          stuQaHtml(name, { icon: true, cls: 'rowqa' }) +   /* v88 — 🔍 진도 조회 · 📁 자료함 · 🔗 학부모 링크 복사 */
          rowMenuBtnHtml(name) +   /* v92 — ⋮ 줄 메뉴 (평소 숨긴 🖨️ 출력 · ↪️ 이어서 보관을 여기서 엽니다) */
        '</div>' +
        prnBadgeHtml(name) +   /* v91 — 🖨️ 출력됨 보관 배지(보관 중이면 청록 배지 · 아니면 조용한 출력 버튼) · v108 3줄 단독 */
      '</div>' +
    '</td>' +
    '<td class="last">' + lastCellHtml(name) + '</td>' +
    '<td class="today">' +
      '<div class="qbtns">' +
        '<button type="button" class="qb note" data-act="note" title="이 학생의 개념노트 단원별 진도표를 엽니다 — 단원을 누르면 아래 칸에 [개념노트] 과목 단원이 함께 적힙니다">개념노트</button>' +
        '<button type="button" class="qb" data-act="qprob" title="오늘 진도 칸에 [문제풀이] 줄을 넣고 바로 이어 적을 수 있게 합니다">문제풀이</button>' +
        '<button type="button" class="qb" data-act="qexam" title="오늘 진도 칸에 [시험대비] 줄을 넣고 바로 이어 적을 수 있게 합니다">시험대비</button>' +
      '</div>' +
      '<textarea rows="1" placeholder="오늘 다룬 진도 (교재·단원·페이지)">' + esc(content) + '</textarea></td>' +
    /* v123 — 과제 칸 위 선택형 3칩 `완료 / 부분 / 미완료` (다시 누르면 해제) → 🔒 교사 메모(F열)에 [과제: …] 태그로 저장 · 안 누르면 기존 자유입력 그대로 */
    '<td class="note">' +
      (typeof hwChipsHtml === 'function' ? hwChipsHtml(memo) : '') +
      '<textarea rows="1" placeholder="과제·특이사항">' + esc(note) + '</textarea></td>' +
    /* v123 — 일일테스트: 시험명 · 점수 칸 아래 빠른 입력 `맞힌 개수 / 전체 개수`(기본 전체 12) · −/+ 스테퍼 · % 자동 표시 */
    /* v124 — `📝 시험지·오답` 버튼과 오늘 클큐 오답번호 미리보기(.qbprev)를 `오늘 진도 입력`에서 이 칸(시험명 입력칸 위)으로 이동 — 같은 data-act="daily" 로 #dailyModal */
    '<td class="test"><div class="dtbar">' +
      '<button type="button" class="qb daily" data-act="daily" title="일일테스트 시험지를 고르고 클큐 오답번호를 기록합니다 — 고른 시험지 이름은 이 학생의 일일테스트 시험명 칸에 넣습니다">📝 시험지·오답</button>' +
      '<span class="qbprev' + (wprev ? '' : ' hidden') + '" data-qbprev' + (wprev ? ' title="' + esc('오늘 클큐 오답번호 · ' + wprev.test) + '"' : '') + '>' + (wprev ? esc(dailyWrongLabel(wprev.wrong)) : '') + '</span>' +   /* v121 — 오답: 3, 7, 11 / 만점 */
      '<a class="qbnote' + (nprev ? '' : ' hidden') + '" data-qbnote' + (nprev ? ((nprev.dl || (typeof dailyNoteDownloadUrl === 'function' ? dailyNoteDownloadUrl(nprev.url) : '')) ? ' href="' + esc(nprev.dl || dailyNoteDownloadUrl(nprev.url)) + '" download rel="noopener" title="' + esc('오늘 오답노트' + (nprev.test ? ' · ' + nprev.test : '') + ' — 바로 다운로드') + '"' : ' target="_blank" rel="noopener" href="' + esc(nprev.view) + '" title="' + esc('오늘 오답노트' + (nprev.test ? ' · ' + nprev.test : '') + ' — 새 탭에서 엽니다') + '"') : '') + '>' + (nprev && (nprev.dl || (typeof dailyNoteDownloadUrl === 'function' ? dailyNoteDownloadUrl(nprev.url) : '')) ? '📥 바로 다운로드' : '오답노트') + '</a>' +   /* v130 — 오답노트 배지 · v131 Drive 파일은 📥 바로 다운로드 */
    '</div><div class="ttp">' +
      '<input type="text" class="tp-n" autocomplete="off" placeholder="시험명 (예: 고차방정식)" title="시험명만 써도 되고, 점수와 함께 써도 됩니다. 예: 일일테스트, 고차방정식 — 이 내용은 학부모 문자에도 함께 들어갑니다." value="' + esc(tp.name) + '">' +
      '<input type="text" class="tp-s" autocomplete="off" placeholder="점수 (예: 8/10, 85점)" title="점수만 써도 되고, 시험명과 함께 써도 됩니다. 예: 8/10, 85점 — 이 내용은 학부모 문자에도 함께 들어갑니다." value="' + esc(tp.score) + '">' +
    '</div>' +
      (typeof tsqHtml === 'function' ? tsqHtml(tp.score) : '') +
    '</td>' +
    '<td class="memo"><textarea rows="1" placeholder="🔒 학부모에게 보내지 않는 메모" title="여기에 쓴 내용은 학부모 문자에 들어가지 않습니다. Alt+Enter로 줄바꿈">' + esc(memoSp.text) + '</textarea></td>' +
    '<td class="act"><button class="btnrow' + (rec ? ' on' : '') + (pending ? ' pending' : '') + '" data-act="save">' +
      (pending ? '저장 중…' : (rec ? '수정 저장' : '저장')) + '</button></td>';
  return tr;
}

function rowByName(name, kind){
  var rows = $$('#tbody tr');
  for (var i = 0; i < rows.length; i++){
    if (rows[i].dataset.name !== name) continue;
    if (rows[i].classList.contains('grprow')) continue;
    // v55 — kind 를 주면 그 구분의 줄만 (정규 '' / 특강 '특강'). 안 주면 어느 줄이든.
    if (kind !== undefined && (rows[i].dataset.kind === '특강' ? '특강' : '') !== (kind === '특강' ? '특강' : '')) continue;
    return rows[i];
  }
  return null;
}

function patchRow(tr){
  if (!tr) return;
  var name = tr.dataset.name;
  var rec = recOn(name, S.date, tr.dataset.kind);
  var draft = draftOf(S.date, name);
  var absState = absentStateOf(rec, draft);       // v60 — rec(저장됨)·초안(저장 전)을 함께 봅니다
  var pending = !!S.tx[k2(S.date, name)];
  /* v135 — 서버 저장이 확인된 줄만 「저장됨」 배지 (저장 중 · 입력 미저장 · 임시 큐면 숨김) */
  var dirtyRow = rowIsDirty(tr);
  var queuedRow = (typeof saveqHas === 'function') && saveqHas(S.t, S.date, name, tr.dataset.kind);
  var confirmed = !!rec && !pending && !dirtyRow && !queuedRow;
  tr.classList.toggle('has-rec', !!rec);
  tr.classList.toggle('absent', absState.live);                 // 이름 취소선
  tr.classList.toggle('absent-saved', absState.saved && confirmed);   // 연한 빨강 줄 (서버에 저장된 결석)
  var absBtn = tr.querySelector('.abs');
  if (absBtn) absBtn.classList.toggle('on', absState.live);      // 결석 버튼 빨간 활성
  var badge = tr.querySelector('.badge-saved');
  if (badge){
    badge.classList.toggle('hidden', !confirmed);
    badge.classList.toggle('abs-saved', absState.saved && confirmed);
    badge.textContent = confirmed ? (absState.saved ? '✕ 결석 저장됨' : '저장됨') : '';
    badge.title = confirmed ? (absState.saved ? '결석으로 저장된 줄입니다' : '오늘 진도가 저장되어 있습니다') : '아직 시트에 저장이 끝나지 않은 줄입니다';
  }
  var btn = tr.querySelector('td.act .btnrow');
  if (btn){
    btn.classList.toggle('on', !!rec);
    btn.classList.toggle('pending', pending);
    btn.textContent = pending ? '저장 중…' : (rec ? '수정 저장' : '저장');
  }
  var mta = tr.querySelector('td.memo textarea');
  var mfull = rowMemoFull(tr);                 // v134 — 순수 메모 + 보관 중인 시스템 태그(전체 메모)
  tr.classList.toggle('has-memo', !!(mta && memoHasUserText(mta.value)));   // v98 · v134 — 직접 쓴 메모가 있을 때만(시스템 태그만이면 숨김 유지)
  var wqEl = tr.querySelector('.qbprev');      // v121 — 오답번호 미리보기 칩(.qbprev)도 지금 메모로
  if (wqEl){
    var wq = (typeof dailyWrongLatest === 'function') ? dailyWrongLatest(mfull) : null;
    wqEl.classList.toggle('hidden', !wq);
    wqEl.textContent = wq ? dailyWrongLabel(wq.wrong) : '';
    wqEl.title = wq ? ('오늘 클큐 오답번호 · ' + wq.test) : '';
  }
  var nqEl = tr.querySelector('.qbnote');      // v130 — 오답노트 배지(.qbnote)도 지금 메모로 · v131 Drive 파일은 📥 바로 다운로드
  if (nqEl){
    var nq = (typeof dailyNoteLatest === 'function') ? dailyNoteLatest(mfull) : null;
    nqEl.classList.toggle('hidden', !nq);
    if (nq){
      var nqDl = nq.dl || (typeof dailyNoteDownloadUrl === 'function' ? dailyNoteDownloadUrl(nq.url) : '');
      if (nqDl){
        nqEl.setAttribute('href', nqDl);
        if (nqEl.removeAttribute) nqEl.removeAttribute('target');
        nqEl.setAttribute('download', '');
        nqEl.setAttribute('rel', 'noopener');
        nqEl.title = '오늘 오답노트' + (nq.test ? ' · ' + nq.test : '') + ' — 바로 다운로드';
      } else {
        nqEl.setAttribute('href', nq.view);
        nqEl.setAttribute('target', '_blank');
        if (nqEl.removeAttribute) nqEl.removeAttribute('download');
        nqEl.setAttribute('rel', 'noopener');
        nqEl.title = '오늘 오답노트' + (nq.test ? ' · ' + nq.test : '') + ' — 새 탭에서 엽니다';
      }
      nqEl.textContent = nqDl ? '📥 바로 다운로드' : '오답노트';
    } else {
      if (nqEl.removeAttribute){ nqEl.removeAttribute('href'); nqEl.removeAttribute('target'); nqEl.removeAttribute('download'); }
      nqEl.textContent = '오답노트';
      nqEl.title = '';
    }
  }
  /* v123 — 과제 3칩 상태(교사 메모 [과제: …] 태그) · 빠른 점수 입력(% 표시)도 지금 값으로 맞춤 */
  try { if (typeof hwPaintRow === 'function') hwPaintRow(tr); } catch(eHW0) {}
  try { if (typeof tsqSyncFromScore === 'function'){ var ts0 = tr.querySelector('td.test .tp-s'); if (ts0) tsqSyncFromScore(tr); } } catch(eTS0) {}
  var mkTag = tr.querySelector('.tag-mk');      // v116 — 같은 날 정규 수업 + 보강: 출석 저장으로 끝났으면 「보강완료」
  if (mkTag){
    var mkDoneNow = extraDoneFor(S.t, S.date, name);
    mkTag.classList.toggle('done', mkDoneNow);
    mkTag.textContent = mkDoneNow ? '보강완료' : '+ 보강';
  }
  prnPaintRow(tr);   // v91 — 🖨️ 출력됨 보관 배지도 지금 상태로
}
function refreshLastCells(){
  $$('#tbody tr').forEach(function(tr){
    var cell = tr.querySelector('td.last');
    if (cell) cell.innerHTML = lastCellHtml(tr.dataset.name);
  });
}

function applySearch(){
  var q = ($('#q').value || '').trim();
  $$('#tbody tr').forEach(function(tr){
    if (tr.classList.contains('grprow')){ tr.classList.toggle('hidden', !!q); return; }
    tr.classList.toggle('hidden', !mpMatch(tr.dataset.name || '', q));   // v40 — 이름 일부 또는 초성
  });
  restripeRows();        // v89h — 보이는 학생 줄만 다시 세어 짝수 줄 예다
  try { mobFilterBadge(); } catch (eMB2) {}   // v103 — 검색어가 켜지면 모바일 필터 버튼에 `필터 · N`
}
/** v89h — 오늘의 수업 입력 PC 학생 줄무늬: 5시·7시·특강 그룹(grprow)마다 1번부터 세어 짝수 줄에 .alt.
 *  검색으로 숨긴 줄은 건너뛰어, 걸러 낸 뒤에도 줄무늬가 한 줄 걸러 이어지게 합니다. */
function restripeRows(){
  var n = 0;
  $$('#tbody tr').forEach(function(tr){
    if (tr.classList.contains('grprow')){ n = 0; return; }
    if (tr.classList.contains('hidden')){ tr.classList.remove('alt'); return; }
    tr.classList.toggle('alt', (n % 2) === 1);
    n++;
  });
}
function visibleRows(){
  return $$('#tbody tr').filter(function(tr){
    return !tr.classList.contains('hidden') && !tr.classList.contains('grprow');
  });
}
function focusCell(tr, which){
  if (!tr) return;
  var el = which === 'note' ? tr.querySelector('td.note textarea')
    : (which === 'test' ? tr.querySelector('td.test .tp-n')
    : (which === 'tscore' ? tr.querySelector('td.test .tp-s')
    : (which === 'tsq-hit' ? (tr.querySelector('td.test .tsq-hit') || tr.querySelector('td.test .tp-s'))
    : (which === 'memo' ? tr.querySelector('td.memo textarea') : tr.querySelector('td.today textarea')))));
  if (el){ el.focus(); if (el.select) el.select(); }
}
function focusRow(name){
  var tr = rowByName(name);
  if (tr){ tr.scrollIntoView({block:'center'}); focusCell(tr, 'today'); }
}
function updateSelCount(){
  var n = $$('#tbody .rowchk').filter(function(c){ return c.checked; }).length;
  var el = $('#selN');
  if (el) el.textContent = n;
  /* v155 — `선택 저장 N` 은 체크한 학생이 1명 이상일 때만 보입니다 (0명이면 .hidden · 버튼·클릭·저장 동작은 그대로) */
  var sb = $('#btnSel');
  if (sb && sb.classList) sb.classList.toggle('hidden', n === 0);
  $$('#tbody tr').forEach(function(tr){
    var c = tr.querySelector('.rowchk');
    tr.classList.toggle('checked', !!(c && c.checked));
  });
}
function rowValues(tr){
  return {
    name: tr.dataset.name,
    content: tr.querySelector('td.today textarea').value,
    note: tr.querySelector('td.note textarea').value,
    test: testOf(tr),
    memo: rowMemoFull(tr),                               // v134 — 순수 메모 + 보관 중인 시스템 태그(저장 문자열)
    kind: (tr.dataset.kind === '특강' ? '특강' : ''),     // v55 — 특강 줄
    slot: (tr.dataset.slot || '')
  };
}
/** 바뀐 줄만: 저장된 값과 다르거나, 저장된 값을 지운 경우 */
function collect(rows){
  var out = [];
  rows.forEach(function(tr){
    var v = rowValues(tr);
    var c = (v.content || '').trim();
    var n = (v.note || '').trim();
    var t = (v.test || '').trim();
    var m = (v.memo || '').trim();
    var saved = recOn(v.name, S.date, v.kind);
    var sc = saved ? (saved.content || '').trim() : '';
    var sn = saved ? (saved.note || '').trim() : '';
    var st2 = saved ? (saved.test || '').trim() : '';
    var sm = saved ? (saved.memo || '').trim() : '';
    if (c === sc && n === sn && t === st2 && m === sm) return;
    out.push({ name: v.name, content: c, note: n, test: t, memo: m, kind: v.kind, slot: v.slot });
  });
  return out;
}

/* ═════════════════ v135 — 🛡️ 저장 안전장치: 원터치 즉시 저장 · 미저장 경고 · 실패 자동 재시도 (화면 전용 · 서버/시트 변경 없음)
 *   · ① 원터치(결석 · 과제 3칩)는 누르는 즉시 이 학생 1줄을 apiSave 로 자동 저장합니다.
 *        성공 응답(res.ok)을 받은 뒤에만 「✕ 결석 저장됨」/「저장됨」 배지와 토스트가 뜹니다 —
 *        저장 중(pending) 또는 실패(임시 큐) 상태에서는 절대 「저장됨」으로 보이지 않습니다.
 *   · ② 텍스트 입력칸(진도 · 과제 · 일일테스트 · 교사 메모)을 고쳤거나 저장이 끝나지 않은 줄 수를 실시간으로 세어
 *        `⚠️ 미저장 N명 · 지금 저장` 띠(#unsavedBar)로 보여 줍니다. 누르면 미저장 줄을 바로 저장합니다.
 *        미저장 줄이나 재시도 대기 큐가 남아 있으면 beforeunload 로 닫기·새로고침을 막습니다(90-events).
 *   · ③ 저장 실패(네트워크 끊김 · 타임아웃 · 서버 오류)는 화면을 되돌리고 그 줄의 최신 내용을 localStorage
 *        임시 큐(SAVEQ_KEY = 'mj_saveq_v135')에 보관합니다. `저장 대기 N건 (재시도 중)` 배지를 띄우고
 *        online 이벤트 · 10초/30초/60초 백오프 타이머 · 앱 재오픈 때 자동 재시도해 성공하면 큐에서 지우고
 *        「임시 저장된 N건 반영 완료」 토스트를 띄웁니다.
 *   · ④ 오래된 화면 덮어쓰기 최소화 — 줄마다 ROWVER(최신 입력·저장 번호)를 두고, 응답이 돌아온 사이 더 새로 고쳤거나
 *        저장한 줄은 옛 응답으로 덮지 않습니다. 재시도는 보내기 직전 화면의 최신 값으로 다시 채워 보냅니다.
 */
var ROWVER = {};
var ROWVER_N = 0;
function rowSaveKey(teacher, date, name, kind){ return teacher + '|' + date + '|' + name + '|' + (kind === '특강' ? '특강' : ''); }
function rowVerOf(teacher, date, name, kind){ return ROWVER[rowSaveKey(teacher, date, name, kind)] || 0; }
function rowVerBump(teacher, date, name, kind){ var k = rowSaveKey(teacher, date, name, kind); ROWVER[k] = ++ROWVER_N; return ROWVER[k]; }
function dirtyOfVals(content, note, memo, test, rec){
  var c = (content || '').trim(), n = (note || '').trim(), m = (memo || '').trim(), t = (test || '').trim();
  var sc = rec ? (rec.content || '').trim() : '';
  var sn = rec ? (rec.note || '').trim() : '';
  var sm = rec ? (rec.memo || '').trim() : '';
  var st = rec ? (rec.test || '').trim() : '';
  return !(c === sc && n === sn && m === sm && t === st);
}
/** 지금 화면의 이 줄이 시트 저장값(recOn)과 다른가 — 아직 저장하지 않은 입력이 있는 줄 */
function rowIsDirty(tr){
  if (!tr || !tr.querySelector) return false;
  try {
    var v = rowValues(tr);
    return dirtyOfVals(v.content, v.note, v.memo, v.test, recOn(v.name, S.date, v.kind));
  } catch(e){ return false; }
}
function rowPending(tr){ return !!(tr && S.tx && S.tx[k2(S.date, tr.dataset.name)]); }
function rowQueued(tr){
  return !!(tr && typeof saveqHas === 'function' && saveqHas(S.t, S.date, tr.dataset.name, tr.dataset.kind));
}
function rowUnconfirmed(tr){ return rowIsDirty(tr) || rowPending(tr) || rowQueued(tr); }

/* ── localStorage 임시 큐 (저장 실패분 자동 재시도) ── */
var SAVEQ_KEY = 'mj_saveq_v135';
var SAVEQ_DELAYS135 = [10000, 30000, 60000];
var SAVEQ = { items: [], busy: false, timer: null, delay: 0, loaded: false, manual: false, batchDone: 0, lastErr: '' };
function saveqLoad(){
  if (SAVEQ.loaded) return SAVEQ.items;
  SAVEQ.loaded = true;
  try {
    var raw = localStorage.getItem(SAVEQ_KEY);
    if (raw){
      var o = JSON.parse(raw);
      var arr = (o && o.items) ? o.items : (o && o.length ? o : []);
      if (arr && arr.length){
        SAVEQ.items = arr.filter(function(x){ return !!(x && x.name && x.date && x.teacher); }).map(function(x){
          var kd = (x.kind === '특강') ? '특강' : '';
          return { key: rowSaveKey(x.teacher, x.date, x.name, kd), teacher: x.teacher, date: x.date, name: x.name,
            kind: kd, slot: x.slot || '', content: x.content || '', note: x.note || '', memo: x.memo || '',
            test: x.test || '', ver: x.ver || 0, tries: x.tries || 0, ts: x.ts || 0 };
        });
      }
    }
  } catch(e){ SAVEQ.items = []; }
  return SAVEQ.items;
}
function saveqPersist(){
  try { localStorage.setItem(SAVEQ_KEY, JSON.stringify({ v: 135, items: SAVEQ.items })); } catch(e){}
}
function saveqFind(teacher, date, name, kind){
  saveqLoad();
  var k = rowSaveKey(teacher, date, name, kind);
  for (var i = 0; i < SAVEQ.items.length; i++) if (SAVEQ.items[i].key === k) return SAVEQ.items[i];
  return null;
}
function saveqHas(teacher, date, name, kind){ return !!saveqFind(teacher, date, name, kind); }
function saveqCount(){ saveqLoad(); return SAVEQ.items.length; }
function saveqPut(rec, teacher, date, ver){
  saveqLoad();
  var kd = (rec.kind === '특강') ? '특강' : '';
  var k = rowSaveKey(teacher, date, rec.name, kd);
  var it = saveqFind(teacher, date, rec.name, kd);
  if (!it){
    it = { key: k, teacher: teacher, date: date, name: rec.name, kind: kd, slot: rec.slot || '', ver: 0, tries: 0, ts: 0 };
    SAVEQ.items.push(it);
  }
  it.content = rec.content || ''; it.note = rec.note || ''; it.memo = rec.memo || ''; it.test = rec.test || '';
  if (rec.slot != null && rec.slot !== '') it.slot = rec.slot;
  it.ver = (ver != null) ? ver : (ROWVER[k] || 0);
  it.ts = Date.now();
  saveqPersist();
  saveqPaint();
  return it;
}
/** 저장을 새로 시작하는 줄의 임시 보관이 있으면 최신 스냅샷으로 맞춰 둡니다(성공 시 지움 · 실패 시 그대로 재시도) */
function saveqSync(teacher, date, rec, ver){
  var it = saveqFind(teacher, date, rec.name, rec.kind);
  if (!it) return null;
  it.content = rec.content || ''; it.note = rec.note || ''; it.memo = rec.memo || ''; it.test = rec.test || '';
  if (rec.slot != null && rec.slot !== '') it.slot = rec.slot;
  it.ver = (ver != null) ? ver : it.ver;
  it.ts = Date.now();
  saveqPersist();
  saveqPaint();
  return it;
}
function saveqRemoveKey(key){
  var changed = false;
  for (var i = SAVEQ.items.length - 1; i >= 0; i--) if (SAVEQ.items[i].key === key){ SAVEQ.items.splice(i, 1); changed = true; }
  if (changed){ saveqPersist(); saveqPaint(); }
  return changed;
}
/** 저장 성공한 버전 이하의 임시 보관만 지웁니다 — 그 사이 더 새로 고친 줄(ver > maxVer)은 남겨 둡니다 */
function saveqRemoveRow(teacher, date, name, kind, maxVer){
  var it = saveqFind(teacher, date, name, kind);
  if (!it) return false;
  if (maxVer != null && it.ver > maxVer) return false;
  return saveqRemoveKey(it.key);
}
/** rows: 지금 화면에 보이는 줄인지 — teacher/date/name/kind 가 같으면 화면의 최신 값 스냅샷 */
function rowSnapshotFor(teacher, date, name, kind){
  if (teacher !== S.t || date !== S.date) return null;
  var kd = (kind === '특강') ? '특강' : '';
  var rows = $$('#tbody tr');
  for (var i = 0; i < rows.length; i++){
    var tr = rows[i];
    if (tr.classList.contains('grprow')) continue;
    if (tr.dataset.name !== name) continue;
    if ((tr.dataset.kind === '특강' ? '특강' : '') !== kd) continue;
    try { return rowValues(tr); } catch(e){ return null; }
  }
  return null;
}
/** 임시 큐 항목을 지금 화면의 초안(S.drafts)으로 얹습니다 — 앱을 다시 열거나 ⟳ 동기화 · apiDay · 전체 이력 응답이 와도
 *  보관 중인 변경이 화면에서 사라지지 않고, 저장된 값(recOn)과 달라 「미저장」으로 세어지고 저장 버튼·지금 저장이 그대로 보냅니다.
 *  (캐시 recOn 은 서버가 확인한 값 그대로 두어 「저장됨」 오표시와, 저장된 값과 같아 collect 에서 빠지는 값 유실을 막습니다.) */
function saveqApplyToCache(teacher){
  saveqLoad();
  var any = false;
  SAVEQ.items.forEach(function(it){
    if (teacher && it.teacher !== teacher) return;
    if (!S.byT[it.teacher]) return;
    if (it.teacher !== S.t) return;        // 초안 키(k2)는 지금 선생님(S.t) 기준 — 다른 선생님 것은 그 화면으로 바꿀 때 얹습니다
    S.drafts[k2(it.date, it.name)] = { content: it.content || '', note: it.note || '', memo: it.memo || '', test: it.test || '' };
    if (!it.ver) it.ver = rowVerBump(it.teacher, it.date, it.name, it.kind);
    any = true;
  });
  if (any) saveqPersist();
  return any;
}
function saveqPaint(){
  saveqLoad();
  try { paintSaveGuard(); } catch(e){}
  return SAVEQ.items.length;
}
function saveqSchedule(ms){
  saveqLoad();
  if (!SAVEQ.items.length) return;
  if (SAVEQ.timer) return;
  var d = (ms != null) ? ms : SAVEQ_DELAYS135[Math.min(SAVEQ.delay, SAVEQ_DELAYS135.length - 1)];
  SAVEQ.timer = setTimeout(function(){ SAVEQ.timer = null; saveqPump(); }, d);
}
function saveqRetryNow(manual){
  if (manual) SAVEQ.manual = true;
  if (SAVEQ.timer){ clearTimeout(SAVEQ.timer); SAVEQ.timer = null; }
  saveqPump();
}
function saveqBootKick(){
  saveqLoad();
  try { paintSaveGuard(); } catch(e){}
  if (!SAVEQ.items.length) return 0;
  if (tokGet() && (typeof navigator === 'undefined' || navigator.onLine !== false)) saveqSchedule(1200);
  return SAVEQ.items.length;
}
function saveqPump(){
  saveqLoad();
  if (SAVEQ.busy) return;
  if (!SAVEQ.items.length){ SAVEQ.delay = 0; saveqPaint(); return; }
  if (typeof navigator !== 'undefined' && navigator.onLine === false){ saveqSchedule(); return; }
  if (!tokGet()) return;
  var it = null;
  for (var i = 0; i < SAVEQ.items.length; i++){
    var x = SAVEQ.items[i];
    if (S.tx && S.tx[k3(x.teacher, x.date, x.name)]) continue;   // SQ 가 지금 저장 중인 줄은 그쪽 응답을 기다립니다
    it = x; break;
  }
  if (!it){ saveqSchedule(5000); return; }
  /* 큐 항목이 최신 스냅샷입니다 — 입력할 때마다 input 핸들러가 qit 를 화면 값으로 갱신하므로
     여기서 화면 값을 다시 읽지 않습니다(늦게 도착한 apiDay·동기화의 낡은 화면 값으로 보관분을 덮지 않게). */
  var sent = { key: it.key, ver: it.ver || 0, content: it.content || '', note: it.note || '', memo: it.memo || '', test: it.test || '', slot: it.slot || '' };
  SAVEQ.busy = true;
  call('apiSave', [{ teacher: it.teacher, date: it.date, records: [{ name: it.name, kind: it.kind || '', slot: sent.slot, content: sent.content, note: sent.note, memo: sent.memo, test: sent.test }] }], function(res){
    SAVEQ.busy = false;
    if (!res || !res.ok){ saveqFail(sent.key, (res && res.message) || '서버 오류'); return; }
    saveqOk(sent, res);
  }, function(err){
    SAVEQ.busy = false;
    saveqFail(sent.key, (err && err.message) ? err.message : String(err || '네트워크 오류'));
  });
}
function saveqFail(key, msg){
  SAVEQ.lastErr = msg || '';
  var it = null;
  for (var i = 0; i < SAVEQ.items.length; i++) if (SAVEQ.items[i].key === key){ it = SAVEQ.items[i]; break; }
  if (it){ it.tries = (it.tries || 0) + 1; it.ts = Date.now(); saveqPersist(); }
  SAVEQ.delay = Math.min(SAVEQ.delay + 1, SAVEQ_DELAYS135.length - 1);
  saveqPaint();
  if (SAVEQ.manual){ SAVEQ.manual = false; try { toast('재시도 실패: ' + (msg || '알 수 없는 오류') + ' — 잠시 후 다시 시도합니다.', true); } catch(e){} }
  saveqSchedule();
}
function saveqOk(sent, res){
  var it = null, idx = -1;
  for (var i = 0; i < SAVEQ.items.length; i++) if (SAVEQ.items[i].key === sent.key){ it = SAVEQ.items[i]; idx = i; break; }
  if (!it){ SAVEQ.busy = false; saveqPump(); return; }
  var x = (res && res.results && res.results[0]) ? res.results[0] : null;
  var outC = x ? (x.content || '') : sent.content, outN = x ? (x.note || '') : sent.note;
  var outM = x ? (x.memo || '') : sent.memo, outT = x ? (x.test || '') : sent.test;
  var live = rowSnapshotFor(it.teacher, it.date, it.name, it.kind);
  var liveChanged = live && dirtyOfVals(live.content, live.note, live.memo, live.test, { content: sent.content, note: sent.note, memo: sent.memo, test: sent.test });
  var newerVer = (it.ver || 0) > (sent.ver || 0);
  var tx = S.tx ? S.tx[k3(it.teacher, it.date, it.name)] : null;
  if (!tx){
    /* 방금 저장된 값으로 캐시를 맞춥니다(그 사이 새 저장이 떠 있으면 그쪽 낙관적 값을 덮지 않음) */
    applyLocalRec(it.teacher, it.date, it.name, outC, outN, outM, outT, it.kind);
    if (liveChanged){
      /* 보내는 사이 그 줄을 더 고쳤습니다 — 새 값은 큐에 남겨 이어서 재시도 */
      it.content = live.content || ''; it.note = live.note || ''; it.memo = live.memo || ''; it.test = live.test || '';
      if (live.slot) it.slot = live.slot;
      it.ver = Math.max(it.ver || 0, ROWVER[it.key] || 0);
      saveqPersist();
    } else if (!newerVer){
      SAVEQ.items.splice(idx, 1);
      saveqPersist();
      dropDraftFor(it.teacher, it.date, it.name, it.kind);
      SAVEQ.batchDone = (SAVEQ.batchDone || 0) + 1;
    }
  } else {
    /* 그 사이 SQ 가 이 줄의 새 저장을 시작했습니다 — 큐 항목은 그 저장이 끝날 때 정리됩니다 */
    if (it.ver && it.ver <= sent.ver) { SAVEQ.items.splice(idx, 1); saveqPersist(); }
  }
  if (it.teacher === S.t && it.date === S.date){
    var trq = rowByName(it.name, it.kind);
    if (trq) patchRow(trq);
    refreshLastCells();
  }
  updateLookupCounts();
  if (S.current) renderStudent(S.current, true);
  updateHeader();
  try { paintSlotF(); } catch(ePSq) {}
  try { histRefreshSoon(it.teacher); } catch(eHq) {}
  saveqPaint();
  if (!SAVEQ.items.length){
    SAVEQ.delay = 0; SAVEQ.lastErr = '';
    var dn = SAVEQ.batchDone || 0; SAVEQ.batchDone = 0;
    if (dn > 0) toast('임시 저장된 ' + dn + '건 반영 완료');
  }
  SAVEQ.busy = false;
  saveqPump();
}
/** 드래프트 비우기 — teacher/date/name 의 초안을 지웁니다(지금 선생님·날짜면 k2) */
function dropDraftFor(teacher, date, name, kind){
  if (teacher === S.t) dropDraft(date, name);
  else delete S.drafts[teacher + '|' + date + '|' + name];
}
/** 지금 화면의 오늘 줄 중 아직 시트 저장이 끝나지 않은 학생 수 (다른 입력 · 저장 중 · 임시 큐) */
function unsavedRowCount(){
  var rows = $$('#tbody tr');
  var seen = {}, n = 0;
  for (var i = 0; i < rows.length; i++){
    var tr = rows[i];
    if (tr.classList.contains('grprow')) continue;
    var name = tr.dataset.name || '';
    if (!name) continue;
    if (seen[name]) continue;
    if (rowUnconfirmed(tr)){ seen[name] = 1; n++; }
  }
  return n;
}
function hasUnsavedWork(){
  try {
    if (typeof SQ !== 'undefined' && (SQ.busy || SQ.items.length)) return true;
    if (saveqCount() > 0) return true;
    if (unsavedRowCount() > 0) return true;
  } catch(e){}
  return false;
}
/** #saveGuard — `⚠️ 미저장 N명 · 지금 저장` 띠 + `저장 대기 N건 (재시도 중)` 배지 */
function paintSaveGuard(){
  var box = $('#saveGuard');
  var ub = $('#unsavedBar'), rb = $('#retryBar');
  if (!ub && !rb) return null;
  var un = 0;
  try { un = unsavedRowCount(); } catch(e){ un = 0; }
  var qn = 0;
  try { qn = saveqCount(); } catch(e2){ qn = 0; }
  if (ub){
    ub.classList.toggle('hidden', !(un > 0));
    var ut = $('#unsavedTxt');
    if (ut) ut.textContent = '⚠️ 미저장 ' + un + '명 · 지금 저장';
    else ub.textContent = '⚠️ 미저장 ' + un + '명 · 지금 저장';
  }
  if (rb){
    rb.classList.toggle('hidden', !(qn > 0));
    rb.classList.toggle('fail', !!(qn > 0 && SAVEQ.lastErr));
    var rt = $('#retryTxt');
    var qtxt = '저장 대기 ' + qn + '건 (재시도 중)';
    if (rt) rt.textContent = qtxt; else rb.textContent = qtxt;
    rb.title = qn > 0
      ? ('저장에 실패해 이 기기에 임시 보관 중인 변경 ' + qn + '건 — 누르면 지금 바로 다시 시도합니다.' + (SAVEQ.lastErr ? ' (마지막 오류: ' + SAVEQ.lastErr + ')' : ''))
      : '';
  }
  if (box && box.classList) box.classList.toggle('hidden', !(un > 0 || qn > 0));
  return { unsaved: un, queued: qn };
}
/** `지금 저장` — 지금 화면의 미저장·임시 보관 줄을 모두 시트에 저장합니다 */
function saveUnsavedNow(){
  var rows = $$('#tbody tr').filter(function(tr){
    if (tr.classList.contains('grprow')) return false;
    return rowIsDirty(tr) || rowQueued(tr);
  });
  if (!rows.length){
    if (SQ.busy || SQ.items.length) toast('저장 중입니다…');
    else toast('미저장 내용이 없습니다.');
    paintSaveGuard();
    return 0;
  }
  saveRows(rows, '미저장', { quietEmpty: true });
  return rows.length;
}

/* ───── 저장: 화면 먼저, 서버는 백그라운드 ───── */
var SQ = { items: [], busy: false };
function saveRows(rows, label, opts){
  opts = opts || {};
  var recs = collect(rows);
  if (!recs.length){
    var cleaned = false;
    try {
      (rows || []).forEach(function(tr){
        if (!tr || !tr.dataset) return;
        var it = (typeof saveqFind === 'function') ? saveqFind(S.t, S.date, tr.dataset.name, tr.dataset.kind) : null;
        if (it){
          var v = rowValues(tr);
          if (!dirtyOfVals(v.content, v.note, v.memo, v.test, { content: it.content, note: it.note, memo: it.memo, test: it.test })){ saveqRemoveKey(it.key); cleaned = true; }
        }
      });
    } catch(e0){}
    if (!opts.quiet) toast('저장할 내용이 없습니다. (바뀐 칸이 없습니다)');
    try { paintSaveGuard(); } catch(e1){}
    return 0;
  }
  var date = S.date;
  var teacher = S.t;
  var mkDone = [];
  var prevs = {}, vers = {};
  recs.forEach(function(r){
    var key = rowSaveKey(teacher, date, r.name, r.kind);
    var prev = recOn(r.name, date, r.kind);
    prevs[key] = prev
      ? { existed: true, content: prev.content || '', note: prev.note || '', memo: prev.memo || '', test: prev.test || '' }
      : { existed: false, content: '', note: '', memo: '', test: '' };
    var ver = rowVerBump(teacher, date, r.name, r.kind);
    vers[key] = ver;
    var wasDone = extraDoneFor(teacher, date, r.name);
    applyLocalRec(teacher, date, r.name, r.content, r.note, r.memo, r.test, r.kind);   // 화면·카운트 즉시 갱신
    S.tx[k3(teacher, date, r.name)] = ver;
    if (typeof saveqSync === 'function' && saveqHas(teacher, date, r.name, r.kind)) saveqSync(teacher, date, r, ver);
    if (!wasDone && extraSameDayReg(teacher, date, r.name) && extraReservedOn(teacher, date, r.name) && extraDoneFor(teacher, date, r.name)) mkDone.push(r.name);
  });
  rows.forEach(function(tr){
    var chk = tr.querySelector('.rowchk');
    if (chk && chk.checked){ chk.checked = false; S.sel[k2(S.date, tr.dataset.name)] = false; }
    patchRow(tr);          // v60 — 결석/출석 표시는 patchRow 가 rec 상태를 보고 맞춥니다
    tr.classList.add('saved');
    setTimeout(function(){ tr.classList.remove('saved'); }, 1200);
  });
  updateSelCount();
  refreshLastCells();
  updateLookupCounts();
  paintTT();
  paintExJump();
  paintGangboMiss();
  try { if (GB.open) renderGbModal(); } catch (eGB0) {}
  try { paintSlotF(); } catch (ePS1) {}
  try { if (typeof HWM !== 'undefined' && HWM.open) hwRenderModal(); } catch (eHW1) {}
  if (S.current) renderStudent(S.current, true);
  updateHeader();
  if (opts.doneMsg) toast(opts.doneMsg + ' 저장 중…');
  else toast(label + ' ' + recs.length + '명 저장됨' + (recs.length > 1 ? ' — 저장 중…' : ''));
  SQ.items.push({ teacher: teacher, date: date, records: recs, mkDone: mkDone, prevs: prevs, vers: vers, doneMsg: opts.doneMsg || '', label: label || '' });
  pumpSave();
  try { paintSaveGuard(); } catch(e2){}
  return recs.length;
}

function pumpSave(){
  if (SQ.busy || !SQ.items.length){ updateHeader(); try { paintSaveGuard(); } catch(e0){} return; }
  var job = SQ.items.shift();
  SQ.busy = true;
  updateHeader();
  call('apiSave', [{ teacher: job.teacher, date: job.date, records: job.records }], function(res){
    SQ.busy = false;
    if (!res || !res.ok){
      saveFailed(job, res && res.message);
      pumpSave();
      return;
    }
    saveOk(job, res);
    pumpSave();
  }, function(err){
    SQ.busy = false;
    saveFailed(job, err && err.message ? err.message : err);
    pumpSave();
  });
}

/** 저장 성공 응답 처리 — 최신 버전(ROWVER)인 줄만 응답 값으로 맞추고, 그 사이 더 고친 줄은 덮지 않습니다. */
function saveOk(job, res){
  var byName = {};
  (res && res.results || []).forEach(function(x){ byName[(x.name || '') + '|' + (x.kind || '')] = x; });
  var anyLatest = false;
  (job.records || []).forEach(function(r){
    var key = rowSaveKey(job.teacher, job.date, r.name, r.kind);
    var ver = job.vers ? job.vers[key] : 0;
    var isLatest = (!ver || ver === ROWVER[key]);
    var txK = k3(job.teacher, job.date, r.name);
    if (!ver || S.tx[txK] === ver) delete S.tx[txK];   // 더 새 저장이 걸려 있으면 그 표시는 남겨 둡니다
    if (!isLatest) return;
    var x = byName[(r.name || '') + '|' + (r.kind || '')];
    applyLocalRec(job.teacher, job.date, r.name,
      x ? (x.content || '') : (r.content || ''), x ? (x.note || '') : (r.note || ''),
      x ? (x.memo || '') : (r.memo || ''), x ? (x.test || '') : (r.test || ''), r.kind || '');
    dropDraftFor(job.teacher, job.date, r.name, r.kind);
    if (typeof saveqRemoveRow === 'function') saveqRemoveRow(job.teacher, job.date, r.name, r.kind, ver);
    anyLatest = true;
  });
  if (job.teacher === S.t && job.date === S.date){
    (job.records || []).forEach(function(r){ patchRow(rowByName(r.name, r.kind)); });
    refreshLastCells();
  }
  updateLookupCounts();
  if (S.current) renderStudent(S.current, true);
  updateHeader();
  try { paintSlotF(); } catch (ePS2) {}
  try { if (typeof HWM !== 'undefined' && HWM.open) hwRenderModal(); } catch (eHW2) {}
  histRefreshSoon(job.teacher);
  if (job.mkDone && job.mkDone.length && job.teacher === S.t && job.date === S.date){
    try { if (GB.open) renderGbModal(); } catch (eGB1) {}
    paintTT(); paintExJump();
    toast(job.mkDone.join(', ') + ' 님 보강완료 처리했습니다.');
  }
  if (job.doneMsg && anyLatest) toast(job.doneMsg);   // v135 — 원터치 저장 성공 확인 (실패 시엔 절대 뜨지 않음)
  try { paintSaveGuard(); } catch(eSG0) {}
}

function saveFailed(job, msg){
  var errMsg = msg || '알 수 없는 오류';
  SAVEQ.lastErr = errMsg;   // v135 — 재시도 배지(.fail · title)에 마지막 오류를 보여 줍니다
  var queued = 0;
  (job.records || []).forEach(function(r){
    var key = rowSaveKey(job.teacher, job.date, r.name, r.kind);
    var ver = job.vers ? job.vers[key] : 0;
    var isLatest = (!ver || ver === ROWVER[key]);
    var txK = k3(job.teacher, job.date, r.name);
    if (!ver || S.tx[txK] === ver) delete S.tx[txK];
    if (!isLatest) return;             // 그 사이 더 새로 저장·입력한 줄은 새 버전이 처리합니다
    /* 저장 전 시트 값으로 되돌립니다 — 성공 전에 「저장됨」으로 보이지 않게 */
    var prev = job.prevs && job.prevs[key];
    if (prev){
      if (prev.existed) applyLocalRec(job.teacher, job.date, r.name, prev.content, prev.note, prev.memo, prev.test, r.kind || '');
      else applyLocalRec(job.teacher, job.date, r.name, '', '', '', '', r.kind || '');
    }
    /* 지금 화면 값(그 사이 더 고쳤을 수 있음)을 우선해 localStorage 임시 큐에 보관 */
    var live = rowSnapshotFor(job.teacher, job.date, r.name, r.kind);
    var rec = live || { name: r.name, kind: r.kind || '', slot: r.slot || '', content: r.content || '', note: r.note || '', memo: r.memo || '', test: r.test || '' };
    saveqPut(rec, job.teacher, job.date, ver || undefined);
    queued++;
  });
  if (job.teacher === S.t && job.date === S.date){
    (job.records || []).forEach(function(r){ patchRow(rowByName(r.name, r.kind)); });
    refreshLastCells();
  }
  updateLookupCounts();
  if (S.current) renderStudent(S.current, true);
  updateHeader();
  toast('저장 실패: ' + errMsg + ' — 이 기기에 임시 보관하고 자동 재시도합니다.', true);
  try { paintSlotF(); } catch(e1){}
  try { paintSaveGuard(); } catch(e2){}
  if (queued && typeof saveqSchedule === 'function') saveqSchedule();
}

/* ───── 줄 동작: 지난 진도 복사 / 결석 / 저장 / 보강 줄 빼기 ───── */
function onRowAction(e){
  var prb = e.target.closest('[data-prn]');   // v91 — 🖨️ 출력됨 / ↪️ 이어서 보관 배지 → 작은 팝오버(저장 · 수정 · 오늘 진도에 넣기 · 해제)
  if (prb){
    if (e.stopPropagation) e.stopPropagation();
    try { rowMenuClose(); } catch (eRM0) {}   // v92 — ⋮ 메뉴가 열려 있었으면 닫고 팝오버만
    prnOpenPop(prb.dataset.name, prb.dataset.kind);
    return;
  }
  var sqb = e.target.closest('[data-sq]');   // v88 — 🔍 진도 조회 · 📁 자료함 · 🔗 학부모 링크 복사 (줄 안 원클릭 버튼)
  if (sqb){
    if (e.stopPropagation) e.stopPropagation();
    var sqtr = sqb.closest('tr');
    if (sqtr) stuQuickAct(sqb.dataset.sq, sqtr.dataset.name, S.t);
    return;
  }
  /* v123 — 일일테스트 빠른 점수 −/+ 스테퍼 · 과제 3칩 토글 (저장은 그 줄의 저장 버튼) */
  var tsqb = e.target.closest && e.target.closest('[data-tsq-act]');
  if (tsqb){
    var tsr = tsqb.closest('tr');
    if (tsr && typeof tsqStep === 'function') tsqStep(tsr, tsqb.dataset.tsqAct === 'inc' ? 1 : -1);
    return;
  }
  var hwb = e.target.closest && e.target.closest('[data-hw]');
  if (hwb){
    var htr = hwb.closest('tr');
    if (htr && typeof hwToggle === 'function') hwToggle(htr, hwb.dataset.hw);
    return;
  }
  var btn = e.target.closest('[data-act]');
  if (!btn) return;
  var tr = btn.closest('tr');
  if (!tr) return;
  var act = btn.dataset.act;

  if (act === 'lnoteopen'){            // v131 — 지난 수업 칸 +N건 → 🔍 학생별 진도 조회 「오답노트 모음」으로 이동
    if (e.stopPropagation) e.stopPropagation();
    var lvnm = tr ? tr.dataset.name : '';
    if (lvnm && typeof selectStudent === 'function'){
      if (typeof showTab === 'function') showTab('lookup');
      selectStudent(lvnm);
      try { var lvEl = document.getElementById('lkVault'); if (lvEl && lvEl.scrollIntoView) lvEl.scrollIntoView({ block: 'center' }); } catch(eLV){}
    }
    return;
  }
  if (act === 'rowmenu'){              // v92 — ⋮ 줄 메뉴 (🖨️ 출력됨 · ↪️ 이어서 보관 열기/관리)
    rowMenuToggle(tr.dataset.name, btn);
    return;
  }
  if (act === 'note'){                 // v43 — 개념노트: 이 학생의 진도표 모달 (오늘 진도 칸에도 함께 적힘)
    noteOpen(tr.dataset.name, null, 'input');
    return;
  }
  if (act === 'daily'){                // v119 — 📝 일일테스트 독립 선택 칸 (오늘 진도·개념노트와 따로)
    dailyOpen(tr.dataset.name, tr.dataset.kind || '');
    return;
  }
  if (act === 'qprob'){ todayMarkPut(tr, '문제풀이'); return; }   // v43 — 「[문제풀이] 」 줄 + 커서
  if (act === 'qexam'){ todayMarkPut(tr, '시험대비'); return; }   // v43 — 「[시험대비] 」 줄 + 커서
  if (act === 'copy'){
    var st = lastBefore(tr.dataset.name, S.date);
    if (!st || !st.content) return;
    var ta = tr.querySelector('td.today textarea');
    var cur = ta.value.trim();
    ta.value = cur ? cur + ' / ' + st.content : st.content;
    S.drafts[k2(S.date, tr.dataset.name)] = { content: ta.value, note: tr.querySelector('td.note textarea').value,
      test: testOf(tr), memo: rowMemoFull(tr) };
    ta.focus();
    toast('지난 진도를 복사했습니다.');
  } else if (act === 'abs'){
    var ni = tr.querySelector('td.note textarea');
    var on = btn.classList.toggle('on');
    if (on){
      if (!ni.value.trim()) ni.value = '결석';
      else if (ni.value.indexOf('결석') < 0) ni.value = '결석 / ' + ni.value.trim();
    } else {
      ni.value = ni.value.replace(/^결석\s*\/\s*/, '').replace(/^결석$/, '').trim();
    }
    S.drafts[k2(S.date, tr.dataset.name)] = { content: tr.querySelector('td.today textarea').value, note: ni.value,
      test: testOf(tr), memo: rowMemoFull(tr) };
    patchRow(tr);      // v60 — 결석 버튼·이름 취소선·줄 표시를 한 곳에서 맞춥니다
    /* v135 — 누르는 즉시 이 학생 1줄을 시트에 자동 저장 (성공 응답 뒤에만 「결석 저장됨」 표시 · 실패 시 임시 큐) */
    try {
      rowVerBump(S.t, S.date, tr.dataset.name, tr.dataset.kind);
      saveRows([tr], '이 학생', { auto: true, quietEmpty: true, doneMsg: on ? '결석 저장됨' : '결석 해제 저장됨' });
    } catch (eABS) {}
  } else if (act === 'save'){
    /* v109 — 저장 버튼 → 확인 팝업 없이 바로 저장 · 🖨️ 출력됨 배지는 그대로 둠(수동 해제만 — 배지 팝오버 · ⋮ 메뉴) */
    saveRows([tr], '이 학생');
  } else if (act === 'slot'){
    toggleRowSlot(tr);
  } else if (act === 'spinfo'){        // v55 — 특강 배지는 안내만 (특강 요일은 명단 관리에서)
    toast(tr.dataset.name + ' 님 방학특강 줄입니다. 특강 요일은 👥 명단 관리에서 바꿉니다.');
  } else if (act === 'no'){
    if (GS_NO){ toast('학년순 정렬 중에는 순서를 바꿀 수 없습니다. 학년순을 끄고 바꿔 주세요.'); return; }   // v71
    startNoEdit(tr);
  } else if (act === 'drag'){
    /* ⋮⋮ 는 pointerdown 에서 바로 끌기가 시작됩니다 */
  } else if (act === 'rmextra'){
    var nm = tr.dataset.name;
    var hadRec = !!recOn(nm, S.date, tr.dataset.kind);
    removeExtra(S.t, S.date, nm, true);        // v26 — 보강예약에서도 함께 뺍니다
    renderRows();
    toast(nm + ' 님을 오늘 목록에서 뺐습니다.' + (hadRec ? ' (저장된 기록은 누적기록에 남아 있습니다)' : ''));
  } else if (act === 'rmmk'){
    // v116 — 같은 날 정규 수업 + 보강: 그 날 보강만 뺍니다 (정규 수업 줄은 그대로 · 기록도 그대로)
    var nmMk = tr.dataset.name;
    removeExtra(S.t, S.date, nmMk, true);
    toast(nmMk + ' 님의 이 날 보강만 뺐습니다. (정규 수업 줄은 그대로)');
  }
}

/* ───── v43 — 「오늘 진도 입력」 칸의 구분표시([개념노트]·[문제풀이]·[시험대비]) ─────
 * 칸 위 빠른 버튼으로 [문제풀이]·[시험대비]를 누르면 그 표시가 들어간 줄을 만들고 커서를 그 뒤로 옮깁니다.
 * 이미 그 표시가 있으면 줄을 더하지 않고 그 줄 끝으로 커서만 옮깁니다(중복 삽입 없음).
 * 값이 바뀌면 실제 입력과 같은 input 이벤트를 내어 초안·자동 높이·저장 표시가 그대로 돌아갑니다. */
function todayTagOf(tag){ return '[' + tag + ']'; }
/** 오늘 진도 칸 값을 바꾸고, 초안·자동 높이를 실제 타이핑과 같게 맞춥니다. caret이 숫자면 커서도 옮깁니다. */
function todayCommit(tr, ta, next, caret){
  if (!ta) return;
  ta.value = next;
  var ev;
  try { ev = new Event('input', { bubbles: true }); } catch(e0){ ev = document.createEvent('Event'); ev.initEvent('input', true, true); }
  ta.dispatchEvent(ev);
  var dk = k2(S.date, tr && tr.dataset ? tr.dataset.name : '');
  var d = S.drafts[dk];
  if (d) d.content = next; else S.drafts[dk] = { content: next, note: '', test: '', memo: '' };
  if (typeof caret === 'number'){
    try { ta.focus(); ta.setSelectionRange(caret, caret); } catch(e1){ try { ta.focus(); } catch(e2){} }
  }
}
function todayMarkPut(tr, tag){
  if (!tr) return;
  var ta = tr.querySelector('td.today textarea');
  if (!ta) return;
  var mark = todayTagOf(tag);
  var cur = String(ta.value || '');
  var at = cur.indexOf(mark);
  if (at >= 0){
    // 이미 있으면 줄을 더하지 않고 그 줄 끝으로 커서만 옮깁니다
    var nl = cur.indexOf('\n', at);
    todayCommit(tr, ta, cur, nl < 0 ? cur.length : nl);
    toast('이미 ' + mark + ' 줄이 있어 그 줄로 옮겼습니다.');
    return;
  }
  var body = cur.replace(/\s+$/, '');
  var next = (body ? body + '\n' : '') + mark + ' ';
  todayCommit(tr, ta, next, next.length);
}

/* ───── 오늘만(보강) ───── */
var extraSlotSel = '';   // 보강 추가 줄에서 고른 시간대 — 그 요일 이름표 ('5시'/'7시' 또는 '10시'/'12시')
/** 보강 줄 시간 칩 — 고른 요일 이름표로 다시 그립니다 (토요일은 10시·12시) */
function buildExtraSlotChips(){
  var wrap = $('#extraSlot');
  if (!wrap) return;
  var L = partLabels(S.day);
  wrap.innerHTML =
    '<button class="dchip" type="button" data-slot="' + L[0] + '">' + L[0] + '</button>' +
    '<button class="dchip" type="button" data-slot="' + L[1] + '">' + L[1] + '</button>' +
    '<button class="dchip" type="button" data-slot="">미지정</button>' +
    (spMode() ? '<button class="dchip sp" type="button" data-slot="특강">❄️ 특강</button>' : '');   // v55
  paintExtraSlot();
}
function paintExtraSlot(){
  $$('#extraSlot .dchip').forEach(function(b){
    var s = b.dataset.slot || '';
    b.className = dchipClass(s === extraSlotSel, s);
  });
}
function showExtraBar(on){
  $('#extraBar').classList.toggle('hidden', !on);
  if (on){ $('#extraName').value = ''; extraSlotSel = ''; buildExtraSlotChips(); $('#extraName').focus(); }
}
/** 그 날짜 화면(입력 탭)에 보강 한 명 넣기 — 성공하면 true
 *  화면 먼저 반영하고 보강예약(서버)에도 남겨 새로고침해도 시간표에 그대로 보이게 합니다 (v26).
 *  '＋ 오늘만 학생 추가(보강)' 입력줄도 모바일 팝업(v36)도 이 함수를 씁니다. */
function addExtraToday(nm, slot){
  nm = String(nm == null ? '' : nm).trim();
  if (!nm){ toast('학생 이름을 입력해 주세요.'); return false; }
  var isSp = (slot === '특강');                      // v55 — 특강은 정규 명단 학생도 오늘만 넣을 수 있습니다
  if (extraEntriesOn(S.date, S.day, S.t).some(function(e){ return e.n === nm; })){ toast(nm + ' 님은 이미 이 날 보강으로 잡혀 있습니다.'); focusRow(nm); return false; }
  var inReg = inRoster(nm, S.day);                   // v116 — 같은 날 정규 수업이 있어도 보강 추가 가능 (정규 줄에 + 보강 배지)
  slot = slot || '';
  var arr = extraList(S.date);
  arr.push({ n: nm, s: slot });
  S.extra[S.t + '|' + S.date] = arr;
  renderRows();
  fillDatalist();
  toast(isSp ? (nm + ' 님을 오늘만 추가했습니다. (특강)')
    : (inReg ? nm + ' 님을 ' + S.day + '요일 정규 줄에 + 보강 배지로 표시했습니다.' + (slot ? ' (' + slot + ')' : '')
             : nm + ' 님을 오늘만 추가했습니다.' + (slot ? ' (' + slot + ')' : '')));
  focusRow(nm);
  // v26 — 보강예약에 남겨 새로고침해도 시간표에 그대로 보이게 (지난 날짜는 서버가 정리)
  if (S.date >= todayYmd()) addExtraFor(S.t, S.date, nm, slot);
  return true;
}
function addExtra(){
  var nm = ($('#extraName').value || '').trim();
  if (!nm){ toast('학생 이름을 입력해 주세요.'); return; }
  if (!addExtraToday(nm, extraSlotSel)){ showExtraBar(false); return; }
  showExtraBar(false);
}
function fillDatalist(){
  // v37 — 보강 학생 입력줄(＋ 오늘만 학생 추가(보강) · 시간표 ＋ 보강 추가)에서는 휴원생을 후보로 내보내지 않습니다
  $('#allStudents').innerHTML = (S.students || []).filter(function(n){ return !isWonStudent(n, S.t); }).map(function(n){
    return '<option value="' + esc(n) + '">';
  }).join('');
}

/* ───── 📱 v36 모바일 보강 학생 선택 팝업 ─────
 * 모바일(≤768px)에서 '＋ 보강 추가'(시간표)·'＋ 오늘만 학생 추가(보강)'(오늘의 수업 입력)을
 * 누르면 목록이 아래로 길게 펼쳐지는 대신 이 바텀시트가 뜹니다.
 *   · 제목: 보강 학생 선택 · 12.11(금) 5시
 *   · 검색: 이름 일부 또는 초성(ㅇㅁㄱ)
 *   · 본문: 이 반 학생을 3열 버튼으로 (이 날 이미 있는 학생은 흐리게 표시)
 *   · 누르면 기존 보강 추가 로직 그대로 실행하고 팝업을 닫습니다.
 * PC(≥769px)는 기존 방식 그대로입니다.
 */
var MP = { open: false, mode: 'input', teacher: '', date: '', slot: '', q: '', more: false };
var CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

function isMobileView(){
  try { return !!(window.matchMedia && window.matchMedia('(max-width:768px)').matches); } catch(e){ return false; }
}
/* v40 — 팝업이 PC·모바일 공용이 되면서 모양은 CSS 미디어쿼리가 나눕니다.
 * 이 함수는 동작 분기에 쓰지 않고, 되돌리기·검사용으로 남겨 둡니다. */
/** 한글 이름 → 초성 ('이민교' → 'ㅇㅁㄱ') — 초성 검색용 */
function choOf(s){
  var out = '';
  String(s == null ? '' : s).split('').forEach(function(ch){
    var c = ch.charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) out += CHO[Math.floor((c - 0xAC00) / 588)];
    else if (ch !== ' ') out += ch;
  });
  return out;
}
/** 이름이 검색어에 맞는가 — 이름 일부 또는 초성 일부 */
function mpMatch(name, q){
  var s = String(q || '').replace(/\s+/g, '').toLowerCase();
  if (!s) return true;
  var n = String(name || '').toLowerCase();
  return n.indexOf(s) >= 0 || choOf(n).indexOf(s) >= 0;
}
/** 그 선생님 반 학생 전체 (모든 요일 명단) — 반 순서대로 · 휴원생 제외 (v37) */
function mpClassList(teacher){
  var seen = {}, out = [];
  function add(n){
    n = String(n == null ? '' : n).trim();
    if (n && !seen[n]){ seen[n] = 1; out.push(n); }
  }
  DAYS.forEach(function(d){ rosterOfDay(teacher, d).forEach(add); });
  if (teacher === S.t) (S.students || []).forEach(add);
  else (S.byT[teacher] || []).forEach(function(r){ add(r.name); });
  var rank = {};
  ((S.orders || {})[teacher] || []).forEach(function(n, i){ rank[n] = i; });
  out.sort(function(a, b){
    var ra = rank[a] === undefined ? 1e9 : rank[a];
    var rb = rank[b] === undefined ? 1e9 : rank[b];
    return ra - rb;
  });
  // v37 — 휴원생은 보강 학생 후보에서 뺍니다 (신입생·재원생만)
  return out.filter(function(n){ return !isWonStudent(n, teacher); });
}
/** 지금 팝업이 보고 있는 날짜의 요일 · 이미 목록에 있는 이름 · 그 날 정규 명단 */
function mpState(){
  var day = dayOfDate(MP.date) || '';
  var added = {}, regular = {};
  (extraEntriesOn(MP.date, day, MP.teacher) || []).forEach(function(e){ added[e.n] = 1; });
  (day ? rosterOfDay(MP.teacher, day) : []).forEach(function(n){ regular[n] = 1; });
  return { day: day, added: added, regular: regular };
}
/** 검색어에 맞는 후보 — [{n, t:'same'|'other', teacher, state:'ok'|'added', reg}]
 *  v116 — 같은 날 정규 수업이 있는 학생(reg:true)도 보강으로 선택 가능합니다(정규 줄에 + 보강 배지). */
function mpCandidates(){
  var st = mpState(), out = [], seen = {};
  mpClassList(MP.teacher).forEach(function(n){
    if (!mpMatch(n, MP.q)) return;
    seen[n] = 1;
    out.push({ n: n, t: 'same', teacher: MP.teacher,
      state: st.added[n] ? 'added' : 'ok', reg: !st.added[n] && !!st.regular[n] });
  });
  ttTeacherList().forEach(function(t){
    if (!t || t === MP.teacher) return;
    mpClassList(t).forEach(function(n){
      if (seen[n] || !mpMatch(n, MP.q)) return;
      seen[n] = 1;      // 다른 반에 같은 이름이 있으면 한 번만 (보강은 이름으로 저장됩니다)
      out.push({ n: n, t: 'other', teacher: t, state: st.added[n] ? 'added' : 'ok' });
    });
  });
  return out;
}
function mpSlotLabel(){
  var day = dayOfDate(MP.date) || '';
  return MP.slot ? slotForDay(MP.slot, day) : '시간 미지정';
}
function mpPaintTitle(){
  var el = $('#mpTitle');
  if (!el) return;
  var day = dayOfDate(MP.date) || '';
  el.textContent = '보강 학생 선택 · ' + mdDot(MP.date) + (day ? '(' + day + ')' : '') + ' ' + mpSlotLabel();
}
function mpBuildSlots(){
  var wrap = $('#mpSlots');
  if (!wrap) return;
  var day = dayOfDate(MP.date) || '월';
  var L = partLabels(day);
  wrap.innerHTML = '<span class="lbl">시간</span>' +
    '<button class="dchip" type="button" data-mpslot="' + L[0] + '">' + L[0] + '</button>' +
    '<button class="dchip" type="button" data-mpslot="' + L[1] + '">' + L[1] + '</button>' +
    '<button class="dchip" type="button" data-mpslot="">미지정</button>' +
    '<span class="mcount" id="mpCount"></span>' +
    gsChipHtml('mp');   // v71 — 보강 학생 목록 학년순 정렬 칩
  mpPaintSlots();
}
function mpPaintSlots(){
  $$('#mpSlots .dchip').forEach(function(b){
    var s = b.dataset.mpslot || '';
    b.className = dchipClass(s === MP.slot, s);
  });
}
function mpSec(label, n){
  return '<div class="mpsec">' + esc(label) + '<span class="n">' + n + '명</span></div>';
}
function mpBtn(c){
  var isAdded = c.state === 'added';
  var tg = isAdded ? '추가됨' : (c.reg ? '정규 수업일' : '');
  var tip = c.n + (isAdded ? ' — 이미 이 날 보강으로 잡혀 있습니다'
    : (c.reg ? ' — 정규 수업일 · 이 날 줄에 보강 배지 표시 (누르면 이 날 보강으로 추가)' : ' — 보강으로 추가'));
  return '<button type="button" class="pbtn' + (isAdded ? ' dis' : '') + (c.reg ? ' reg' : '') + '"' +
    (isAdded ? ' disabled' : '') + ' data-mpname="' + esc(c.n) + '"' +
    ' title="' + esc(tip) + '">' + esc(c.n) + (tg ? '<em>' + tg + '</em>' : '') + '</button>';
}
function mpGrid(list){
  return '<div class="mpgrid">' + list.map(mpBtn).join('') + '</div>';
}
/** v71 — 보강 학생 선택 목록 학년순 정렬 (다른 반 학생은 그 반 학생의 학년으로) */
function mpGradeSorted(list){
  var dir = gsOf('mp');
  if (dir !== 'asc' && dir !== 'desc') return list;
  var rows = list.map(function(c, i){ return { c: c, i: i, k: gradeSortKey(gradeOfStu(c.n, c.teacher)) }; });
  rows.sort(function(a, b){
    if (a.k === 99 && b.k === 99) return a.i - b.i;
    if (a.k === 99) return 1;
    if (b.k === 99) return -1;
    if (a.k !== b.k) return dir === 'desc' ? (b.k - a.k) : (a.k - b.k);
    return a.i - b.i;
  });
  return rows.map(function(x){ return x.c; });
}
function mpBodyHtml(){
  var st = mpState();
  if (!st.day){
    return '<div class="mpempty">일요일은 수업이 없습니다.<br>다른 날짜를 골라 주세요.</div>';
  }
  var cands = mpCandidates();
  var own = mpGradeSorted(cands.filter(function(c){ return c.t === 'same'; }));    // v71 — 학년순 ↑/↓
  var other = mpGradeSorted(cands.filter(function(c){ return c.t === 'other'; }));
  var okOwn = own.filter(function(c){ return c.state === 'ok'; });
  var rest = own.filter(function(c){ return c.state !== 'ok'; });
  var html = '';
  if (okOwn.length){
    html += mpSec('이 반 · 보강 가능', okOwn.length);
    if (okOwn.some(function(c){ return c.reg; })) html += '<div class="mpregnote">정규 수업일 · 이 날 줄에 보강 배지 표시</div>';
    html += mpGrid(okOwn);
  }
  if (rest.length) html += mpSec('이 날 이미 있음', rest.length) + mpGrid(rest);
  if (other.length){
    if (MP.q || MP.more){
      var byT = {};
      other.forEach(function(c){ (byT[c.teacher] = byT[c.teacher] || []).push(c); });
      Object.keys(byT).forEach(function(t){
        html += mpSec(t + ' 선생님 반', byT[t].length) + mpGrid(mpGradeSorted(byT[t]));
      });
      if (!MP.q) html += '<button type="button" class="mpmore" id="mpMore">다른 반 접기</button>';
    } else {
      html += '<button type="button" class="mpmore" id="mpMore">다른 반 학생 보기 (' + other.length + '명)</button>';
    }
  }
  if (!html){
    html = '<div class="mpempty">' + (MP.q
      ? '‘' + esc(MP.q) + '’에 맞는 학생이 없습니다.<div><button type="button" class="btn primary mini" data-mpname="' +
        esc(String(MP.q).trim()) + '">＋ 명단에 없는 이름으로 추가</button></div>'
      : '이 반 명단이 비어 있습니다.<br>명단 관리에서 학생을 먼저 추가해 주세요.') + '</div>';
  }
  return html;
}
function renderMobPick(){
  var body = $('#mpBody');
  if (!body) return;
  mpPaintTitle();
  var st = mpState();
  var cands = mpCandidates();
  var okN = 0;
  cands.forEach(function(c){ if (c.t === 'same' && c.state === 'ok') okN++; });
  var cnt = $('#mpCount');
  if (cnt) cnt.innerHTML = MP.q ? ('<b>' + cands.length + '</b>명 찾음') : ('보강 가능 <b>' + okN + '</b>명');
  body.innerHTML = mpBodyHtml();
  paintGsChips();   // v71 — 학년순 칩 글자
  var foot = $('#mpFoot');
  if (foot) foot.textContent = !st.day ? '일요일은 수업이 없습니다.'
    : (MP.mode === 'tt' ? '누르면 그 날짜·시간대 보강으로 바로 들어갑니다. 정규 수업일이면 그 정규 줄에 + 보강 배지가 붙습니다.'
                        : '누르면 보강으로 들어갑니다. 정규 수업일이면 아래 목록의 그 정규 줄에 + 보강 배지가 붙습니다. 명단에는 남지 않습니다.');
}
function openMobPick(mode){
  MP.open = true; MP.mode = mode; MP.q = ''; MP.more = false;
  if (mode === 'tt'){
    var ts = ttTeacherList();
    var sel = $('#mpTeacher');
    var pref = (S.ttF && S.ttF !== '전체') ? S.ttF : (S.t || ts[0] || '');
    if (ts.indexOf(pref) < 0) pref = ts[0] || '';
    if (sel){
      sel.innerHTML = ts.map(function(t){ return '<option value="' + esc(t) + '">' + esc(t) + ' 선생님</option>'; }).join('');
      sel.value = pref;
    }
    MP.teacher = pref;
    MP.date = (S.date && S.date >= todayYmd()) ? S.date : todayYmd();
    MP.slot = '';
    if ($('#mpDate')) $('#mpDate').value = MP.date;
    if ($('#mpMeta')) $('#mpMeta').classList.remove('hidden');
  } else {
    MP.teacher = S.t;
    MP.date = S.date;
    var f = S.slotF;
    MP.slot = (f && f !== 'all' && f !== '미지정' && slotPart(f)) ? slotFForDay(f, dayOfDate(MP.date)) : '';
    if ($('#mpMeta')) $('#mpMeta').classList.add('hidden');
  }
  if ($('#mpQ')) $('#mpQ').value = '';
  if ($('#mpQClear')) $('#mpQClear').classList.add('hidden');
  mpBuildSlots();
  renderMobPick();
  if ($('#mobPick')) $('#mobPick').classList.remove('hidden');
  setTimeout(function(){ try { if ($('#mpQ')) $('#mpQ').focus(); } catch(e){} }, 60);
}
function closeMobPick(){
  MP.open = false;
  if ($('#mobPick')) $('#mobPick').classList.add('hidden');
}
/** 팝업에서 이름 하나 누름 — 기존 보강 추가 로직(addExtraToday / addExtraFor) 그대로 */
function mpAdd(name){
  name = String(name == null ? '' : name).trim();
  if (!name) return;
  var day = dayOfDate(MP.date);
  if (!day){ toast('일요일은 수업이 없습니다. 다른 날짜를 골라 주세요.', true); return; }
  if (MP.date < todayYmd()){ toast('지난 날짜에는 보강을 넣을 수 없습니다.', true); return; }
  var slot = slotForDay(MP.slot, day);
  if (extraEntriesOn(MP.date, day, MP.teacher).some(function(e){ return e.n === name; })){
    toast(name + ' 님은 이미 이 날 보강으로 잡혀 있습니다.');
    return;
  }
  if (MP.mode === 'tt'){
    var sameDayReg = inRosterOf(MP.teacher, name, day);   // v116 — 같은 날 정규 수업이 있어도 보강으로 넣습니다 (정규 줄에 + 보강 배지)
    var dt = MP.date;
    closeMobPick();                        // 화면 먼저 반영(addExtraFor)하고 바로 닫힙니다
    addExtraFor(MP.teacher, dt, name, slot, function(){
      toast(name + ' 님을 ' + mdDot(dt) + '(' + day + ') ' + (slot || '시간 미지정') + ' 보강으로 넣었습니다.' +
        (sameDayReg ? ' 정규 줄에 + 보강 배지로 표시됩니다.' : ''));
    });
    return;
  }
  if (addExtraToday(name, slot)) closeMobPick();
}
