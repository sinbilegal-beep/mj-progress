/* 78-dtt.js — v141 · 🗓️ 예비시간표 탭 (시뮬레이션용 · 클라이언트 전용 · 서버 무변경) · v144 예비생(가명) · v145 옆 메모장 · v147 ✕ 즉시 삭제(제외 고스트 없음) · v148 예비생 이름 빈칸 시작 · 적은 이름 그대로 · 최대 100명 · 칩은 이름+✕만
 * ─────────────────────────────────────────────────────────────────────────────
 * 실제 시간표(🕒 시간표 탭 · 학생DB의 요일·시간대·선생님 배정)를 깊은 복사해 온 독립 초안에서
 * 학생 칩을 자유롭게 옮겨 보고(요일 추가·삭제 · 교시 변경 · 선생님 변경 · 예비생 추가),
 * 변경 전(가져온 시점) ↔ 변경 후(초안) 차이를 실시간으로 비교한 뒤,
 * 확정하면 기존 학생 수정 API(apiRosterSet · apiMoveStudentTeacher)로 실제 학생DB에 순서대로 반영합니다.
 *
 *  · 저장: 이 기기 localStorage['mj_draft_tt_v141'] (초안 + 가져온 시점 origin 스냅샷 + 자동 저장 시각)
 *          반영 직전 스냅샷 localStorage['mj_draft_tt_backup_v141'] (↩️ 직전 반영 되돌리기)
 *  · 초안 모양: DTT.draft = { v:141, madeAt, savedAt, filter, seq,
 *      items: [ { id:'r|선생님|이름' | 'p|번호', name, teacher, provisional:false|true, days:{월:'5시', …} } ],
 *      origin: { at, items: { 'r|선생님|이름': { teacher, name, days:{…} } } } }
 *  · 칩 하나 = (학생 · 요일) 배치 하나. days[요일] 값은 그 요일 이름표('5시'/'7시' · 토 '10시'/'12시') 또는 ''
 *    (수업 있음 · 시간 미지정 = 학생DB 'O'). 학생 한 명은 선생님 한 분 반에만 속하므로
 *    다른 선생님 칸으로 옮기면 학생 전체가 그 선생님 반으로 옮겨집니다(⇄ 반 이동 · 원장 전용).
 *  · 제외(v147): ✕ 를 누르면 그 칸에서 바로 사라집니다 — 원래 칸에 「제외」 고스트 칩을 그리지 않습니다(칸·카드에 제외 표시 0).
 *    변경 내역(diff)과 상단 요약에는 「제외」로 그대로 남고, 실수로 뺐으면 ↶ 실행 취소로 되돌립니다.
 *    실제 반영 때 요일이 하나도 남지 않은 학생은 학생DB에서 ⏸️ 휴원생으로 내려갑니다(줄·기록은 그대로 · purge 안 함).
 *  · 예비생(가명)은 초안에만 있고 실제 학생DB 쓰기에서 자동으로 빠집니다.
 *  · 원장은 전체/선생님별 필터 전환, teacher 역할은 본인 반만(다른 반 칸은 보이지도, 쓰지도 않음).
 *  · Undo(실행 취소)는 이 화면을 연 동안의 변경을 되돌립니다(최대 30단계 · 기기 저장 안 함).
 *  · v144: ＋ 예비생(가명)은 최대 DTT_MAX_PROV(10)명 — 자동 이름 예비생1~예비생10 · #btnDttProv 카운터(N/10) ·
 *          10명이 차면 버튼 disabled(10/10) · dttProvOpen/dttProvAdd 에서도 차단(안내 토스트) · 초안 모양·저장 키·반영 로직은 v141 그대로.
 *  · v145: 📝 메모장 — 예비시간표 옆(#tabDTT 안 #dttMemo)에 나란히 붙는 자유 메모장. 이 기기 localStorage['mj_draft_tt_memo_v145'] 에
 *          입력 즉시 자동 저장(디바운스 250ms + blur 즉시 · { v:145, text, savedAt, collapsed }) · 저장 시각(#dttMemoState) · 글자 수(#dttMemoCount).
 *          📋 복사(클립보드 · 실패 시 execCommand 폴백) · 비우기(confirm → ↩ 되돌리기) · 접기/펼치기(#btnDttMemoTog · 기본 펼침).
 *          초안(mj_draft_tt_v141)과 완전히 독립 — 가져오기 · 초안 초기화 · 확정 반영 · 되돌리기 때 메모는 지워지지 않고 그대로 남습니다.
 *  · v147: ✕ 칸에서 빼기 즉시 삭제 — dttCellModel 이 「제외」 고스트를 만들지 않고(ghosts 는 호환용 빈 배열) dttBlockHtml·dttCardsBlockHtml 이 칩만 그립니다.
 *          · 칸·카드에 「제외」 텍스트/칩 0 · 인원수는 바로 줄어듦 · 상단 요약(#dttSum)과 변경 내역 모달(#dttModal)의 제외는 그대로.
 *          · dttRemovePlacement 는 v141 그대로(undo 스택 · 예비생 빈 껍데기 제거 · 기기 저장) · dttRestoreOrigin 함수도 호환용으로 남김(화면 고스트 없음).
 *          · 실제 반영(dttBuildJobs → apiRosterSet days/slots · 다 뺀 학생은 days [] → 휴원) · ↶ 실행 취소 · 초안 초기화 · 현재 시간표 가져오기 · 예비생 · 메모장 그대로.
 *  · v148: ＋ 예비생 이름 입력칸을 빈칸으로 열고(placeholder 「예: 김민수 (비우면 예비생1)」 · 바로 타이핑) —
 *          적은 이름은 trim().slice(0,14) 그대로 초안 이름이 됩니다(같은 선생님 반에 같은 이름이 있어도 예비생N 으로 바꾸지 않고, 중복 안내도 하지 않음).
 *          이름을 비운 채 「추가하고 칸 고르기」를 누를 때만 예비생1~예비생10 자동 이름.
 *          · 최대 DTT_MAX_PROV(100)명 (카운터 N/100 · 100명이 차면 disabled 100/100) — 같은 이름 100명도 그대로 추가.
 *          · dttChipHtml: 칩에는 학생 이름 + ✕ 만 — 학교·학년 prefix 와 이동/추가/예비생 배지를 그리지 않음(안내는 title·상단 요약·변경 내역에만) · `.prov` 옅은 배경만.
 */
var DTT_KEY = 'mj_draft_tt_v141';
var DTT_BACKUP_KEY = 'mj_draft_tt_backup_v141';
var DTT_MAX_UNDO = 30;
var DTT_MAX_PROV = 100;   // v148 — ＋ 예비생(가명) 최대 100명 (v144 10명 → 100명 · 자동 이름 예비생1~예비생100)
var DTT_MEMO_KEY = 'mj_draft_tt_memo_v145';   // v145 — 📝 예비시간표 옆 메모장 (이 기기 localStorage · 초안과 독립)
var DTT_MEMO_MAX = 3000;                     // v145 — 글자 수 상한 (#dttMemoText maxlength 와 같음)
var DTT_MEMO_SAVE_MS = 250;                  // v145 — 입력을 멈춘 뒤 자동 저장까지 (ms) · blur·비우기·접기는 즉시 저장
/* v145 — 📝 메모장 상태 (초안 DTT.draft 와 별개 · 초안 초기화·반영 때 건드리지 않음) */
var DTT_MEMO = {
  loaded: false,
  text: '',
  savedAt: '',
  collapsed: false,
  dirty: false,
  timer: 0,
  undoText: null     // 「비우기」 직후 되돌리기용 글 (문자열 | null · 이 화면을 연 동안만)
};
var DTT = {
  loaded: false,
  draft: null,
  filter: '전체',
  sel: null,      // 옮기거나 추가할 칩 { id, day } — day:'' 면 새 칸에 넣기(학생 추가 · 예비생 배치)
  undo: [],       // [{ items:[...], seq, label }]
  drag: null,     // PC 드래그 { id, day }
  modal: null,    // { mode:'diff' | 'apply' }
  apply: null,    // { jobs:[...], busy, done, backupSaved, okN, badN, cur }
  rb: null,       // 되돌리기 진행 상태
  provOpen: false
};

/* ───────────────────────── 작은 도우미 ───────────────────────── */
function dttPad2(n){ return (n < 10 ? '0' : '') + n; }
function dttStamp(d){
  d = d || new Date();
  return d.getFullYear() + '-' + dttPad2(d.getMonth() + 1) + '-' + dttPad2(d.getDate()) + ' ' + dttPad2(d.getHours()) + ':' + dttPad2(d.getMinutes());
}
function dttClone(o){ return JSON.parse(JSON.stringify(o)); }
function dttCopyDays(days){
  var out = {};
  DAYS.forEach(function(d){ if (days && Object.prototype.hasOwnProperty.call(days, d)) out[d] = days[d] || ''; });
  return out;
}
function dttDaysEq(a, b){
  var x = dttCopyDays(a), y = dttCopyDays(b);
  var kx = Object.keys(x), ky = Object.keys(y);
  if (kx.length !== ky.length) return false;
  for (var i = 0; i < kx.length; i++){ if (x[kx[i]] !== y[kx[i]]) return false; }
  return true;
}
function dttHas(o, k){ return Object.prototype.hasOwnProperty.call(o || {}, k); }
function dttIdFor(teacher, name){ return 'r|' + teacher + '|' + name; }
/** 원래(학생DB) 선생님 — 학생 id 'r|선생님|이름' 의 선생님 부분 (예비생은 자기 teacher) */
function dttOrigTeacherOf(it){
  if (!it) return '';
  if (it.provisional) return it.teacher;
  var p = String(it.id || '').split('|');
  return p.length >= 3 ? p[1] : it.teacher;
}
function dttSlotTxt(day, slot){
  var s = slotForDay(slot || '', day);
  return s || '시간 미지정';
}
/** '월 5시 · 화 7시' — days {요일: 시간대} */
function dttDaysText(days){
  var out = [];
  DAYS.forEach(function(d){ if (dttHas(days, d)) out.push(d + ' ' + dttSlotTxt(d, days[d])); });
  return out.length ? out.join(' · ') : '배정 없음';
}
function dttItemDaysCount(it){ var n = 0; DAYS.forEach(function(d){ if (it && it.days && dttHas(it.days, d)) n++; }); return n; }
function dttPKey(id, teacher, day, rank){ return id + '@' + teacher + '|' + day + '|' + rank; }
function dttRankOfSlot(day, slot){ return slotRank(slotForDay(slot || '', day)); }
/** 배치 하나 = { teacher, day, rank, slot, key } — key 는 학생 id 포함 */
function dttPlacementKeys(id, teacher, days){
  var out = {};
  DAYS.forEach(function(day){
    if (!dttHas(days, day)) return;
    var slot = dttCopyDays(days)[day];
    var rank = dttRankOfSlot(day, slot);
    var key = dttPKey(id, teacher, day, rank);
    out[key] = { key: key, teacher: teacher, day: day, rank: rank, slot: slotForDay(slot || '', day) };
  });
  return out;
}

/** 이 화면에서 쓸 선생님 목록 — teacher 역할은 본인 한 분만 */
function dttTeacherList(){
  if (typeof authIsTeacher === 'function' && authIsTeacher()) return [S.authTeacher || S.t];
  return ttTeacherList();
}
/** 지금 보고 있는 선생님 필터 ('전체' | 선생님 이름) */
function dttFilter(){
  if (typeof authIsTeacher === 'function' && authIsTeacher()) return S.authTeacher || S.t;
  var ts = dttTeacherList();
  var f = DTT.filter || '전체';
  if (f !== '전체' && ts.indexOf(f) < 0) f = '전체';
  return f;
}

/* ───────────────────────── 초안 불러오기 · 저장 ───────────────────────── */
function dttEnsureLoaded(){
  if (DTT.loaded) return;
  DTT.loaded = true;
  try {
    var raw = localStorage.getItem(DTT_KEY);
    if (!raw) return;
    var o = JSON.parse(raw);
    if (!o || o.v !== 141 || !Array.isArray(o.items) || !o.origin || !o.origin.items) return;
    DTT.draft = {
      v: 141, madeAt: o.madeAt || '', savedAt: o.savedAt || '', filter: o.filter || '전체',
      seq: Number(o.seq) || 0, items: o.items,
      origin: { at: (o.origin && o.origin.at) || '', items: o.origin.items }
    };
    if (o.filter) DTT.filter = o.filter;
    DTT.undo = [];
    dttProvPrune('');   // v144 — 저장본에 남은 배치 전 빈 예비생(가명) 껍데기 정리
  } catch (e){ DTT.draft = null; }
}
function dttSaveDraft(){
  if (!DTT.draft) return;
  DTT.draft.savedAt = dttStamp();
  DTT.draft.filter = dttFilter();
  try { localStorage.setItem(DTT_KEY, JSON.stringify(DTT.draft)); } catch (e){}
  var el = $('#dttSaved');
  if (el) el.textContent = '💾 기기에 자동 저장 · ' + String(DTT.draft.savedAt).slice(5);
}
function dttBackupGet(){
  try {
    var o = JSON.parse(localStorage.getItem(DTT_BACKUP_KEY) || 'null');
    if (o && o.items && typeof o.items === 'object') return o;
  } catch (e){}
  return null;
}
function dttBackupSave(bk){ try { localStorage.setItem(DTT_BACKUP_KEY, JSON.stringify(bk)); } catch (e){} }
function dttBackupClear(){ try { localStorage.removeItem(DTT_BACKUP_KEY); } catch (e){} }

/** 초안에서 학생 찾기 (id) */
function dttFind(id){
  var d = DTT.draft;
  if (!d || !d.items) return null;
  for (var i = 0; i < d.items.length; i++){ if (d.items[i].id === id) return d.items[i]; }
  return null;
}

/** 지금 실제 시간표(학생DB 캐시 S.allDays · S.slots) → origin 스냅샷 모양 (깊은 복사) */
function dttSnapshotFromLive(){
  var out = {};
  dttTeacherList().forEach(function(t){
    DAYS.forEach(function(day){
      rosterOfDay(t, day).forEach(function(nm){
        var id = dttIdFor(t, nm);
        var it = out[id] || (out[id] = { teacher: t, name: nm, days: {} });
        it.days[day] = ttSlotOf(t, nm, day) || '';
      });
    });
  });
  return out;
}

/* ───────────────────────── 실행 취소 ───────────────────────── */
function dttPushUndo(label){
  if (!DTT.draft) return;
  DTT.undo.push({ items: dttClone(DTT.draft.items), seq: DTT.draft.seq, label: label || '' });
  if (DTT.undo.length > DTT_MAX_UNDO) DTT.undo.shift();
}
function dttUndo(){
  if (!DTT.draft){ toast('초안이 없습니다.'); return false; }
  if (!DTT.undo.length){ toast('되돌릴 변경이 없습니다.'); return false; }
  var s = DTT.undo.pop();
  DTT.draft.items = s.items;
  DTT.draft.seq = s.seq;
  DTT.sel = null;
  dttProvPrune('');   // v144 — 되돌린 뒤 선택 없는 배치 전 예비생(가명) 빈 껍데기 정리
  dttSaveDraft();
  renderDTT();
  toast('↶ 직전 변경을 되돌렸습니다.');
  return true;
}

/* ───────────────────────── 가져오기 · 초기화 ───────────────────────── */
function dttImport(){
  var snap = dttSnapshotFromLive();
  var items = [];
  Object.keys(snap).forEach(function(id){
    var x = snap[id];
    items.push({ id: id, name: x.name, teacher: x.teacher, provisional: false, days: dttCopyDays(x.days) });
  });
  var at = dttStamp();
  DTT.draft = {
    v: 141, madeAt: at, savedAt: at, filter: dttFilter(), seq: 0,
    items: items, origin: { at: at, items: snap }
  };
  DTT.undo = []; DTT.sel = null; DTT.drag = null; DTT.apply = null; DTT.modal = null;
  dttSaveDraft();
  renderDTT();
  return DTT.draft;
}
/** 📋 현재 시간표 가져오기 — 초안이 이미 있으면 덮어쓰기 확인 */
function dttImportClick(){
  dttEnsureLoaded();
  if (DTT.draft && typeof confirm === 'function'){
    var c = dttDiff().counts;
    if (!confirm('지금 초안을 덮어쓰고 현재 실제 시간표로 새로 가져올까요?\n초안의 변경 ' + c.total + '건' + (c.prov ? ' · 예비생 ' + c.prov + '명' : '') + '이 사라집니다.')) return false;
  }
  dttImport();
  toast('📋 현재 실제 시간표를 초안으로 가져왔습니다.');
  return true;
}
/** ↺ 초안 초기화(현재로 되돌리기) — 초안의 변경을 버리고 실제 시간표로 되돌림 */
function dttResetClick(){
  dttEnsureLoaded();
  if (!DTT.draft){ dttImport(); toast('📋 현재 실제 시간표를 초안으로 가져왔습니다.'); return true; }
  var c = dttDiff().counts;
  if (!c.total && !c.prov){ toast('초안이 이미 현재 시간표와 같습니다.'); return false; }
  if (typeof confirm === 'function'){
    if (!confirm('초안의 변경 ' + c.total + '건' + (c.prov ? ' · 예비생 ' + c.prov + '명' : '') + '을 모두 버리고 현재 실제 시간표로 되돌릴까요?')) return false;
  }
  dttImport();
  toast('↺ 초안을 현재 실제 시간표로 되돌렸습니다.');
  return true;
}

/* ───────────────────────── Diff (가져온 시점 ↔ 초안) ───────────────────────── */
/**
 * 반환: { entries: [ { id, name, type:'이동'|'추가'|'제외', from:{teacher,days}, to:{teacher,days},
 *                       adds:[배치], rems:[배치], teachChanged } ],
 *         provs: [ { id, name, teacher, days } ], byId, newK, remK,
 *         counts: { total, moved, added, removed, prov } }
 */
function dttDiff(){
  var res = { entries: [], provs: [], byId: {}, newK: {}, remK: {}, counts: { total: 0, moved: 0, added: 0, removed: 0, prov: 0 } };
  var d = DTT.draft;
  if (!d || !d.items) return res;
  var origin = (d.origin && d.origin.items) || {};
  d.items.forEach(function(it){
    if (it.provisional){
      if (dttItemDaysCount(it)) res.provs.push({ id: it.id, name: it.name, teacher: it.teacher, days: dttCopyDays(it.days) });
      return;
    }
    var ob = origin[it.id] || null;
    var a = dttPlacementKeys(it.id, it.teacher, it.days || {});
    var b = dttPlacementKeys(it.id, ob ? ob.teacher : dttOrigTeacherOf(it), ob ? (ob.days || {}) : {});
    var adds = [], rems = [];
    Object.keys(a).forEach(function(k){ if (!b[k]) adds.push(a[k]); });
    Object.keys(b).forEach(function(k){ if (!a[k]) rems.push(b[k]); });
    if (!adds.length && !rems.length) return;
    var type = (adds.length && rems.length) ? '이동' : (adds.length ? '추가' : '제외');
    var e = {
      id: it.id, name: it.name, type: type,
      from: { teacher: ob ? ob.teacher : dttOrigTeacherOf(it), days: dttCopyDays(ob ? (ob.days || {}) : {}) },
      to: { teacher: it.teacher, days: dttCopyDays(it.days || {}) },
      adds: adds, rems: rems,
      teachChanged: (ob ? ob.teacher : dttOrigTeacherOf(it)) !== it.teacher
    };
    res.entries.push(e); res.byId[it.id] = e;
    res.counts.total++;
    if (type === '이동') res.counts.moved++; else if (type === '추가') res.counts.added++; else res.counts.removed++;
    adds.forEach(function(p){ res.newK[p.key] = 1; });
    rems.forEach(function(p){ res.remK[p.key] = 1; });
  });
  res.counts.prov = res.provs.length;
  return res;
}

/* ───────────────────────── 편집 — 이동 · 추가 · 제외 · 되돌리기 · 예비생 ───────────────────────── */
/** 학생 칩 클릭 — 선택/선택 해제 */
function dttChipClick(id, day){
  if (!DTT.draft) return;
  if (DTT.sel && DTT.sel.id === id && DTT.sel.day === day){ dttCancelSel(); return; }
  DTT.sel = { id: id, day: day };
  renderDTT();
}

/** 선택 취소 (Esc · 취소 버튼) — 배치 전 예비생 · 새로 만든 빈 학생 항목은 지움 */
function dttCancelSel(){
  if (!DTT.sel) return;
  var it = dttFind(DTT.sel.id);
  // 배치 전 예비생 · 명단에서 새로 집어 온(origin 없는) 빈 항목은 취소 때 초안에서 지움
  if (it && !dttItemDaysCount(it) && !(DTT.draft.origin && DTT.draft.origin.items && DTT.draft.origin.items[it.id])){
    DTT.draft.items = DTT.draft.items.filter(function(x){ return x !== it; });
    dttSaveDraft();
  }
  DTT.sel = null;
  DTT.drag = null;
  renderDTT();
}

/** 칸 클릭 — 선택 중인 칩을 이 칸(선생님 · 요일 · 교시)으로 */
function dttCellClick(cell){
  if (!cell || !DTT.draft) return false;
  if (!DTT.sel){ toast('먼저 옮길 학생 칩을 눌러 주세요. (새 학생은 위 검색칸에서 찾아 넣습니다)'); return false; }
  var t = cell.getAttribute('data-dttt'), d = cell.getAttribute('data-dttd'), r = Number(cell.getAttribute('data-dttr'));
  return dttPlaceSel(t, d, r);
}
/** 선택(DTT.sel) 을 (선생님, 요일, rank) 칸으로 — 이동 · 추가 · 교시 변경 · 선생님 변경 모두 여기서 */
function dttPlaceSel(t, day, rank){
  var sel = DTT.sel;
  if (!sel || !DTT.draft) return false;
  var it = dttFind(sel.id);
  if (!it){ DTT.sel = null; renderDTT(); return false; }
  if (typeof authIsTeacher === 'function' && authIsTeacher() && t !== (S.authTeacher || S.t)){
    toast('내 반 칸으로만 옮길 수 있습니다.', true); return false;
  }
  if (DAYS.indexOf(day) < 0 || !(rank === 0 || rank === 1 || rank === 2)) return false;
  var slot = (rank === 2) ? '' : partLabel(day, rank + 1);
  var label = dttSlotTxt(day, slot);
  var changedTeacher = it.teacher !== t;
  var fromDay = sel.day || '';

  if (fromDay){
    if (!dttHas(it.days, fromDay)){ DTT.sel = null; renderDTT(); return false; }
    if (!changedTeacher && fromDay === day && dttRankOfSlot(fromDay, it.days[fromDay]) === rank){
      DTT.sel = null; renderDTT(); return false;   // 같은 칸 → 취소
    }
    dttPushUndo(changedTeacher ? '반 이동' : '칩 이동');
    var oldSlot = it.days[fromDay];
    delete it.days[fromDay];
    it.days[day] = slot;
    if (changedTeacher) it.teacher = t;
    DTT.sel = null;
    dttSaveDraft(); renderDTT();
    toast('「' + it.name + '」 ' + (changedTeacher ? t + ' 선생님 반으로 옮기고 ' : '') + day + ' ' + label + '으로 옮겼습니다.' + (changedTeacher ? ' (원래 ' + dttSlotTxt(fromDay, oldSlot) + ' 칸)' : ''));
    return true;
  }

  // 새 칸에 넣기 (학생 추가 · 예비생 배치)
  var had = dttHas(it.days, day);
  if (had && !changedTeacher && dttRankOfSlot(day, it.days[day]) === rank){
    toast('「' + it.name + '」 학생은 이미 ' + day + ' ' + label + ' 칸에 있습니다.');
    DTT.sel = null; renderDTT(); return false;
  }
  dttPushUndo(had ? '칸 이동' : '학생 추가');
  it.days[day] = slot;
  if (changedTeacher) it.teacher = t;
  DTT.sel = null;
  dttSaveDraft(); renderDTT();
  toast('「' + it.name + '」 ' + (it.provisional ? '예비생을 ' : (had ? '학생을 ' : '학생을 ')) + (changedTeacher ? t + ' 선생님 반의 ' : '') + day + ' ' + label + '에 ' + (had ? '옮겼습니다.' : '추가했습니다.'));
  return true;
}

/** 칸에서 빼기 (제외) — v147: 누르면 그 칸에서 바로 사라짐(원래 칸 「제외」 고스트 없음) · 실수로 뺄 때는 ↶ 실행 취소로 되돌리기 */
function dttRemovePlacement(id, day){
  var it = dttFind(id);
  if (!it || !dttHas(it.days, day)) return false;
  dttPushUndo('칸 빼기');
  delete it.days[day];
  if (it.provisional && !dttItemDaysCount(it)){
    DTT.draft.items = DTT.draft.items.filter(function(x){ return x !== it; });
  }
  if (DTT.sel && DTT.sel.id === id) DTT.sel = null;
  dttSaveDraft(); renderDTT();
  toast(it.provisional ? '「' + it.name + '」 예비생을 뺐습니다.' : '「' + it.name + '」 학생을 ' + day + ' 칸에서 뺐습니다 — ↶ 실행 취소로 되돌릴 수 있습니다.');
  return true;
}

/** 원래 칸(고스트 「제외」) 클릭 — origin 배치를 초안에 되돌리기 (v147 — 화면에는 고스트를 그리지 않음 · 호환용으로 유지) */
function dttRestoreOrigin(id, day){
  if (!DTT.draft) return false;
  var ob = (DTT.draft.origin && DTT.draft.origin.items) ? DTT.draft.origin.items[id] : null;
  if (!ob || !dttHas(ob.days, day)) return false;
  var it = dttFind(id);
  if (!it){
    dttPushUndo('되돌리기');
    it = { id: id, name: ob.name, teacher: ob.teacher, provisional: false, days: {} };
    DTT.draft.items.push(it);
  } else {
    if (!dttHas(ob.days, day)) return false;
    dttPushUndo('원래 칸 되돌리기');
  }
  it.teacher = ob.teacher;
  it.days[day] = ob.days[day] || '';
  if (DTT.sel) DTT.sel = null;
  dttSaveDraft(); renderDTT();
  toast('「' + ob.name + '」 학생의 원래 칸(' + day + ' ' + dttSlotTxt(day, ob.days[day]) + ')을 되돌렸습니다.');
  return true;
}

/* ───────────────────────── 학생 검색 · 임시 추가 ───────────────────────── */
function dttSearchCandidates(q){
  q = String(q || '').trim();
  if (!q) return [];
  var ts = dttTeacherList(), f = dttFilter();
  var out = [];
  try {
    out = ttAllData().filter(function(stu){
      if (ts.indexOf(stu.teacher) < 0) return false;
      if (f !== '전체' && stu.teacher !== f) return false;
      return ttAllMatch(stu, q);
    });
  } catch (e){ out = []; }
  out.sort(function(a, b){ if (a.name !== b.name) return a.name < b.name ? -1 : 1; return a.teacher < b.teacher ? -1 : (a.teacher > b.teacher ? 1 : 0); });
  return out.slice(0, 12);
}
function paintDttStuList(){
  var q = $('#dttStuQ'), list = $('#dttStuList');
  if (!q || !list) return;
  var v = String(q.value || '').trim();
  if (!DTT.draft){ list.classList.add('hidden'); list.innerHTML = ''; return; }
  if (!v){ list.classList.add('hidden'); list.innerHTML = ''; return; }
  var c = dttSearchCandidates(v);
  if (!c.length){
    list.innerHTML = '<div class="dttsempty">검색 결과가 없습니다 — 이름 · 초성(ㅇㅁㄱ) · 학교로 찾아보세요</div>';
    list.classList.remove('hidden');
    return;
  }
  list.innerHTML = c.map(function(stu){
    var id = dttIdFor(stu.teacher, stu.name);
    var it = dttFind(id);
    var cur = it && dttItemDaysCount(it) ? ('초안: ' + dttDaysText(it.days)) : (it ? '초안 배정 없음' : '초안 없음');
    var pre = (stu.school || stu.grade) ? (esc(stu.school || '') + (stu.grade ? ' ' + esc(stu.grade) : '')) : '';
    var st = stu.status === 'won' ? '<span class="sb won">휴원</span>' : (stu.status === 'new' ? '<span class="sb new">신입</span>' : '');
    return '<button type="button" class="dttsrow" data-dttpickstu="1" data-teacher="' + esc(stu.teacher) + '" data-name="' + esc(stu.name) + '">' +
      '<b>' + esc(stu.name) + '</b>' + st +
      '<span class="meta">' + (pre || '<i>학교 미지정</i>') + '</span>' +
      '<span class="tb ' + ttAllTeacherCls(stu.teacher) + '">' + esc(stu.teacher) + '</span>' +
      '<span class="cur">' + esc(cur) + '</span></button>';
  }).join('');
  list.classList.remove('hidden');
}
function dttPickStudent(teacher, name){
  if (!DTT.draft) return false;
  if (typeof authIsTeacher === 'function' && authIsTeacher() && teacher !== (S.authTeacher || S.t)){
    toast('내 반 학생만 추가할 수 있습니다.', true); return false;
  }
  var id = dttIdFor(teacher, name);
  var it = dttFind(id);
  if (!it){
    dttPushUndo('학생 추가');
    it = { id: id, name: name, teacher: teacher, provisional: false, days: {} };
    DTT.draft.items.push(it);
  }
  DTT.sel = { id: id, day: '' };
  var q = $('#dttStuQ'), list = $('#dttStuList');
  if (q) q.value = '';
  if (list){ list.innerHTML = ''; list.classList.add('hidden'); }
  dttSaveDraft();
  renderDTT();
  toast('「' + name + '」 학생을 넣을 칸을 눌러 주세요 — 이미 있는 요일을 누르면 그 칸으로 옮깁니다.');
  return true;
}
function dttStuEnter(){
  var q = $('#dttStuQ');
  var v = String((q && q.value) || '').trim();
  if (!v) return;
  var c = dttSearchCandidates(v);
  if (c.length === 1){ dttPickStudent(c[0].teacher, c[0].name); return; }
  if (!c.length){ toast('검색 결과가 없습니다.', true); return; }
  toast('아래 목록에서 학생을 눌러 주세요.');
}

/* ───────────────────────── ＋ 예비생(가명) ───────────────────────── */
/** v144 — 초안에 들어 있는 예비생(가명) 수 (지금 선택 중인 배치 전 항목 포함) */
function dttProvCount(){
  var n = 0;
  if (DTT.draft && DTT.draft.items) DTT.draft.items.forEach(function(it){ if (it.provisional) n++; });
  return n;
}
/** v144 — 요일이 하나도 없는 예비생(가명) 중 keepId(지금 선택 중)가 아닌 빈 껍데기를 초안에서 뺍니다 (origin 에는 예비생이 없음) */
function dttProvPrune(keepId){
  if (!DTT.draft || !DTT.draft.items) return 0;
  var before = DTT.draft.items.length;
  DTT.draft.items = DTT.draft.items.filter(function(it){
    if (!it.provisional) return true;
    if (dttItemDaysCount(it)) return true;
    if (keepId && it.id === keepId) return true;
    return false;
  });
  return before - DTT.draft.items.length;
}
/** v144 — 예비생(가명)이 상한(DTT_MAX_PROV · v148 100명)에 찼는지 */
function dttProvFull(){ return dttProvCount() >= DTT_MAX_PROV; }
function dttProvNextName(){
  var used = {};
  if (DTT.draft) DTT.draft.items.forEach(function(it){ if (it.provisional) used[it.name] = 1; });
  for (var i = 1; i <= DTT_MAX_PROV; i++){ if (!used['예비생' + i]) return '예비생' + i; }   // v148 — 100명까지 자동 이름
  return '예비생';
}
function dttProvOpen(){
  dttEnsureLoaded();
  if (!DTT.draft){ toast('먼저 「📋 현재 시간표 가져오기」를 눌러 초안을 만드세요.', true); return false; }
  if (DTT.apply && DTT.apply.busy){ toast('반영 중에는 추가할 수 없습니다.', true); return false; }
  dttProvPrune(DTT.sel ? DTT.sel.id : '');
  if (dttProvFull()){ toast('예비생(가명)은 최대 ' + DTT_MAX_PROV + '명까지입니다 — 한 명을 빼고 다시 넣어 주세요.', true); return false; }
  var m = $('#dttProvModal');
  if (!m) return false;
  DTT.provOpen = true;
  var nm = $('#dttProvName'), sel = $('#dttProvTeacher'), hint = $('#dttProvHint');
  if (nm){ nm.value = ''; nm.placeholder = '예: 김민수 (비우면 예비생1)'; }   // v148 — 빈칸으로 열어 바로 이름을 적게 (비우고 추가하면 예비생N)
  if (sel){
    var ts = dttTeacherList();
    sel.innerHTML = ts.map(function(t){ return '<option value="' + esc(t) + '">' + esc(t) + '</option>'; }).join('');
    var f = dttFilter();
    sel.value = (f !== '전체' && ts.indexOf(f) >= 0) ? f : (ts.indexOf(S.t) >= 0 ? S.t : (ts[0] || ''));
    var wrap = sel.closest ? sel.closest('.efield') : null;
    if (wrap) wrap.classList.toggle('hidden', ts.length <= 1);
  }
  if (hint) hint.textContent = '학생DB에 없는 예비생(가명)을 칸에 넣어 정원을 미리 짜 봅니다 — 최대 ' + DTT_MAX_PROV + '명 (' + dttProvCount() + '/' + DTT_MAX_PROV + '명) · 실제 반영 때는 자동으로 빠집니다.';
  var addBtn = $('#dttProvAdd'); if (addBtn) addBtn.disabled = false;
  m.classList.remove('hidden');
  setTimeout(function(){ try { if (nm){ nm.focus(); nm.select(); } } catch (e){} }, 20);   // v148 — 빈칸에 포커스 · 바로 타이핑
  return true;
}
function dttProvClose(){
  DTT.provOpen = false;
  var m = $('#dttProvModal'); if (m) m.classList.add('hidden');
}
function dttProvAdd(){
  if (!DTT.draft){ dttProvClose(); return null; }
  dttProvPrune('');
  if (dttProvFull()){ dttProvClose(); toast('예비생(가명)은 최대 ' + DTT_MAX_PROV + '명까지입니다 — 한 명을 빼고 다시 넣어 주세요.', true); return null; }
  var nm = $('#dttProvName'), sel = $('#dttProvTeacher');
  // v148 — 적은 이름은 그대로 초안 이름으로 (같은 이름이 이미 있어도 예비생N 으로 덮어쓰지 않고, 중복 안내도 하지 않음) · 이름을 비운 경우에만 예비생1~예비생100
  var name = String((nm && nm.value) || '').trim().slice(0, 14) || dttProvNextName();
  var ts = dttTeacherList();
  var t = String((sel && sel.value) || '');
  if (typeof authIsTeacher === 'function' && authIsTeacher()) t = S.authTeacher || S.t;
  if (ts.indexOf(t) < 0) t = ts[0] || S.t;
  dttPushUndo('예비생 추가');
  DTT.draft.seq = (DTT.draft.seq || 0) + 1;
  var id = 'p|' + DTT.draft.seq;
  var it = { id: id, name: name, teacher: t, provisional: true, days: {} };
  DTT.draft.items.push(it);
  DTT.sel = { id: id, day: '' };
  dttProvClose();
  dttSaveDraft();
  renderDTT();
  toast('＋ 예비생 「' + name + '」 (' + dttProvCount() + '/' + DTT_MAX_PROV + ') — 넣을 칸을 눌러 주세요. (Esc 로 취소)');
  return it;
}

/* ───────────────────────── v145 · 📝 메모장 (초안과 독립 · 이 기기 localStorage) ───────────────────────── */
function dttMemoEl(){ return $('#dttMemoText'); }
function dttMemoVal(el){ return String((el && el.value != null) ? el.value : ''); }
/** 저장 시각 표시용 — 오늘이면 '22:45' · 다른 날이면 '12.29 22:45' (savedAt: 'YYYY-MM-DD HH:mm') */
function dttMemoWhen(s){
  s = String(s || '');
  if (s.length < 16) return s;
  var d = s.slice(0, 10), hm = s.slice(11, 16), today = '';
  try { today = (typeof todayYmd === 'function') ? todayYmd() : ''; } catch (e){}
  return (today && d === today) ? hm : (s.slice(5, 7) + '.' + s.slice(8, 10) + ' ' + hm);
}
/** 저장본(localStorage['mj_draft_tt_memo_v145'])을 한 번만 읽어 DTT_MEMO 에 담습니다 */
function dttMemoEnsure(){
  if (DTT_MEMO.loaded) return;
  DTT_MEMO.loaded = true;
  try {
    var raw = localStorage.getItem(DTT_MEMO_KEY);
    if (!raw) return;
    var o = JSON.parse(raw);
    if (!o || o.v !== 145 || typeof o.text !== 'string') return;
    DTT_MEMO.text = o.text.slice(0, DTT_MEMO_MAX);
    DTT_MEMO.savedAt = String(o.savedAt || '');
    DTT_MEMO.collapsed = !!o.collapsed;
  } catch (e){}
}
/** 지금 바로 저장 (blur · 비우기 · 되돌리기 · 접기/펼치기 · 디바운스 종료) — 초안 키와 무관 */
function dttMemoSaveNow(){
  dttMemoEnsure();
  if (DTT_MEMO.timer){ try { clearTimeout(DTT_MEMO.timer); } catch (e0){} DTT_MEMO.timer = 0; }
  var el = dttMemoEl();
  if (el) DTT_MEMO.text = dttMemoVal(el);          // 화면에 적힌 값이 기준
  if (DTT_MEMO.text.length > DTT_MEMO_MAX) DTT_MEMO.text = DTT_MEMO.text.slice(0, DTT_MEMO_MAX);
  var at = (typeof dttStamp === 'function') ? dttStamp() : '';
  var o = { v: 145, text: DTT_MEMO.text, savedAt: at, collapsed: !!DTT_MEMO.collapsed };
  var ok = true;
  try { localStorage.setItem(DTT_MEMO_KEY, JSON.stringify(o)); } catch (e){ ok = false; }
  if (ok) DTT_MEMO.savedAt = at;
  DTT_MEMO.dirty = false;
  dttMemoPaint(!ok);
  return ok;
}
/** 입력 중 — DTT_MEMO_SAVE_MS(250ms) 뒤 저장 (디바운스: 이어서 치면 타이머를 다시 겁니다) */
function dttMemoQueueSave(){
  dttMemoEnsure();
  DTT_MEMO.dirty = true;
  if (DTT_MEMO.timer){ try { clearTimeout(DTT_MEMO.timer); } catch (e0){} }
  DTT_MEMO.timer = setTimeout(function(){ DTT_MEMO.timer = 0; dttMemoSaveNow(); }, DTT_MEMO_SAVE_MS);
  dttMemoPaint(false);
}
/** #dttMemoText input — 글자 수·저장 상태를 바로 갱신하고 저장 예약 */
function dttMemoOnInput(){
  var el = dttMemoEl(); if (!el) return false;
  var v = dttMemoVal(el);
  if (v.length > DTT_MEMO_MAX){ v = v.slice(0, DTT_MEMO_MAX); el.value = v; }
  DTT_MEMO.text = v;
  DTT_MEMO.undoText = null;   // 새로 적으면 「비우기 되돌리기」는 끝
  dttMemoQueueSave();
  return true;
}
/** #dttMemoText blur — 미저장 입력이 있으면 바로 저장 */
function dttMemoOnBlur(){
  if (!DTT_MEMO.dirty && !DTT_MEMO.timer) return false;
  return dttMemoSaveNow();
}
/** 📋 복사 — navigator.clipboard, 안 되면 임시 textarea + execCommand('copy') 폴백 */
function dttMemoCopyFallback(t){
  try {
    var ta = document.createElement('textarea');
    ta.value = t;
    ta.setAttribute('readonly', 'readonly');
    if (ta.style){ ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0'; }
    document.body.appendChild(ta);
    try { ta.focus(); ta.select(); if (ta.setSelectionRange) ta.setSelectionRange(0, t.length); } catch (e1){}
    var ok = false;
    try { ok = !!(document.execCommand && document.execCommand('copy')); } catch (e2){ ok = false; }
    try { document.body.removeChild(ta); } catch (e3){ try { ta.remove(); } catch (e4){} }
    return ok;
  } catch (e){ return false; }
}
function dttMemoCopy(){
  dttMemoEnsure();
  var el = dttMemoEl();
  var t = el ? dttMemoVal(el) : String(DTT_MEMO.text || '');
  if (!t.replace(/\s+/g, '')){ toast('복사할 메모가 없습니다.', true); return false; }
  function ok(){ toast('📋 메모장 내용을 복사했습니다. (' + t.length + '자)'); }
  function bad(){ toast('복사하지 못했습니다 — 메모를 길게 눌러 직접 복사해 주세요.', true); }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function'){
      navigator.clipboard.writeText(t).then(ok, function(){ if (dttMemoCopyFallback(t)) ok(); else bad(); });
      return true;
    }
  } catch (e){}
  if (dttMemoCopyFallback(t)){ ok(); return true; }
  bad();
  return false;
}
/** 비우기 — confirm 으로 한 번 막고, 비운 글은 DTT_MEMO.undoText 에 두어 「↩ 되돌리기」로 되살립니다 */
function dttMemoClear(){
  dttMemoEnsure();
  var el = dttMemoEl();
  var cur = el ? dttMemoVal(el) : String(DTT_MEMO.text || '');
  if (!cur){ toast('메모장이 이미 비어 있습니다.'); return false; }
  if (typeof confirm === 'function' && !confirm('메모장 내용 ' + cur.length + '자를 모두 비울까요?\n비운 뒤 「↩ 되돌리기」로 되살릴 수 있습니다.')) return false;
  DTT_MEMO.undoText = cur;
  DTT_MEMO.text = '';
  if (el) el.value = '';
  dttMemoSaveNow();
  toast('메모장을 비웠습니다 — 「↩ 되돌리기」로 되살릴 수 있습니다.');
  return true;
}
/** ↩ 되돌리기 — 비우기 직전 글로 되살림 (새로 적으면 사라짐 · 이 화면을 연 동안만) */
function dttMemoUndo(){
  dttMemoEnsure();
  if (DTT_MEMO.undoText == null) return false;
  var t = DTT_MEMO.undoText;
  DTT_MEMO.undoText = null;
  DTT_MEMO.text = t;
  var el = dttMemoEl(); if (el) el.value = t;
  dttMemoSaveNow();
  toast('↩ 메모장 내용을 되돌렸습니다. (' + t.length + '자)');
  return true;
}
/** 접기/펼치기 (기본 펼침) — 접힘 상태도 같은 저장본에 기록 */
function dttMemoToggle(){
  dttMemoEnsure();
  DTT_MEMO.collapsed = !DTT_MEMO.collapsed;
  dttMemoSaveNow();
  return DTT_MEMO.collapsed;
}
/** 화면 그리기 — 접힘 클래스 · 버튼 글자 · 저장 시각 · 글자 수 · 되돌리기 버튼 · textarea 값 맞춤 */
function dttMemoPaint(saveFailed){
  dttMemoEnsure();
  var el = dttMemoEl();
  if (el && dttMemoVal(el) !== DTT_MEMO.text) el.value = DTT_MEMO.text;
  var card = $('#dttMemo'), lay = $('#dttLay');
  if (card) card.classList.toggle('collapsed', !!DTT_MEMO.collapsed);
  if (lay) lay.classList.toggle('memo-collapsed', !!DTT_MEMO.collapsed);
  var tog = $('#btnDttMemoTog');
  if (tog){
    tog.textContent = DTT_MEMO.collapsed ? '펼치기' : '접기';
    tog.setAttribute('aria-expanded', DTT_MEMO.collapsed ? 'false' : 'true');
    tog.title = DTT_MEMO.collapsed ? '메모장 펼치기' : '메모장 접기 — 시간표가 넓어집니다';
  }
  var st = $('#dttMemoState');
  if (st){
    var pending = !!(DTT_MEMO.timer || DTT_MEMO.dirty);
    var txt;
    if (saveFailed) txt = '저장 실패 — 이 기기 저장 공간을 확인해 주세요';
    else if (pending) txt = '입력 중…';
    else if (DTT_MEMO.savedAt) txt = '자동 저장됨 · ' + dttMemoWhen(DTT_MEMO.savedAt);
    else txt = '자동 저장됨';
    st.textContent = txt;
    st.className = 'dtmstate' + (saveFailed ? ' bad' : ((!pending && DTT_MEMO.savedAt) ? ' ok' : ''));
    st.title = DTT_MEMO.savedAt ? ('마지막 자동 저장 ' + DTT_MEMO.savedAt) : '입력하면 이 기기에 자동 저장됩니다';
  }
  var cnt = $('#dttMemoCount');
  if (cnt) cnt.textContent = String(DTT_MEMO.text || '').length + '자';
  var ub = $('#btnDttMemoUndo');
  if (ub) ub.classList.toggle('hidden', DTT_MEMO.undoText == null);
}

/* ───────────────────────── 확정 반영 (기존 학생 수정 API 재활용) ───────────────────────── */
/** diff.entries → 순차 반영 작업 목록 */
function dttBuildJobs(diff){
  var jobs = [];
  (diff && diff.entries || []).forEach(function(e){
    var it = dttFind(e.id);
    if (!it || it.provisional) return;               // 예비생은 실제 DB에 쓰지 않음
    var origT = dttOrigTeacherOf(it);
    var daysList = [], slots = {};
    DAYS.forEach(function(d){
      if (dttHas(it.days, d)){ daysList.push(d); slots[d] = slotForDay(it.days[d] || '', d); }
    });
    jobs.push({
      id: it.id, name: it.name, origTeacher: origT, toTeacher: it.teacher,
      daysList: daysList, slots: slots,
      needMove: it.teacher !== origT, moved: false,
      status: 'wait', msg: '',
      type: e.type, from: dttClone(e.from), to: dttClone(e.to),
      adds: e.adds.slice(), rems: e.rems.slice(), teachChanged: e.teachChanged
    });
  });
  return jobs;
}
/** apiRosterSet 응답을 S 캐시에 반영 (명단 저장 pumpRoster 와 같은 갱신) */
function dttApplyRosterRes(res){
  if (!res || !res.ok) return;
  var t = res.teacher || S.t;
  if (res.days && S.allDays){ S.allDays[t] = res.days; }
  if (res.slots && S.slots){ S.slots[t] = res.slots; }
  if (res.orders && S.orders){ S.orders[t] = res.orders; }
  if (res.schools) S.schools = res.schools;
  if (res.statuses) S.statuses = res.statuses;
  if (res.specials) S.special = res.specials;
  if (res.startDates) S.startDates = res.startDates;
  if (t === S.t){
    var m = (S.allDays || {})[S.t] || {};
    DAYS.forEach(function(x){ S.days[x] = (m[x] || []).slice(); });
  }
  try { rebuildStudents(); } catch (e1){}
  try { sortDaysByOrder(); } catch (e2){}
  try { fillDatalist(); } catch (e3){}
  try { paintSlotF(); } catch (e4){}
  try { renderRows(); } catch (e5){}
  try { paintTT(); } catch (e6){}
  try { if (typeof paintTTAllList === 'function') paintTTAllList(); } catch (e7){}
  try { updateHeader(); } catch (e8){}
  try { if (!$('#rosterModal').classList.contains('hidden')) renderRoster(); } catch (e9){}
}
function dttApplyMoveRes(res){
  if (!res || !res.ok) return;
  try { if (typeof rsmApplySnapshot === 'function') rsmApplySnapshot(res); } catch (e){}
}
/** 지금 실제 시간표(캐시)가 가져온 시점(origin)과 달라진 학생 수 — 반영 덮어쓰기 경고용 */
function dttDriftCount(){
  if (!DTT.draft) return 0;
  var live = dttSnapshotFromLive();
  var origin = (DTT.draft.origin && DTT.draft.origin.items) || {};
  var ids = {}, n = 0;
  Object.keys(live).forEach(function(k){ ids[k] = 1; });
  Object.keys(origin).forEach(function(k){ ids[k] = 1; });
  Object.keys(ids).forEach(function(id){
    var a = live[id], b = origin[id];
    if (!a || !b){ n++; return; }
    if (a.teacher !== b.teacher || !dttDaysEq(a.days, b.days)) n++;
  });
  return n;
}
function dttLiveFind(live, teacher, name){
  if (!teacher) return null;
  var id = dttIdFor(teacher, name);
  if (live[id]) return live[id];
  var ks = Object.keys(live);
  for (var i = 0; i < ks.length; i++){ var x = live[ks[i]]; if (x.name === name && x.teacher === teacher) return x; }
  return null;
}

/* ───────── 모달 — 변경 내역 보기(diff) · 실제 시간표에 반영(apply) ───────── */
function dttOpenDiff(){
  dttEnsureLoaded();
  if (!DTT.draft) return;
  DTT.apply = null;
  DTT.modal = { mode: 'diff' };
  dttModalRender();
}
function dttApplyOpen(){
  dttEnsureLoaded();
  if (!DTT.draft) return;
  var diff = dttDiff();
  if (!diff.counts.total){
    toast(diff.counts.prov ? '예비생만 있어 실제 시간표에 반영할 변경은 없습니다.' : '실제 시간표에 반영할 변경이 없습니다.');
    return;
  }
  DTT.apply = { jobs: dttBuildJobs(diff), busy: false, done: false, backupSaved: false, okN: 0, badN: 0, cur: -1 };
  DTT.modal = { mode: 'apply' };
  dttModalRender();
}
function dttCloseModal(){
  if (DTT.apply && DTT.apply.busy){ toast('반영 중에는 닫을 수 없습니다. 잠시만 기다려 주세요.', true); return; }
  DTT.modal = null; DTT.apply = null;
  var m = $('#dttModal'); if (m) m.classList.add('hidden');
  renderDTT();
}
function dttApplyRetry(){
  var A = DTT.apply;
  if (!A || A.busy) return;
  var any = false;
  A.jobs.forEach(function(j){ if (j.status === 'fail'){ j.status = 'wait'; j.msg = ''; any = true; } });
  if (!any){ toast('다시 시도할 실패 학생이 없습니다.'); return; }
  A.done = false; A.okN = 0; A.badN = 0;
  dttApplyRun();
}

/** 확정 반영 — 확인 버튼을 누른 뒤에만 호출. 변경되는 학생을 하나씩 순차 반영하고 진행률을 보여 줍니다. */
function dttApplyRun(){
  var A = DTT.apply;
  if (!A || !DTT.draft) return;
  if (A.busy){ return; }
  if (!A.jobs || !A.jobs.length) A.jobs = dttBuildJobs(dttDiff());
  if (!A.jobs.length){ toast('반영할 변경이 없습니다.'); return; }

  // 반영 직전 스냅샷 — 한 번만 보관 (↩️ 직전 반영 되돌리기 용)
  if (!A.backupSaved){
    var bk = { at: dttStamp(), items: {} };
    A.jobs.forEach(function(j){
      var ob = (DTT.draft.origin && DTT.draft.origin.items) ? DTT.draft.origin.items[j.id] : null;
      bk.items[j.id] = {
        id: j.id, name: j.name,
        from: { teacher: j.origTeacher, days: dttCopyDays(ob ? (ob.days || {}) : {}), absent: !ob },
        to: { teacher: j.toTeacher }
      };
    });
    dttBackupSave(bk);
    A.backupSaved = true;
  }

  A.busy = true; A.done = false; A.cur = 0;
  var i = 0;
  dttModalRender();

  function finish(){
    A.busy = false; A.done = true; A.cur = -1;
    var ok = 0, bad = 0;
    A.jobs.forEach(function(x){ if (x.status === 'done') ok++; else if (x.status === 'fail') bad++; });
    A.okN = ok; A.badN = bad;
    if (ok === 0 && bad > 0) dttBackupClear();   // 아무것도 바뀌지 않았으면 되돌릴 것도 없음
    try { dttSaveDraft(); } catch (e0){}
    try { renderDTT(); } catch (e1){}
    dttModalRender();
    if (bad === 0) toast('✅ 실제 시간표에 ' + ok + '명 반영을 마쳤습니다.');
    else toast('일부 반영 — ' + ok + '명 완료 · ' + bad + '명 실패. 실패한 학생을 다시 시도해 주세요.', true);
  }
  function next(){
    while (i < A.jobs.length && A.jobs[i].status === 'done') i++;
    if (i >= A.jobs.length){ finish(); return; }
    var j = A.jobs[i];
    A.cur = i;
    j.status = 'busy'; j.msg = '';
    dttModalRender();

    function rosterSet(){
      call('apiRosterSet', [{ teacher: j.toTeacher, name: j.name, days: j.daysList.slice(), slots: dttClone(j.slots) }], function(res){
        if (!res || !res.ok){
          j.status = 'fail'; j.msg = (res && res.message) || '요일 저장 실패';
        } else {
          j.status = 'done'; j.msg = '';
          try { dttApplyRosterRes(res); } catch (eR){}
          // 반영된 학생은 origin 도 새 상태로 — 남은 변경만 diff 에 남습니다
          var it = dttFind(j.id);
          if (DTT.draft && DTT.draft.origin && DTT.draft.origin.items){
            DTT.draft.origin.items[j.id] = { teacher: j.toTeacher, name: j.name, days: dttCopyDays(it ? it.days : j.slots) };
          }
          try { dttSaveDraft(); } catch (eS){}
        }
        i++; next();
      }, function(err){
        j.status = 'fail'; j.msg = (err && err.message) ? err.message : String(err);
        i++; next();
      });
    }

    if (j.needMove && !j.moved){
      call('apiMoveStudentTeacher', [{ teacher: j.origTeacher, name: j.name, toTeacher: j.toTeacher, moveRecords: true }], function(res){
        if (!res || !res.ok){
          j.status = 'fail'; j.msg = (res && res.message) || '반 이동 실패';
          i++; next(); return;
        }
        j.moved = true;
        try { dttApplyMoveRes(res); } catch (eM){}
        rosterSet();
      }, function(err){
        j.status = 'fail'; j.msg = (err && err.message) ? err.message : String(err);
        i++; next();
      });
    } else {
      rosterSet();
    }
  }
  next();
}

/* ───────── ↩️ 직전 반영 되돌리기 (백업 스냅샷 → 실제 학생DB 복구) ───────── */
function dttRollbackClick(){
  if (DTT.apply && DTT.apply.busy){ toast('반영 중에는 되돌릴 수 없습니다.', true); return; }
  if (DTT.rb && DTT.rb.busy){ toast('되돌리는 중입니다…'); return; }
  var bk = dttBackupGet();
  if (!bk || !bk.items || !Object.keys(bk.items).length){ toast('되돌릴 직전 반영이 없습니다.'); return; }
  var keys = Object.keys(bk.items);
  if (typeof confirm === 'function' && !confirm('직전 반영(' + bk.at + ') 전 상태로 되돌릴까요?\n학생 ' + keys.length + '명을 실제 시간표(학생DB)에 되돌립니다.')) return;
  dttRollbackRun(bk, keys);
}
function dttRollbackRun(bk, keys){
  var RB = DTT.rb = { busy: true, total: keys.length, idx: 0, ok: 0, skip: 0, fail: 0, fails: [] };
  function finish(){
    RB.busy = false;
    if (RB.fail === 0){
      dttBackupClear();
      toast('↩️ 직전 반영을 되돌렸습니다 — ' + RB.ok + '명 복구' + (RB.skip ? ' · ' + RB.skip + '명은 이미 원래 상태' : ''));
    } else {
      toast('되돌리기 일부 실패 — ' + RB.ok + '명 복구 · ' + RB.fail + '명 실패. 다시 눌러 재시도할 수 있습니다.', true);
    }
    try { renderDTT(); } catch (e){}
  }
  function next(){
    if (RB.idx >= keys.length){ finish(); return; }
    var id = keys[RB.idx];
    var e = bk.items[id];
    var live = dttSnapshotFromLive();
    var cur = dttLiveFind(live, e.to && e.to.teacher, e.name) || dttLiveFind(live, e.from.teacher, e.name);
    var fromDays = dttCopyDays(e.from.days || {});
    if (cur && cur.teacher === e.from.teacher && dttDaysEq(cur.days, fromDays)){
      RB.skip++; RB.idx++; next(); return;
    }
    var curT = cur ? cur.teacher : e.from.teacher;
    function restore(){
      var dl = [], sl = {};
      DAYS.forEach(function(d){ if (dttHas(fromDays, d)){ dl.push(d); sl[d] = fromDays[d] || ''; } });
      call('apiRosterSet', [{ teacher: e.from.teacher, name: e.name, days: dl, slots: sl }], function(res){
        if (!res || !res.ok){
          RB.fail++; RB.fails.push(e.name + ': ' + ((res && res.message) || '저장 실패'));
          RB.idx++; next(); return;
        }
        RB.ok++;
        try { dttApplyRosterRes(res); } catch (e1){}
        if (DTT.draft && DTT.draft.origin && DTT.draft.origin.items){
          if (e.from.absent) delete DTT.draft.origin.items[id];
          else DTT.draft.origin.items[id] = { teacher: e.from.teacher, name: e.name, days: fromDays };
          try { dttSaveDraft(); } catch (e2){}
        }
        RB.idx++; next();
      }, function(err){
        RB.fail++; RB.fails.push(e.name + ': ' + ((err && err.message) ? err.message : String(err)));
        RB.idx++; next();
      });
    }
    if (curT !== e.from.teacher){
      call('apiMoveStudentTeacher', [{ teacher: curT, name: e.name, toTeacher: e.from.teacher, moveRecords: true }], function(res){
        if (!res || !res.ok){
          RB.fail++; RB.fails.push(e.name + ': ' + ((res && res.message) || '반 이동 실패'));
          RB.idx++; next(); return;
        }
        try { dttApplyMoveRes(res); } catch (eM){}
        restore();
      }, function(err){
        RB.fail++; RB.fails.push(e.name + ': ' + ((err && err.message) ? err.message : String(err)));
        RB.idx++; next();
      });
    } else restore();
  }
  next();
}

/* ───────────────────────── 모달 그리기 ───────────────────────── */
function dttTypeBadge(type){
  var c = (type === '이동') ? 'cmv' : (type === '추가' ? 'cadd' : 'crm');
  return '<em class="bx ' + c + '">' + esc(type) + '</em>';
}
function dttEntryHtml(e, job){
  var pill = '';
  if (job){
    if (job.status === 'wait') pill = '<span class="stpill wait">대기</span>';
    else if (job.status === 'busy') pill = '<span class="stpill busy">⏳ 반영 중</span>';
    else if (job.status === 'done') pill = '<span class="stpill done">✅ 완료</span>';
    else if (job.status === 'fail') pill = '<span class="stpill fail">❌ 실패</span>';
  }
  var cls = (e.type === '이동') ? 'mv' : (e.type === '추가' ? 'add' : 'rem');
  if (job){ cls += ' ' + job.status; }
  var html = '<div class="dttrow ' + cls + '">' +
    '<div class="dttrowh"><b class="nm">' + esc(e.name) + '</b>' + dttTypeBadge(e.type) +
      '<span class="tc">' + esc(e.to.teacher) + ' 선생님</span>' + pill + '</div>' +
    '<div class="dttline from"><span class="lb">기존</span><span class="v">' + esc(e.from.teacher) + ' · ' + esc(dttDaysText(e.from.days)) + '</span></div>' +
    '<div class="dttline to"><span class="lb">변경</span><span class="v">' + esc(e.to.teacher) + ' · ' + esc(dttDaysText(e.to.days)) + '</span></div>';
  if (e.teachChanged){
    html += '<div class="dttnote">⇄ 선생님 변경: ' + esc(e.from.teacher) + ' → ' + esc(e.to.teacher) +
      ' — ⇄ 반 이동(누적기록·특강일정·보강예약·교재진도·자료함·출력보관도 함께 이동) 후 새 요일로 저장합니다.</div>';
  }
  if (e.type === '제외' && !dttItemDaysCount({ days: e.to.days })){
    html += '<div class="dttnote warn">요일이 모두 빠져 학생DB에서 ⏸️ 휴원생으로 내려갑니다 (줄·기록은 그대로).</div>';
  }
  if (job && job.status === 'fail' && job.msg){
    html += '<div class="dtterr">❌ ' + esc(job.msg) + '</div>';
  }
  html += '</div>';
  return html;
}
function dttProvsHtml(provs){
  if (!provs || !provs.length) return '';
  return '<div class="dttprovs"><div class="dttprovh">🧪 예비생(가명) ' + provs.length + '명 — 실제 학생DB에 쓰지 않고 초안에 남겨 둡니다</div>' +
    provs.map(function(p){
      return '<div class="dttprow"><b>' + esc(p.name) + '</b><em class="bx cprov">예비생</em><span class="tc">' + esc(p.teacher) + ' 선생님</span><span class="v">' + esc(dttDaysText(p.days)) + '</span></div>';
    }).join('') + '</div>';
}
function dttCountChipsHtml(c){
  var out = [];
  if (c.moved) out.push('<span class="ds"><em class="bx cmv">이동</em> ' + c.moved + '</span>');
  if (c.added) out.push('<span class="ds"><em class="bx cadd">추가</em> ' + c.added + '</span>');
  if (c.removed) out.push('<span class="ds"><em class="bx crm">제외</em> ' + c.removed + '</span>');
  if (c.prov) out.push('<span class="ds"><em class="bx cprov">예비생</em> ' + c.prov + '명</span>');
  return out.join('');
}
function dttModalRender(){
  var m = $('#dttModal');
  if (!m) return;
  if (!DTT.modal){ m.classList.add('hidden'); return; }
  m.classList.remove('hidden');
  var title = $('#dttMTitle'), hint = $('#dttMHint'), bar = $('#dttMBar'), body = $('#dttMBody'), foot = $('#dttMFoot');
  var diff = dttDiff();
  var mode = DTT.modal.mode;

  if (mode === 'diff'){
    if (title) title.textContent = '📋 변경 내역';
    if (hint) hint.textContent = '가져온 시간표와 지금 초안의 차이 — 아직 실제 시간표에는 반영되지 않았습니다';
    if (bar){
      bar.innerHTML = '<span class="dttcntbig' + (diff.counts.total ? ' on' : '') + '">변경 <b>' + diff.counts.total + '</b>건</span>' +
        '<span class="dttbreaks">' + (diff.counts.total ? dttCountChipsHtml(diff.counts) : '<span class="dttsame">현재 시간표와 같습니다</span>') + '</span>';
    }
    if (body){
      body.innerHTML = diff.entries.length
        ? diff.entries.map(function(e){ return dttEntryHtml(e, null); }).join('') + dttProvsHtml(diff.provs)
        : '<div class="dttmempty">현재 시간표와 다른 내용이 없습니다.<br>칩을 눌러 옮기거나, 검색칸에서 학생을 추가해 보세요.</div>' + dttProvsHtml(diff.provs);
    }
    if (foot){
      foot.innerHTML = '<span class="spacer"></span><button type="button" class="btn ghost mini" data-dttact="close">닫기</button>' +
        (diff.counts.total ? '<button type="button" class="btn primary mini" data-dttact="apply">실제 시간표에 반영 →</button>' : '');
    }
    return;
  }

  // apply mode
  var A = DTT.apply;
  if (!A){ dttCloseModal(); return; }
  var jobs = A.jobs || [];
  var done = 0, bad = 0, wait = 0;
  jobs.forEach(function(j){ if (j.status === 'done') done++; else if (j.status === 'fail') bad++; else if (j.status !== 'busy') wait++; });
  var busy = !!A.busy;
  if (busy){
    if (title) title.textContent = '⏳ 실제 시간표에 반영 중';
    if (hint) hint.textContent = '창을 닫지 말고 잠시만 기다려 주세요';
  } else if (A.done && bad){
    if (title) title.textContent = '⚠️ 일부 반영 실패';
    if (hint) hint.textContent = '성공한 학생은 이미 저장됐습니다 — 실패한 학생만 다시 시도할 수 있습니다';
  } else if (A.done){
    if (title) title.textContent = '✅ 실제 시간표에 반영 완료';
    if (hint) hint.textContent = '학생DB에 저장했습니다';
  } else {
    if (title) title.textContent = '✅ 실제 시간표에 반영';
    if (hint) hint.textContent = '확인을 누르면 아래 변경이 실제 학생DB에 순서대로 저장됩니다';
  }

  if (bar){
    var bh = '';
    if (!busy && !A.done){
      bh += '<span class="dttcntbig on">변경 <b>' + jobs.length + '</b>건</span>';
      var drift = dttDriftCount();
      if (drift > 0) bh += '<div class="dttwarn">⚠️ 가져온 뒤 실제 명단이 바뀐 학생 ' + drift + '명 — 반영하면 초안 값으로 덮어씁니다.</div>';
      var anyExcl = jobs.some(function(j){ return j.daysList.length === 0; });
      if (anyExcl) bh += '<div class="dttwarn">⚠️ 요일이 모두 빠지는 학생은 학생DB에서 ⏸️ 휴원생으로 내려갑니다 (줄·기록은 그대로).</div>';
      if (diff.counts.prov) bh += '<div class="dttwarn info">🧪 예비생(가명) ' + diff.counts.prov + '명은 실제 학생DB에 쓰지 않고 초안에 남겨 둡니다.</div>';
      bh += '<div class="dttnote">반영 직전 상태는 이 기기에 보관되며, 반영 뒤 「↩️ 직전 반영 되돌리기」로 되돌릴 수 있습니다.</div>';
    } else if (busy){
      bh += '<div class="dttprog"><b>' + (A.cur + 1) + '</b> / ' + jobs.length + ' · ' + esc((jobs[A.cur] && jobs[A.cur].name) || '') + ' 반영 중…</div>' +
        '<div class="dttpbar"><i style="width:' + Math.round((done / Math.max(1, jobs.length)) * 100) + '%"></i></div>';
    } else {
      bh += '<span class="dttcntbig on">✅ <b>' + done + '</b>명 반영 완료</span>' +
        (bad ? '<span class="dttbreaks"><span class="ds fail">❌ 실패 ' + bad + '명</span></span>' : '') +
        (diff.counts.prov ? '<div class="dttnote">🧪 예비생 ' + diff.counts.prov + '명은 초안에 그대로 남아 있습니다 (실제 DB에는 쓰지 않았습니다).</div>' : '');
    }
    bar.innerHTML = bh;
  }
  if (body){
    var list = jobs.map(function(j){
      return dttEntryHtml({ id: j.id, name: j.name, type: j.type, from: j.from, to: j.to, teachChanged: j.needMove }, j);
    }).join('');
    var provs = diff.provs;
    body.innerHTML = list + dttProvsHtml(provs);
  }
  if (foot){
    if (busy){
      foot.innerHTML = '<span class="dttpg">반영 중 ' + Math.min(jobs.length, (A.cur + 1)) + '/' + jobs.length + ' — ' + esc((jobs[A.cur] && jobs[A.cur].name) || '') + '…</span>';
    } else if (A.done && bad){
      foot.innerHTML = '<span class="dttpg fail">✅ ' + done + '명 완료 · ❌ ' + bad + '명 실패</span><span class="spacer"></span>' +
        '<button type="button" class="btn ghost mini" data-dttact="close">닫기</button>' +
        '<button type="button" class="btn primary mini" data-dttact="retry">↻ 실패한 학생 다시 시도</button>';
    } else if (A.done){
      foot.innerHTML = '<span class="dttpg ok">✅ ' + done + '명 반영 완료' + (diff.counts.prov ? ' · 예비생 ' + diff.counts.prov + '명은 초안에 남음' : '') + '</span><span class="spacer"></span>' +
        '<button type="button" class="btn primary mini" data-dttact="close">닫기</button>';
    } else {
      foot.innerHTML = '<span class="spacer"></span><button type="button" class="btn ghost mini" data-dttact="close">취소</button>' +
        '<button type="button" class="btn primary mini" data-dttact="applyrun">✅ 실제 시간표에 반영</button>';
    }
  }
}

/* ───────────────────────── 화면 그리기 ───────────────────────── */
function paintDttF(){
  var wrap = $('#dttF'), who = $('#dttWho');
  if (!wrap) return;
  if (typeof authIsTeacher === 'function' && authIsTeacher()){
    wrap.classList.add('hidden');
    if (who){ who.classList.remove('hidden'); who.textContent = '👨‍🏫 ' + (S.authTeacher || S.t) + ' 선생님 반 · 내 반만 시뮬레이션합니다'; }
    return;
  }
  wrap.classList.remove('hidden');
  var f = dttFilter();
  var html = '<button type="button" class="mfchip' + (f === '전체' ? ' on' : '') + '" data-dttf="전체">전체 선생님</button>';
  dttTeacherList().forEach(function(t){
    html += '<button type="button" class="mfchip' + (f === t ? ' on' : '') + '" data-dttf="' + esc(t) + '">' + esc(t) + '</button>';
  });
  wrap.innerHTML = html;
  if (who){ who.classList.remove('hidden'); who.textContent = '원장 — 전체 선생님 반을 함께 짜 볼 수 있습니다'; }
}
function dttDltHtml(delta){
  if (!delta) return '';
  return '<span class="dlt ' + (delta > 0 ? 'up' : 'dn') + '">' + (delta > 0 ? '+' : '') + delta + '</span>';
}
/** 그 선생님·그 요일 칸의 초안 학생 수 (모든 교시) */
function dttDayCount(teacher, day){
  var n = 0;
  DTT.draft.items.forEach(function(it){
    if (it.teacher === teacher && dttHas(it.days, day)) n++;
  });
  return n;
}
/** 그 선생님·그 요일 origin 배치 수 */
function dttDayOriginCount(teacher, day){
  var n = 0, o = (DTT.draft.origin && DTT.draft.origin.items) || {};
  Object.keys(o).forEach(function(id){ var ob = o[id]; if (ob && ob.teacher === teacher && dttHas(ob.days, day)) n++; });
  return n;
}
function dttCellModel(teacher, day, rank){
  var d = DTT.draft;
  var chips = [], ghosts = [];
  d.items.forEach(function(it){
    if (it.teacher !== teacher) return;
    if (!dttHas(it.days, day)) return;
    if (dttRankOfSlot(day, it.days[day]) !== rank) return;
    chips.push(it);
  });
  var ordRank = {};
  ((S.orders || {})[teacher] || []).forEach(function(n, i){ ordRank[n] = i; });
  chips.sort(function(a, b){
    var pa = a.provisional ? 1 : 0, pb = b.provisional ? 1 : 0;
    if (pa !== pb) return pa - pb;
    var ra = ordRank[a.name] === undefined ? 1e9 : ordRank[a.name];
    var rb = ordRank[b.name] === undefined ? 1e9 : ordRank[b.name];
    if (ra !== rb) return ra - rb;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });
  /* v147 — 칸·카드에 「제외」 고스트 칩을 그리지 않습니다(✕ 누르면 그 칸에서 바로 사라짐 · 이동해도 원래 칸에 남기지 않음).
   *        origin 과의 차이는 dttDiff() · 상단 요약(#dttSum) · 변경 내역 모달에만 남습니다. ghosts 는 호환용 빈 배열. */
  return { chips: chips, ghosts: ghosts };
}
function dttOriginCellCount(teacher, day, rank){
  var n = 0, o = (DTT.draft.origin && DTT.draft.origin.items) || {};
  Object.keys(o).forEach(function(id){
    var ob = o[id];
    if (ob && ob.teacher === teacher && dttHas(ob.days, day) && dttRankOfSlot(day, ob.days[day]) === rank) n++;
  });
  return n;
}
function dttPrefixFor(it){
  var pre = '';
  try { pre = ttPrefixOf(it.teacher, it.name); } catch (e){}
  if (!pre){
    var ot = dttOrigTeacherOf(it);
    if (ot && ot !== it.teacher){ try { pre = ttPrefixOf(ot, it.name); } catch (e2){} }
  }
  return pre;
}
function dttChipHtml(it, day, diff){
  var pre = dttPrefixFor(it);
  // v148 — 칩에는 학생 이름 + ✕ 만 (학교·학년 prefix · 이동/추가/예비생 배지 없음) · 안내는 title·상단 요약·변경 내역에만
  var sel = DTT.sel && DTT.sel.id === it.id && DTT.sel.day === day;
  var tip = it.name + (pre ? ' · ' + pre : '') + (it.provisional ? ' (예비생 가명 — 실제 DB에 쓰지 않음)' : '') +
    ' — 누르면 옮길 칸을 고릅니다 · ✕ 이 칸에서 빼기';
  return '<div class="ttstu dttchip' + (sel ? ' sel' : '') + (it.provisional ? ' prov' : '') + '" data-dttchip="' + esc(it.id) + '" data-dttday="' + esc(day) + '"' +
    ' role="button" tabindex="0" draggable="true" title="' + esc(tip) + '">' +
    '<b>' + esc(it.name) + '</b>' +
    '<button type="button" class="ttx dttx" data-dttrm="' + esc(it.id) + '" data-dttday="' + esc(day) + '"' +
      ' title="이 칸에서 빼기 — 누르면 바로 사라집니다 (↶ 실행 취소로 되돌리기)" aria-label="' + esc(it.name + ' ' + day + ' 칸에서 빼기') + '">✕</button>' +
    '</div>';
}
/* v147 — 「제외」 고스트 칩 HTML (칸·카드에 그리지 않음 · 호환용으로 남김) */
function dttGhostHtml(gh){
  var pre = '';
  try { pre = ttPrefixOf(gh.teacher, gh.name); } catch (e){}
  var tip = gh.hasDraft
    ? ('원래 이 칸에 있던 ' + gh.name + ' — 초안에서는 빠졌습니다. (이동 · 요일 변경) 누르면 이 칸을 되돌립니다.')
    : (gh.name + ' — 이 칸에서 제외했습니다. 누르면 되돌립니다.');
  return '<div class="ttstu dttchip dghost" data-dttghost="' + esc(gh.id) + '" data-dttday="' + esc(gh.day) + '" role="button" tabindex="0" title="' + esc(tip) + '">' +
    (pre ? '<i class="sc">' + esc(pre) + '</i> ' : '') + '<b>' + esc(gh.name) + '</b><em class="bx crm">제외</em></div>';
}
function dttCellBarHtml(n, delta){
  return '<div class="dttcbar"><span class="cn' + (n ? '' : ' zero') + '">' + n + '명</span>' + dttDltHtml(delta) + '</div>';
}
function dttBlockStats(teacher, diff){
  var names = {}, regN = 0, provN = 0, chgN = 0;
  DTT.draft.items.forEach(function(it){
    if (it.teacher !== teacher) return;
    if (!dttItemDaysCount(it)) return;
    if (it.provisional){ provN++; return; }
    if (!names[it.name]){ names[it.name] = 1; regN++; }
    if (diff.byId[it.id]) chgN++;
  });
  return { reg: regN, prov: provN, chg: chgN };
}
function dttBlockHeadHtml(teacher, stats){
  return '<div class="ttbh"><b>' + esc(teacher) + '</b><span class="role">선생님</span>' +
    '<span class="st">초안 재원 <b>' + stats.reg + '</b>명</span>' +
    (stats.prov ? '<span class="st prov">예비생 <b>' + stats.prov + '</b>명</span>' : '') +
    (stats.chg ? '<span class="st chg">변경 <b>' + stats.chg + '</b>건</span>' : '') +
    '</div>';
}
function dttBlockHtml(teacher, diff){
  var td = dayOfDate(todayYmd());
  var head = '<tr><th class="ttc0">시간</th>' + DAYS.map(function(day){
    var cnt = dttDayCount(teacher, day);
    var del = cnt - dttDayOriginCount(teacher, day);
    return '<th class="ttd' + (day === td ? ' today' : '') + '">' + day + '<span class="n">' + cnt + '</span>' + dttDltHtml(del) + '</th>';
  }).join('') + '</tr>';
  function row(rank){
    var L = ttRowLabel(rank);
    var cells = DAYS.map(function(day){
      var m = dttCellModel(teacher, day, rank);
      var cnt = m.chips.length, del = cnt - dttOriginCellCount(teacher, day, rank);
      var inner = m.chips.map(function(it){ return dttChipHtml(it, day, diff); }).join('');   // v147 — 「제외」 고스트 없음(칩만)
      return '<td class="ttcell dtttd r' + rank + (day === td ? ' today' : '') + (DTT.sel ? ' dropok' : '') + (cnt ? '' : ' empty') + '"' +
        ' data-dttcell="1" data-dttt="' + esc(teacher) + '" data-dttd="' + day + '" data-dttr="' + rank + '">' +
        dttCellBarHtml(cnt, del) + inner + '</td>';
    }).join('');
    return '<tr class="r' + rank + '"><th class="ttc0"><b>' + L.t + '</b><span>' + L.a + '</span>' + (L.b ? '<span>' + L.b + '</span>' : '') + '</th>' + cells + '</tr>';
  }
  return '<div class="ttblock dttblock" data-teacher="' + esc(teacher) + '">' +
    dttBlockHeadHtml(teacher, dttBlockStats(teacher, diff)) +
    '<table class="mjtt"><colgroup><col class="c0">' + DAYS.map(function(){ return '<col>'; }).join('') + '</colgroup>' +
    '<thead>' + head + '</thead><tbody>' + row(0) + row(1) + row(2) + '</tbody></table></div>';
}
function dttCardsBlockHtml(teacher, diff){
  var td = dayOfDate(todayYmd());
  var cards = DAYS.map(function(day){
    var n = dttDayCount(teacher, day);
    var del = n - dttDayOriginCount(teacher, day);
    var parts = [0, 1, 2].map(function(rank){
      var L = ttRowLabel(rank);
      var m = dttCellModel(teacher, day, rank);
      var cnt = m.chips.length, d2 = cnt - dttOriginCellCount(teacher, day, rank);
      var sub = (rank === 2) ? '요일만' : partLabel(day, rank + 1);
      var inner = m.chips.map(function(it){ return dttChipHtml(it, day, diff); }).join('');   // v147 — 「제외」 고스트 없음(칩만)
      return '<div class="ttdr dttmcell r' + rank + (DTT.sel ? ' dropok' : '') + '" data-dttcell="1" data-dttt="' + esc(teacher) + '" data-dttd="' + day + '" data-dttr="' + rank + '">' +
        '<span class="pl">' + L.t + '<i>' + esc(sub) + '</i>' + dttCellBarHtml(cnt, d2) + '</span>' +
        '<div class="ttdv">' + (inner || '<span class="dttnon">—</span>') + '</div></div>';
    }).join('');
    return '<div class="ttdc' + (day === td ? ' today' : '') + '">' +
      '<div class="ttdh"><b>' + day + '</b><span class="d">' + esc(mdDot(ttWeekDate(day))) + '</span>' +
        (day === td ? '<span class="tdy">오늘</span>' : '') +
        '<span class="n dttdn">' + n + '명' + dttDltHtml(del) + '</span></div>' + parts + '</div>';
  }).join('');
  return '<div class="ttmblock dttblock" data-teacher="' + esc(teacher) + '">' +
    dttBlockHeadHtml(teacher, dttBlockStats(teacher, diff)) + cards + '</div>';
}
function dttSelBarHtml(){
  if (!DTT.sel) return '';
  var it = dttFind(DTT.sel.id);
  if (!it) return '';
  var where = DTT.sel.day ? (DTT.sel.day + ' ' + dttSlotTxt(DTT.sel.day, it.days[DTT.sel.day]) + ' 칸의 ') : '';
  var open = dttItemDaysCount(it) ? '' : ' — 칸을 누르면 그 자리에 배치됩니다';
  return '<div class="dttselin"><b>👉 ' + esc(it.name) + '</b>' + (DTT.sel.day ? '' : ' 학생을 새 칸에 추가') + (DTT.sel.day ? ' ' + esc(where) + '칩을 옮깁니다' : '') +
    ' — 가고 싶은 칸을 누르세요 (PC는 끌어다 놓아도 됩니다)' + esc(open) +
    (DTT.sel.day ? '<button type="button" class="dttselrm" data-dttrm="' + esc(it.id) + '" data-dttday="' + esc(DTT.sel.day) + '">이 칸에서 빼기</button>' : '') +
    '<button type="button" class="dttselcancel" data-dttact="selcancel">취소 (Esc)</button></div>';
}
function paintDttSum(diff){
  var el = $('#dttSum'); if (!el) return;
  var c = diff.counts;
  var any = c.total > 0;
  el.innerHTML = '<div class="dttsumrow">' +
    '<span class="dttcntbig' + (any ? ' on' : '') + '">변경 <b>' + c.total + '</b>건</span>' +
    '<span class="dttbreaks">' + ((any || c.prov) ? dttCountChipsHtml(c) : '<span class="dttsame">현재 시간표와 같습니다</span>') + '</span>' +
    '<span class="spacer"></span>' +
    '<button type="button" class="btn ghost mini" data-dttact="diff"' + (any || c.prov ? '' : ' disabled') + '>변경 내역 보기</button>' +
    '<button type="button" class="btn primary mini" data-dttact="apply"' + (any ? '' : ' disabled') +
      ' title="' + (any ? '변경 내역을 확인하고 실제 시간표(학생DB)에 저장합니다' : '실제 DB에 반영할 변경이 없습니다') + '">실제 시간표에 반영 →</button>' +
    '</div>';
}
/** 🗓️ 예비시간표 탭 본체 */
function renderDTT(){
  var view = $('#view-dtt');
  if (!view) return;
  dttEnsureLoaded();
  dttMemoEnsure(); dttMemoPaint(false);   // v145 — 📝 메모장 (초안 유무와 무관하게 항상 표시 · 초안 그리기와 독립)
  var d = DTT.draft;
  var has = !!(d && d.items);
  // 도구 막대 — 초안 있을 때만 쓰는 버튼들
  [['#btnDttReset', has], ['#btnDttUndo', has], ['#btnDttProv', has], ['#btnDttRollback', has], ['#dttStuWrap', has]].forEach(function(p){
    var el = $(p[0]); if (el) el.classList.toggle('hidden', !p[1]);
  });
  var imp = $('#btnDttImport');
  if (imp) imp.classList.toggle('on-draft', has);
  var saved = $('#dttSaved');
  if (saved) saved.textContent = has ? ('💾 기기에 자동 저장 · ' + String(d.savedAt || '').slice(5)) : '';
  var undoBtn = $('#btnDttUndo');
  if (undoBtn) undoBtn.disabled = !has || !DTT.undo.length;
  var rbBtn = $('#btnDttRollback');
  if (rbBtn) rbBtn.disabled = !has || !dttBackupGet();
  /* v144 — ＋ 예비생(가명) 카운터(N/10) · 상한이 차면 버튼 비활성 (v148 N/100 · 100/100) */
  var provBtn = $('#btnDttProv'), provN = $('#dttProvN');
  if (provBtn){
    var pn = has ? dttProvCount() : 0, pfull = has && pn >= DTT_MAX_PROV;
    if (provN) provN.textContent = has ? (pn + '/' + DTT_MAX_PROV) : '';
    provBtn.disabled = pfull;
    provBtn.title = '학생DB에 없는 예비생(가명)을 칸에 넣어 정원을 미리 짜 봅니다 — 최대 ' + DTT_MAX_PROV + '명 (지금 ' + pn + '/' + DTT_MAX_PROV + '명)' +
      (pfull ? ' · 한 명을 빼야 새로 넣을 수 있습니다' : '') + ' — 실제 반영 때 자동 제외';
  }

  var sum = $('#dttSum'), legend = $('#dttLegend'), selbar = $('#dttSelBar'), wrap = $('#dttWrap'), empty = $('#dttEmpty');
  if (!has){
    paintDttF();
    if (sum) sum.classList.add('hidden');
    if (legend) legend.classList.add('hidden');
    if (selbar) selbar.classList.add('hidden');
    if (wrap) wrap.classList.add('hidden');
    if (empty){
      empty.classList.remove('hidden');
      var cnt = 0;
      try { cnt = Object.keys(dttSnapshotFromLive()).length; } catch (e){}
      empty.innerHTML = '<div class="emptybox"><div class="big">아직 예비시간표 초안이 없습니다</div>' +
        '<div class="sub">「📋 현재 시간표 가져오기」를 누르면 지금 실제 시간표(학생DB)를 그대로 복사해 옵니다.<br>' +
        '그 위에서 요일 · 교시 · 선생님을 자유롭게 바꿔 보고, 변경 내역을 확인한 뒤 확정하면 실제 시간표에 반영됩니다.<br>' +
        '<b>이 기기에만 저장</b>되고, 확정하기 전까지는 실제 시간표가 바뀌지 않습니다.</div>' +
        '<button type="button" class="btn primary" data-dttact="import">📋 현재 시간표 가져오기</button>' +
        (cnt ? '<div class="dttemptyhint">지금 실제 시간표 재원생 ' + cnt + '명</div>' : '') +
        '</div>';
    }
    return;
  }
  if (empty) empty.classList.add('hidden');
  if (wrap) wrap.classList.remove('hidden');
  paintDttF();
  var diff = dttDiff();
  if (sum){ sum.classList.remove('hidden'); paintDttSum(diff); }
  if (legend) legend.classList.remove('hidden');
  if (selbar){
    var sh = dttSelBarHtml();
    selbar.classList.toggle('hidden', !sh);
    selbar.innerHTML = sh;
  }
  var ts = dttTeacherList(), f = dttFilter();
  var list = (f === '전체') ? ts : ts.filter(function(t){ return t === f; });
  var grid = $('#dttGrid'), cards = $('#dttCards');
  if (!ts.length || !list.length){
    if (grid) grid.innerHTML = '';
    if (cards) cards.innerHTML = '';
    return;
  }
  if (grid) grid.innerHTML = list.map(function(t){ return dttBlockHtml(t, diff); }).join('');
  if (cards) cards.innerHTML = list.map(function(t){ return dttCardsBlockHtml(t, diff); }).join('');
}
/** 시간표 탭 등 다른 화면 갱신 뒤 — 예비시간표 탭이 보일 때만 다시 그림 */
function paintDTT(){
  var v = $('#view-dtt');
  if (!v || v.classList.contains('hidden')) return;
  renderDTT();
}

/* ───────────────────────── 이벤트 ───────────────────────── */
function dttAct(act){
  if (act === 'import') dttImportClick();
  else if (act === 'reset') dttResetClick();
  else if (act === 'undo') dttUndo();
  else if (act === 'prov') dttProvOpen();
  else if (act === 'rollback') dttRollbackClick();
  else if (act === 'diff') dttOpenDiff();
  else if (act === 'apply') dttApplyOpen();
  else if (act === 'selcancel') dttCancelSel();
  else if (act === 'close') dttCloseModal();
  else if (act === 'applyrun') dttApplyRun();
  else if (act === 'retry') dttApplyRetry();
}
function dttModalAct(act){
  if (act === 'close') dttCloseModal();
  else if (act === 'apply') dttApplyOpen();
  else if (act === 'applyrun') dttApplyRun();
  else if (act === 'retry') dttApplyRetry();
}
function onDTTClick(e){
  var tg = e.target;
  if (!tg || !tg.closest) return;
  var fbtn = tg.closest('[data-dttf]');
  if (fbtn){
    var fv = fbtn.getAttribute('data-dttf') || '전체';
    if (typeof authIsTeacher === 'function' && authIsTeacher()) return;
    DTT.filter = fv;
    if (DTT.draft){ DTT.draft.filter = fv; dttSaveDraft(); }
    if (DTT.sel) DTT.sel = null;
    renderDTT();
    return;
  }
  var pk = tg.closest('[data-dttpickstu]');
  if (pk){ dttPickStudent(pk.getAttribute('data-teacher'), pk.getAttribute('data-name')); return; }
  var act = tg.closest('[data-dttact]');
  if (act){ dttAct(act.getAttribute('data-dttact')); return; }
  var rm = tg.closest('[data-dttrm]');
  if (rm){ dttRemovePlacement(rm.getAttribute('data-dttrm'), rm.getAttribute('data-dttday')); return; }
  var chip = tg.closest('[data-dttchip]');
  if (chip){ dttChipClick(chip.getAttribute('data-dttchip'), chip.getAttribute('data-dttday')); return; }
  var gh = tg.closest('[data-dttghost]');
  if (gh){ dttRestoreOrigin(gh.getAttribute('data-dttghost'), gh.getAttribute('data-dttday')); return; }
  var cell = tg.closest('[data-dttcell]');
  if (cell){ dttCellClick(cell); return; }
}
function dttOnGridKey(e){
  if (e.key !== 'Enter' && e.key !== ' ') return;
  var tg = e.target;
  if (!tg || !tg.closest) return;
  if (tg.closest('[data-dttrm]')) return;
  var chip = tg.closest('[data-dttchip]');
  if (chip){ e.preventDefault(); dttChipClick(chip.getAttribute('data-dttchip'), chip.getAttribute('data-dttday')); return; }
  var gh = tg.closest('[data-dttghost]');
  if (gh){ e.preventDefault(); dttRestoreOrigin(gh.getAttribute('data-dttghost'), gh.getAttribute('data-dttday')); }
}
function wireDTT(){
  var view = $('#view-dtt');
  if (view) view.addEventListener('click', onDTTClick);
  var q = $('#dttStuQ');
  if (q){
    q.addEventListener('input', paintDttStuList);
    q.addEventListener('keydown', function(e){
      if (e.key === 'Enter'){ e.preventDefault(); dttStuEnter(); }
      else if (e.key === 'Escape'){ q.value = ''; paintDttStuList(); }
    });
  }
  var modal = $('#dttModal');
  if (modal){
    modal.addEventListener('click', function(e){
      if (e.target === modal){ dttCloseModal(); return; }
      var b = e.target && e.target.closest ? e.target.closest('[data-dttact]') : null;
      if (b) dttModalAct(b.getAttribute('data-dttact'));
    });
  }
  var pm = $('#dttProvModal');
  if (pm){
    pm.addEventListener('click', function(e){ if (e.target === pm) dttProvClose(); });
  }
  var pClose = $('#dttProvClose'); if (pClose) pClose.addEventListener('click', dttProvClose);
  var pCancel = $('#dttProvCancel'); if (pCancel) pCancel.addEventListener('click', dttProvClose);
  var pAdd = $('#dttProvAdd'); if (pAdd) pAdd.addEventListener('click', dttProvAdd);
  var pName = $('#dttProvName');
  if (pName) pName.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); dttProvAdd(); } });

  ['#dttGrid', '#dttCards'].forEach(function(sel){
    var el = $(sel);
    if (!el) return;
    el.addEventListener('keydown', dttOnGridKey);
    el.addEventListener('dragstart', function(e){
      var chip = e.target && e.target.closest ? e.target.closest('[data-dttchip]') : null;
      if (!chip) return;
      DTT.drag = { id: chip.getAttribute('data-dttchip'), day: chip.getAttribute('data-dttday') };
      DTT.sel = { id: DTT.drag.id, day: DTT.drag.day };
      try { if (e.dataTransfer){ e.dataTransfer.setData('text/plain', DTT.drag.id + '|' + DTT.drag.day); e.dataTransfer.effectAllowed = 'move'; } } catch (e1){}
    });
    el.addEventListener('dragend', function(){ DTT.drag = null; });
    el.addEventListener('dragover', function(e){
      var cell = e.target && e.target.closest ? e.target.closest('[data-dttcell]') : null;
      if (!cell || !(DTT.drag || DTT.sel)) return;
      e.preventDefault();
      try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; } catch (e2){}
      cell.classList.add('dragover');
    });
    el.addEventListener('dragleave', function(e){
      var cell = e.target && e.target.closest ? e.target.closest('[data-dttcell]') : null;
      if (cell) cell.classList.remove('dragover');
    });
    el.addEventListener('drop', function(e){
      var cell = e.target && e.target.closest ? e.target.closest('[data-dttcell]') : null;
      if (!cell) return;
      e.preventDefault();
      var dg = DTT.drag;
      DTT.drag = null;
      if (!dg) return;
      DTT.sel = { id: dg.id, day: dg.day };
      dttPlaceSel(cell.getAttribute('data-dttt'), cell.getAttribute('data-dttd'), Number(cell.getAttribute('data-dttr')));
    });
  });
  /* v145 — 📝 메모장 이벤트: 입력(디바운스 자동 저장) · blur 즉시 저장 · 접기/펼치기 · 복사 · 비우기 · 되돌리기 */
  var mta = $('#dttMemoText');
  if (mta){
    mta.addEventListener('input', dttMemoOnInput);
    mta.addEventListener('blur', dttMemoOnBlur);
  }
  var mtog = $('#btnDttMemoTog'); if (mtog) mtog.addEventListener('click', dttMemoToggle);
  var mcp = $('#btnDttMemoCopy'); if (mcp) mcp.addEventListener('click', dttMemoCopy);
  var mcl = $('#btnDttMemoClear'); if (mcl) mcl.addEventListener('click', dttMemoClear);
  var mun = $('#btnDttMemoUndo'); if (mun) mun.addEventListener('click', dttMemoUndo);
  try { window.addEventListener('pagehide', function(){ if (DTT_MEMO.dirty || DTT_MEMO.timer) dttMemoSaveNow(); }); } catch (eMP){}
  dttMemoEnsure(); dttMemoPaint(false);
  dttEnsureLoaded();
}
