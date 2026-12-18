/* 65-files.js
 * 📁 학생 자료함 (v77) — 정현 클래스 학생만 · Google Drive 저장 · 학부모 공개 토글
 *  · 🔍 학생별 진도 조회에서 학생을 고르면 그 학생 자료함만 지연 로딩(apiStudentFiles)합니다.
 *    (apiBootstrap 에는 들어 있지 않아 첫 화면·수업 입력 속도는 그대로입니다)
 *  · 파일은 base64 로 보내고 서버가 Google Drive `[엠앤제이] 학생 자료함/{학생명}` 폴더에 저장합니다(1개 25MB 이하).
 *  · `👨‍👩‍👧 학부모 공개` 로 켠 파일만 학부모 ?p= 링크에 나오고, `🔒 교사만` 은 앱에서만 보입니다.
 *  · 대상 반은 FILE_TEACHERS 하나로 관리합니다 — 서버 Code.gs FILE_VAULT.TEACHERS 와 같은 목록(지금은 정현 클래스만).
 */
var FILE_TEACHERS = ['정현'];                 // ← 자료함을 쓰는 선생님 반 (서버 FILE_VAULT.TEACHERS 와 같게)
var FILE_MAX = 25 * 1024 * 1024;              // 1개 파일 최대 25MB

function fileVaultOn(teacher){
  return FILE_TEACHERS.indexOf(String(teacher == null ? '' : teacher).trim()) >= 0;
}
function fileKeyOf(name){ return S.t + '|' + name; }
function fmtFileSize(n){
  n = Number(n) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
  return (Math.round(n / 1048576 * 10) / 10) + ' MB';
}
function fmtFileDay(s){
  var t = String(s == null ? '' : s).trim();
  return t.length >= 10 ? t.slice(0, 10).replace(/-/g, '.') : (t || '');
}

/** 파일 한 줄 — 파일명 · 크기 · 올린 날짜 · 열기/다운로드 · 공개 토글 · 삭제 */
function fileRowHtml(f){
  var pub = !!f.isPublic;
  return '<div class="fvrow" data-fvid="' + esc(f.id) + '">' +
    '<div class="fvmain">' +
      '<div class="fvnm">📄 ' + esc(f.name) + '</div>' +
      '<div class="fvmeta">' + esc(fmtFileSize(f.size)) + ' · ' + esc(fmtFileDay(f.uploadedAt)) +
        ' · ' + (pub ? '👨‍👩‍👧 학부모 공개' : '🔒 교사만') + '</div>' +
    '</div>' +
    '<div class="fvact">' +
      (f.url ? '<a class="fvbtn" href="' + esc(f.url) + '" target="_blank" rel="noopener">열기</a>' : '') +
      (f.downloadUrl ? '<a class="fvbtn" href="' + esc(f.downloadUrl) + '" target="_blank" rel="noopener">다운로드</a>' : '') +
      '<button type="button" class="fvbtn pub' + (pub ? ' on' : '') + '" data-fvtoggle="' + esc(f.id) + '" data-on="' + (pub ? '1' : '0') + '"' +
        ' title="누르면 학부모 공개 ↔ 교사만으로 바꿉니다">' + (pub ? '👨‍👩‍👧 학부모 공개' : '🔒 교사만') + '</button>' +
      '<button type="button" class="fvbtn danger" data-fvdel="' + esc(f.id) + '" title="드라이브 휴지통으로 옮기고 목록에서 지웁니다">삭제</button>' +
    '</div>' +
  '</div>';
}

/** 목록 부분 — 지연 로딩 상태(불러오는 중 / 오류 / 빈 목록 / 파일들) */
function fileVaultListHtml(st){
  if (!st || st.state === 'busy') return '<div class="fvempty">자료 목록을 불러오는 중…</div>';
  if (st.state === 'error') return '<div class="fvempty err">자료 목록을 불러오지 못했습니다. <button type="button" class="fvbtn" id="fvRetry">다시 시도</button></div>';
  var files = st.files || [];
  if (!files.length) return '<div class="fvempty">아직 올린 자료가 없습니다. 시험지·오답·분석 자료를 올려 보세요.</div>';
  return files.map(fileRowHtml).join('');
}

/** 📁 학생 자료함 섹션 안쪽 — 머리 · 올리기 줄 · 진행 문구 · 파일 목록 */
function fileVaultInnerHtml(name){
  var k = fileKeyOf(name);
  var st = S.files[k];
  var up = S.fileUp[k];
  var cnt = (st && st.state === 'ready') ? ((st.files || []).length + '개') : '';
  var pubOn = !!S.filePub[k];
  return '<div class="fvhd">' +
      '<h3>📁 학생 자료함</h3>' +
      '<span class="fvcnt" id="fvCnt">' + cnt + '</span>' +
      '<span class="fvsub">Google Drive · ' + esc(name) + ' 폴더</span>' +
      '<button type="button" class="fvbtn fvrefresh" id="fvRefresh" title="자료 목록을 다시 불러옵니다">⟳ 새로고침</button>' +
    '</div>' +
    '<div class="fvup">' +
      '<label class="fvbtn primary" for="fvFile">📎 파일 올리기</label>' +
      '<input type="file" id="fvFile" class="fvfile"' + (up ? ' disabled' : '') + '>' +
      '<label class="fvchk" title="체크한 파일은 학부모 ?p= 링크에도 보입니다"><input type="checkbox" id="fvPub"' + (pubOn ? ' checked' : '') + '> 👨‍👩‍👧 학부모 공개</label>' +
      '<span class="fvhint">체크하지 않으면 🔒 교사만 · 한 파일 25MB 이하</span>' +
    '</div>' +
    '<div class="fvmsg" id="fvMsg">' + (up ? '‘' + esc(up.name || '파일') + '’ 올리는 중…' : '') + '</div>' +
    '<div class="fvlist" id="fvList">' + fileVaultListHtml(st) + '</div>';
}

/** 섹션 전체 — 정현 클래스(대상 반)의 학생을 보고 있을 때만 나옵니다. */
function fileVaultHtml(name){
  if (!fileVaultOn(S.t) || name !== S.current) return '';
  var st = S.files[fileKeyOf(name)];
  if (st && st.enabled === false) return '';          // 서버가 자료함 대상이 아니라고 한 학생(명단 밖 등)
  return '<section class="fv" id="fv" data-name="' + esc(name) + '">' + fileVaultInnerHtml(name) + '</section>';
}

/** #detail 안의 자료함 요소 찾기 (진도 조회 상세 화면 안에서만) */
function fvEl(sel){
  var list = $$('#detail #fv ' + sel);
  return list.length ? list[0] : null;
}

/** 학생을 고르면 그 학생 자료함만 지연 로딩 — 이미 받아 둔 학생은 다시 부르지 않습니다. */
function loadStudentFiles(name, force){
  if (!fileVaultOn(S.t) || !name) return;
  var t = S.t, k = t + '|' + name;
  var cur = S.files[k];
  if (!force && cur && (cur.state === 'busy' || cur.state === 'ready')) return;
  S.files[k] = { state: 'busy', enabled: (cur && cur.enabled) !== false, files: (cur && cur.files) || [] };
  paintFileVault(name);
  call('apiStudentFiles', [t, name], function(res){
    if (!res || !res.ok || res.error) S.files[k] = { state: 'error', enabled: true, files: [] };
    else S.files[k] = { state: 'ready', enabled: res.enabled !== false, files: res.files || [] };
    if (S.t === t && S.current === name) paintFileVault(name);
  }, function(){
    S.files[k] = { state: 'error', enabled: true, files: [] };
    if (S.t === t && S.current === name) paintFileVault(name);
  });
}

/** 자료함 섹션만 다시 그립니다(상세 화면의 다른 부분·스크롤은 그대로). */
function paintFileVault(name){
  if (!fileVaultOn(S.t) || name !== S.current) return;
  var secs = $$('#detail #fv');
  if (!secs.length) return;
  var sec = secs[0];
  var st = S.files[fileKeyOf(name)];
  if (st && st.enabled === false){
    if (sec.parentNode) sec.parentNode.removeChild(sec);
    return;
  }
  sec.innerHTML = fileVaultInnerHtml(name);
  attachFileVault(name);
}

/** 진도 조회를 다시 그린 뒤 — 처음 고른 학생이면 지연 로딩을 시작하고, 아니면 섹션을 다시 잡습니다. */
function bindFileVault(name){
  if (!fileVaultOn(S.t) || name !== S.current) return;
  var secs = $$('#detail #fv');
  if (!secs.length) return;
  var st = S.files[fileKeyOf(name)];
  if (!st){ loadStudentFiles(name); return; }        // 첫 선택 — 그때만 목록을 받아 옵니다
  paintFileVault(name);
}

/** 자료함 버튼·입력 배선(다시 그리지는 않음) */
function attachFileVault(name){
  if (!fileVaultOn(S.t) || name !== S.current) return;
  var k = fileKeyOf(name);
  var st = S.files[k];
  if (!st || st.enabled === false) return;
  var inp = fvEl('#fvFile');
  if (inp) inp.onchange = function(){
    var f = inp.files && inp.files[0];
    if (f) uploadStudentFile(name, f, !!S.filePub[k]);
  };
  var chk = fvEl('#fvPub');
  if (chk) chk.onchange = function(){ S.filePub[k] = !!chk.checked; };
  var rf = fvEl('#fvRefresh');
  if (rf) rf.onclick = function(){ loadStudentFiles(name, true); };
  var rt = fvEl('#fvRetry');
  if (rt) rt.onclick = function(){ loadStudentFiles(name, true); };
  $$('#detail #fv [data-fvtoggle]').forEach(function(b){
    b.onclick = function(){
      toggleStudentFilePublic(name, b.getAttribute('data-fvtoggle'), b.getAttribute('data-on') !== '1');
    };
  });
  $$('#detail #fv [data-fvdel]').forEach(function(b){
    b.onclick = function(){ deleteStudentFile(name, b.getAttribute('data-fvdel')); };
  });
}

/** 📎 파일 올리기 — FileReader 로 base64 를 읽어 서버(apiStudentFileUpload)로 보냅니다. */
function uploadStudentFile(name, file, isPublic){
  if (!fileVaultOn(S.t) || !file) return;
  var t = S.t, k = t + '|' + name;
  if (S.fileUp[k]){ toast('파일을 올리는 중입니다. 잠시만 기다려 주세요.'); return; }
  var size = Number(file.size) || 0, fn = String(file.name || '파일').trim() || '파일';
  if (size > FILE_MAX){ toast('파일은 25MB 이하만 올릴 수 있습니다. (' + fmtFileSize(size) + ')', true); return; }
  S.fileUp[k] = { name: fn, size: size };
  paintFileVault(name);
  function finish(msg, isErr){
    delete S.fileUp[k];
    if (S.current === name) paintFileVault(name);
    if (msg) toast(msg, !!isErr);
  }
  function send(b64){
    call('apiStudentFileUpload', [t, name, fn, String(file.type || ''), String(b64 || ''), !!isPublic], function(res){
      if (!res || !res.ok){ finish((res && res.message) || '파일을 올리지 못했습니다.', true); return; }
      var cur = S.files[k] || (S.files[k] = { state: 'ready', enabled: true, files: [] });
      cur.state = 'ready'; cur.enabled = true;
      cur.files = [res.file].concat(cur.files || []);
      S.filePub[k] = false;                            // 다음 파일은 기본 🔒 교사만
      finish('파일을 올렸습니다: ' + ((res.file && res.file.name) || fn), false);
    }, function(err){
      finish((err && err.message) || '파일을 올리지 못했습니다.', true);
    });
  }
  try {
    var fr = new FileReader();
    fr.onload = function(){
      var d = String(fr.result == null ? '' : fr.result);
      var i = d.indexOf(',');
      send(i >= 0 ? d.slice(i + 1) : d);
    };
    fr.onerror = function(){ finish('파일을 읽지 못했습니다.', true); };
    fr.readAsDataURL(file);
  } catch (e) {
    finish('파일을 읽지 못했습니다.', true);
  }
}

/** 👨‍👩‍👧 학부모 공개 ↔ 🔒 교사만 — 서버가 Drive 공유 권한과 시트 I열을 함께 바꿉니다. */
function toggleStudentFilePublic(name, id, want){
  if (!fileVaultOn(S.t) || !id) return;
  var st = S.files[fileKeyOf(name)];
  var f = null;
  ((st && st.files) || []).forEach(function(x){ if (x.id === id) f = x; });
  if (!f) return;
  call('apiStudentFileTogglePublic', [id, !!want], function(res){
    if (!res || !res.ok){ toast((res && res.message) || '공개 설정을 바꾸지 못했습니다.', true); return; }
    f.isPublic = !!want;
    if (S.current === name) paintFileVault(name);
    toast(want ? '학부모 공개로 바꿨습니다.' : '교사만 보기로 바꿨습니다.');
  }, function(err){
    toast((err && err.message) || '공개 설정을 바꾸지 못했습니다.', true);
  });
}

/** 🗑️ 파일 삭제 — 확인 뒤 Drive 휴지통 + 목록에서 제거. */
function deleteStudentFile(name, id){
  if (!fileVaultOn(S.t) || !id) return;
  var st = S.files[fileKeyOf(name)];
  var f = null;
  ((st && st.files) || []).forEach(function(x){ if (x.id === id) f = x; });
  if (!f) return;
  if (typeof confirm === 'function' && !confirm('「' + f.name + '」 파일을 삭제할까요?\n드라이브 휴지통으로 옮기고 목록에서 지웁니다.')) return;
  call('apiStudentFileDelete', [id], function(res){
    if (!res || !res.ok){ toast((res && res.message) || '삭제하지 못했습니다.', true); return; }
    st.files = (st.files || []).filter(function(x){ return x.id !== id; });
    if (S.current === name) paintFileVault(name);
    toast('삭제했습니다: ' + f.name);
  }, function(err){
    toast((err && err.message) || '삭제하지 못했습니다.', true);
  });
}
