/* 65-files.js
 * 📁 학생 자료함 (v77) — 정현 · 민지애 클래스 학생 · Google Drive 저장 · 학부모 공개 토글
 * v84 — 대상 반을 민지애 선생님 반까지 넓힘: FILE_TEACHERS = ['정현', '민지애'] (서버 Code.gs FILE_VAULT.TEACHERS 와 같게).
 * v79 — 공개 전환 낙관적 UI(누르는 즉시 화면 전환 · 실패 때만 되돌림 · 연타는 마지막 의도로 정리) +
 *        큰 이미지는 올릴 때 브라우저 canvas 로 줄여(긴 변 1600px · JPEG 0.82) 올립니다.
 * v80 — 파일 이름 변경: 줄마다 `✏️ 이름` 버튼 → 그 줄이 인라인 입력창(저장 · 취소 · Enter · Esc)으로 바뀝니다.
 *        기본값은 확장자를 뺀 이름 · 확장자가 없으면 원래 확장자를 자동으로 붙임 · 저장하는 순간 화면 이름부터
 *        바꾸고(낙관적 UI) 서버가 실패할 때만 되돌립니다.
 * v81 — 파일 이름 자동 접두 `{학생명}_{YYYY-MM-DD}_`: 올릴 때부터 오늘 날짜로 자동으로 붙고,
 *        `✏️ 이름` 편집창에는 고정 접두 라벨 + 확장자를 뺀 '핵심 내용'만 입력합니다(접두를 또 적어도 중복 제거 · 확장자 유지).
 *  · 🔍 학생별 진도 조회에서 학생을 고르면 그 학생 자료함만 지연 로딩(apiStudentFiles)합니다.
 *    (apiBootstrap 에는 들어 있지 않아 첫 화면·수업 입력 속도는 그대로입니다)
 *  · 파일은 base64 로 보내고 서버가 Google Drive `[엠앤제이] 학생 자료함/{학생명}` 폴더에 저장합니다(1개 25MB 이하).
 *  · `👨‍👩‍👧 학부모 공개` 로 켠 파일만 학부모 ?p= 링크에 나오고, `🔒 교사만` 은 앱에서만 보입니다.
 *  · 대상 반은 FILE_TEACHERS 하나로 관리합니다 — 서버 Code.gs FILE_VAULT.TEACHERS 와 같은 목록(v84 — 정현 · 민지애 클래스).
 */
var FILE_TEACHERS = ['정현', '민지애'];        // ← 자료함을 쓰는 선생님 반 (v84 — 서버 FILE_VAULT.TEACHERS 와 같게)
var FILE_MAX = 25 * 1024 * 1024;              // 1개 파일 최대 25MB
var FILE_IMG_MAX = 1600;                       // v79 — 이미지 자동 경량화: 긴 변 최대 px
var FILE_IMG_Q = 0.82;                         // v79 — JPEG 품질
var FILE_IMG_MIN = 400 * 1024;                 // v79 — 이보다 큰 이미지만 줄입니다(그 아래는 원본 그대로)
var FILE_REN_MAX = 200;                        // v80 — 파일 이름 최대 글자 수(서버 apiStudentFileRename 과 같게)
var FILE_REN = {};                             // v81 — 이름을 고치는 파일 { id, name, t, date, prefix, ext, draft, max, focus }
var FILE_REN_MSG = '파일 이름을 바꾸지 못했습니다.';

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

/** 파일 한 줄 — 파일명 · 크기 · 올린 날짜 · 열기/다운로드 · 이름 변경 · 공개 토글 · 삭제
 *  v80 — 이름을 고치는 중인 파일(FILE_REN.id)은 그 줄이 인라인 입력창 + 저장 · 취소로 바뀝니다. */
function fileRowHtml(f){
  var pub = !!f.isPublic;
  if (FILE_REN.id === f.id){
    return '<div class="fvrow editing" data-fvid="' + esc(f.id) + '">' +
      '<div class="fvmain">' +
        '<div class="fvrenbox">' +
          '<span class="fvrenpfx" title="파일 이름 앞에 자동으로 붙습니다">' + esc(FILE_REN.prefix || '') + '</span>' +
          '<input type="text" class="fvreninp" id="fvRenInp" data-fvreninp="' + esc(f.id) + '" value="' + esc(FILE_REN.draft) + '"' +
            ' maxlength="' + (FILE_REN.max || FILE_REN_MAX) + '" autocomplete="off" spellcheck="false" enterkeyhint="done"' +
            ' placeholder="예: 오답노트, 기출풀이" aria-label="파일 이름에 붙일 내용">' +
          '<button type="button" class="fvbtn primary" data-fvrens="' + esc(f.id) + '" title="새 이름으로 저장합니다(Enter)">저장</button>' +
          '<button type="button" class="fvbtn" data-fvrenx="' + esc(f.id) + '" title="이름 바꾸기를 닫습니다(Esc)">취소</button>' +
        '</div>' +
        '<div class="fvmeta">' + esc(fmtFileSize(f.size)) + ' · ' + esc(fmtFileDay(f.uploadedAt)) +
          ' · ' + (pub ? '👨‍👩‍👧 학부모 공개' : '🔒 교사만') + '</div>' +
      '</div>' +
    '</div>';
  }
  return '<div class="fvrow" data-fvid="' + esc(f.id) + '">' +
    '<div class="fvmain">' +
      '<div class="fvnm">📄 ' + esc(f.name) + '</div>' +
      '<div class="fvmeta">' + esc(fmtFileSize(f.size)) + ' · ' + esc(fmtFileDay(f.uploadedAt)) +
        ' · ' + (pub ? '👨‍👩‍👧 학부모 공개' : '🔒 교사만') + '</div>' +
    '</div>' +
    '<div class="fvact">' +
      (f.url ? '<a class="fvbtn" href="' + esc(f.url) + '" target="_blank" rel="noopener">열기</a>' : '') +
      (f.downloadUrl ? '<a class="fvbtn" href="' + esc(f.downloadUrl) + '" target="_blank" rel="noopener">다운로드</a>' : '') +
      '<button type="button" class="fvbtn ren" data-fvren="' + esc(f.id) + '" title="파일 이름을 바꿉니다">✏️ 이름</button>' +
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
      /* v88 — 자료함에서 진도 조회로 바로 돌아가기 · 학부모 링크 복사 */
      '<span class="sqacts fvqa">' +
        '<button type="button" class="fvbtn" data-sq="lookup" data-name="' + esc(name) + '" title="' + esc(name + ' 학생 진도 조회 맨 위로 갑니다') + '">🔍 진도 조회로 가기</button>' +
        '<button type="button" class="fvbtn" data-sq="link" data-name="' + esc(name) + '" title="' + esc(name + ' 학부모 전용 진도표 링크 복사') + '">🔗 학부모 링크 복사</button>' +
      '</span>' +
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

/** 섹션 전체 — 대상 반(FILE_TEACHERS: 정현 · 민지애)의 학생을 보고 있을 때만 나옵니다. */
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
  // v80 — ✏️ 이름 버튼 → 그 줄이 인라인 입력창으로 · 저장/취소 · Enter 저장 · Esc 취소
  $$('#detail #fv [data-fvren]').forEach(function(b){
    b.onclick = function(){ fileStartRename(name, b.getAttribute('data-fvren')); };
  });
  var rinp = fvEl('#fvRenInp');
  if (rinp && FILE_REN.id){
    rinp.oninput = function(){ if (FILE_REN.id) FILE_REN.draft = rinp.value; };
    rinp.onkeydown = function(ev){
      ev = ev || {};
      if (ev.isComposing) return;                  // 한글 조합 중의 Enter 는 저장하지 않습니다
      var key = ev.key || ev.keyCode;
      if (key === 'Enter' || key === 13){
        if (ev.preventDefault) ev.preventDefault();
        fileSaveRename(name, FILE_REN.id, rinp.value);
      } else if (key === 'Escape' || key === 'Esc' || key === 27){
        if (ev.preventDefault) ev.preventDefault();
        fileCancelRename(name);
      }
    };
    if (FILE_REN.focus){
      FILE_REN.focus = false;
      try { rinp.focus(); } catch (eF) {}
      try { if (rinp.setSelectionRange) rinp.setSelectionRange(String(rinp.value || '').length, String(rinp.value || '').length); } catch (eS) {}
    }
  }
  $$('#detail #fv [data-fvrens]').forEach(function(b){
    b.onclick = function(){
      var inp2 = fvEl('#fvRenInp');
      fileSaveRename(name, b.getAttribute('data-fvrens'), inp2 ? inp2.value : '');
    };
  });
  $$('#detail #fv [data-fvrenx]').forEach(function(b){
    b.onclick = function(){ fileCancelRename(name); };
  });
}

/** 📎 파일 올리기 — FileReader 로 base64 를 읽어 서버(apiStudentFileUpload)로 보냅니다. */
function uploadStudentFile(name, file, isPublic){
  if (!fileVaultOn(S.t) || !file) return;
  var t = S.t, k = t + '|' + name;
  if (S.fileUp[k]){ toast('파일을 올리는 중입니다. 잠시만 기다려 주세요.'); return; }
  var size = Number(file.size) || 0, origFn = String(file.name || '파일').trim() || '파일';
  var fn = fileAutoName_(name, origFn);          // v81 — `{학생명}_{오늘(KST)}_` 자동 접두(이미 있으면 그대로 · 200자 제한)
  if (size > FILE_MAX){ toast('파일은 25MB 이하만 올릴 수 있습니다. (' + fmtFileSize(size) + ')', true); return; }
  S.fileUp[k] = { name: fn, size: size };
  paintFileVault(name);
  function finish(msg, isErr){
    delete S.fileUp[k];
    if (S.current === name) paintFileVault(name);
    if (msg) toast(msg, !!isErr);
  }
  function send(b64, mime, sendName){
    call('apiStudentFileUpload', [t, name, sendName, String(mime || ''), String(b64 || ''), !!isPublic], function(res){
      if (!res || !res.ok){ finish((res && res.message) || '파일을 올리지 못했습니다.', true); return; }
      var cur = S.files[k] || (S.files[k] = { state: 'ready', enabled: true, files: [] });
      cur.state = 'ready'; cur.enabled = true;
      cur.files = [res.file].concat(cur.files || []);
      S.filePub[k] = false;                            // 다음 파일은 기본 🔒 교사만
      finish('파일을 올렸습니다: ' + ((res.file && res.file.name) || sendName), false);
    }, function(err){
      finish((err && err.message) || '파일을 올리지 못했습니다.', true);
    });
  }
  function readOriginal(){
    try {
      var fr = new FileReader();
      fr.onload = function(){
        var d = String(fr.result == null ? '' : fr.result);
        var i = d.indexOf(',');
        send(i >= 0 ? d.slice(i + 1) : d, file.type, fn);
      };
      fr.onerror = function(){ finish('파일을 읽지 못했습니다.', true); };
      fr.readAsDataURL(file);
    } catch (e) {
      finish('파일을 읽지 못했습니다.', true);
    }
  }
  // v79 — 큰 이미지는 브라우저 canvas 로 줄여(긴 변 1600px · JPEG 0.82) 올립니다. 실패하거나 더 커지면 원본 그대로.
  if (fileCanCompressImage(file)){
    compressImageFile(file, fn, function(img){
      if (img && img.b64) send(img.b64, 'image/jpeg', img.name);
      else readOriginal();
    });
  } else readOriginal();
}

/** v79 — 올릴 때 줄일 수 있는 이미지인가 — JPEG·PNG·WEBP 등 image/* · GIF 와 SVG 는 원본 그대로 · 400KB 초과만 */
function fileCanCompressImage(file){
  if (!file) return false;
  var type = String(file.type || '').toLowerCase();
  if (type.indexOf('image/') !== 0) return false;
  if (type === 'image/gif' || type === 'image/svg+xml') return false;
  return (Number(file.size) || 0) > FILE_IMG_MIN;
}

/** v79 — JPEG 로 바꿀 때의 파일 이름 — 확장자를 .jpg 로 (이미 .jpg/.jpeg 면 그대로) */
function fileJpgName(fn){
  var s = String(fn == null ? '' : fn).trim() || '사진';
  if (/\.jpe?g$/i.test(s)) return s;
  if (/\.[a-z0-9]{2,5}$/i.test(s)) return s.replace(/\.[a-z0-9]{2,5}$/i, '') + '.jpg';
  return s + '.jpg';
}

/** v79 — 이미지 파일을 브라우저 canvas 로 줄입니다(긴 변 FILE_IMG_MAX · JPEG quality FILE_IMG_Q).
 *  cb({ b64, name, size, width, height }) 또는 cb(null) — 실패·원본보다 크면 null 이라 호출한 곳이 원본을 씁니다. */
function compressImageFile(file, fn, cb){
  var done = false;
  function fin(v){ if (done) return; done = true; cb(v); }
  try {
    if (typeof Image === 'undefined' || typeof document === 'undefined' || !document.createElement){ fin(null); return; }
    var url = null;
    try { url = (typeof URL !== 'undefined' && URL && URL.createObjectURL) ? URL.createObjectURL(file) : null; } catch (eU) { url = null; }
    if (!url){ fin(null); return; }
    function revoke(){ try { if (url && typeof URL !== 'undefined' && URL.revokeObjectURL) URL.revokeObjectURL(url); } catch (eR) {} }
    var img = new Image();
    img.onload = function(){
      try {
        var w = Number(img.naturalWidth || img.width) || 0, h = Number(img.naturalHeight || img.height) || 0;
        if (!w || !h){ fin(null); revoke(); return; }
        var sc = Math.min(1, FILE_IMG_MAX / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
        var cv = document.createElement('canvas');
        cv.width = cw; cv.height = ch;
        var ctx = cv.getContext ? cv.getContext('2d') : null;
        if (!ctx || !cv.toDataURL){ fin(null); revoke(); return; }
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);   // 투명 PNG → 흰 배경
        ctx.drawImage(img, 0, 0, cw, ch);
        var durl = String(cv.toDataURL('image/jpeg', FILE_IMG_Q) || '');
        if (durl.indexOf('data:image/jpeg') !== 0){ fin(null); revoke(); return; }
        var b64 = durl.slice(durl.indexOf(',') + 1);
        var outSize = Math.floor(b64.length * 3 / 4);
        var origSize = Number(file.size) || 0;
        if (!b64 || (origSize && outSize >= origSize)){ fin(null); revoke(); return; }   // 원본보다 크면 원본 사용
        fin({ b64: b64, name: fileJpgName(fn), size: outSize, width: cw, height: ch });
      } catch (e1) { fin(null); }
      revoke();
    };
    img.onerror = function(){ revoke(); fin(null); };
    img.src = url;
  } catch (e) { fin(null); }
}

/* v79 — 공개 전환 낙관적 UI(체감 0초): 누르는 즉시 화면을 바꾸고, 서버가 실패했을 때만 되돌립니다.
 *  · 파일(id)마다 마지막 의도(FILE_TOG[id].want)와 서버가 확인해 준 값(confirmed)을 둡니다.
 *  · 응답을 기다리는 동안 또 누르면(연타) 마지막 의도만 기억했다가, 앞 응답이 오면 그 의도로 한 번 더 보냅니다. */
var FILE_TOG = {};                    // 파일 id → { want, confirmed, sending, name, t }
var FILE_TOG_MSG = '공개 설정을 바꾸지 못했습니다.';

/** 자료함 목록에서 파일 id 로 항목 찾기 */
function fileById_(name, id){
  var st = S.files[fileKeyOf(name)];
  var hit = null;
  ((st && st.files) || []).forEach(function(x){ if (x.id === id) hit = x; });
  return hit;
}

/** 👨‍👩‍👧 학부모 공개 ↔ 🔒 교사만 — 서버가 Drive 공유 권한과 시트 I열을 함께 바꿉니다.
 *  v79 — 누르는 순간 화면부터 바꾸고(낙관적 UI), 서버 응답이 실패(!res || !res.ok · 네트워크 오류)하면 되돌립니다. */
function toggleStudentFilePublic(name, id, want){
  if (!fileVaultOn(S.t) || !id) return;
  var t = S.t;
  var f = fileById_(name, id);
  if (!f) return;
  want = !!want;
  if (!!f.isPublic === want) return;               // 이미 그 상태 — 보낼 것 없음
  var job = FILE_TOG[id];
  if (!job) job = FILE_TOG[id] = { want: !!f.isPublic, confirmed: !!f.isPublic, sending: false, name: name, t: t };
  job.name = name; job.t = t;
  job.want = want;
  f.isPublic = want;                               // ① 화면부터 즉시 전환(서버 응답을 기다리지 않습니다)
  if (S.t === t && S.current === name) paintFileVault(name);
  if (!job.sending) fileTogglePump_(id, job);       // 이미 보내는 중이면 응답이 온 뒤 마지막 의도로 이어 보냅니다
}

/** v79 — 서버에 마지막 의도를 보냅니다. 성공하면 confirmed 를 맞추고, 그사이 또 눌렀으면 그 의도로 이어 보냅니다. */
function fileTogglePump_(id, job){
  if (job.want === job.confirmed){                 // 원래(서버가 아는) 상태로 돌아옴 — 보낼 것 없음
    delete FILE_TOG[id];
    return;
  }
  var sendWant = job.want;
  job.sending = true;
  call('apiStudentFileTogglePublic', [id, sendWant], function(res){
    if (!res || !res.ok){ fileToggleFailed_(id, job, res && res.message); return; }
    job.confirmed = sendWant;
    if (job.want !== job.confirmed){               // 기다리는 동안 또 눌렀으면 화면은 마지막 의도 그대로 두고 이어 보냅니다
      fileTogglePump_(id, job);
      return;
    }
    var cur = fileById_(job.name, id);
    if (cur && !!cur.isPublic !== job.confirmed){   // 그사이 다시 불러온 목록에 옛 값이 있으면 서버 값으로 맞춥니다
      cur.isPublic = job.confirmed;
      if (S.t === job.t && S.current === job.name) paintFileVault(job.name);
    }
    job.sending = false;
    delete FILE_TOG[id];
    toast(job.want ? '학부모 공개로 바꿨습니다.' : '교사만 보기로 바꿨습니다.');
  }, function(err){
    fileToggleFailed_(id, job, err && err.message);
  });
}

/** v79 — 서버가 실패하면 마지막으로 서버가 확인해 준 값으로 되돌리고 오류를 알립니다. */
function fileToggleFailed_(id, job, message){
  job.sending = false;
  job.want = job.confirmed;
  delete FILE_TOG[id];
  var cur = fileById_(job.name, id);
  if (cur) cur.isPublic = job.confirmed;
  if (S.t === job.t && S.current === job.name) paintFileVault(job.name);
  toast(message || FILE_TOG_MSG, true);
}

/* v80 — 📝 파일 이름 변경(인라인 편집): `✏️ 이름` 버튼 → 그 줄이 입력창 + 저장 · 취소로 바뀝니다.
 *  · 기본 입력값은 기존 파일명에서 확장자를 뺀 부분 · 확장자가 없으면 원래 확장자를 자동으로 붙입니다(중복 없음).
 *  · 저장하는 순간 화면 이름부터 바꾸고(낙관적 UI), 서버 apiStudentFileRename 이 실패할 때만 되돌립니다. */

/** 확장자(마지막 `.확장자`) — 예: 'a.jpg' → '.jpg' · 없으면 '' */
function fileExtOf_(fn){
  var s = String(fn == null ? '' : fn).trim();
  var m = s.match(/\.[a-z0-9]{2,5}$/i);
  return m ? m[0] : '';
}

/** 확장자를 뺀 파일 이름 — 인라인 입력창의 기본값 ('중간고사 오답.pdf' → '중간고사 오답') */
function fileBaseOf_(fn){
  var s = String(fn == null ? '' : fn).trim();
  var ext = fileExtOf_(s);
  return ext ? s.slice(0, s.length - ext.length) : s;
}

/* v81 — 파일 이름 접두 `{학생명}_{YYYY-MM-DD}_`
 *  · 올릴 때: 파일 이름이 `{학생명}_{날짜}_` 로 아직 시작하지 않으면 `{학생명}_{오늘(KST)}_` 를 앞에 붙입니다.
 *  · 이름 변경: 날짜는 ① 파일 이름에 이미 붙은 `{학생명}_{날짜}_` ② uploadedAt ③ 오늘(KST) 순서로 정하고,
 *    편집창에는 접두 라벨(`fvrenpfx`)과 확장자를 뺀 '핵심 내용'만 입력합니다. */

/** 정규식 특수문자를 글자 그대로 찾게 이스케이프 */
function fileEscRe_(s){
  return String(s == null ? '' : s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 파일 이름 접두 — `{학생명}_{YYYY-MM-DD}_` */
function filePrefixOf_(studentName, dateStr){
  return String(studentName == null ? '' : studentName).trim() + '_' + String(dateStr == null ? '' : dateStr).trim() + '_';
}

/** 파일 이름이 `{학생명}_{YYYY-MM-DD}_` 로 시작하면 그 날짜(YYYY-MM-DD), 아니면 '' */
function filePrefixDateOf_(studentName, fn){
  var nm = String(studentName == null ? '' : studentName).trim();
  if (!nm) return '';
  var m = String(fn == null ? '' : fn).trim().match(new RegExp('^' + fileEscRe_(nm) + '_(\\d{4}-\\d{2}-\\d{2})_'));
  return m ? m[1] : '';
}

/** 날짜 문자열에서 YYYY-MM-DD 만 뽑기 — '2026-12-19 07:55' · '2026.12.19' · '2026/12/19' · '2026-12-19T...' */
function fileDateFromStamp_(s){
  var m = String(s == null ? '' : s).match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (!m) return '';
  var mo = parseInt(m[2], 10), da = parseInt(m[3], 10);
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return '';
  return m[1] + '-' + ('0' + mo).slice(-2) + '-' + ('0' + da).slice(-2);
}

/** 오늘 날짜(KST 기준 · 앱의 todayYmd 와 같은 값) — 'YYYY-MM-DD' */
function fileTodayYmd_(){
  try {
    var d = fileDateFromStamp_((typeof todayYmd === 'function') ? todayYmd() : '');
    if (d) return d;
  } catch (e) {}
  var n = new Date();
  return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
}

/** v81 — 이 파일의 접두 날짜: ① 이미 `{학생명}_{날짜}_` 로 시작하면 그 날짜 ② uploadedAt ③ 오늘(KST) */
function filePrefixDate_(f, studentName){
  if (f){
    var d = filePrefixDateOf_(studentName, f.name);
    if (d) return d;
    d = fileDateFromStamp_(f.uploadedAt);
    if (d) return d;
  }
  return fileTodayYmd_();
}

/** v81 — 이름 편집 입력창의 기본값: 파일 이름에서 접두 `{학생명}_{날짜}_` 와 확장자를 뺀 핵심 내용 */
function fileRenameCore_(fn, studentName, dateStr){
  var base = fileBaseOf_(fn);
  var pfx = filePrefixOf_(studentName, dateStr);
  if (pfx.length > 2 && base.indexOf(pfx) === 0) return base.slice(pfx.length);
  return base;
}

/** v81 — 200자 제한(확장자는 잘리지 않게 남깁니다) */
function fileCapName_(fn){
  var s = String(fn == null ? '' : fn).trim();
  if (s.length <= FILE_REN_MAX) return s;
  var ext = fileExtOf_(s);
  if (ext && ext.length < FILE_REN_MAX){
    return s.slice(0, s.length - ext.length).slice(0, FILE_REN_MAX - ext.length).replace(/\s+$/, '') + ext;
  }
  return s.slice(0, FILE_REN_MAX).replace(/\s+$/, '');
}

/** v81 — 올릴 때 파일 이름: 이미 `{학생명}_{YYYY-MM-DD}_` 로 시작하면 그대로, 아니면 `{학생명}_{오늘(KST)}_` 을 앞에 붙입니다. */
function fileAutoName_(studentName, fn){
  var s = String(fn == null ? '' : fn).replace(/[\u0000-\u001f\u007f]/g, '').trim() || '파일';
  if (!filePrefixDateOf_(studentName, s)) s = filePrefixOf_(studentName, fileTodayYmd_()) + s;
  return fileCapName_(s);
}

/** v81 — 입력한 '핵심 내용' → 최종 파일 이름: `{학생명}_{날짜}_{내용}{원래 확장자}`.
 *  · 앞에 실수로 적은 `{학생명}_{YYYY-MM-DD}_` 접두는 떼어 냅니다(중복 없음 · 접두만 적었으면 빈 이름).
 *  · 내용 끝에 확장자를 적었으면 떼어 내고 원래 확장자를 붙입니다(확장자 중복 없음 · 확장자 유지).
 *  · 줄바꿈·제어문자 제거 · 여러 공백 하나로 · trim · 200자 제한(확장자 유지).
 *  · prefix 를 주지 않으면 접두 없이 v80 처럼 확장자만 다듬습니다. */
function fileFinalName_(origName, input, prefix, studentName){
  var s = String(input == null ? '' : input).replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s{2,}/g, ' ').trim();
  var pfx = String(prefix == null ? '' : prefix).replace(/[\u0000-\u001f\u007f]/g, '').trim();
  var nm = String(studentName == null ? '' : studentName).trim();
  if (nm) s = s.replace(new RegExp('^' + fileEscRe_(nm) + '_\\d{4}-\\d{2}-\\d{2}_\\s*'), '');
  if (pfx && s.indexOf(pfx) === 0) s = s.slice(pfx.length);
  s = s.replace(/\s{2,}/g, ' ').trim();
  if (!s) return '';
  var ext = fileExtOf_(origName);
  var tail = ext ? s.match(/\.[a-z0-9]{2,5}$/i) : null;
  if (tail && /[a-z]/i.test(tail[0])) s = s.slice(0, s.length - tail[0].length).replace(/\s+$/, '');
  var room = FILE_REN_MAX - pfx.length - ext.length;
  if (room < 1) room = 1;
  if (s.length > room) s = s.slice(0, room).replace(/\s+$/, '');
  if (!s) return '';
  return pfx + s + ext;
}

/** ✏️ 이름 버튼 — 그 파일 줄을 인라인 입력창으로 바꾸고 접두·확장자를 뺀 핵심 내용으로 채워 포커스합니다.
 *  v81 — 입력창 앞에 고정 접두 라벨(`{학생명}_{YYYY-MM-DD}_`)을 함께 보여 줍니다. */
function fileStartRename(name, id){
  if (!fileVaultOn(S.t) || !id) return;
  var f = fileById_(name, id);
  if (!f) return;
  var dateStr = filePrefixDate_(f, name);
  var pfx = filePrefixOf_(name, dateStr);
  var ext = fileExtOf_(f.name);
  FILE_REN = { id: id, name: name, t: S.t, date: dateStr, prefix: pfx, ext: ext,
    draft: fileRenameCore_(f.name, name, dateStr),
    max: Math.max(1, FILE_REN_MAX - pfx.length - ext.length), focus: true };
  if (S.t === FILE_REN.t && S.current === name) paintFileVault(name);
}

/** 취소 · Esc — 편집창을 닫고 원래 줄로 돌아갑니다(서버 호출 없음). */
function fileCancelRename(name){
  if (!FILE_REN.id) return;
  if (name != null && (S.t !== FILE_REN.t || S.current !== name)) return;
  FILE_REN = {};
  if (S.current === name) paintFileVault(name);
}

/** 저장 · Enter — 저장하는 순간 화면 이름부터 바꾸고(낙관적 UI), 서버가 실패할 때만 prevName 으로 되돌립니다. */
function fileSaveRename(name, id, rawValue){
  if (!fileVaultOn(S.t) || !id) return;
  var t = S.t;
  var f = fileById_(name, id);
  if (!f) return;
  var prevName = f.name;
  var dateStr = (FILE_REN.id === id && FILE_REN.date) ? FILE_REN.date : filePrefixDate_(f, name);
  var pfx = filePrefixOf_(name, dateStr);
  var finalName = fileFinalName_(prevName, rawValue, pfx, name);   // v81 — `{학생명}_{날짜}_{핵심 내용}{원래 확장자}`
  if (!finalName){ toast('파일 이름을 입력해 주세요.', true); return; }   // 빈 이름은 저장하지 않고 편집창을 그대로 둡니다
  if (finalName === prevName){ FILE_REN = {}; if (S.t === t && S.current === name) paintFileVault(name); return; }
  FILE_REN = {};
  f.name = finalName;                              // ① 화면 이름부터 즉시 바꿉니다(서버 응답을 기다리지 않습니다)
  if (S.t === t && S.current === name) paintFileVault(name);
  call('apiStudentFileRename', [id, finalName], function(res){
    if (!res || !res.ok){ fileRenameFailed_(name, id, prevName, t, res && res.message); return; }
    var nm = String((res && res.name) || finalName);
    var cur = fileById_(name, id);
    if (cur && cur.name !== nm){                   // 서버가 다듬은 이름이 다르면 서버 값으로 맞춥니다
      cur.name = nm;
      if (S.t === t && S.current === name) paintFileVault(name);
    }
    toast('파일 이름을 바꿨습니다: ' + nm);
  }, function(err){
    fileRenameFailed_(name, id, prevName, t, err && err.message);
  });
}

/** v80 — 서버가 실패했을 때만(또는 네트워크 오류) 원래 이름으로 되돌리고 오류를 알립니다. */
function fileRenameFailed_(name, id, prevName, t, message){
  var cur = fileById_(name, id);
  if (cur) cur.name = prevName;
  if (S.t === t && S.current === name) paintFileVault(name);
  toast(message || FILE_REN_MSG, true);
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
