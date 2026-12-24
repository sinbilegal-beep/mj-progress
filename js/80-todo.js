/* 80-todo.js
 * 📝 할일 — 목록/보드 · 칸반 끌기 · 자유 메모
 */
/* ── 보기 전환 (📋 목록 | 🗂️ 보드) ── */
function todoViewGet(){
  if (S.todoView !== 'board' && S.todoView !== 'list'){
    var v = '';
    try { v = localStorage.getItem(TVIEWKEY) || ''; } catch(e){ v = ''; }
    S.todoView = (v === 'list') ? 'list' : 'board';   // v59 — 기본은 보드 (열자마자 칸반이 보입니다)
  }
  return S.todoView;
}
function todoViewSet(v){
  var want = (v === 'list') ? 'list' : 'board';
  S.todoView = want;
  try { localStorage.setItem(TVIEWKEY, want); } catch(e){}
  paintTodoView();
  paintTodoList();
}
/** 보기 모양만 바꿉니다 — 그리는 것은 paintTodoList 가 함께 합니다 */
function paintTodoView(){
  var on = todoViewGet();
  var boardOn = (on === 'board');
  $$('#todoView [data-tv]').forEach(function(b){
    b.classList.toggle('on', (b.dataset.tv === 'board') === boardOn);
  });
  var wrap = $('#todoWrap');
  if (wrap) wrap.classList.toggle('board', boardOn);
  var list = $('#todoList');
  if (list) list.classList.toggle('hidden', boardOn);
  var board = $('#todoBoard');
  if (board) board.classList.toggle('hidden', !boardOn);
  var c = $('#todoHideDone');
  if (c){ c.disabled = boardOn; }              // 보드에서는 완료 열을 늘 보여줍니다
  var lb = $('#todoHideDoneL');
  if (lb) lb.classList.toggle('off', boardOn);
}

function todoFind(id){
  var list = S.todos || [];
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
function todoCopy(x){
  var y = {};
  for (var k in x) y[k] = x[k];
  return y;
}
function todoIsCommon(x){ return x.scope === '공통'; }
function todoScopeNow(){ return TNS === '공통' ? '공통' : S.t; }

/** v95 — 구분 배지(🏫 공통 / 👤 선생님)를 눌러 담당 범위를 바꿉니다.
 *  · 지금 '공통'이면 👤 {지금 선생님}으로, 아니면 🏫 공통으로 — 한 번 누르면 바로 전환됩니다. */
function todoNextScope(x){
  return todoIsCommon(x) ? (S.t || '') : '공통';
}
function todoScopeChip(x){
  var c = todoIsCommon(x);
  var who = c ? '' : String(x.scope || S.t || '');
  var label = c ? '🏫 공통' : '👤 ' + esc(who);
  var tip = c ? ('눌러서 ' + esc(S.t || '내') + ' 할일로 옮기기') : '눌러서 학원공통으로 옮기기';
  return '<button type="button" class="tsc tscbtn ' + (c ? 'c' : 'p') + '" data-act="scopetog"'
    + ' title="' + tip + '" aria-label="' + (c ? '학원공통' : esc(who) + ' 할일') + ' — ' + tip + '">'
    + label + '<i class="tscsw" aria-hidden="true">⇄</i></button>';
}

/** 부팅·동기화 응답의 할일·메모를 지금 선생님 화면에 넣습니다. */
function todoSetFrom(res){
  if (!res) return;
  var t = res.teacher || S.t;
  var pack = { todos: (res.todos || []).slice(), notes: res.freeNotes || {} };
  if (t) S.todoByT[t] = pack;
  if (t && typeof prAfterExternalTodos === 'function') prAfterExternalTodos(t);   // v87 — 예비생 큐 확정본 동기화
  if (!t || t === S.t){
    S.todos = (t && S.todoByT[t]) ? S.todoByT[t].todos : pack.todos;
    S.freeNotes = pack.notes;
  }
  paintTodoBadge();
}

/** v86 — 🎯 예비생·상담 응답에 함께 온 최신 할일(todos)만 지금 화면에 반영합니다.
 *  · 자유 메모(freeNotes)는 응답에 없으므로 건드리지 않고, 상단 할일 배지와 열려 있는 할일 뷰까지 즉시 갱신합니다. */
function todoApplyFromProspect(res){
  if (!res || !res.ok || !Array.isArray(res.todos)) return;
  var t = res.teacher || S.t;
  if (!t) return;
  var prev = S.todoByT[t];
  var notes = (prev && prev.notes) ? prev.notes : ((t === S.t && S.freeNotes) ? S.freeNotes : { '공통': '' });
  S.todoByT[t] = { todos: res.todos.slice(), notes: notes };
  if (typeof prAfterExternalTodos === 'function') prAfterExternalTodos(t);   // v87 — 예비생 큐 확정본 동기화
  if (t !== S.t) return;
  S.todos = S.todoByT[t].todos;
  paintTodoBadge();
  if (CURTAB === 'todo') renderTodo();
}

/** 선생님을 바꿀 때 — 받아 둔 것이 있으면 바로 쓰고, 없으면 그 선생님 부팅을 조용히 한 번 받아 둡니다. */
function todoSwitch(t){
  var pack = S.todoByT[t];
  if (pack){
    S.todos = (pack.todos || []).slice();
    S.freeNotes = pack.notes || {};
  } else {
    S.todos = [];
    S.freeNotes = { '공통': '' };
    call('apiBootstrap', [t], function(res){
      if (!res || !res.ok) return;
      var tt = res.teacher || t;
      S.todoByT[tt] = { todos: (res.todos || []).slice(), notes: res.freeNotes || {} };
      if (tt !== S.t) return;
      S.todos = S.todoByT[tt].todos.slice();
      S.freeNotes = S.todoByT[tt].notes;
      if (typeof prAfterExternalTodos === 'function') prAfterExternalTodos(tt);   // v87 — 예비생 큐 확정본 동기화
      paintTodoBadge();
      if (CURTAB === 'todo'){ paintTodoScope(); paintTodoList(); fnPaint(fnTyping()); }
    });
  }
  if (typeof prAfterExternalTodos === 'function') prAfterExternalTodos(t);   // v87 — 예비생 큐 확정본 동기화
  paintTodoBadge();
  if (CURTAB === 'todo'){ paintTodoScope(); paintTodoList(); fnPaint(false); }
}

/** v70 — 할일 기준 오늘 (서버 기준 오늘 · 없으면 기기 날짜) */
function todoTodayYmd(){ return S.today || todayYmd(); }
/** v70 — 미완료(할 일·진행 중)이면서 마감일이 오늘보다 지난 항목인가 */
function todoOverdue(x){
  if (!x || todoStatusOf(x) === 'done' || !x.due) return false;
  var n = dayDiff(todoTodayYmd(), x.due);
  return n !== null && n < 0;
}
/** 미완료(할 일·진행 중) 먼저 → 마감 지난 항목 → 중요 → 마감일 빠른 순 → 최근 작성 순 (v70) */
function todoSort(list){
  return list.slice().sort(function(a, b){
    var ad0 = todoStatusOf(a) === 'done', bd0 = todoStatusOf(b) === 'done';
    if (ad0 !== bd0) return ad0 ? 1 : -1;
    var ao = todoOverdue(a), bo = todoOverdue(b);     // v70 — 마감 지난 미완료 항목을 위로
    if (ao !== bo) return ao ? -1 : 1;
    var as = a.star ? 1 : 0, bs = b.star ? 1 : 0;
    if (as !== bs) return bs - as;
    var ad = a.due || '9999-99-99', bd = b.due || '9999-99-99';
    if (ad !== bd) return ad < bd ? -1 : 1;
    var ac = String(a.created || ''), bc = String(b.created || '');
    if (ac !== bc) return ac < bc ? 1 : -1;
    return 0;
  });
}

function todoVisible(){
  var f = S.todoF || 'all';
  return todoSort((S.todos || []).filter(function(x){
    if (f === 'common') return todoIsCommon(x);
    if (f === 'mine') return !todoIsCommon(x);
    return true;
  }));
}

/** 마감일 배지 — 마감 지남 / 마감 지남 D+n / 오늘 / D-n (v70 — 지난 항목은 붉은 배지) */
var TODO_OVER_LABEL = '지남';
function todoDdayOf(due){
  if (!due) return null;
  var n = dayDiff(todoTodayYmd(), due);
  if (n === null || n === undefined) return null;
  if (n < 0) return { cls: 'over', text: '마감 ' + TODO_OVER_LABEL + (n === -1 ? '' : ' D+' + (-n)) };
  if (n === 0) return { cls: 'today', text: '오늘' };
  return { cls: n <= 3 ? 'soon' : '', text: 'D-' + n };
}

/* ── v105 — 📅 할일 마감일 수정·지우기 ──────────────────────────────────────────
 * 목록(.titem)과 보드 카드(.tcard) 양쪽에서 마감일 배지(.tdue)를 누르면 v101 자체 한글 달력이 열리고,
 * 마감일이 없는 항목에는 작은 `📅 날짜` 버튼이 보입니다. 날짜를 고르거나 달력의 「지우기」를 누르면
 * 화면에 먼저 0ms 반영한 뒤 apiTodoSave({teacher, op:'update', id, due}) 로 저장합니다(빈 문자열 = 지우기).
 * 달력 발조는 보지 않는 <input type="date" class="tdue-in"> 가 배지와 같은 자리에 겹쳐 있습니다. */
function todoDueBtnHtml(x){
  var due = (x && x.due) ? dtpNormIso(x.due) : '';
  var dd = todoDdayOf(due);
  var cls = 'tdue' + (dd ? (' ' + dd.cls) : ' none');
  var txt = dd ? dd.text : '📅 날짜';
  var tip = due ? ('마감일 ' + due + ' — 눌러서 바꾸기') : '마감일 정하기 — 눌러서 날짜 고르기';
  return '<span class="tdue-wrap">'
    + '<button type="button" class="' + cls + '" data-act="due" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + txt + '</button>'
    + '<input type="date" class="tdue-in" value="' + esc(due) + '" tabindex="-1" aria-hidden="true" autocomplete="off">'
    + '</span>';
}
/* v105 — 동적으로 생기는 .tdue-in 도 달력에 「지우기」 버튼이 보이게 (기존 dtpCanClear 의 id 규칙은 그대로) */
var __tdueCanClearBase = (typeof dtpCanClear === 'function') ? dtpCanClear : null;
if (typeof dtpCanClear === 'function'){
  dtpCanClear = function(inp){
    if (inp && inp.classList && inp.classList.contains('tdue-in')) return true;
    return __tdueCanClearBase ? __tdueCanClearBase(inp) : false;
  };
}

/* v111 — 목록 카드(.titem) 1안 · 상단 배지 고정 4줄 구조
 *   1줄 .tline : 구분(공통⇄/개인⇄) · ⏳ 진행 중 · ⭐ · 마감일 배지 — 한 줄 고정
 *   2줄 .tttl  : 제목 단독 행(전체 너비) · 3줄 메모 · 4줄 이동 버튼
 *   제목을 .tline 밖으로 내려 제목 길이와 무관하게 1줄 배지와 2줄 제목 시작선이 모든 카드에서 같습니다. */
function todoItemHtml(x){
  var st = todoStatusOf(x);
  var isDone = (st === 'done');
  var open = !!S.todoMemoOpen[x.id];
  var memoOn = String(x.memo || '') !== '';
  var h = '<div class="titem' + (isDone ? ' done' : '') + (x.star ? ' star' : '') + (todoOverdue(x) ? ' overdue' : '') + '" data-id="' + esc(x.id) + '">'
    + '<button type="button" class="tchk' + (isDone ? ' on' : '') + '" data-act="chk" role="checkbox" aria-checked="' + (isDone ? 'true' : 'false') + '"'
    + ' title="' + (isDone ? '완료 취소' : '완료로 표시') + '">' + (isDone ? '✓' : '') + '</button>'
    + '<div class="tmain"><div class="tline">'
    + todoScopeChip(x)
    + (st === 'doing' ? '<span class="tstat">⏳ 진행 중</span>' : '')
    + (x.star ? '<span class="tstar1" title="중요">⭐</span>' : '')
    + todoDueBtnHtml(x)
    + '</div>'
    + '<span class="tttl" data-act="edit" title="누르면 고칩니다">' + esc(x.title) + '</span>'
    + (open
        ? '<textarea class="tmemoedit" data-act="memo" rows="2" maxlength="1000" placeholder="메모를 적어 두세요 (Ctrl+Enter 저장 · Esc 닫기)">' + esc(x.memo || '') + '</textarea>'
        : (memoOn
            ? '<div class="tmemo" data-act="memo" title="눌러서 고칩니다">' + esc(x.memo) + '</div>'
            : '<button type="button" class="tmemoAdd" data-act="memo">+ 메모</button>'))
    + '<div class="tmove">' + todoMoveBtns(st) + '</div>'
    + '</div><div class="tact">'
    + '<button type="button" class="tbtn2' + (x.star ? ' on' : '') + '" data-act="star" title="' + (x.star ? '중요 해제' : '중요 표시') + '">' + (x.star ? '★' : '☆') + '</button>'
    + '<button type="button" class="tbtn2 del' + (TDEL.id === x.id ? ' armed' : '') + '" data-act="del" data-arm="' + (TDEL.id === x.id ? '1' : '0') + '" title="지우기 (한 번 더 누르면 지웁니다)">' + (TDEL.id === x.id ? '지우기' : '🗑') + '</button>'
    + '</div></div>';
  return h;
}

/** 카드 아래 이동 버튼 — 한 번 누르면 그 열로 옴깁니다 (태블릿·폰도 그대로) */
function todoMoveBtns(st){
  function b(to, label, cls){
    return '<button type="button" class="tmv ' + cls + '" data-act="mv" data-to="' + to + '" title="' + label + '로 옴기기">' + label + '</button>';
  }
  if (st === 'todo') return b('doing', '▶ 진행 중', 'go') + b('done', '✓ 완료', 'end');
  if (st === 'doing') return b('todo', '◀ 할 일', 'back') + b('done', '✓ 완료', 'end');
  return b('doing', '◀ 진행 중', 'back') + b('todo', '↺ 다시', 'back');
}

/* ── 🗂️ 3열 칸반 보드 ── */
var TCOLS = [
  { st: 'todo',  name: '📋 할 일',   cls: 'c-todo',  hint: '아직 시작하지 않은 일' },
  { st: 'doing', name: '⏳ 진행 중', cls: 'c-doing', hint: '하고 있는 일' },
  { st: 'done',  name: '✅ 완료',    cls: 'c-done',  hint: '끝난 일' }
];

/** 보드 카드 한 장 — 목록의 한 줄과 같은 내용(구분·⭐·제목·D-day·메모·중요·지우기)에 이동 버튼이 붙습니다 */
function todoCardHtml(x){
  var st = todoStatusOf(x);
  var open = !!S.todoMemoOpen[x.id];
  var memoOn = String(x.memo || '') !== '';
  return '<div class="tcard' + (st === 'done' ? ' done' : '') + (x.star ? ' star' : '') + (todoOverdue(x) ? ' overdue' : '') + '" data-id="' + esc(x.id) + '" data-st="' + st + '" draggable="true">'
    + '<div class="tcTop">'
    + todoScopeChip(x)
    + (st === 'doing' ? '<span class="tstat">⏳ 진행 중</span>' : '')
    + (x.star ? '<span class="tstar1" title="중요">⭐</span>' : '')
    + todoDueBtnHtml(x)
    + '</div>'
    + '<div class="tcTtl" data-act="edit" title="누르면 고칩니다">' + esc(x.title) + '</div>'
    + (open
        ? '<textarea class="tmemoedit" data-act="memo" rows="2" maxlength="1000" placeholder="메모를 적어 두세요 (Ctrl+Enter 저장 · Esc 닫기)">' + esc(x.memo || '') + '</textarea>'
        : (memoOn
            ? '<div class="tmemo" data-act="memo" title="눌러서 고칩니다">' + esc(x.memo) + '</div>'
            : '<button type="button" class="tmemoAdd" data-act="memo">+ 메모</button>'))
    + '<div class="tcActs">'
    + todoMoveBtns(st)
    + '<span class="tcsp"></span>'
    + '<button type="button" class="tbtn2' + (x.star ? ' on' : '') + '" data-act="star" title="' + (x.star ? '중요 해제' : '중요 표시') + '">' + (x.star ? '★' : '☆') + '</button>'
    + '<button type="button" class="tbtn2 del' + (TDEL.id === x.id ? ' armed' : '') + '" data-act="del" data-arm="' + (TDEL.id === x.id ? '1' : '0') + '" title="지우기 (한 번 더 누르면 지웁니다)">' + (TDEL.id === x.id ? '지우기' : '🗑') + '</button>'
    + '</div></div>';
}

/** 보드 세 열을 그립니다 — 완료 숨기기와 상관없이 세 열을 다 보입니다(칸반 직관) */
function paintTodoBoard(list){
  var box = $('#todoBoard');
  if (!box) return;
  list = list || todoVisible();
  var html = '';
  for (var i = 0; i < TCOLS.length; i++){
    var col = TCOLS[i];
    var items = list.filter(function(x){ return todoStatusOf(x) === col.st; });
    html += '<section class="tbcol ' + col.cls + '" data-col="' + col.st + '">'
      + '<div class="tbhead"><span class="tdot"></span><span class="tbname">' + col.name + '</span>'
      + '<span class="tbcount">' + items.length + '</span></div>'
      + '<div class="tbbody" data-drop="' + col.st + '">'
      + (items.length ? items.map(todoCardHtml).join('') : '<div class="tbempty">' + col.hint + '</div>')
      + '</div></section>';
  }
  box.innerHTML = html;
}

/* ── 끌어서 옴기기 (PC) — 화면에 먼저 0ms, 서버에는 TQ 큐로 ── */
function onTodoDragStart(e){
  var card = (e && e.target && e.target.closest) ? e.target.closest('.tcard') : null;
  if (!card) return;
  DRAG.id = String(card.getAttribute('data-id') || '');
  DRAG.el = card;
  if (e.dataTransfer){
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', DRAG.id); } catch(err){}
  }
  card.classList.add('dragging');
}
function onTodoDragEnd(e){
  var elD = DRAG.el || ((e && e.target && e.target.classList) ? e.target : null);
  if (elD && elD.classList) elD.classList.remove('dragging');
  DRAG.id = '';
  DRAG.el = null;
  $$('#todoBoard .tcard').forEach(function(c){ c.classList.remove('dragging'); });
  $$('#todoBoard .tbcol').forEach(function(c){ c.classList.remove('over'); });
}
function onTodoDragOver(e){
  var body = (e && e.target && e.target.closest) ? e.target.closest('.tbbody') : null;
  if (!body || !DRAG.id) return;
  e.preventDefault();                       // 여기서 막아야 drop 이 옵니다
  if (e.dataTransfer){ try { e.dataTransfer.dropEffect = 'move'; } catch(err){} }
  var col = body.closest('.tbcol');
  if (col && col.classList) col.classList.add('over');
  $$('#todoBoard .tbcol').forEach(function(c){ if (c !== col) c.classList.remove('over'); });
}
function onTodoDrop(e){
  var body = (e && e.target && e.target.closest) ? e.target.closest('.tbbody') : null;
  if (!body) return;
  e.preventDefault();
  var to = String(body.getAttribute('data-drop') || '');
  var id = DRAG.id;
  if (e.dataTransfer){ try { id = e.dataTransfer.getData('text/plain') || id; } catch(err){} }
  DRAG.id = '';
  var colD = body.closest('.tbcol');
  if (colD && colD.classList) colD.classList.remove('over');
  $$('#todoBoard .tbcol').forEach(function(c){ c.classList.remove('over'); });
  if (!id || !to) return;
  todoSetStatus(id, to);
}

function paintTodoBadge(){
  var el = $('#todoBadge');
  if (!el) return;
  var n = (S.todos || []).filter(todoIsOpen).length;   // v59 — 할 일 + 진행 중
  el.textContent = n > 99 ? '99+' : String(n);
  el.classList.toggle('hidden', n < 1);
  var tab = $('#tabTodo');
  if (tab) tab.title = '할일·메모 — 미완료 ' + n + '개';
}

function paintTodoSum(list){
  var el = $('#todoSum');
  if (!el) return;
  list = list || todoVisible();
  var open = 0, doing = 0, done = 0;
  list.forEach(function(x){
    var st = todoStatusOf(x);
    if (st === 'done') done++;
    else { open++; if (st === 'doing') doing++; }
  });
  el.innerHTML = '남은 할일 <b>' + open + '</b>' + (doing ? ' <span class="todosumd">(진행 중 ' + doing + ')</span>' : '')
    + ' · 완료 <b>' + done + '</b>';
}

function paintTodoF(){
  $$('#todoF [data-tf]').forEach(function(b){
    b.classList.toggle('on', (b.dataset.tf || 'all') === (S.todoF || 'all'));
  });
}
function paintTodoScope(){
  $$('#todoScope [data-scope]').forEach(function(b){
    b.classList.toggle('on', (b.dataset.scope === '공통') === (TNS === '공통'));
  });
  var me = $('#todoMe');
  if (me) me.textContent = S.t || '내';
}
function todoStarSet(on){
  TSTAR = !!on;
  var b = $('#btnTodoStar');
  if (!b) return;
  b.classList.toggle('on', TSTAR);
  b.setAttribute('aria-pressed', TSTAR ? 'true' : 'false');
  b.textContent = TSTAR ? '★ 중요' : '⭐ 중요';
}

function paintTodoList(){
  var box = $('#todoList');
  if (!box) return;
  if (TDEL.id && !todoFind(TDEL.id)) TDEL.id = '';   // 이미 지워진 항목이면 확인 상태도 해제
  var list = todoVisible();
  var open = list.filter(todoIsOpen);
  var done = list.filter(function(x){ return todoStatusOf(x) === 'done'; });
  var html = open.map(todoItemHtml).join('');
  if (done.length && !S.todoHideDone){
    html += '<div class="tdonehead"><span class="todogroup">완료 ' + done.length + '개</span></div>' + done.map(todoItemHtml).join('');
  }
  if (!html){
    if (S.todos && S.todos.length){
      html = '<div class="todoempty">이 범위에서는 볼 할일이 없습니다.'
        + (done.length ? '<br><button type="button" class="tlink" data-act="showdone">완료한 할일 ' + done.length + '개 보기</button>' : '')
        + '</div>';
    } else {
      html = '<div class="todoempty">아직 할일이 없습니다.<br>위 칸에 할일을 적고 <b>Enter</b> 를 누르면 바로 추가됩니다.<br>'
        + '<b>🏫 공통</b>에 넣으면 선생님 모두가 함께 보고, <b>👤 내 할일</b>은 나만 봅니다.<br>할일의 구분 배지(🏫 / 👤)를 누르면 서로 옮길 수 있습니다.</div>';
    }
  }
  box.innerHTML = html;
  paintTodoBoard(list);            // v59 — 목록·보드를 둘 다 그려 두고 보이기만 바꿉니다
  try { if (typeof dtpSyncAll === 'function') dtpSyncAll(); } catch (e0) {}   // v105 — 새로 그린 .tdue-in 날짜 칸을 달력에 연결
  paintTodoSum(list);
  paintTodoBadge();
}

/** 📝 할일 탭을 그립니다 (탭을 누를 때 · 저장이 끝났을 때) */
function renderTodo(){
  paintTodoF();
  paintTodoScope();
  todoStarSet(TSTAR);
  paintTodoView();
  paintTodoList();
  fnPaint(fnTyping());
}

/* ── 서버 저장 큐 ── */
function todoSend(fn, payload, onOk, onFail){
  TQ.items.push({ fn: fn, payload: payload, ok: onOk, fail: onFail });
  todoPump();
}
function todoPump(){
  if (TQ.busy) return;
  var job = TQ.items.shift();
  if (!job) return;
  TQ.busy = true;
  call(job.fn, [job.payload], function(res){
    TQ.busy = false;
    if (res && res.ok){
      todoApplyServer(res);
      if (job.ok) job.ok(res);
    } else if (job.fail){
      job.fail(res || {});
    }
    todoPump();
  }, function(err){
    TQ.busy = false;
    if (job.fail) job.fail({ message: (err && err.message) || '저장하지 못했습니다.' });
    todoPump();
  });
}
/** 서버가 돌려준 목록으로 화면을 맞춥니다 (순서·id 가 서버 기준이 됩니다) */
function todoApplyServer(res){
  if (!res || !res.ok) return;
  var t = res.teacher || S.t;
  S.todoByT[t] = { todos: (res.todos || []).slice(), notes: res.freeNotes || {} };
  if (typeof prAfterExternalTodos === 'function') prAfterExternalTodos(t);   // v87 — 예비생 큐 확정본 동기화
  if (t !== S.t) return;
  S.todos = S.todoByT[t].todos;
  S.freeNotes = S.todoByT[t].notes;
  if (CURTAB === 'todo'){ paintTodoList(); fnPaint(fnTyping()); }
  else paintTodoBadge();
}
function todoFail(res, msg){
  toast((res && res.message) || msg, true);
}

/* ── 추가 · 체크 · 중요 · 수정 · 삭제 · 일괄 정리 ── */
function todoAdd(){
  var ta = $('#todoTitle');
  if (!ta) return;
  var title = String(ta.value || '').trim();
  if (!title){ toast('할일을 입력해 주세요.', true); ta.focus(); return; }
  var scope = todoScopeNow();
  var dueEl = $('#todoDue');
  var due = String((dueEl && dueEl.value) || '');
  var star = !!TSTAR;
  var prev = S.todos;
  var tmp = { id: 'tmp_' + (Date.now()) + '_' + Math.floor(Math.random() * 1000), scope: scope, title: title,
    memo: '', due: due, star: star ? 1 : 0, status: 'todo', done: 0, doneAt: '',
    created: String(S.today || todayYmd()) + ' ' + hm(new Date()), updated: '' };
  S.todos = [tmp].concat(S.todos || []);
  ta.value = '';
  if (dueEl) dueEl.value = '';
  todoStarSet(false);
  paintTodoList();
  ta.focus();
  todoSend('apiTodoSave', { teacher: S.t, op: 'add', scope: scope, title: title, due: due, star: star ? 1 : 0 }, null, function(res){
    S.todos = prev;
    paintTodoList();
    todoFail(res, '할일에 저장하지 못했습니다.');
  });
}
function todoToggle(id){
  var it = todoFind(id);
  if (!it) return;
  var prev = S.todos;
  var wasDone = (todoStatusOf(it) === 'done');
  var next = wasDone ? 0 : 1;
  S.todos = (S.todos || []).map(function(x){
    if (x.id !== id) return x;
    var y = todoCopy(x);
    y.done = next;
    y.status = next ? 'done' : 'todo';   // v59 — 체크를 풀면 할 일로 돌아갑니다
    y.doneAt = next ? String(S.today || todayYmd()) + ' ' + hm(new Date()) : '';
    return y;
  });
  paintTodoList();
  todoSend('apiTodoSave', { teacher: S.t, op: 'check', id: id, done: next, status: (next ? 'done' : 'todo') }, null, function(res){
    S.todos = prev;
    paintTodoList();
    todoFail(res, '완료 표시를 저장하지 못했습니다.');
  });
}
/**
 * v59 — 상태 바꾸기 (할 일 · 진행 중 · 완료). 드래그 놓기·카드 이동 버튼이 모두 이 함수를 부릅니다.
 * 화면에 먼저 0ms 로 반영하고, 서버에는 op 'status' 로 H·I·K열만 저장합니다.
 */
function todoSetStatus(id, st){
  var want = (st === 'doing' || st === 'done') ? st : 'todo';
  var it = todoFind(id);
  if (!it) return;
  if (todoStatusOf(it) === want){ paintTodoList(); return; }   // 같은 열에 놓으면 그대로
  var prev = S.todos;
  S.todos = (S.todos || []).map(function(x){
    if (x.id !== id) return x;
    var y = todoCopy(x);
    y.status = want;
    y.done = (want === 'done') ? 1 : 0;
    y.doneAt = (want === 'done')
      ? (x.doneAt || (String(S.today || todayYmd()) + ' ' + hm(new Date())))
      : '';
    return y;
  });
  paintTodoList();
  todoSend('apiTodoSave', { teacher: S.t, op: 'status', id: id, status: want }, null, function(res){
    S.todos = prev;
    paintTodoList();
    todoFail(res, '상태를 저장하지 못했습니다.');
  });
}
/** v95 — 할일 담당 범위 전환(🏫 학원공통 ↔ 👤 지금 선생님).
 *  화면에는 0ms 먼저 반영하고, 서버에는 apiTodoSave({op:'update', id, scope}) 로 저장합니다.
 *  실패하면 원래 구분으로 되돌리고 안내합니다. */
function todoSetScope(id, scope){
  var it = todoFind(id);
  if (!it) return;
  var cur = todoIsCommon(it) ? '공통' : String(it.scope || S.t || '');
  var want = (scope === undefined) ? todoNextScope(it) : (scope === '공통' ? '공통' : String(scope || '').trim());
  if (!want) return;
  if (want === cur){ paintTodoList(); return; }
  var prev = S.todos;
  S.todos = (S.todos || []).map(function(x){
    if (x.id !== id) return x;
    var y = todoCopy(x);
    y.scope = want;
    return y;
  });
  paintTodoList();
  todoSend('apiTodoSave', { teacher: S.t, op: 'update', id: id, scope: want }, function(){
    toast(want === '공통' ? '학원공통으로 옮겼습니다.' : (want + ' 할일로 옮겼습니다.'));
  }, function(res){
    S.todos = prev;
    paintTodoList();
    todoFail(res, '할일 구분을 바꾸지 못했습니다.');
  });
}
/** v105 — 할일 마감일을 바꾸거나 지웁니다 (due '' = 지우기).
 *  화면·정렬·D-day 배지·달력의 할일 점에 먼저 0ms 반영(renderTodo)하고,
 *  apiTodoSave({teacher, op:'update', id, due}) 로 저장합니다. 실패하면 이전 마감일로 되돌리고 안내합니다. */
function todoDueSet(id, due){
  var it = todoFind(id);
  if (!it) return false;
  var nextDue = dtpNormIso(due);
  var curDue = dtpNormIso(it.due);
  if (nextDue === curDue){ if (CURTAB === 'todo') renderTodo(); return false; }
  var prev = S.todos;
  S.todos = (S.todos || []).map(function(x){
    if (x.id !== id) return x;
    var y = todoCopy(x);
    y.due = nextDue;
    return y;
  });
  if (CURTAB === 'todo') renderTodo(); else paintTodoBadge();
  todoSend('apiTodoSave', { teacher: S.t, op: 'update', id: id, due: nextDue }, null, function(res){
    S.todos = prev;
    if (CURTAB === 'todo') renderTodo();
    todoFail(res, nextDue ? '마감일을 저장하지 못했습니다.' : '마감일을 지우지 못했습니다.');
  });
  return true;
}
/** v105 — 날짜 칸(.tdue-in)이 바뀔 때(input · change 이벤트) — 고른 날짜 또는 지우기('')를 저장 */
function onTodoDueChange(e){
  var inp = e && e.target;
  if (!inp || !inp.classList || !inp.classList.contains('tdue-in')) return;
  var host = (inp.closest && (inp.closest('.titem') || inp.closest('.tcard'))) || inp.parentNode;
  while (host && host.nodeType === 1 && !(host.classList && (host.classList.contains('titem') || host.classList.contains('tcard')))) host = host.parentNode;
  var id = host ? String(host.getAttribute('data-id') || '') : '';
  if (id) todoDueSet(id, String(inp.value || ''));
}
function todoSetStar(id, on){
  var it = todoFind(id);
  if (!it) return;
  var prev = S.todos;
  S.todos = (S.todos || []).map(function(x){
    if (x.id !== id) return x;
    var y = todoCopy(x);
    y.star = on ? 1 : 0;
    return y;
  });
  paintTodoList();
  todoSend('apiTodoSave', { teacher: S.t, op: 'update', id: id, star: on ? 1 : 0 }, null, function(res){
    S.todos = prev;
    paintTodoList();
    todoFail(res, '중요 표시를 저장하지 못했습니다.');
  });
}
function todoPatch(id, patch, failMsg){
  var prev = S.todos;
  S.todos = (S.todos || []).map(function(x){
    if (x.id !== id) return x;
    var y = todoCopy(x);
    for (var k in patch) y[k] = patch[k];
    return y;
  });
  paintTodoList();
  var payload = { teacher: S.t, op: 'update', id: id };
  for (var p in patch) payload[p] = patch[p];
  todoSend('apiTodoSave', payload, null, function(res){
    S.todos = prev;
    paintTodoList();
    todoFail(res, failMsg || '할일을 저장하지 못했습니다.');
  });
}
function onTodoDragLeave(e){
  var body = (e && e.target && e.target.closest) ? e.target.closest('.tbbody') : null;
  if (!body) return;
  var col = body.closest('.tbcol');
  if (!col) return;
  var to = e.relatedTarget;
  if (to && to.nodeType && col.contains && col.contains(to)) return;   // 열 안에서 움직인 것뿐이면 그대로
  col.classList.remove('over');
}

/** 한 줄 메모 — Ctrl+Enter 저장 · Esc 닫기 (목록·보드 둘 다) */
function onTodoMemoKey(e){
  var ta = e && e.target;
  if (!ta || !ta.closest || !ta.closest('.tmemoedit')) return;
  var host = ta.closest('.titem') || ta.closest('.tcard');
  var id = host ? String(host.getAttribute('data-id') || '') : '';
  if (!id) return;
  if (e.key === 'Escape'){ e.preventDefault(); S.todoMemoOpen[id] = 0; paintTodoList(); }
  else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); todoMemoSave(id, ta); }
}
function onTodoMemoBlur(e){
  var ta = e && e.target;
  if (!ta || !ta.closest || !ta.closest('.tmemoedit')) return;
  var host = ta.closest('.titem') || ta.closest('.tcard');
  var id = host ? String(host.getAttribute('data-id') || '') : '';
  /* v111 — Ctrl+Enter·Esc 로 이미 닫힌 메모칸(S.todoMemoOpen[id] 가 꺼진 상태)이 목록을 다시 그리는 중 blur 로 다시 들어와
     같은 innerHTML 을 두 번 바꾸지 않게 합니다. (바깥을 눌러 나갈 때만 blur 저장) */
  if (id && S.todoMemoOpen[id]) todoMemoSave(id, ta);
}
/** 제목 누르면 그 자리에서 고침 — Enter·바깥 클릭 저장, Esc 취소 */
function todoEditTitle(id, el){
  var it = todoFind(id);
  if (!it || !el || !el.parentNode) return;
  var inp = document.createElement('input');
  inp.type = 'text';
  inp.className = 'tedit';
  inp.maxLength = 200;
  inp.value = it.title;
  el.parentNode.replaceChild(inp, el);
  inp.focus();
  try { inp.select(); } catch(e){}
  var closed = 0;
  function finish(save){
    if (closed) return;
    closed = 1;
    var v = String(inp.value || '').trim();
    if (!save || !v || v === it.title){ paintTodoList(); return; }
    todoPatch(id, { title: v }, '할일 제목을 저장하지 못했습니다.');
  }
  inp.addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); finish(true); }
    else if (e.key === 'Escape'){ e.preventDefault(); finish(false); }
  });
  inp.addEventListener('blur', function(){ finish(true); });
}
function todoMemoOpen(id, on){
  var it = todoFind(id);
  if (!it) return;
  S.todoMemoOpen[id] = !!on;
  paintTodoList();
  if (!on) return;
  var q = '.titem[data-id="' + String(id).replace(/"/g, '') + '"] .tmemoedit, .tcard[data-id="' + String(id).replace(/"/g, '') + '"] .tmemoedit';
  var ta = document.querySelector(q);   // v59 — 목록(titem)·보드(tcard) 어느 쪽이든 그 칸으로
  if (ta){ try { ta.focus(); } catch(e){} }
}
function todoMemoSave(id, ta){
  var it = todoFind(id);
  if (!it) return;
  var v = String((ta && ta.value) || '');
  S.todoMemoOpen[id] = 0;
  if (v === String(it.memo || '')){ paintTodoList(); return; }
  todoPatch(id, { memo: v }, '메모를 저장하지 못했습니다.');
}
/** 🗑 한 번 누르면 「지우기」로 바뀌고, 그 상태에서 한 번 더 누르면 지웁니다. */
function todoDeleteAsk(btn, id){
  if (!id) return;
  if (TDEL.id === id){                       // 한 번 더 누름 → 지웁니다
    TDEL.id = '';
    clearTimeout(TDEL.timer);
    todoDelete(id);
    return;
  }
  TDEL.id = id;                              // 「지우기」로 바뀌어 기다리는 상태 (4초)
  clearTimeout(TDEL.timer);
  TDEL.timer = setTimeout(function(){
    TDEL.id = '';
    if (CURTAB === 'todo') paintTodoList();
  }, 4000);
  /* 누른 버튼만 「지우기」로 바꾸고, 다른 항목이 열려 있던 것은 닫습니다.
     (배경 저장 응답이 목록을 다시 그려도 TDEL 로 상태가 유지됩니다) */
  if (btn){
    btn.classList.add('armed');
    btn.setAttribute('data-arm', '1');
    btn.textContent = '지우기';
  }
  $$('#todoList .tbtn2.del').forEach(function(b){
    if (b === btn) return;
    b.classList.remove('armed');
    b.setAttribute('data-arm', '0');
    b.textContent = '🗑';
  });
}
function todoDelete(id){
  var it = todoFind(id);
  if (!it) return;
  var prev = S.todos;
  S.todos = (S.todos || []).filter(function(x){ return x.id !== id; });
  paintTodoList();
  todoSend('apiTodoSave', { teacher: S.t, op: 'delete', id: id }, function(){}, function(res){
    S.todos = prev;
    paintTodoList();
    todoFail(res, '할일을 지우지 못했습니다.');
  });
}
function todoClearDone(){
  var done = (S.todos || []).filter(function(x){ return todoStatusOf(x) === 'done'; });
  if (!done.length){ toast('완료한 할일이 없습니다.'); return; }
  var prev = S.todos;
  S.todos = (S.todos || []).filter(function(x){ return todoStatusOf(x) !== 'done'; });
  paintTodoList();
  todoSend('apiTodoSave', { teacher: S.t, op: 'clear' }, function(){
    toast('완료한 할일 ' + done.length + '개를 정리했습니다.');
  }, function(res){
    S.todos = prev;
    paintTodoList();
    todoFail(res, '완료한 할일을 정리하지 못했습니다.');
  });
}

function onTodoClick(e){
  var tgt = e && e.target;
  if (!tgt || !tgt.closest) return;
  var btn = tgt.closest('[data-act]');
  if (!btn) return;
  var host = tgt.closest('.titem') || tgt.closest('.tcard');   // v59 — 목록(titem)·보드 카드(tcard) 모두
  var id = host ? String(host.getAttribute('data-id') || '') : '';
  var act = btn.getAttribute('data-act');
  if (act === 'showdone'){
    S.todoHideDone = false;
    var c = $('#todoHideDone');
    if (c) c.checked = false;
    paintTodoList();
    return;
  }
  if (!id) return;
  if (act === 'chk') todoToggle(id);
  else if (act === 'mv') todoSetStatus(id, btn.getAttribute('data-to'));   // v59 — 카드 이동 버튼
  else if (act === 'star') todoSetStar(id, !(todoFind(id) || {}).star);
  else if (act === 'scopetog') todoSetScope(id);   // v95 — 🏫 공통 ↔ 👤 선생님 전환
  else if (act === 'edit') todoEditTitle(id, btn);
  else if (act === 'due'){
    /* v105 — 마감일 배지(또는 📅 날짜)를 누르면 같은 자리의 날짜 칸으로 v101 자체 한글 달력을 엽니다.
       (문서의 달력 클릭 위임이 이 클릭을 보고 바로 닫지 않도록 전이를 막습니다) */
    var din = host ? host.querySelector('input.tdue-in') : null;
    if (din && typeof dtpOpen === 'function'){
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      var cur = todoFind(id);
      din.value = (cur && cur.due) ? dtpNormIso(cur.due) : '';
      dtpOpen(din);
    }
  }
  else if (act === 'memo'){ if (btn.tagName !== 'TEXTAREA') todoMemoOpen(id, 1); }
  else if (act === 'del') todoDeleteAsk(btn, id);
}

/* ── 자유 메모 카드 ── */
function fnKeyOf(v){ return (!v || v === 'me') ? S.t : '공통'; }
function fnTextOf(k){ return (S.freeNotes && S.freeNotes[k]) || ''; }
function fnTyping(){ return !!($('#fnText') && document.activeElement === $('#fnText')); }
function fnDirty(){
  var ta = $('#fnText');
  if (!ta) return false;
  return String(ta.value || '') !== fnTextOf(S.fnScope || '공통');
}
function fnState(txt, cls){
  var el = $('#fnState');
  if (!el) return;
  el.textContent = txt || '';
  el.className = 'fnstate' + (cls ? ' ' + cls : '');
}
function fnPaint(keepValue){
  var k = S.fnScope || '공통';
  $$('#fnScope [data-scope]').forEach(function(b){
    b.classList.toggle('on', fnKeyOf(b.dataset.scope) === k);
  });
  var mine = (k !== '공통');
  $$('#fnScope [data-scope]').forEach(function(b){
    if (b.dataset.scope === 'me') b.textContent = '👤 ' + (S.t || '내') + ' 메모';
  });
  var ta = $('#fnText');
  if (ta){
    if (!keepValue) ta.value = fnTextOf(k);
    ta.placeholder = mine
      ? ((S.t || '내') + ' 선생님만 보는 메모입니다 — 자유롭게 적어 두세요')
      : '학원 공통 메모입니다 — 선생님 모두가 함께 봅니다';
  }
  fnState(fnTextOf(k) ? '저장됨' : '', fnTextOf(k) ? 'ok' : '');
}
function fnSetScope(k){
  if (k === (S.fnScope || '공통')){ fnPaint(false); return; }
  if (fnDirty()) fnSave();          // 적던 내용은 바꾸기 전에 저장합니다
  S.fnScope = k;
  fnPaint(false);
}
function fnSave(){
  var k = S.fnScope || '공통';
  var ta = $('#fnText');
  if (!ta) return;
  var text = String(ta.value || '');
  if (text === fnTextOf(k)){ fnState('저장됨', 'ok'); return; }
  var prev = S.freeNotes;
  var next = {};
  for (var q in (S.freeNotes || {})) next[q] = S.freeNotes[q];
  next[k] = text;
  S.freeNotes = next;               // 화면·기억에는 먼저 반영
  fnState('저장 중…');
  todoSend('apiFreeNoteSave', { teacher: S.t, scope: k, text: text }, function(){
    fnState('저장됨', 'ok');
  }, function(res){
    S.freeNotes = prev;
    fnState('저장 실패', 'bad');
    todoFail(res, '메모를 저장하지 못했습니다.');
  });
}
