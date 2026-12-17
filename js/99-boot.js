/* ───────────────────────── 99-boot.js ─────────────────────────
 * 앱 화면과 무관한 껍데기 동작 — 홈 화면 추가 안내(PWA) · 서비스 워커 등록.
 * 학부모 진도표(?p=)는 이 페이지에 오지 않습니다(index.html 이 p.html 로 넘깁니다).
 */
(function () {
  /* ---------- 서비스 워커 (앱을 홈 화면에서 열 때 껍데기를 캐시) ---------- */
  if ('serviceWorker' in navigator && navigator.serviceWorker &&
      typeof navigator.serviceWorker.register === 'function') {
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {}
    });
  }

  /* ---------- 홈 화면 추가 안내 ---------- */
  var standalone = false;
  try {
    standalone = window.matchMedia('(display-mode: standalone)').matches ||
                 window.matchMedia('(display-mode: fullscreen)').matches ||
                 window.navigator.standalone === true;
  } catch (e) { standalone = !!window.navigator.standalone; }
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var isMobile = isIOS || isAndroid || /Mobile/.test(ua);
  var TIP_KEY = 'mj_install_tip_v1';
  var deferredPrompt = null;

  function showTip() {
    var tip = document.getElementById('tip');
    var steps = document.getElementById('tip-steps');
    if (!tip || !steps) return;
    if (isIOS) {
      steps.innerHTML = '<li>Safari 하단의 <b>공유</b> 버튼을 누릅니다.</li>' +
                        '<li><b>홈 화면에 추가</b>를 선택합니다.</li>' +
                        '<li>오른쪽 위 <b>추가</b>를 누르면 끝!</li>';
    } else if (isAndroid) {
      steps.innerHTML = '<li>Chrome 오른쪽 위 <b>⋮</b> 메뉴를 엽니다.</li>' +
                        '<li><b>홈 화면에 추가</b>(또는 <b>앱 설치</b>)를 선택합니다.</li>' +
                        '<li><b>추가</b>를 누르면 바탕화면에 아이콘이 생깁니다.</li>';
    } else {
      steps.innerHTML = '<li>브라우저 주소창 오른쪽의 <b>설치</b> 아이콘 또는 <b>⋮</b> 메뉴를 엽니다.</li>' +
                        '<li><b>앱 설치</b>를 선택하면 바탕화면에 아이콘이 생깁니다.</li>';
    }
    tip.classList.add('show');
  }

  function closeTip() {
    document.getElementById('tip').classList.remove('show');
    try { localStorage.setItem(TIP_KEY, '1'); } catch (e) {}
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var btn = document.getElementById('tip-install');
    if (btn) btn.style.display = 'block';
    if (isMobile && !localStorage.getItem(TIP_KEY) && !standalone) showTip();
  });

  var tipClose = document.getElementById('tip-close');
  var tipInstall = document.getElementById('tip-install');
  if (tipClose) tipClose.addEventListener('click', closeTip);
  if (tipInstall) tipInstall.addEventListener('click', function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () { deferredPrompt = null; closeTip(); });
  });

  // 첫 방문(모바일 브라우저)에서만 안내를 띄운다
  if (!standalone && isMobile && !localStorage.getItem(TIP_KEY)) {
    setTimeout(showTip, 2500);
  }
})();
