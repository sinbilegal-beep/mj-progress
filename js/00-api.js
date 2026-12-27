/* ───────────────────────── 서버 통신 (v72 JSON API) ─────────────────────────
 * 화면(HTML·CSS·JS)은 이 GitHub Pages 에서 열리고, 데이터는 Apps Script 웹앱의 JSON API 로 주고받습니다.
 *  · 보낼 때 : POST + Content-Type: text/plain  → 브라우저가 CORS 사전 요청(preflight)을 보내지 않습니다.
 *  · 서버    : Code.gs 의 doPost 가 { fn, args } 를 받아 같은 이름의 서버 함수를 실행하고 JSON 을 돌려줍니다.
 *  · 인증    : v31 부터 마지막 인자가 접속 토큰입니다(서버가 확인). 토큰이 없거나 만료면 잠금 화면으로 갑니다.
 *  · 실패    : 서버가 낸 오류(server_error)는 예전 google.script.run 의 실패 처리와 같이 fail 쪽으로 보냅니다.
 */
var API_URL = 'https://script.google.com/macros/s/AKfycbx7dLvOeYrwxLIjvsrAe-5Ow1-kMTfNtOb-Z0R6ZRcXO-gnjP28dOit0bxIKiVIefWyGg/exec';

/** 서버에 본문 하나를 POST 하고 글자 그대로 받아 옵니다. cb(오류, 본문) */
function netPost(body, cb){
  function done(err, txt){ cb(err || null, txt); }
  try {
    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body,
      redirect: 'follow'
    }).then(function(res){
      return res.text();
    }).then(function(txt){
      done(null, txt);
    }, function(err){
      done(err || new Error('네트워크 오류'), null);
    });
  } catch (e) {
    done(e, null);
  }
}

/** 서버 함수 하나를 부릅니다 — call('apiSave', [payload], 성공, 실패) */
function call(fn, args, ok, fail){
  var a = (args || []).slice();
  a.push(tokGet());   // v31 — 서버는 마지막 인자로 접속 토큰을 확인합니다
  var body;
  try {
    body = JSON.stringify({ fn: fn, args: a });
  } catch (e) {
    fail ? fail(e) : toast('오류: ' + e, true);
    return;
  }
  netPost(body, function(err, txt){
    if (err){ fail ? fail(err) : toast('오류: ' + (err && err.message ? err.message : err), true); return; }
    var r;
    try {
      r = JSON.parse(txt);
    } catch (e) {
      fail ? fail(e) : toast('오류: 서버 응답을 읽지 못했습니다.', true);
      return;
    }
    if (r && r.ok === false && r.error === 'unauthorized'){ lockNow('세션이 만료되었습니다. 비밀번호를 다시 입력해 주세요.'); return; }
    if (r && r.ok === false && r.error === 'forbidden'){   // v125 — 서버 권한 분리(원장 전용·타 반 차단)
      var eF = new Error(r.message || '이 작업을 할 수 있는 권한이 없습니다.');
      fail ? fail(eF) : toast(eF.message, true);
      return;
    }
    if (r && r.ok === false && r.error === 'server_error'){
      var e2 = new Error(r.message || '서버 오류');
      fail ? fail(e2) : toast('오류: ' + e2.message, true);
      return;
    }
    ok && ok(r);
  });
}
