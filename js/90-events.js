/* 90-events.js
 * 이벤트 배선과 시작(init)
 */
/* ───────────────────────── 이벤트 ───────────────────────── */
function showTab(which){
  CURTAB = which;
  var map = { input: ['#tabInput', '#view-input'], tt: ['#tabTT', '#view-tt'], dtt: ['#tabDTT', '#view-dtt'],   // v141 — 🗓️ 예비시간표
    lookup: ['#tabLookup', '#view-lookup'],
    msg: ['#tabMsg', '#view-msg'], exam: ['#tabExam', '#view-exam'],
    todo: ['#tabTodo', '#view-todo'] };
  ['input', 'tt', 'dtt', 'lookup', 'msg', 'exam', 'todo'].forEach(function(k){
    var on = k === which;
    $(map[k][0]).classList.toggle('on', on);
    $(map[k][1]).classList.toggle('hidden', !on);
  });
  /* v73 — 개념노트 진도율·학부모 진도표 링크(noteLinksAll)를 쓰는 탭을 열 때만 지연 묶음을 한 번 받아 옵니다.
     이미 받아 뒀으면(S 또는 기기 캐시) 서버를 다시 부르지 않습니다. 도착하면 nlazyPaint 가 화면을 갱신합니다. */
  if (which === 'lookup' || which === 'msg' || which === 'tt') nlazyEnsure();
  if (which === 'lookup'){
    markCurrent();
    if (S.current) renderStudent(S.current, true);
  }
  if (which === 'msg'){
    ensureMsgInit();
    renderMsg();
  }
  if (which === 'exam') renderExams();
  if (which === 'tt') renderTT();
  if (which === 'dtt') renderDTT();   // v141 — 🗓️ 예비시간표 (초안은 이 기기 localStorage · 서버 호출 0)
  if (which === 'todo') renderTodo();      // v58 — 📝 할일 탭 (0ms · 서버 호출 없음)
}

function wire(){
  // 선생님 선택 / 추가
  $('#teacherSel').addEventListener('change', function(){ setTeacher(this.value); });
  $('#btnTeacherAdd').addEventListener('click', openTeacherModal);
  $('#teacherClose').addEventListener('click', function(){ $('#teacherModal').classList.add('hidden'); });
  $('#teacherModal').addEventListener('click', function(e){ if (e.target === this) this.classList.add('hidden'); });
  $('#btnAddTeacher').addEventListener('click', addTeacher);
  $('#newTeacher').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); addTeacher(); } });

  // ✏️ 선생님 이름 수정 (v18)
  $('#btnTeacherRename').addEventListener('click', openRenameModal);
  $('#renameClose').addEventListener('click', function(){ $('#renameModal').classList.add('hidden'); });
  $('#renameModal').addEventListener('click', function(e){ if (e.target === this) this.classList.add('hidden'); });
  $('#btnRenameTeacher').addEventListener('click', renameTeacher);
  $('#renameTeacher').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); renameTeacher(); } });

  // 🗑️ 선생님 삭제 (v152 · 원장 전용 · 배정 학생 0명일 때만)
  $('#btnTeacherDelete').addEventListener('click', function(){ openTeacherDelete(); });
  $('#btnRosterTeacherDelete').addEventListener('click', function(){ openTeacherDelete(); });
  $('#teacherDeleteClose').addEventListener('click', closeTeacherDelete);
  $('#btnTeacherDeleteCancel').addEventListener('click', closeTeacherDelete);
  $('#teacherDeleteModal').addEventListener('click', function(e){ if (e.target === this) closeTeacherDelete(); });
  $('#btnTeacherDeleteOk').addEventListener('click', confirmTeacherDelete);

  // 빈 반 안내의 「명단 관리 열기」
  $('#emptyDay').addEventListener('click', function(e){
    if (e.target.closest('[data-act="openroster"]')) openRoster();
    else if (e.target.closest('[data-act="allslot"]')){ S.slotF = 'all'; renderRows(); }
    else if (e.target.closest('[data-spgo]')) openSpSchedFromInput();   // v110 — ❄️ 특강 일정표 열기 →
  });
  $('#msgEmpty').addEventListener('click', function(e){
    if (e.target.closest('[data-act="openroster"]')) openRoster();
  });

  $('#tabInput').addEventListener('click', function(){ showTab('input'); });
  $('#tabLookup').addEventListener('click', function(){ showTab('lookup'); });
  $('#tabMsg').addEventListener('click', function(){ showTab('msg'); });
  $('#tabExam').addEventListener('click', function(){ showTab('exam'); });
  $('#tabTT').addEventListener('click', function(){ showTab('tt'); });
  if ($('#tabDTT')) $('#tabDTT').addEventListener('click', function(){ showTab('dtt'); });   // v141 — 🗓️ 예비시간표
  if (typeof wireDTT === 'function') wireDTT();   // v141 — 🗓️ 예비시간표 이벤트 배선 (칩 이동·드래그·검색·모달)
  $('#tabTodo').addEventListener('click', function(){ showTab('todo'); });   // v58 — 📝 할일

  /* v58 — 📝 할일 탭 */
  $('#todoF').addEventListener('click', function(e){
    var b = e.target.closest('[data-tf]');
    if (!b) return;
    S.todoF = b.dataset.tf || 'all';
    paintTodoF();
    paintTodoList();
  });
  $('#todoHideDone').addEventListener('change', function(){
    S.todoHideDone = !!this.checked;
    paintTodoList();
  });
  $('#btnTodoClearDone').addEventListener('click', todoClearDone);
  $('#todoScope').addEventListener('click', function(e){
    var b = e.target.closest('[data-scope]');
    if (!b) return;
    TNS = (b.dataset.scope === '공통') ? '공통' : 'me';
    paintTodoScope();
  });
  $('#btnTodoStar').addEventListener('click', function(){ todoStarSet(!TSTAR); });
  $('#btnTodoAdd').addEventListener('click', todoAdd);
  $('#todoTitle').addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); todoAdd(); }
  });
  /* v59 — 📋 목록 | 🗂️ 보드 전환 (기기별로 기억) */
  $('#todoView').addEventListener('click', function(e){
    var b = e.target.closest('[data-tv]');
    if (!b) return;
    todoViewSet(b.dataset.tv);
  });
  /* 목록·보드 두 화면 모두 같은 클릭·메모 처리를 씁니다 */
  ['#todoList', '#todoBoard'].forEach(function(sel){
    var el = $(sel);
    if (!el) return;
    el.addEventListener('click', onTodoClick);
    el.addEventListener('keydown', onTodoMemoKey);
    el.addEventListener('focusout', onTodoMemoBlur);
    el.addEventListener('change', onTodoDueChange);   // v105 — 📅 할일 마감일 수정·지우기
  });
  /* 보드 — 카드를 끌어서 다른 열에 놓기 (PC) */
  var todoBoardEl = $('#todoBoard');
  if (todoBoardEl){
    todoBoardEl.addEventListener('dragstart', onTodoDragStart);
    todoBoardEl.addEventListener('dragend', onTodoDragEnd);
    todoBoardEl.addEventListener('dragover', onTodoDragOver);
    todoBoardEl.addEventListener('dragleave', onTodoDragLeave);
    todoBoardEl.addEventListener('drop', onTodoDrop);
  }
  $('#fnScope').addEventListener('click', function(e){
    var b = e.target.closest('[data-scope]');
    if (!b) return;
    fnSetScope(fnKeyOf(b.dataset.scope));
  });
  $('#btnFnSave').addEventListener('click', fnSave);
  $('#fnText').addEventListener('blur', fnSave);
  $('#fnText').addEventListener('input', function(){
    fnState(fnDirty() ? '수정 중…' : '저장됨', fnDirty() ? '' : 'ok');
  });

  // v52 — 왼쪽 위 로고·제목(.brand)을 눌러도 시간표 탭 (탭 줄까지 가지 않아도 됩니다)
  var brandEl = $('.brand');
  if (brandEl){
    brandEl.addEventListener('click', function(){ showTab('tt'); });
    brandEl.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'){
        e.preventDefault();
        showTab('tt');
      }
    });
  }

  // 🕒 시간표 탭 (v26)
  $('#ttF').addEventListener('click', function(e){
    var b = e.target.closest('[data-ttf]');
    if (!b) return;
    S.ttF = b.dataset.ttf;
    renderTT();
  });
  /* v110 — 🕒 시간표 탭 서브탭(📅 정규 시간표 | ❄️ 특강 일정표) · 특강 일정표 이벤트 */
  $('#ttSub').addEventListener('click', function(e){
    var b = e.target.closest('[data-ttsub]');
    if (!b) return;
    ttSubSet(b.dataset.ttsub);
  });
  $('#spNav').addEventListener('click', function(e){
    if (e.target.closest && e.target.closest('#btnSpStu')){ spStuOpen(); return; }   // v112 — 🗓️ 학생별 날짜 찍기
    if (e.target.closest && e.target.closest('#btnSpOne')){ spOneToggle(); return; } // v151 — ❄️ 1·2월 한눈에 (특강만 · 정현+민지애 통합)
    var b = e.target.closest('[data-spnav]');
    if (!b) return;
    spNavGo(b.dataset.spnav);
  });
  $('#spGrid').addEventListener('click', function(e){ onSpGridClick(e); });
  $('#spGrid').addEventListener('keydown', function(e){
    if (e.key !== 'Enter') return;
    var inp = e.target && e.target.closest ? e.target.closest('.spqin') : null;
    if (!inp) return;
    e.preventDefault();
    spQuickAdd(inp);
  });
  $('#spEmpty').addEventListener('click', function(e){
    if (e.target.closest('[data-act="openroster"]')) openRoster();
  });
  /* v149 — 🌅 미라클모닝 통합 일정표 · 1·2월 한눈에 */
  $('#mmNav').addEventListener('click', function(e){
    if (e.target.closest && e.target.closest('#btnMmOne')){ mmToggleOne(); return; }
    if (e.target.closest && e.target.closest('#btnMmStu')){ mmStuOpen(); return; }   // v151 — 📅 학생별 날짜 찍기 (미라클모닝)
    var b = e.target.closest('[data-mmnav]');
    if (!b) return;
    mmNavGo(b.dataset.mmnav);
  });
  $('#mmGrid').addEventListener('click', function(e){ onMmGridClick(e); });
  $('#mmGrid').addEventListener('keydown', function(e){
    if (e.key !== 'Enter') return;
    var inp = e.target && e.target.closest ? e.target.closest('.mmqin') : null;
    if (!inp) return;
    e.preventDefault();
    mmQuickAdd(inp);
  });
  $('#mmGrid').addEventListener('input', function(e){
    var inp = e.target && e.target.closest ? e.target.closest('.mmqin') : null;
    if (inp) paintMmSug(inp);
  });
  $('#mmGrid').addEventListener('paste', function(e){
    var inp = e.target && e.target.closest ? e.target.closest('.mmqin') : null;
    if (!inp) return;
    var txt = '';
    try { txt = (e.clipboardData && e.clipboardData.getData) ? String(e.clipboardData.getData('text') || '') : ''; } catch (err) { txt = ''; }
    if (!/[\n\r,，、;；\t]/.test(txt)) return;   // 여러 줄·쉼표 붙여넣기만 직접 처리(한 명은 그대로 입력칸)
    e.preventDefault();
    var names = mmParseNames(txt);
    var date = inp.dataset.mmqin;
    inp.value = '';
    if (names.length) mmAdd(date, names);
  });
  // ❄️ 특강 일정표 — 날짜 칸 ＋ 학생 추가 모달
  $('#spAddClose').addEventListener('click', spAddClose);
  $('#spAddCancel').addEventListener('click', spAddClose);
  $('#spAddModal').addEventListener('click', function(e){ if (e.target === this) spAddClose(); });
  $('#spAddText').addEventListener('input', paintSpAddPrev);
  $('#spAddText').addEventListener('keydown', function(e){
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter'){ e.preventDefault(); spAddSave(); }
  });
  $('#spAddMemo').addEventListener('input', paintSpAddPrev);
  $('#spAddQ').addEventListener('input', paintSpAddChips);
  $('#spAddChips').addEventListener('click', function(e){
    var b = e.target.closest('[data-spcand]');
    if (!b) return;
    spAddToggle(b.dataset.spcand);
  });
  $('#spAddKindSeg').addEventListener('click', function(e){
    var b = e.target.closest('[data-spkind]');
    if (!b) return;
    spAddApplyKind(b.dataset.spkind);
  });
  $('#spAddSave').addEventListener('click', spAddSave);
  /* v112 — 🗓️ 학생별 날짜 찍기 모달 (#spStuModal) */
  $('#spStuClose').addEventListener('click', spStuClose);
  $('#spStuCancel').addEventListener('click', spStuClose);
  $('#spStuModal').addEventListener('click', function(e){ if (e.target === this) spStuClose(); });
  $('#spStuSave').addEventListener('click', spStuSave);
  $('#spStuT').addEventListener('change', function(){ spStuSetTeacher(this.value); });
  $('#spStuQ').addEventListener('input', function(){ paintSpStuChips(); });
  $('#spStuQ').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); spStuEnter(); } });
  $('#spStuChips').addEventListener('click', function(e){
    var b = e.target.closest('[data-spcand]');
    if (b) spStuPick(b.dataset.spcand);
  });
  $('#spStuAdd').addEventListener('click', function(){
    var q = $('#spStuQ'); var v = String((q && q.value) || '').trim();
    if (v) spStuPick(v);
  });
  $('#spStuKindSeg').addEventListener('click', function(e){
    var b = e.target.closest('[data-spstukind]');
    if (b) spStuKindSet(b.dataset.spstukind);
  });
  $('#spStuCal').addEventListener('click', function(e){
    var d = e.target.closest('[data-spstud]');
    if (d){ spStuToggle(d.dataset.spstud); return; }
    var nv = e.target.closest('[data-spstunav]');
    if (nv){ spStuNav(nv.dataset.spstunav); return; }
    var jp = e.target.closest('[data-spstujump]');
    if (jp){ spStuJump(jp.dataset.spstujump); return; }
  });
  $('#spStuMemo').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); spStuSave(); } });
  /* v151 — 📅 미라클모닝 학생별 날짜 찍기 모달 (#mmStuModal) */
  $('#mmStuClose').addEventListener('click', mmStuClose);
  $('#mmStuCancel').addEventListener('click', mmStuClose);
  $('#mmStuModal').addEventListener('click', function(e){ if (e.target === this) mmStuClose(); });
  $('#mmStuSave').addEventListener('click', mmStuSave);
  /* v157 — 💬 미라클모닝 학부모 종료 문자 모달 (#mmSmsModal) — 공용 편집칸 클릭·입력 */
  if ($('#mmSmsClose')) $('#mmSmsClose').addEventListener('click', mmSmsClose);
  if ($('#mmSmsModal')){
    $('#mmSmsModal').addEventListener('click', function(e){
      if (e.target === this){ mmSmsClose(); return; }
      mmSmsClick(e);
    });
    $('#mmSmsModal').addEventListener('input', function(e){ mmSmsInput(e); });
  }
  $('#mmStuQ').addEventListener('input', function(){ paintMmStuChips(); });
  $('#mmStuQ').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); mmStuEnter(); } });
  $('#mmStuChips').addEventListener('click', function(e){
    var b = e.target.closest('[data-mmcand]');
    if (b) mmStuPick(b.dataset.mmcand);
  });
  $('#mmStuAdd').addEventListener('click', function(){
    var q = $('#mmStuQ'); var v = String((q && q.value) || '').trim();
    if (v) mmStuPick(v);
  });
  $('#mmStuCal').addEventListener('click', function(e){
    var d = e.target.closest('[data-mmstud]');
    if (d){ mmStuToggle(d.dataset.mmstud); return; }
    var nv = e.target.closest('[data-mmstunav]');
    if (nv){ mmStuNav(nv.dataset.mmstunav); return; }
    var jp = e.target.closest('[data-mmstujump]');
    if (jp){ mmStuJump(jp.dataset.mmstujump); return; }
  });
  // 특강일정 학생 칩 1탭 팝오버
  $('#spPopClose').addEventListener('click', spPopClose);
  $('#spPopStat').addEventListener('click', spPopToggleStat);
  $('#spPopKind').addEventListener('click', spPopToggleKind);
  $('#spPopSave').addEventListener('click', spPopSaveMemo);
  $('#spPopDel').addEventListener('click', spPopDelete);
  $('#spPopMemo').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); spPopSaveMemo(); } });
  function ttClick(e){ onTTClick(e); }
  function ttKey(e){
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest && e.target.closest('[data-ttrm]')) return;
    var st = e.target.closest ? e.target.closest('.ttstu') : null;
    if (!st) return;
    e.preventDefault();
    ttGoStudent(st.dataset.name, st.dataset.teacher);
  }
  ['#ttGrid', '#ttCards'].forEach(function(sel){
    var el = $(sel);
    if (!el) return;
    el.addEventListener('click', ttClick);
    el.addEventListener('keydown', ttKey);
  });
  $('#ttEmpty').addEventListener('click', function(e){
    if (e.target.closest('[data-act="openroster"]')) openRoster();
  });
  // 👥 v66 — 시간표 옆 「학원생 전체 목록」 검색·정렬·휴원 토글·이동
  $('#ttAllSearch').addEventListener('input', function(){
    S.ttAllQ = this.value || '';
    paintTTAllList();
  });
  $('#ttAllSort').addEventListener('click', function(e){
    var b = e.target.closest('[data-ttsort]');
    if (!b) return;
    var want = b.dataset.ttsort || 'name';
    // v68 — 정렬 칩은 S.ttAllByTeacher 를 건드리지 않습니다(묶음 상태 유지).
    // 다른 칩은 그 정렬 + 오름차순, 지금 칩을 한 번 더 누르면 ↑ ↔ ↓ 전환
    if (want === (S.ttAllSort || 'name')) S.ttAllDir = (S.ttAllDir === 'desc') ? 'asc' : 'desc';
    else { S.ttAllSort = want; S.ttAllDir = 'asc'; }
    ttAllPrefsSave();   // v71 — 새로고침·탭 이동 뒤에도 유지
    paintTTAllChips();
    paintTTAllList();
  });
  $('#ttAllByTeacher').addEventListener('click', function(){
    // v68 — 선생님별 묶기 ON/OFF 토글. 켜져 있으면 각 선생님 안에서 현재 정렬·방향을 적용합니다.
    S.ttAllByTeacher = !S.ttAllByTeacher;
    ttAllPrefsSave();   // v71
    paintTTAllChips();
    paintTTAllList();
  });
  $('#ttAllWon').addEventListener('change', function(){
    S.ttAllWon = !!this.checked;
    ttAllPrefsSave();   // v71
    paintTTAllChips();
    paintTTAllList();
  });
  $('#ttAllList').addEventListener('click', function(e){
    var tq = e.target.closest('[data-ttq]');      // v88 — 🔍 진도 조회 · 📁 자료함
    if (tq){
      if (e.stopPropagation) e.stopPropagation();
      var qr = tq.closest('.ttallrow');
      if (qr) stuQuickAct(tq.dataset.ttq, qr.dataset.name, qr.dataset.teacher);
      return;
    }
    var cp = e.target.closest('[data-ttcopy]');   // v71 — 🔗 학부모 진도표 링크 복사
    if (cp){ if (e.stopPropagation) e.stopPropagation(); ttAllCopyLink(cp); return; }
    var r = e.target.closest('.ttallrow');
    if (!r) return;
    ttGoStudent(r.dataset.name, r.dataset.teacher);
  });
  $('#ttAllList').addEventListener('keydown', function(e){
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.target.closest && (e.target.closest('[data-ttcopy]') || e.target.closest('[data-ttq]'))) return;
    var r = e.target.closest('.ttallrow');
    if (!r) return;
    e.preventDefault();
    ttGoStudent(r.dataset.name, r.dataset.teacher);
  });
  $('#btnTTExtra').addEventListener('click', function(){
    openMobPick('tt');      // v40 — PC·모바일 모두 보강 학생 선택 팝업 (선생님·날짜·시간대도 팝업에서)
  });
  $('#ttClose').addEventListener('click', closeTTModal);
  $('#ttCancel').addEventListener('click', closeTTModal);
  $('#ttModal').addEventListener('click', function(e){ if (e.target === this) closeTTModal(); });
  $('#ttDate').addEventListener('change', function(){ buildTTSlotChips(); });
  $('#ttName').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); addExtraFromModal(); } });
  $('#ttSlotChips').addEventListener('click', function(e){
    var b = e.target.closest('[data-slot]');
    if (!b) return;
    ttSlotSel = b.dataset.slot || '';
    paintTTSlotChips();
  });
  $('#ttAdd').addEventListener('click', addExtraFromModal);

  // 📅 학사일정 탭 (v24)
  $('#examF').addEventListener('click', function(e){
    var b = e.target.closest('[data-ef]');
    if (!b) return;
    S.examF = b.dataset.ef;
    renderExams();
  });
  $('#examLv').addEventListener('click', function(e){
    var b = e.target.closest('[data-lv]');
    if (!b) return;
    S.examLv = b.dataset.lv;
    renderExams();
  });
  $('#examDate').addEventListener('change', function(){
    if (!this.value) return;
    S.examDate = this.value;
    renderExams();
  });
  $('#btnExamAdd').addEventListener('click', function(){ openExamModal(null); });
  $('#examClose').addEventListener('click', closeExamModal);
  $('#exCancel').addEventListener('click', closeExamModal);
  $('#exSave').addEventListener('click', saveExam);
  $('#examModal').addEventListener('click', function(e){ if (e.target === this) closeExamModal(); });
  $('#examList').addEventListener('click', function(e){
    var b = e.target.closest('[data-eact]');
    if (b && b.dataset.eact === 'book'){       // v29 — 교과서·부교재 칸을 클릭하면 그 자리에서 수정
      e.preventDefault();
      startBookEdit(b);
      return;
    }
    if (b && b.dataset.eact === 'gostu'){
      var nm = b.dataset.name, tt = b.dataset.teacher || S.t;
      if (tt !== S.t && S.teachers.indexOf(tt) >= 0) setTeacher(tt);
      showTab('lookup');
      selectStudent(nm);
      return;
    }
    if (b && (b.dataset.eact === 'edit' || b.dataset.eact === 'del')){
      var dr = b.closest('[data-row]');
      var row = dr ? examRowByNum(+dr.dataset.row) : null;
      if (!row) return;
      if (b.dataset.eact === 'edit'){ openExamModal(row); return; }
      if (!b.classList.contains('confirm')){
        b.classList.add('confirm');
        b.textContent = '정말 삭제';
        b._t = setTimeout(function(){
          if (b.isConnected){ b.classList.remove('confirm'); b.textContent = '🗑'; }
        }, 8000);
        return;
      }
      clearTimeout(b._t);
      deleteExam(row, b);
      return;
    }
    // v25 — 학교 줄을 누르면 그 아래로 재원생·수정/삭제가 펼쳐집니다
    var sum = e.target.closest('.exSum');
    if (!sum) return;
    toggleExamRow(sum);
  });
  $('#examList').addEventListener('keydown', function(e){
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;  // v29 — 교과서 칸 입력 중에는 띄어쓰기·Enter를 그대로
    if (e.target.closest && e.target.closest('.cell.cBook') && (e.key === 'Enter' || e.key === ' ')){
      e.preventDefault(); startBookEdit(e.target.closest('.cell.cBook')); return;
    }
    var sum = e.target.closest ? e.target.closest('.exSum') : null;
    if (!sum || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    toggleExamRow(sum);
  });

  // 🕒 보강 바로가기 칩 — 누르면 그 날짜 입력/문자 화면으로 (v28)
  ['#exJump', '#msgExJump'].forEach(function(sel){
    var el = $(sel);
    if (!el) return;
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-exjump]');
      if (b) jumpToDate(b.dataset.exjump);
    });
  });

  // v51 — 「이번 달 결석(보강 미정)」 이름을 누르면 그 학생 진도 조회로
  // v53 — 머리 칩을 누르면 명단이 펼쳐지고/접힙니다 (이름 클릭과 구분)
  if ($('#gbMiss')) $('#gbMiss').addEventListener('click', function(e){
    if (e.target.closest('[data-gbtoggle]')){ toggleGbMiss(); return; }
    if (e.target.closest('[data-gbopen]')){ openGbModal(); return; }   // v71
    var b = e.target.closest('[data-gbname]');
    if (!b) return;
    selectStudent(b.dataset.gbname);
    showTab('lookup');
  });

  // v89g — 1안 · 상단 3줄 띠 한 줄 요약 바: 펼치기/접기 · 칩을 누르면 그 띠의 상세까지 열기 · 📋 보강 관리
  if ($('#topSum')) $('#topSum').addEventListener('click', function(e){
    if (e.target.closest('[data-gbopen]')){ openGbModal(); return; }
    var ch = e.target.closest('[data-tstop]');
    if (e.target.closest('#tsTog')){ toggleTopStrips(); return; }
    if (!ch) return;
    var which = ch.dataset.tstop;
    if (which === 'ex'){ toggleTopStrips(); return; }
    var wasOpen = TOPOPEN;
    if (!wasOpen) toggleTopStrips(true);          // 접혀 있으면 먼저 펼치고, 그 칩의 상세도 열어 줍니다
    if (which === 'gb' && !$('#gbMiss').classList.contains('hidden') && (wasOpen || !GBOPEN)) toggleGbMiss();
    if (which === 'dd' && !$('#ddayBar').classList.contains('hidden') && (wasOpen || !S.ddOpen)){
      S.ddOpen = !S.ddOpen;
      try { localStorage.setItem(DDKEY, S.ddOpen ? '1' : '0'); } catch(e2){}
      renderDday();
    }
  });

  // v99 — ⌨ 단축키 안내 칩: 누르면 다크 말풍선 고정(다시 누르면 닫힘) · 바깥을 누르거나 Esc 면 닫힘
  if ($('#kbdChip')) $('#kbdChip').addEventListener('click', function(e){
    if (e && e.stopPropagation) e.stopPropagation();
    kbdTipToggle();
  });
  document.addEventListener('click', function(e){
    var kc = $('#kbdChip');
    if (!kc || !kc.classList || !kc.classList.contains('open')) return;
    var tg = e && e.target;
    if (!(tg && tg.closest && tg.closest('#kbdChip'))) kbdTipClose();
  });
  document.addEventListener('keydown', function(e){
    if (e && e.key === 'Escape'){
      var kc2 = $('#kbdChip');
      if (kc2 && kc2.classList && kc2.classList.contains('open')) kbdTipClose();
    }
  });

  // v71 — 📋 보강 관리 모달 (보강 미정 | 잡혀 있는 보강 · 예약 · 취소)
  if ($('#btnGbManage')) $('#btnGbManage').addEventListener('click', openGbModal);
  if ($('#gbClose')) $('#gbClose').addEventListener('click', closeGbModal);
  if ($('#gbModal')) $('#gbModal').addEventListener('click', function(e){ if (e.target === this) closeGbModal(); });
  if ($('#gbBody')) $('#gbBody').addEventListener('click', function(e){
    var g = e.target.closest('[data-gs]');
    if (g){ gsCycle('gb'); renderGbModal(); return; }
    var bk = e.target.closest('[data-gbbook]');
    if (bk){ gbBookRow(bk); return; }
    var cn = e.target.closest('[data-gbcancel]');
    if (cn){ gbCancelRow(cn); return; }
  });
  if ($('#gbBody')) $('#gbBody').addEventListener('change', function(e){
    if (e.target && e.target.classList && e.target.classList.contains('gbdate')) gbFillSlot(e.target.closest('.gbrow'));
  });

  // 📝 입력 화면 D-day 바 접기/펼치기 · 칩을 누르면 학사일정 탭으로
  $('#ddHead').addEventListener('click', function(){
    S.ddOpen = !S.ddOpen;
    try { localStorage.setItem(DDKEY, S.ddOpen ? '1' : '0'); } catch(e){}
    renderDday();
  });
  $('#ddBody').addEventListener('click', function(e){
    if (!e.target.closest('[data-act="ddopen"]')) return;
    if ($('#examDate')) S.examDate = S.date;
    showTab('exam');
  });

  // 🏫 명단 관리 — 새 학생 추가 줄의 학교 '✏️ 직접 입력...' (v40)
  if ($('#newSch')) $('#newSch').addEventListener('change', onNewSchChange);

  // 🏫 명단 관리 — 학교·학년 셀렉트 (v24)
  $('#rosterList').addEventListener('change', function(e){
    var sel = e.target.closest('select[data-act]');
    if (!sel) return;
    var row = sel.closest('.rrow');
    if (!row) return;
    var name = row.dataset.name;
    if (sel.dataset.act === 'sch'){
      if (sel.value === '__new'){ startSchoolInput(row, name, sel); return; }
      setSchoolLocal(name, sel.value, null);
      queueSchool(name, sel.value, null);
      paintSchoolTags(row, name);
      toast(name + (sel.value ? ' 학교를 ' + sel.value + '(으)로 정했습니다.' : ' 학교를 비웠습니다.'));
      return;
    }
    if (sel.dataset.act === 'gr'){
      setSchoolLocal(name, null, sel.value);
      queueSchool(name, null, sel.value);
      paintSchoolTags(row, name);
      toast(name + (sel.value ? ' 학년을 ' + sel.value + '(으)로 정했습니다.' : ' 학년을 비웠습니다.'));
    }
  });

  // 학부모 문자 탭 — 날짜/요일·필터·복사 (서버 호출 없음)
  $('#msgDate').addEventListener('change', function(){
    if (!this.value) return;
    M.date = this.value;
    M.day = dayOfDate(M.date);
    renderMsg();
    ensureDay(M.date);       // v32 — 그 날짜 기록이 아직 없으면 한 번 받아 옵니다
  });
  $('#msgOnlyFilled').addEventListener('change', function(){
    M.onlyFilled = !!this.checked;
    renderMsg();
  });
  $('#msgToneBar').addEventListener('click', function(e){
    var b = e.target.closest('[data-tone]');
    if (b) setMsgTone(b.dataset.tone);
  });
  $('#msgList').addEventListener('input', function(e){
    if (typeof mmSmsInput === 'function' && mmSmsInput(e)) return;   // v157 — 🌅 미라클모닝 문자 편집칸
    var ta = e.target;
    // v39 — 「전달 한 줄」을 적는 대로 본문의 「• 안내 : …」 줄이 바로 바뀝니다 (복사에도 그대로)
    if (ta.classList && ta.classList.contains('msgnote')){
      var nc = ta.closest('.mcard');
      if (!nc) return;
      MSGK = nc.dataset.kind === '특강' ? '특강' : '';
      var nn = nc.dataset.name, nk = msgKeyOf(M.date, nn);
      S.msgNote = S.msgNote || {};
      if (String(ta.value || '').trim()) S.msgNote[nk] = ta.value; else delete S.msgNote[nk];
      delete S.msgs[nk];                 // 직접 고친 문구가 있어도 적은 안내 줄이 들어가도록 새로 만듭니다
      var box = nc.querySelector('textarea.msgtext');
      if (box){ box.value = buildMsg(nn, M.date); sizeMsgText(box); }
      var etag = nc.querySelector('.medited');
      if (etag) etag.classList.add('hidden');
      return;
    }
    if (!ta.classList || !ta.classList.contains('msgtext')) return;
    var card = ta.closest('.mcard');
    if (!card) return;
    MSGK = card.dataset.kind === '특강' ? '특강' : '';
    var name = card.dataset.name;
    S.msgs[msgKeyOf(M.date, name)] = { t: ta.value, s: msgSrcOf(name, M.date) };
    var tag = card.querySelector('.medited');
    if (tag) tag.classList.toggle('hidden', ta.value === buildMsg(name, M.date));
  });
  $('#msgList').addEventListener('click', function(e){
    if (typeof mmSmsClick === 'function' && mmSmsClick(e)) return;   // v157 — 🌅 미라클모닝 문자 카드(양식·플래너·기본값·복사)
    var card = e.target.closest('.mcard');
    if (!card) return;
    MSGK = card.dataset.kind === '특강' ? '특강' : '';   // v55 — 특강 카드는 키가 따로
    var name = card.dataset.name;
    // v39 — 「일정 포함」 칩: 이 학생 문자에서 학교 일정 줄만 뺐다가 다시 넣습니다
    if (e.target.closest('[data-msch]')){
      var skey = msgKeyOf(M.date, name);
      S.msgSch = S.msgSch || {};
      if (msgSchOn(name, M.date)) S.msgSch[skey] = 0; else delete S.msgSch[skey];
      delete S.msgs[skey];
      unsent(skey);
      repaintMsgCard(name);
      toast(msgSchOn(name, M.date)
        ? name + ' 문자에 학교 일정 줄을 넣었습니다.'
        : name + ' 문자에서 학교 일정 줄을 뺐습니다.');
      return;
    }
    // v43 — 「📊 진도율 포함」 칩: 이 학생 문자에서 개념노트 진도율 줄만 뺐다가 다시 넣습니다
    if (e.target.closest('[data-mrate]')){
      var rmk = msgKeyOf(M.date, name);
      S.msgRate = S.msgRate || {};
      if (msgRateOn(name, M.date)) S.msgRate[rmk] = 0; else delete S.msgRate[rmk];
      delete S.msgs[rmk];
      unsent(rmk);
      repaintMsgCard(name);
      toast(msgRateOn(name, M.date)
        ? name + ' 문자에 개념노트 진도율 줄을 넣었습니다.'
        : name + ' 문자에서 개념노트 진도율 줄을 뺐습니다.');
      return;
    }
    // v45 · v122 — 「🔗 진도표 링크」 칩: 켜면 그 학생·기간의 만료 시각 포함 토큰을 서버에서 받아 링크 줄을 넣고,
    //   기간 칩(3일·7일·30일·상시)을 보여 줍니다 (기본 OFF)
    if (e.target.closest('[data-mlink]')){
      var lnk = msgKeyOf(M.date, name);
      if (msgLinkOn(name, M.date)){                      // 끄기
        delete S.msgLink[lnk];
        if (S.msgLinkDays) delete S.msgLinkDays[lnk];     // 다음에 다시 켜면 기본 7일로
        delete S.msgs[lnk];
        unsent(lnk);
        repaintMsgCard(name);
        toast(name + ' 문자에서 상세 진도표 링크를 뺐습니다.');
        return;
      }
      if (!noteTokenOf(name) || !noteRateOf(name)){
        toast(name + ' 학생의 진도표 주소를 아직 만들지 못했습니다. 진도를 한 번 저장한 뒤 다시 시도해 주세요.', true);
        return;
      }
      var dl = msgLinkDaysOf(name, M.date);
      var onOk = function(){
        S.msgLink = S.msgLink || {};
        S.msgLink[lnk] = 1;
        delete S.msgs[lnk];
        unsent(lnk);
        repaintMsgCard(name);
        toast(name + ' 문자에 상세 진도표 링크를 넣었습니다. (열람 기간 ' + PV_DAYS_LBL[String(dl)] + ')');
      };
      if (pvLinkTok(name, dl)){ onOk(); return; }        // 이미 받아 둔 토?이 있으면 바로
      if (PVBUSY[lnk]) return;
      PVBUSY[lnk] = 1;
      toast(name + ' 진도표 링크를 만드는 중입니다…');
      pvEnsureLinks(name, M.date, function(ok){
        delete PVBUSY[lnk];
        if (ok) onOk();
      });
      return;
    }
    // v122 — 기간 칩(3일 / 7일 / 30일 / 상시): 그 학생 문자 속 진도표 링크를 고른 기간 토큰으로 바꿉니다
    if (e.target.closest('[data-mldays]')){
      var db = e.target.closest('[data-mldays]');
      if (!msgLinkOn(name, M.date)) return;
      var nd = Number(db.dataset.mldays);
      if (PV_DAYS.indexOf(nd) < 0) return;
      var dk = msgKeyOf(M.date, name);
      S.msgLinkDays = S.msgLinkDays || {};
      S.msgLinkDays[dk] = nd;
      delete S.msgs[dk];
      unsent(dk);
      if (pvLinkTok(name, nd)){
        repaintMsgCard(name);
        toast(name + ' 진도표 링크 열람 기간을 ' + PV_DAYS_LBL[String(nd)] + '로 바꿨습니다.');
        return;
      }
      if (PVBUSY[dk]) return;
      PVBUSY[dk] = 1;
      pvEnsureLinks(name, M.date, function(ok){
        delete PVBUSY[dk];
        if (!ok) return;
        repaintMsgCard(name);
        toast(name + ' 진도표 링크 열람 기간을 ' + PV_DAYS_LBL[String(nd)] + '로 바꿨습니다.');
      });
      return;
    }
      var pill = e.target.closest('[data-mcat]');
      if (pill){
      var key0 = msgKeyOf(M.date, name);
      var rec0 = recOn(name, M.date, MSGK);
      var catId = pill.dataset.mcat;
      if (msgCatPool(msgStateOf(rec0)).indexOf(catId) < 0) return;
      S.msgCat[key0] = catId;
      delete S.msgV[key0];
      delete S.msgs[key0];
      unsent(key0);
      repaintMsgCard(name);
      toast(name + ' 문구를 「' + MSG_CATS[catId].emoji + ' ' + MSG_CATS[catId].label + '」로 바꿨습니다.');
      return;
    }
    var btn = e.target.closest('[data-mact]');
    if (!btn) return;
    if (btn.dataset.mact === 'copy'){ copyMsg(name, card, btn); return; }
    if (btn.dataset.mact === 'unsent'){          // v51 — 실수로 눌렀을 때 해제
      sentSet(M.date, name, false);
      repaintMsgCard(name);
      toast(name + ' 「발송 완료」 표시를 지웠습니다.');
      return;
    }
    if (btn.dataset.mact === 'note'){ noteOpen(name); return; }   // v41 — 📊 개념노트 진도표
    if (btn.dataset.mact === 'reset'){
      // 같은 분위기·칩 안에서 지금 보이는 문구와 다른 문구가 나올 때까지 한 칸씩 넘깁니다.
      var rkey = msgKeyOf(M.date, name);
      var curText = msgTextOf(name, M.date);
      var nv = msgShift(rkey), nextText = curText, tries = 0;
      do {
        nv = (nv + 1) % 24;
        nextText = buildMsgAt(name, M.date, nv);
        tries++;
      } while (nextText === curText && tries < 24);
      S.msgV[rkey] = nv;
      delete S.msgs[rkey];
      unsent(rkey);
      repaintMsgCard(name);
      toast(name + ' 멘트를 다른 문구로 바꿨습니다. (다시 누르면 또 바뀝니다)');
    }
  });

  // v51 — 요약 줄 「↺ 초기화」: 이 날짜의 「발송 완료」 표시를 모두 지웁니다
  if ($('#msgSum')) $('#msgSum').addEventListener('click', function(e){
    if (!e.target.closest('[data-msentclear]')) return;
    MSGK = (M.slotF === '특강') ? '특강' : '';
    var n = sentClearDate(M.date);
    renderMsg();
    toast(n ? '이 날짜의 「발송 완료」 표시 ' + n + '건을 지웠습니다.' : '지울 표시가 없습니다.');
  });

  // 날짜 → 요일 자동 (서버 호출 없이 즉시)
  $('#dateInput').addEventListener('change', function(){
    var v = this.value;
    if (!v) return;
    S.date = v;
    S.day = dayOfDate(v);
    paintDaySeg();
    if (!$('#extraBar').classList.contains('hidden')){ extraSlotSel = ''; buildExtraSlotChips(); }
    renderRows();
    ensureDay(S.date);       // v32 — 그 날짜 기록이 아직 없으면 한 번 받아 옵니다
  });

  // v35 — 날짜 칸 옆 「오늘」 버튼 (입력·학부모 문자·학사일정)
  $('#btnTodayInput').addEventListener('click', function(){ goToday('input'); });
  $('#btnTodayMsg').addEventListener('click', function(){ goToday('msg'); });
  $('#btnTodayExam').addEventListener('click', function(){ goToday('exam'); });

  $('#q').addEventListener('input', applySearch);

  // v103 — 📱 모바일 상단 2줄: 🔍(패널 열기 + 검색 포커스) · 필터 ▾(필터·도구 패널 접기/펼치기)
  if ($('#mobFilterBtn')) $('#mobFilterBtn').addEventListener('click', function(){ mobFilterToggle(); });
  if ($('#mobSearchBtn')) $('#mobSearchBtn').addEventListener('click', function(){ mobSearchOpen(); });
  if ($('#view-input')) $('#view-input').classList.toggle('mob-open', !!MOBOPEN);

  // 🕔 시간대 필터 (입력 탭·문자 탭) — 서버 호출 없이 바로 거릅니다
  $('#slotF').addEventListener('click', function(e){
    var go = e.target.closest('[data-spgo]');   // v110 — ❄️ 특강 필터의 「특강 일정표 열기 →」
    if (go){ openSpSchedFromInput(); return; }
    var mt = e.target.closest('[data-memotog]');   // v98 — 🔒 교사 메모 열 펼치기/접기 토글 칩
    if (mt){ memoToggle(); return; }
    var hwl = e.target.closest('[data-hwlist]');   // v123 — 📋 과제 미완료 N 칩 → #hwModal
    if (hwl){ hwOpenModal(); return; }
    var g = e.target.closest('[data-gs]');   // v71 — 학년순 칩
    if (g){ gsCycle('input'); paintSlotF(); renderRows(); return; }
    var b = e.target.closest('[data-filter]');
    if (!b) return;
    /* v91 · 1안 — 🖨️ 미출력 칩은 누를 때마다 토글(다시 누르거나 전체를 누르면 복귀) */
    if (b.dataset.filter === '미출력' && S.slotF === '미출력') S.slotF = 'all';
    else S.slotF = b.dataset.filter;
    renderRows();
  });
  $('#msgSlotF').addEventListener('click', function(e){
    var g = e.target.closest('[data-gs]');   // v71 — 학년순 칩
    if (g){ gsCycle('msg'); paintMsgSlotF(); renderMsg(); return; }
    var b = e.target.closest('[data-filter]');
    if (!b) return;
    M.slotF = b.dataset.filter;
    renderMsg();
  });
  // 보강 추가 줄의 시간 선택
  $('#extraSlot').addEventListener('click', function(e){
    var b = e.target.closest('[data-slot]');
    if (!b) return;
    extraSlotSel = b.dataset.slot || '';
    paintExtraSlot();
  });

  // ⋮⋮ 드래그로 순서 바꾸기 (마우스·터치 공통)
  $('#tbody').addEventListener('pointerdown', onDragDown);
  document.addEventListener('pointermove', onDragMove, {passive: false});
  document.addEventListener('pointerup', onDragUp);
  document.addEventListener('pointercancel', onDragUp);

  $('#chkAll').addEventListener('change', function(){
    var on = this.checked;
    $$('#tbody tr').forEach(function(tr){
      if (tr.classList.contains('hidden')) return;
      var c = tr.querySelector('.rowchk');
      c.checked = on;
      S.sel[k2(S.date, tr.dataset.name)] = on;
    });
    updateSelCount();
  });

  $('#tbody').addEventListener('change', function(e){
    if (e.target.classList.contains('rowchk')){
      var tr = e.target.closest('tr');
      S.sel[k2(S.date, tr.dataset.name)] = e.target.checked;
      updateSelCount();
    }
  });

  // 입력 즉시 초안 보관 → 요일/날짜를 바꿔도 쓴 내용이 사라지지 않습니다.
  $('#tbody').addEventListener('input', function(e){
    var tr = e.target.closest('tr');
    if (!tr) return;
    if (e.target.tagName === 'TEXTAREA') autoSizeTa(e.target);
    var ta = tr.querySelector('td.today textarea');
    var ni = tr.querySelector('td.note textarea');
    var memoEl = tr.querySelector('td.memo textarea');
    tr.classList.toggle('has-memo', !!(memoEl && memoHasUserText(memoEl.value)));   // v98 · v134 — 직접 쓴 메모(순수 메모)가 있을 때만
    S.drafts[k2(S.date, tr.dataset.name)] = { content: ta.value, note: ni.value,
      test: testOf(tr), memo: rowMemoFull(tr) };   // v134 — 초안에는 시스템 태그까지 합친 전체 메모를 보관(무손실)
    /* v123 — 빠른 점수 입력 ↔ 점수 칸 동기화 · 과제 3칩은 교사 메모 태그에 맞춤 */
    try {
      if (e.target.classList && e.target.classList.contains('tp-s') && typeof tsqSyncFromScore === 'function') tsqSyncFromScore(tr);
      else if (e.target.classList && (e.target.classList.contains('tsq-hit') || e.target.classList.contains('tsq-tot')) && typeof tsqQuickInput === 'function') tsqQuickInput(tr, e.target.classList.contains('tsq-hit') ? 'hit' : 'tot');
    } catch(eTS) {}
    try { if (e.target === memoEl && typeof hwPaintRow === 'function') hwPaintRow(tr); } catch(eHW) {}
    /* v135 — 줄 버전 올림(늦게 온 옛 응답이 새 입력을 덮지 않게) · 임시 큐가 있는 줄이면 화면의 최신 값으로 함께 갱신 */
    try {
      var vr = rowVerBump(S.t, S.date, tr.dataset.name, tr.dataset.kind);
      if (!S.tx[k3(S.t, S.date, tr.dataset.name)]){
        var qit = saveqFind(S.t, S.date, tr.dataset.name, tr.dataset.kind);
        if (qit){
          var qv = rowValues(tr);
          qit.content = qv.content.trim(); qit.note = qv.note.trim(); qit.memo = qv.memo.trim(); qit.test = qv.test.trim();
          qit.ver = vr; qit.ts = Date.now();
          saveqPersist();
        }
      }
    } catch(eVR) {}
    try { patchRow(tr); } catch(ePR5) {}          // v135 — 입력하는 순간 「저장됨」 배지 숨김(아직 저장 전)
    try { paintSaveGuard(); } catch(eSG5) {}      // v135 — ⚠️ 미저장 N명 · 지금 저장
  });

  $('#tbody').addEventListener('click', onRowAction);

  $('#btnSel').addEventListener('click', function(){
    var rows = visibleRows().filter(function(tr){ return tr.querySelector('.rowchk').checked; });
    if (!rows.length){ toast('먼저 저장할 학생을 체크해 주세요.'); return; }
    saveRows(rows, '선택한');
  });

  $('#btnAll').addEventListener('click', function(){
    saveRows(visibleRows(), '전체');
  });

  // 보강
  $('#btnExtra').addEventListener('click', function(){
    openMobPick('input');   // v40 — PC·모바일 모두 보강 학생 선택 팝업
  });
  $('#btnExtraCancel').addEventListener('click', function(){ showExtraBar(false); });
  $('#btnExtraAdd').addEventListener('click', addExtra);
  $('#extraName').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); addExtra(); } });

  // 📱 v36 모바일 보강 학생 선택 팝업
  $('#mpClose').addEventListener('click', closeMobPick);
  $('#mobPick').addEventListener('click', function(e){ if (e.target === this) closeMobPick(); });
  $('#mpSlots').addEventListener('click', function(e){
    var g = e.target.closest('[data-gs]');   // v71 — 보강 학생 목록 학년순 칩
    if (g){ gsCycle('mp'); renderMobPick(); return; }
    var b = e.target.closest('[data-mpslot]');
    if (!b) return;
    MP.slot = b.dataset.mpslot || '';
    mpPaintSlots();
    renderMobPick();
  });
  $('#mpQ').addEventListener('input', function(){
    MP.q = this.value || '';
    if ($('#mpQClear')) $('#mpQClear').classList.toggle('hidden', !MP.q);
    renderMobPick();
  });
  $('#mpQClear').addEventListener('click', function(){
    MP.q = '';
    if ($('#mpQ')){ $('#mpQ').value = ''; $('#mpQ').focus(); }
    $('#mpQClear').classList.add('hidden');
    renderMobPick();
  });
  $('#mpBody').addEventListener('click', function(e){
    var more = e.target.closest('#mpMore');
    if (more){ MP.more = !MP.more; renderMobPick(); return; }
    var b = e.target.closest('[data-mpname]');
    if (!b || b.disabled) return;
    mpAdd(b.dataset.mpname);
  });
  $('#mpDate').addEventListener('change', function(){
    var v = this.value || '';
    if (!v) return;
    MP.date = v;
    MP.slot = slotForDay(MP.slot, dayOfDate(v) || MP.slot);   // 요일이 바뀌면 10시·12시 이름표로
    mpBuildSlots();
    renderMobPick();
  });
  $('#mpTeacher').addEventListener('change', function(){
    MP.teacher = this.value || S.t || '';
    renderMobPick();
  });

  // 📊 개념노트 진도표 (v41)
  if ($('#noteClose')) $('#noteClose').addEventListener('click', noteClose);
  if ($('#noteModal')) $('#noteModal').addEventListener('click', function(e){ if (e.target === this) noteClose(); });
  if ($('#noteSubj')) $('#noteSubj').addEventListener('click', function(e){
    var b = e.target.closest('[data-nsub]');
    if (!b) return;
    NOTE.subject = b.dataset.nsub || '';
    NOTE.touched = true;
    notePrepReset();   // v82 — 과목을 바꾸면 이전 과목의 수업준비 결과 바를 지웁니다
    noteRender();
  });
  if ($('#noteBody')) $('#noteBody').addEventListener('click', noteBodyClick);   // v82 — 🖨️ 세트 버튼은 완료 토글과 분리
  if ($('#notePrepPrint')) $('#notePrepPrint').addEventListener('click', notePrepPrint);   // v82
  if ($('#notePrepSave')) $('#notePrepSave').addEventListener('click', notePrepSave);
  if ($('#notePrepOpen')) $('#notePrepOpen').addEventListener('click', notePrepOpen);
  if ($('#noteTodayTog')) $('#noteTodayTog').addEventListener('click', noteTodayToggle);   // v46
  if ($('#noteBulkTog')) $('#noteBulkTog').addEventListener('click', noteBulkToggle);     // v46
  if ($('#noteTextBtn')) $('#noteTextBtn').addEventListener('click', noteCopyText);
  if ($('#noteImgBtn')) $('#noteImgBtn').addEventListener('click', noteDownload);
  if ($('#noteImgCopy')) $('#noteImgCopy').addEventListener('click', noteCopyImage);
  if ($('#noteAuto')) $('#noteAuto').addEventListener('click', noteAutoFill);
  if ($('#detail')) $('#detail').addEventListener('click', function(e){
    var sq = e.target.closest('[data-sq]');   // v88 — 🔍 진도 조회 · 📁 자료함 · 🔗 학부모 링크 복사
    if (sq){
      var sqn = sq.dataset.name || S.current;
      if (sqn) stuQuickAct(sq.dataset.sq, sqn, S.t);
      return;
    }
    /* v132 — 📈 일일테스트 추이 그래프 1안: 과목 필터 칩 · 점/기록 줄 클릭 → 상세 줄(날짜 · 과목 색점 · 시험지명 · 점수) */
    var sc = e.target.closest ? e.target.closest('[data-sctsubj]') : null;
    if (sc){ sctSubjPick(S.current, sc.getAttribute('data-sctsubj')); return; }
    var sd = e.target.closest ? e.target.closest('[data-sctdot]') : null;
    if (sd){ sctPointPick(S.current, sd.getAttribute('data-sctdot')); return; }
    var b = e.target.closest('[data-noteopen]');
    if (b) noteOpen(b.dataset.noteopen);
  });
  /* v132 — 추이 그래프 점에 PC 마우스 올리면(hover) 상세 줄이 그 점으로 바뀝니다 */
  if ($('#detail')) $('#detail').addEventListener('mouseover', function(e){
    var sd = e.target && e.target.closest ? e.target.closest('[data-sctdot]') : null;
    if (sd && S.current) sctPointPick(S.current, sd.getAttribute('data-sctdot'));
  });
  /* v88 — 🎯 오늘 상담 배지 → 🎯 예비생·상담 탭 · 개념노트 위 빠른 선택 칩(최근 뽑은 단원 · 다음 단원) */
  if ($('#todayConsultBar')) $('#todayConsultBar').addEventListener('click', function(e){
    var tc = e.target.closest('[data-tcopen]');
    if (tc) openProspectTab();
  });
  if ($('#noteQuick')) $('#noteQuick').addEventListener('click', noteQuickClick);

  /* v119 — 📝 일일테스트 독립 선택 칸 모달 (#dailyModal) — 과목 · 단원 · 회차 · 시험명 넣기 · 출력 체크 */
  if ($('#dailyClose')) $('#dailyClose').addEventListener('click', dailyClose);
  if ($('#dailyModal')) $('#dailyModal').addEventListener('click', function(e){ if (e.target === this) dailyClose(); });
  if ($('#dailySubj')) $('#dailySubj').addEventListener('click', function(e){
    var b = e.target.closest('[data-dsubj]');
    if (b) dailyPick('subj', b.dataset.dsubj);
  });
  if ($('#dailyUnits')) $('#dailyUnits').addEventListener('click', function(e){
    var b = e.target.closest('[data-dcode]');
    if (b) dailyPick('unit', b.dataset.dcode);
  });
  if ($('#dailyKinds')) $('#dailyKinds').addEventListener('click', function(e){   // v153 — 유형 (B)/(C) 칩
    var b = e.target.closest('[data-dkind]');
    if (b) dailyPick('kind', b.dataset.dkind);
  });
  if ($('#dailyRounds')) $('#dailyRounds').addEventListener('click', function(e){
    var b = e.target.closest('[data-dround]');
    if (b) dailyPick('round', b.dataset.dround);
  });
  if ($('#dailyActs')) $('#dailyActs').addEventListener('click', function(e){
    var b = e.target.closest('[data-dact]');
    if (!b) return;
    if (b.dataset.dact === 'put') dailyPut();
    else if (b.dataset.dact === 'check') dailyCheck();
  });
  /* v142 — ② 📝 시험명 칸에 넣기 (#dailyPut — 눌러도 모달을 닫지 않고 유지) · 맨 위 직전 시험지(#dailyPrev → 다음 회차 이동)
     v143 — 직전 시험지 ▶ 다음 회차 · ▶ 다음 단원 1클릭 버튼도 같은 #dailyPrev 안에서 받습니다 */
  if ($('#dailyPut')) $('#dailyPut').addEventListener('click', dailyPut);
  if ($('#dailyPrev')) $('#dailyPrev').addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('[data-dprev]') : null;
    if (b) { dailyPrevPick(); return; }
    var nr = e.target && e.target.closest ? e.target.closest('[data-dprev-next="round"]') : null;
    if (nr) { dailyPrevNextRound(); return; }
    var nu = e.target && e.target.closest ? e.target.closest('[data-dprev-next="unit"]') : null;
    if (nu) dailyPrevNextUnit();
  });
  /* v143 — ① 대단원 탭 묶기(#dailyMajor) · 단원 검색창(#dailySearch · 초성·키워드·코드) · 검색 결과(#dailySearchRes) */
  if ($('#dailyMajor')) $('#dailyMajor').addEventListener('click', function(e){
    var b = e.target.closest('[data-dmaj]');
    if (b) dailyPick('major', b.dataset.dmaj);
  });
  if ($('#dailySearch')) $('#dailySearch').addEventListener('input', function(e){ dailySearchSet(e.target.value); });
  if ($('#dailySearch')) $('#dailySearch').addEventListener('keydown', function(e){
    if (e && e.key === 'Escape'){ e.stopPropagation(); dailySearchClear(); }
  });
  if ($('#dailySearchClear')) $('#dailySearchClear').addEventListener('click', dailySearchClear);
  if ($('#dailySearchRes')) $('#dailySearchRes').addEventListener('click', function(e){
    var b = e.target.closest('[data-dres-code]');
    if (b) dailySearchPick(b.dataset.dresSubj, b.dataset.dresCode);
  });
  /* v140 — 🖨️ 일일테스트 원클릭 인쇄 — 시험지 PDF 를 서버(apiDailyPdf)에서 받아 숨은 iframe 으로 바로 인쇄 */
  if ($('#dailyPdf')) $('#dailyPdf').addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('[data-dprint]') : null;
    if (b) dailyPrintClick(e, b);
  });
  if ($('#dailyLast')) $('#dailyLast').addEventListener('click', function(e){
    var b = e.target.closest('[data-dlast]');
    if (b) dailyPickLast();
  });
  /* v150 — ☑ {학생} 이름 찍어 인쇄 체크박스 (기본 ON · 이 기기에 기억) */
  if ($('#dailyNamePrint')) $('#dailyNamePrint').addEventListener('change', function(){
    dailyNamePrefSet(!!this.checked);
    dailyNamePrintPaint();
  });
  /* v121 — 🧾 클큐 오답번호 — 1~12번 칩 토글 · 입력칸 직접 입력 · 📝 오답번호 기록하기(Enter) */
  if ($('#dailyWrongChips')) $('#dailyWrongChips').addEventListener('click', function(e){
    var b = e.target.closest('[data-dwq]');
    if (b) dailyWrongToggle(b.dataset.dwq);
  });
  if ($('#dailyWrongInput')) $('#dailyWrongInput').addEventListener('input', function(){ dailyWrongInput(this.value); });
  if ($('#dailyWrongInput')) $('#dailyWrongInput').addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); dailyWrongRecord(); }
  });
  if ($('#dailyWrongRec')) $('#dailyWrongRec').addEventListener('click', dailyWrongRecord);
  if ($('#dailyWrongReset')) $('#dailyWrongReset').addEventListener('click', dailyWrongReset);   // v129 — 🧹 초기화 (입력칸·칩 비우기 · 저장된 [클큐오답] 태그 확인 후 제거·저장)

  /* v123 — 📋 과제 미완료 목록 모달 (#hwModal) — 닫기 · 바깥 클릭 · 줄 누르면 그 날짜 줄로 이동 */
  if ($('#hwClose')) $('#hwClose').addEventListener('click', hwCloseModal);
  if ($('#hwModal')) $('#hwModal').addEventListener('click', function(e){ if (e.target === this) hwCloseModal(); });
  if ($('#hwBody')) $('#hwBody').addEventListener('click', function(e){
    var b = e.target.closest('[data-hwjump]');
    if (b) hwJump(b.dataset.hwjump);
  });

  /* v91 — 🖨️ 출력됨 보관 팝오버 (#prnPop) — 저장(보관) · 수정 · ✅ 사용 완료(해제) */
  if ($('#prnClose')) $('#prnClose').addEventListener('click', prnClosePop);
  if ($('#prnPop')) $('#prnPop').addEventListener('click', function(e){ if (e.target === this) prnClosePop(); });
  if ($('#prnSave')) $('#prnSave').addEventListener('click', prnPopSave);
  if ($('#prnRelease')) $('#prnRelease').addEventListener('click', prnPopRelease);
  if ($('#prnEdit')) $('#prnEdit').addEventListener('click', prnPopEdit);
  if ($('#prnToToday')) $('#prnToToday').addEventListener('click', prnPopToToday);   // v91 · ↪️ 이어서 — 오늘 진도 칸에 넣기
  if ($('#prnLabel')) $('#prnLabel').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); prnPopSave(); } });

  /* v92 — ⋮ 학생 줄 메뉴 (#rowMenu) — 평소 숨긴 🖨️ 출력됨 · ↪️ 이어서 보관을 여기서 엽니다 */
  if ($('#rowMenu')) $('#rowMenu').addEventListener('click', function(e){
    var b = e.target.closest('[data-rmk]');
    if (b) rowMenuPick(b.dataset.rmk);
  });
  /* 바깥을 누르거나 화면을 줄이거나 스크롤하면 닫힘 — ⋮ 버튼 자체는 onRowAction 이 여닫이(토글) */
  document.addEventListener('click', function(e){
    if (!RM.open) return;
    var tg = e.target;
    if (tg && tg.closest && (tg.closest('#rowMenu') || tg.closest('[data-act="rowmenu"]'))) return;
    rowMenuClose();
  });
  window.addEventListener('resize', function(){ if (RM.open) rowMenuClose(); });
  window.addEventListener('scroll', function(){ if (RM.open) rowMenuClose(); }, true);

  // 명단 관리
  $('#btnRoster').addEventListener('click', openRoster);
  $('#rosterClose').addEventListener('click', closeRoster);
  $('#rosterModal').addEventListener('click', function(e){ if (e.target === this) closeRoster(); });
  $('#rosterList').addEventListener('click', onRosterClick);
  $('#btnAddStu').addEventListener('click', addNewStudent);
  $('#newName').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); addNewStudent(); } });
  // v114 — ⇄ 선생님 반 이동 (명단 관리 하단 접힘 섹션)
  if ($('#rtmToggle')) $('#rtmToggle').addEventListener('click', rsmToggleOpen);
  if ($('#rtmSearch')) $('#rtmSearch').addEventListener('input', function(){ rsmResetConfirm(); rsmPaint(); rsmMsg(''); });
  if ($('#rtmStu')) $('#rtmStu').addEventListener('change', function(){ rsmResetConfirm(); rsmPaintGo(); rsmMsg(''); });
  if ($('#rtmTo')) $('#rtmTo').addEventListener('change', function(){ rsmResetConfirm(); rsmPaintGo(); rsmMsg(''); });
  if ($('#rtmRecords')) $('#rtmRecords').addEventListener('change', function(){ rsmResetConfirm(); rsmPaintGo(); rsmMsg(''); });
  if ($('#rtmGo')) $('#rtmGo').addEventListener('click', rsmGo);
  // v125 — 🔒 선생님·PIN 관리 (명단 관리 하단 접힘 · 원장 전용)
  if ($('#pinToggle')) $('#pinToggle').addEventListener('click', pinToggle);
  if ($('#btnPinAdd')) $('#btnPinAdd').addEventListener('click', pinAdd);
  if ($('#pinNewPin')) $('#pinNewPin').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); pinAdd(); } });
  if ($('#pinNewName')) $('#pinNewName').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); var p = $('#pinNewPin'); if (p) p.focus(); } });
  if ($('#pinNewPin')) $('#pinNewPin').addEventListener('input', function(){ this.value = String(this.value || '').replace(/[^0-9]/g, '').slice(0, 4); });
  if ($('#pinList')) $('#pinList').addEventListener('click', function(e){
    var b = e.target.closest('[data-pinact]');
    if (!b) return;
    var nm = b.getAttribute('data-name') || '';
    if (b.getAttribute('data-pinact') === 'del'){ pinDeleteClick(nm); return; }
    var row = b.closest ? b.closest('.pinrow') : null;
    var inp = row ? row.querySelector('.pinin') : null;
    var pin = String((inp && inp.value) || '').replace(/\s+/g, '');
    if (!/^\d{4}$/.test(pin)){ pinMsgShow('PIN 은 숫자 4자리로 입력해 주세요.', 'warn'); if (inp) inp.focus(); return; }
    pinSave(nm, pin, false);
  });
  if ($('#rtmSearch')) $('#rtmSearch').addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); var s = $('#rtmStu'); if (s) s.focus(); }
  });
  // v85 — 명단 관리 두 탭 (👥 재원생 명단 · 🎯 예비생·상담) · 예비생 폼/필터/카드
  if ($('#rosterTabs')) $('#rosterTabs').addEventListener('click', function(e){
    var tb = e.target.closest('[data-rtab]');
    if (tb) setRosterTab(tb.dataset.rtab);
  });
  // v85 — ❄️ 방학특강 모드 스위치 클릭 버그 수정: #spModeBar 는 #rosterList 바깥이라 클릭이 닿지 않았습니다.
  //       이제 #spModeBar 에서 #spModeTog 스위치와 .spstate(ON/OFF 글자)를 누르면 함께 켜고 끕니다.
  if ($('#spModeBar')) $('#spModeBar').addEventListener('click', function(e){
    if (e.target.closest('#spModeTog') || e.target.closest('.spstate')) setSpecialMode(!spMode());
  });
  if ($('#prSave')) $('#prSave').addEventListener('click', prospectFormSubmit);
  if ($('#prSchool')) $('#prSchool').addEventListener('change', onProspectSchoolChange);   // v86 — 학교 셀렉트: ✏️ 직접 입력... → 입력칸
  if ($('#prCancel')) $('#prCancel').addEventListener('click', function(){ prospectFormReset(); renderProspectPane(); });
  if ($('#prName')) $('#prName').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); prospectFormSubmit(); } });
  if ($('#prFilter')) $('#prFilter').addEventListener('click', onProspectFilterClick);
  if ($('#prList')) $('#prList').addEventListener('click', onProspectClick);
  // v90 — ❄️ 특강 신청 불러오기 (예비생·상담 탭 상단 버튼 → #spModal)
  if ($('#btnSpImport')) $('#btnSpImport').addEventListener('click', spModalOpen);
  // v115 — 🔄 캘린더 상담 불러오기 (구글 캘린더 상담 일정 → 예비생·상담)
  if ($('#btnCalImport')) $('#btnCalImport').addEventListener('click', calSyncProspect);
  if ($('#spmClose')) $('#spmClose').addEventListener('click', spModalClose);
  if ($('#spModal')) $('#spModal').addEventListener('click', function(e){ if (e.target === this) spModalClose(); });
  if ($('#spmAll')) $('#spmAll').addEventListener('click', spSelectAll);
  if ($('#spmReload')) $('#spmReload').addEventListener('click', loadSpecialApplicants);
  if ($('#spmImport')) $('#spmImport').addEventListener('click', spImportSelected);
  if ($('#spmList')) $('#spmList').addEventListener('change', onSpListChange);
  if ($('#spmList')) $('#spmList').addEventListener('click', onSpListClick);

  // 동기화
  $('#btnSync').addEventListener('click', function(){ sync(false); });

  /* v135 — 🛡️ 저장 안전장치 배선: 지금 저장 띠 · 재시도 배지 · 온라인 복귀 · 닫기 경고 */
  if ($('#unsavedBar')) $('#unsavedBar').addEventListener('click', function(){ saveUnsavedNow(); });
  if ($('#retryBar')) $('#retryBar').addEventListener('click', function(){ saveqRetryNow(true); });
  window.addEventListener('online', function(){ try { saveqRetryNow(false); } catch(eON) {} });
  document.addEventListener('visibilitychange', function(){
    try { if (!document.hidden && saveqCount() > 0) saveqRetryNow(false); } catch(eVS) {}
  });
  window.addEventListener('beforeunload', function(e){
    if (!hasUnsavedWork()) return;
    e.preventDefault();
    e.returnValue = '';
    return '';
  });
  try { saveqLoad(); paintSaveGuard(); saveqBootKick(); } catch(eSG0) {}

  // 키보드: Tab 옆 칸, Enter 다음 학생, Ctrl+Enter 이 학생 저장
  $('#tbody').addEventListener('keydown', function(e){
    var tr = e.target.closest('tr');
    if (!tr) return;
    var inToday = e.target.matches('td.today textarea');
    var inNote = e.target.matches('td.note textarea');
    var inTest = e.target.matches('td.test .tp-n');
    var inScore = e.target.matches('td.test .tp-s');
    var inTsq = (e.target.matches && e.target.matches('td.test .tsq input'));   // v123 — 맞힌/전체 칸도 같은 Enter·Tab 흐름
    var inMemo = e.target.matches('td.memo textarea');
    if (!inToday && !inNote && !inTest && !inScore && !inTsq && !inMemo) return;
    if (e.altKey && e.key === 'Enter' && e.target.tagName === 'TEXTAREA'){
      // Alt+Enter: 이 칸 안에서 줄바꿈 (다음 학생으로 넘어가지 않음)
      e.preventDefault();
      var el0 = e.target;
      var s0 = el0.selectionStart, e0 = el0.selectionEnd;
      if (typeof s0 === 'number'){
        el0.value = el0.value.slice(0, s0) + '\n' + el0.value.slice(e0);
        el0.selectionStart = el0.selectionEnd = s0 + 1;
      } else {
        el0.value += '\n';
      }
      autoSizeTa(el0);
      S.drafts[k2(S.date, tr.dataset.name)] = {
        content: tr.querySelector('td.today textarea').value,
        note: tr.querySelector('td.note textarea').value,
        test: testOf(tr),
        memo: rowMemoFull(tr)
      };
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter'){
      e.preventDefault(); saveRows([tr], '이 학생'); return;
    }
    if (e.key === 'Enter' && !e.shiftKey){
      e.preventDefault();
      var rows = visibleRows();
      var i = rows.indexOf(tr);
      focusCell(rows[i + 1], 'today');
      return;
    }
    if (e.key === 'Tab'){
      e.preventDefault();
      var rows2 = visibleRows();
      var j = rows2.indexOf(tr);
      if (e.shiftKey){
        if (inMemo) focusCell(tr, 'tscore');
        else if (inScore || inTsq) focusCell(tr, 'test');
        else if (inTest) focusCell(tr, 'note');
        else if (inNote) focusCell(tr, 'today');
        else focusCell(rows2[j - 1], MEMO_OPEN ? 'memo' : 'tscore');   // v98 — 교사 메모 열이 접혀 있으면 이전 줄의 점수 칸으로
      } else {
        if (inToday) focusCell(tr, 'note');
        else if (inNote) focusCell(tr, 'test');
        else if (inTest) focusCell(tr, 'tscore');
        else if (inScore) focusCell(tr, 'tsq-hit');
        else focusCell(rows2[j + 1], 'today');
      }
    }
  });

  $('#qLookup').addEventListener('input', updateLookupSearch);
  // v71 — 학년순 정렬 칩 (조회 왼쪽 목록 · 명단 관리)
  if ($('#gsLookup')) $('#gsLookup').addEventListener('click', function(){ gsCycle('lookup'); buildLookup(); });
  if ($('#gsRoster')) $('#gsRoster').addEventListener('click', function(){ gsCycle('roster'); renderRoster(); });

  document.addEventListener('keydown', function(e){
    // v141 — 🗓️ 예비시간표: 모달 → 칩 선택 취소 → 예비생 추가 모달 순으로 Esc 닫기
    if (e.key === 'Escape' && typeof DTT !== 'undefined' && DTT.modal){ e.preventDefault(); dttCloseModal(); return; }
    if (e.key === 'Escape' && typeof DTT !== 'undefined' && DTT.provOpen){ e.preventDefault(); dttProvClose(); return; }
    if (e.key === 'Escape' && typeof DTT !== 'undefined' && DTT.sel){ e.preventDefault(); dttCancelSel(); return; }
    // v152 — 🗑️ 선생님 삭제 확인/차단 모달도 Esc 로 닫힙니다
    if (e.key === 'Escape' && typeof TDELST !== 'undefined' && TDELST.open){ e.preventDefault(); closeTeacherDelete(); return; }
    // v151 — 📅 미라클모닝 학생별 날짜 찍기 모달도 Esc 로 닫힙니다
    if (e.key === 'Escape' && typeof MMSTU !== 'undefined' && MMSTU.open){ e.preventDefault(); mmStuClose(); return; }
    // v157 — 💬 미라클모닝 학부모 종료 문자 모달도 Esc 로 닫힙니다
    if (e.key === 'Escape' && typeof MMSMS !== 'undefined' && MMSMS.open){ e.preventDefault(); mmSmsClose(); return; }
    // v112 — 🗓️ 학생별 날짜 찍기 모달도 Esc 로 닫힙니다
    if (e.key === 'Escape' && typeof SPSTU !== 'undefined' && SPSTU.open){ e.preventDefault(); spStuClose(); return; }
    // v110 — ❄️ 특강 일정표 팝오버 · ＋ 추가 모달도 Esc 로 닫힙니다
    if (e.key === 'Escape' && typeof SPPOP !== 'undefined' && SPPOP){ e.preventDefault(); spPopClose(); return; }
    if (e.key === 'Escape' && typeof SPADD !== 'undefined' && SPADD.open){ e.preventDefault(); spAddClose(); return; }
    // v123 — 📋 과제 미완료 목록 모달도 Esc 로 닫힙니다
    if (e.key === 'Escape' && typeof HWM !== 'undefined' && HWM.open){ e.preventDefault(); hwCloseModal(); return; }
    // v92 — ⋮ 학생 줄 메뉴는 Esc 로 닫힙니다
    if (e.key === 'Escape' && typeof RM !== 'undefined' && RM.open){ e.preventDefault(); rowMenuClose(); return; }
    // v119 — 📝 일일테스트 모달도 Esc 로 닫힙니다
    if (e.key === 'Escape' && typeof DAILY !== 'undefined' && DAILY.open){ e.preventDefault(); dailyClose(); return; }
    // v41 — 📊 개념노트 진도표 모달도 Esc 로 닫힙니다
    if (e.key === 'Escape' && NOTE.open){ e.preventDefault(); noteClose(); return; }
    // v40 — 보강 학생 선택 팝업은 Esc 로도 닫힙니다 (PC 키보드)
    if (e.key === 'Escape' && MP.open){ e.preventDefault(); closeMobPick(); return; }
    if (e.key === 'Escape' && GB.open){ e.preventDefault(); closeGbModal(); return; }   // v71
    if (e.key === 'Escape' && !$('#rosterModal').classList.contains('hidden')){ closeRoster(); return; }
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA'){
      e.preventDefault();
      ($('#view-lookup').classList.contains('hidden') ? $('#q') : $('#qLookup')).focus();
    }
  });

  // v110 — ❄️ 특강 일정표 학생 칩 팝오버: 바깥을 누르면 닫힙니다
  document.addEventListener('click', function(e){
    if (!SPPOP) return;
    var tg = e.target;
    if (tg && tg.closest && (tg.closest('#spPop') || tg.closest('[data-spchip]'))) return;
    spPopClose();
  });

  // 5분마다 조용히 시트와 다시 맞춤 (입력 중인 초안은 유지)
  setInterval(function(){
    if (!queueBusy() && !document.hidden && !document.body.classList.contains('locked') && tokGet()) sync(true);
  }, 5 * 60 * 1000);
}

init();
