/* 70-note.js
 * 📊 개념노트 진도표 모달 — 표 · 문자용 텍스트 · PNG 저장
 */
/* ═════════════════ 📊 개념노트 진도표 (v41) ═════════════════
 * 학원 개념노트 목차(S.bookToc — 서버 `교재목차` 시트)를 기준으로 학생별 단원 진도를 표시하고,
 * 단원을 누를 때마다 예정(□) ↔ 완료(■) 로 바뀌며(v64 — 「진행 중」 단계 없앰) `교재진도` 시트에 저장합니다.
 * 학부모에게 보낼 두 가지를 여기서 만듭니다.
 *   ① 📋 텍스트 표 복사 — 문자·카톡에 그대로 붙여넣는 글
 *   ② 🖼️ 이미지 저장(PNG) — 캔버스에 학원 이름·학생·과목·진행률·단원 표를 그린 카드(2배 해상도)
 * 누적기록에서 단원 이름이 보이면 💬 힌트로 표시하고, 「누적기록으로 자동 채우기」로 한 번에 완료 표시할 수 있습니다.
 * 🔒 교사 메모(rec.memo)는 여기서도 쓰지 않습니다 — 진도·과제 글만 참고합니다.
 * v82 — 각 단원 줄 오른쪽 `🖨️ 세트`: 그 단원 블랭크테스트 · 필수예제 · 다음 순서 단원 개념노트를
 *        서버(apiPrepSetPdfs)가 Drive 에서 찾아 주면 pdf-lib 으로 PDF 1개로 합쳐 인쇄 창을 띄웁니다.
 * v83 — 양면 인쇄용 빈 페이지: 한 자료 묶음(블랭크 · 필수예제)이 홀수 쪽으로 끝나고 다음 자료가 남아 있으면
 *        빈 페이지 1장을 넣어 다음 자료가 새 종이 앞면(홀수 쪽)에서 시작하게 합니다.
 * v131 — 개념노트 모달을 열 때 과목을 「직전 수업 과목」으로 자동 선택합니다(noteAutoSubject):
 *        오늘 줄 글 → 최신 누적기록(최신순으로 [개념노트]·단원 키워드가 맞는 과목) → 교재진도 최근 수정일시 → 예전 최다 언급 순.
 */
var NOTE = { open: false, name: '', subject: '', busy: 0, touched: false,
  fromInput: false, auto: {}, rowEl: {}, dirty: {}, drawT: 0, savedT: 0, seq: 0, applied: 0,
  today: true, bulk: false };
// v42 — fromInput: 「오늘의 수업 입력」에서 열었는지 · auto: 이번에 자동으로 적은 단원
// v44 — rowEl: 단원 줄 요소(부분 갱신용) · dirty: 아직 저장하지 않은 변경 {'과목|순번':{s,k,st,prev}}
//       drawT: 미리보기 다시 그리기 타이머(로컬 전용) · savedT: 「✓ 저장됨」 지우기 타이머
// v46 — today: 「📋 오늘 진도에 적기」 스위치(열 때마다 ON) · bulk: 「⚡ 여기까지 일괄 완료」 스위치(열 때마다 OFF)
// v64 — 「진행 중」 단계를 없앴습니다: 누르면 예정 ↔ 완료 (한 번 누르면 바로 완료)
var NOTE_ROW_TITLE = '누를 때마다 예정 ↔ 완료 (모달을 닫을 때 한꺼번에 저장됩니다)';
var NOTE_ST = {
  todo: { mark: '□', label: '예정' },
  done: { mark: '■', label: '완료' }
};
var NOTE_FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';

function noteToc(){
  var t = S.bookToc;
  if (!t || !t.subjects || !t.subjects.length) return { subjects: [], units: {} };
  return t;
}
function noteSubjects(){ return (noteToc().subjects || []).slice(); }
function noteUnits(subject){ return ((noteToc().units || {})[subject]) || []; }
/** 선생님→학생→과목 진도 map (make=true 면 없을 때 만들어 돌려줍니다) */
function noteProgMap(teacher, name, subject, make){
  if (!S.bookProg) S.bookProg = {};
  if (!make){
    var a = ((S.bookProg[teacher] || {})[name] || {})[subject];
    return a || {};
  }
  var tm = S.bookProg[teacher] || (S.bookProg[teacher] = {});
  var sm = tm[name] || (tm[name] = {});
  return sm[subject] || (sm[subject] = {});
}
/** v64 — 상태는 예정(todo) / 완료(done) 두 가지뿐입니다.
 *  예전에 저장된 'ing'(진행 중)는 아직 완료 전이므로 예정으로 보이고, 한 번 누르면 완료가 됩니다. */
function noteStatusOf(name, subject, no){
  var s = noteProgMap(S.t, name, subject, false)[String(no)] || 'todo';
  return s === 'done' ? 'done' : 'todo';
}
function noteNext(st){ return st === 'done' ? 'todo' : 'done'; }
function noteStatusText(st){ return (NOTE_ST[st] || NOTE_ST.todo).label; }
function noteStatusMark(st){ return (NOTE_ST[st] || NOTE_ST.todo).mark; }
function noteStats(name, subject){
  var units = noteUnits(subject), done = 0;
  units.forEach(function(u){
    if (noteStatusOf(name, subject, u.no) === 'done') done++;
  });
  var total = units.length;
  return { total: total, done: done, todo: total - done, pct: total ? Math.round(done * 100 / total) : 0 };
}
function noteDateStr(){ return String(S.today || ymd(new Date())).replace(/-/g, '.'); }
/** v43 — 이 과목을 「가장 최근에 기록한 과목」으로 기억합니다 (문자 진도율의 지금 과목) */
function noteTouchAt(teacher, name, subject, at){
  if (!at) return;
  var tm = S.bookProgAt || (S.bookProgAt = {});
  var sm = tm[teacher] || (tm[teacher] = {});
  var um = sm[name] || (sm[name] = {});
  um[subject] = String(at);
}

/* ── v43 · 📩 학부모 문자에 넣는 개념노트 진도율 ────────────────
 * 「오늘의 수업 입력」에서 이미 기록해 둔 단원 진도(`교재진도`)를 그대로 읽어 한 줄로 만듭니다.
 *   ① 완료가 있으면        「공통수학1 5/9단원 완료 (56%)」
 *   ② v64 — 「진행 중」 단계가 없어져서 완료한 단원이 없으면 기록이 없는 것으로 봅니다(null).
 * 기록이 하나도 없는 학생은 null 이고, 문자 카드에는 줄·진도율 칩·이미지 버튼이 모두 나오지 않습니다.
 * 🔒 교사 메모는 여기서도 쓰지 않습니다(단원 진도 상태만 봅니다). */
/** 그 학생의 교재진도 기록이 있는 과목 (교재목차 순서) */
function noteProgSubjects(name){
  var out = [];
  noteSubjects().forEach(function(s){
    if (Object.keys(noteProgMap(S.t, name, s, false)).length) out.push(s);
  });
  return out;
}
/** 문자의 「지금 과목」 — 가장 최근에 기록한 과목.
 *  v52 — ① 아직 다 끝나지 않은(`pct < 100`) 과목이 하나라도 있으면 100% 완료한 과목보다 **그 과목들**을 먼저 봅니다
 *           (이미 끝난 옛 교재가 「지금」으로 보이지 않게. 그중 최근 수정일시 순).
 *         ② 모두 100%이거나 수정일시가 같으면 `>=` 로 비교해 **교육부과정상 뒤(상위) 과목**이 남게 합니다
 *           (예: 공통수학1·공통수학2가 둘 다 22/22·100%면 공통수학2).
 *         ③ 수정일시가 없을 때는 기록이 많은 과목 → 순번이 높은 과목 순서로 고릅니다. */
function noteRateSubject(name){
  var subs = noteProgSubjects(name);
  if (subs.length < 2) return subs[0] || '';
  var at = ((S.bookProgAt || {})[S.t] || {})[name] || {};
  function atOf(s){ return String(at[s] == null ? '' : at[s]); }
  var open = subs.filter(function(s){ return noteStats(name, s).pct < 100; });   // v52 — 진행 중 과목 먼저
  var pool = open.length ? open : subs;
  var best = pool[0], bestAt = '';
  pool.forEach(function(s){ var v = atOf(s); if (v >= bestAt){ bestAt = v; best = s; } });   // v52 — 동점이면 뒤(상위) 과목
  var tie = pool.filter(function(s){ return atOf(s) === bestAt; });
  var pick = best, pickN = -1, pickHigh = -1;
  tie.forEach(function(s){
    var keys = Object.keys(noteProgMap(S.t, name, s, false)), high = 0;
    keys.forEach(function(k){ high = Math.max(high, Number(k) || 0); });
    if (keys.length > pickN || (keys.length === pickN && high >= pickHigh)){   // v52 — >= 로 동점이면 상위 과목
      pick = s; pickN = keys.length; pickHigh = high;
    }
  });
  return pick;
}
/** 그 학생의 진도율 — {subject, stats, text} 또는 null(기록 없음) */
function noteRateOf(name){
  var subj = noteRateSubject(name);
  if (!subj) return null;
  var st = noteStats(name, subj);
  if (!st.done) return null;                      // v64 — 완료한 단원이 있어야 진도율 줄을 만듭니다(진행 중 단계 없음)
  var text = subj + ' ' + st.done + '/' + st.total + '단원 완료 (' + st.pct + '%)';
  return { subject: subj, stats: st, text: text };
}
/** 문자 본문에 들어가는 한 줄 — 기록이 없는 학생은 '' (이모지·느낌표 없이) */
function noteRateLine(name){
  var r = noteRateOf(name);
  return r ? '• 개념노트 : ' + r.text : '';
}

/* ── v45 · 🔗 학생 전용 진도표 웹 링크 ────────────────────────────
 * 서버가 HMAC 으로 만든 학생별 토큰(S.noteLinks)을 붙여 학부모가 여는 읽기 전용 주소를 만듭니다.
 * 학부모는 0529 비밀번호 없이 그 학생 한 명의 진도표만 봅니다(주소를 아는 사람만).
 * 문자에는 **보내고 싶을 때만** 카드의 「🔗 진도표 링크」 칩을 눌러 한 줄을 넣습니다(기본 OFF).
 * v122 — 토큰에 열람 만료 시각(exp)이 들어갑니다: "{exp}.{sig32}" · exp 0 = 상시.
 *        🔗 진도표 링크를 켜면 기간 칩(3일 / 7일(기본) / 30일 / 상시)이 나오고,
 *        기간을 바꾸면 그 학생 문자 본문의 링크가 곧바로 새 토큰으로 바뀝니다.
 *        토큰은 서버(apiParentLink)가 지금 시각 기준으로 새로 발급합니다(S.pvLinks).
 *        기간 없던 구 영구 토큰(32자)은 서버에서 일괄 만료됩니다.
 */
var PV_URL = 'https://sinbilegal-beep.github.io/mj-progress/p.html';   // v75 — 새 링크는 p.html?p=토큰 으로 바로 (기존 /?p= 도 호환)
var PV_DAYS = [3, 7, 30, 0];                  // v122 — 열람 기간 선택지(일) · 0 = 상시
var PV_DAYS_LBL = { '3': '3일', '7': '7일', '30': '30일', '0': '상시' };
function noteTokenOf(name){
  var t = (S.noteLinks || {})[S.t] || {};
  return String(t[name] == null ? '' : t[name]);
}
/** v122 — 토큰에서 만료 시각(초) 꺼내기 — 구 영구 토큰(exp 없음)·형식 오류는 -1 */
function pvTokExp(tok){
  var m = String(tok == null ? '' : tok).trim().toLowerCase().match(/^(\d{1,12})\.[0-9a-f]{32}$/);
  return m ? Number(m[1]) : -1;
}
/** v122 — 아직 살아 있는 토큰인지 — 상시(0)는 언제나 true · 구 영구 토큰·만료는 false */
function pvTokAlive(tok, nowMs){
  var e = pvTokExp(tok);
  if (e === 0) return true;
  if (e < 0) return false;
  return ((nowMs == null ? Date.now() : nowMs) / 1000) <= e;
}
/** v122 — 지금(KST)부터 days 일 뒤 23:59:59 의 epoch 초 (서버 pvExpForDays_ 와 같은 계산) */
function pvExpOfDays(days, nowMs){
  var d = Number(days) || 0;
  if (d <= 0) return 0;
  var kst = new Date((nowMs == null ? Date.now() : nowMs) + 9 * 3600 * 1000);
  return Math.floor(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + d, 14, 59, 59) / 1000);
}
/** v122 — 만료 시각(초) → 화면 표시 — 같은 해면 'MM.DD', 해가 다르면 'YYYY.MM.DD' */
function pvExpLabel(exp){
  var e = Number(exp) || 0;
  if (e <= 0) return '';
  var d = new Date(e * 1000 + 9 * 3600 * 1000), now = new Date(Date.now() + 9 * 3600 * 1000);
  var p2 = function(n){ return (n < 10 ? '0' : '') + n; };
  var s = d.getUTCFullYear() + '.' + p2(d.getUTCMonth() + 1) + '.' + p2(d.getUTCDate());
  return (d.getUTCFullYear() === now.getUTCFullYear()) ? s.slice(5) : s;
}
/** v122 — 그 학생·기간의 진도표 토큰 (S.pvLinks — apiParentLink 가 준 것). 없거나 만료면 '' */
function pvLinkTok(name, days){
  var t = (S.pvLinks || {})[S.t] || {};
  var o = t[name] || {};
  var tk = String(o[String(days)] == null ? '' : o[String(days)]);
  return pvTokAlive(tk) ? tk : '';
}
/** v122 — 서버가 준 기간별 토큰(links: {'3':{token}…} 또는 토큰 문자열)을 S.pvLinks 에 담습니다 */
function pvLinkStore(teacher, name, links){
  if (!links || typeof links !== 'object') return;
  var m = S.pvLinks || (S.pvLinks = {});
  var t = m[teacher] || (m[teacher] = {});
  var o = t[name] || (t[name] = {});
  Object.keys(links).forEach(function(d){
    var v = links[d];
    var tk = (v && typeof v === 'object') ? v.token : v;
    if (tk) o[String(d)] = String(tk);
  });
}
/** v122 — 이 학생 문자의 진도표 링크 열람 기간(일) — 기본 7일 */
function msgLinkDaysOf(name, date){
  var m = S.msgLinkDays || {};
  var v = m[msgKeyOf(date, name)];
  return (v === 0 || v === 3 || v === 30 || v === 7) ? v : 7;
}
/** v122 — 그 학생의 학부모용 진도표 주소 — 그 문자에 고른 기간의 토큰. 없으면 '' */
function noteLinkUrl(name, date){
  var d = (date === undefined) ? 7 : msgLinkDaysOf(name, date);
  var tk = pvLinkTok(name, d);
  return tk ? PV_URL + '?p=' + tk : '';
}
/** v122 — 링크 줄 끝에 붙이는 열람 기간 안내 — ' (1월 2일까지 열람 가능)' · 상시면 '' */
function pvLinkDaysNote(tok){
  var e = pvTokExp(tok);
  if (!(e > 0)) return '';
  var d = new Date(e * 1000 + 9 * 3600 * 1000);        // Asia/Seoul 기준
  return ' (' + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일까지 열람 가능)';
}
/** 문자 본문에 들어가는 한 줄 — 주소가 없으면 '' */
function noteLinkLine(name, date){
  var u = noteLinkUrl(name, date);
  if (!u) return '';
  return '• 상세 진도표 : ' + u + pvLinkDaysNote(u.slice(u.indexOf('?p=') + 3));
}
/** 저장 응답(res.link)으로 받은 토큰을 그 선생님·학생 자리에 기억해 둡니다 */
function noteSetLink(teacher, name, token){
  if (!token) return;
  var m = S.noteLinks || (S.noteLinks = {});
  var t = m[teacher] || (m[teacher] = {});
  t[name] = String(token);
}
/** 이 학생 문자에 상세 진도표 링크 줄을 넣을지 — 기본 OFF, 칩을 누르면 켜짐 */
function msgLinkOn(name, date){
  var m = S.msgLink || {};
  return m[msgKeyOf(date, name)] === 1;
}
/** 카드의 「🔗 진도표 링크」 칩 — 교재진도 기록과 토큰이 모두 있는 학생에게만 나옵니다 */
function noteLinkChipHtml(name, date){
  if (!noteTokenOf(name) || !noteRateOf(name)) return '';
  var on = msgLinkOn(name, date);
  var tip = on
    ? ('누르면 이 학생 문자에서 학부모용 진도표 주소 줄을 뺍니다 — ' + (noteLinkUrl(name, date) || ''))
    : '누르면 이 학생 문자에 학부모용 진도표 주소 줄을 넣습니다. 넣은 뒤 열람 기간(3일 · 7일 · 30일 · 상시)을 고릅니다';
  return '<button type="button" class="chipsch' + (on ? ' on' : '') + '" data-mlink="1" aria-pressed="' +
    (on ? 'true' : 'false') + '" title="' + esc(tip) + '">' + (on ? '🔗 진도표 링크 포함' : '🔗 진도표 링크') + '</button>';
}
/** v122 — 🔗 진도표 링크를 켰을 때만 보이는 기간 선택 칩 (3일 / 7일(기본) / 30일 / 상시) */
function noteLinkDaysHtml(name, date){
  if (!noteTokenOf(name) || !noteRateOf(name) || !msgLinkOn(name, date)) return '';
  var cur = msgLinkDaysOf(name, date);
  return '<div class="mlinkdays" role="group" aria-label="진도표 링크 열람 기간">' +
    '<span class="mldlbl">열람 기간</span>' +
    PV_DAYS.map(function(d){
      var on = (d === cur);
      return '<button type="button" class="chipsch mld' + (on ? ' on' : '') + '" data-mldays="' + d + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
        ' title="' + esc(d === 0 ? '기한 없이 계속 열람할 수 있는 링크' : ('지금부터 ' + d + '일 뒤 23:59까지 열람할 수 있는 링크 — ~' + pvExpLabel(pvExpOfDays(d)) + '까지')) + '">' + PV_DAYS_LBL[String(d)] + '</button>';
    }).join('') +
    '</div>';
}
var PVBUSY = {};       // v122 — 같은 카드의 토큰 요청이 겹치지 않게
/** v122 — 서버에서 그 학생의 기간별 진도표 토큰(3·7·30·0)을 받아 S.pvLinks 에 담습니다. cb(true) 이면 바로 쓸 수 있음 */
function pvEnsureLinks(name, date, cb){
  var t = S.t, d = msgLinkDaysOf(name, date);
  if (pvLinkTok(name, d)){ if (cb) cb(true); return; }
  call('apiParentLink', [{ teacher: t, student: name, days: d }], function(res){
    if (!res || !res.ok){
      toast((res && res.message) ? res.message : (name + ' 학부모 진도표 링크를 만들지 못했습니다.'), true);
      if (cb) cb(false);
      return;
    }
    pvLinkStore(t, name, res.links);
    if (res.token && res.days !== undefined){          // links 가 없는 응답도 대비
      var mm = S.pvLinks || (S.pvLinks = {}); var tt = mm[t] || (mm[t] = {}); var oo = tt[name] || (tt[name] = {});
      oo[String(res.days)] = String(res.token);
    }
    if (cb) cb(true);
  }, function(){
    toast(name + ' 학부모 진도표 링크를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.', true);
    if (cb) cb(false);
  });
}

/** v73 — 개념노트 지연 묶음이 아직 도착하지 않았을 때 카드에 보여 주는 안내 칩.
 *  받은 뒤에는 빈 문자열(진도율 칩·링크 칩이 그 자리에 나옵니다). 도착하면 nlazyPaint 가 카드를 다시 그립니다. */
function noteLazyChipHtml(){
  if (nlazyReady()) return '';
  var err = (S.noteLazy === 'error');
  return '<button type="button" class="chipsch" disabled title="' +
    (err ? '개념노트 정보를 불러오지 못했습니다 — 학부모 문자 탭을 다시 열면 다시 시도합니다'
         : '개념노트 진도율·학부모 진도표 링크를 불러오는 중입니다…') + '">' +
    (err ? '📊 개념노트 다시 불러오기' : '📊 개념노트 불러오는 중…') + '</button>';
}

/* ── 누적기록 ↔ 단원 이름 맞추기 ── */
function noteNorm(s){
  return String(s == null ? '' : s).toLowerCase()
    .replace(/[ⅠⅡⅢⅣⅤⅥ]/g, '')
    .replace(/[\s\u00a0·・,，.\/\\()\[\]{}\-–—_'"“”‘’~!?]/g, '');
}
var NOTE_STOP = { '여러': 1, '가지': 1, '그': 1, '및': 1, '연산': 1, '활용': 1, '관계': 1, '뜻': 1,
  '법칙': 1, '정의': 1, '성질': 1, '그래프': 1, '방정식': 1, '부등식': 1, '함수': 1, '수학': 1 };
/** 단원 이름에서 꼬리말을 뺀 줄기 — '다항식의 연산' → '다항식', '도형의 이동' → '도형' */
function noteStem(n){
  return String(n)
    .replace(/(?:과|와)$/, '')
    .replace(/(?:의|과|와)?(?:그)?(?:연산|방정식|부등식|그래프|이동|활용|합)$/, '');
}
/* 교과서·문제집에서 더 자주 쓰는 말 (중단원 이름만으로는 안 걸리는 것) */
var NOTE_ALIAS = {
  '여러 가지 방정식과 부등식': ['고차방정식', '삼차방정식', '사차방정식', '연립이차방정식', '이차부등식', '절댓값부등식', '연립일차부등식'],
  '합의 법칙과 곱의 법칙': ['합의법칙', '곱의법칙', '경우의수'],
  '도형의 이동': ['평행이동', '대칭이동'],
  '수학적 귀납법': ['귀납법'],
  '도함수의 활용': ['극대', '극소', '평균값정리', '접선의방정식'],
  '정적분의 활용': ['정적분과넓이', '속도와거리']
};
/** 중단원 이름 → 누적기록에서 찾을 말들 (전체 이름 + 과/와로 나뉜 부분 + 줄기 + 익힌 말) */
function noteKeywords(mid){
  var out = [];
  var add = function(n){
    if (n && n.length >= 2 && !NOTE_STOP[n] && out.indexOf(n) < 0) out.push(n);
  };
  var full = noteNorm(mid);
  add(full);
  String(mid || '').split(/\s*(?:과|와|·|,|\/)\s*/).forEach(function(p){
    var n = noteNorm(p);
    add(n);
    add(noteStem(n));
  });
  add(noteStem(full));
  var al = NOTE_ALIAS[String(mid == null ? '' : mid).trim()] || [];
  al.forEach(function(a){ add(noteNorm(a)); });
  return out;
}
function noteRecordText(name){
  var list = S.idx[name] || [], buf = [];
  for (var i = 0; i < list.length; i++){ buf.push(list[i].content || ''); buf.push(list[i].note || ''); }
  return noteNorm(buf.join(' '));
}
/** 누적기록에 이름이 나오는 단원 — {순번: 1} */
function noteHints(name, subject){
  var text = noteRecordText(name), out = {};
  if (!text) return out;
  noteUnits(subject).forEach(function(u){
    var ks = noteKeywords(u.mid);
    for (var i = 0; i < ks.length; i++){
      if (text.indexOf(ks[i]) >= 0){ out[String(u.no)] = 1; break; }
    }
  });
  return out;
}
/* ── v131 — 개념노트 모달을 열 때 「직전 수업 과목」 자동 선택 ────────────────
 * 예전 noteAutoSubject 는 누적기록 전체에서 단원 키워드가 가장 많이 언급된 과목을 골라
 * 옛날 과목(딴 곳)이 최근 과목보다 많이 나오면 그 옛 과목으로 열렸습니다.
 * 이제는 순서대로 — ① 오늘 줄(오늘 진도 입력)에 적힌 과목/단원 ② 최근 누적기록을 최신순으로 훑어
 * 가장 최근에 나온 [개념노트] 또는 단원 키워드가 맞는 과목 ③ 교재진도(bookProgAt · bookUnitAt)의
 * 가장 최근 수정일시가 있는 과목 ④ (그것도 없을 때만) 예전처럼 많이 언급된 과목 → 진도 있는 과목 → 첫 과목.
 */
/** 글 안에서 과목 이름·단원 이름이 맞는 과목 찾기 — [개념노트] 줄 우선 → 과목 이름(긴 이름 먼저) → 단원 키워드가 가장 많이 맞는 과목. 없으면 '' */
function noteSubjectMatch(text, subs){
  var raw = String(text == null ? '' : text), t = noteNorm(raw);
  if (!t) return '';
  subs = subs || noteSubjects();
  if (!subs.length) return '';
  /* 과목 이름이 그대로 나오면 — '대수(심화)' 가 '대수' 보다 먼저 (긴 이름 먼저) */
  var byLen = subs.slice().sort(function(a, b){ return noteNorm(b).length - noteNorm(a).length; });
  for (var i = 0; i < byLen.length; i++){
    var ns = noteNorm(byLen[i]);
    if (ns.length >= 2 && t.indexOf(ns) >= 0) return byLen[i];
  }
  /* 단원 이름 키워드가 가장 많이 맞는 과목 (동점이면 더 긴 키워드가 맞은 과목) */
  var best = '', bn = 0, bl = 0;
  subs.forEach(function(s){
    var n = 0, long = 0;
    noteUnits(s).forEach(function(u){
      var ks = noteKeywords(u.mid), hit = false;
      for (var j = 0; j < ks.length; j++){
        if (ks[j].length >= 2 && t.indexOf(ks[j]) >= 0){ hit = true; if (ks[j].length > long) long = ks[j].length; }
      }
      if (hit) n++;
    });
    if (n > bn || (n === bn && n > 0 && long > bl)){ bn = n; bl = long; best = s; }
  });
  return best;
}
/** 글 안에서 과목 찾기 — `[개념노트]` 로 시작하는 줄이 있으면 그 줄을 먼저 봅니다 */
function noteSubjectInText(text){
  var s = String(text == null ? '' : text);
  if (!s.trim()) return '';
  var lines = s.split(/\r?\n/), i, hit;
  for (i = 0; i < lines.length; i++){
    if (lines[i].trim().indexOf(NOTE_TODAY_TAG) === 0){
      hit = noteSubjectMatch(lines[i].replace(NOTE_TODAY_TAG, ' '));
      if (hit) return hit;
    }
  }
  return noteSubjectMatch(s);
}
/** 그 학생 오늘 줄의 오늘 진도 입력 글 (화면 textarea 값 → 저장된 기록 → 초안) */
function noteTodayText(name){
  try {
    var tr = (typeof rowByName === 'function') ? rowByName(name) : null;
    if (tr){
      var ta = tr.querySelector('td.today textarea');
      if (ta && String(ta.value || '').trim()) return String(ta.value);
    }
    var rec = (typeof recOn === 'function') ? recOn(name, S.date, '') : null;
    if (rec && String(rec.content || '').trim()) return String(rec.content);
    var d = (S.drafts || {})[k2(S.date, name)];
    if (d && String(d.content || '').trim()) return String(d.content);
  } catch(e){}
  return '';
}
/** 최근 누적기록(날짜 내림차순 — S.idx)을 최신순으로 훑어 처음 맞는 과목 — 오늘 이후 날짜는 건너뜀 */
function noteHistSubject(name){
  var list = (S.idx && S.idx[name]) || [];
  for (var i = 0; i < list.length; i++){
    var r = list[i];
    if (!r) continue;
    if (S.date && r.date && String(r.date) > String(S.date)) continue;
    var hit = noteSubjectInText(r.content) || noteSubjectInText(r.note);
    if (hit) return hit;
  }
  return '';
}
/** 교재진도(bookProgAt) · 단원 완료일시(bookUnitAt) 중 가장 최근 수정일시가 있는 과목 */
function noteLatestProgSubject(name, subs){
  var at = ((S.bookProgAt || {})[S.t] || {})[name] || {};
  var un = ((S.bookUnitAt || {})[S.t] || {})[name] || {};
  var best = '', bt = '';
  subs.forEach(function(s){
    var v = String(at[s] == null ? '' : at[s]);
    var um = un[s] || {};
    Object.keys(um).forEach(function(k){ var x = String(um[k] || ''); if (x > v) v = x; });
    if (v && v > bt){ bt = v; best = s; }
  });
  return best;
}
/** 학생의 「직전 수업 과목」 — ① 오늘 줄 글 ② 최신 누적기록 ③ 교재진도 최근 수정 ④ 예전처럼 많이 언급 → 진도 → 첫 과목 */
function noteAutoSubject(name){
  var subs = noteSubjects();
  if (!subs.length) return '';
  if (name){
    var hit = noteSubjectInText(noteTodayText(name));
    if (hit && subs.indexOf(hit) >= 0) return hit;
    hit = noteHistSubject(name);
    if (hit && subs.indexOf(hit) >= 0) return hit;
    hit = noteLatestProgSubject(name, subs);
    if (hit) return hit;
  }
  var best = '', n = 0;
  subs.forEach(function(s){
    var c = Object.keys(noteHints(name, s)).length;
    if (c > n){ n = c; best = s; }
  });
  if (best) return best;
  n = 0;
  subs.forEach(function(s){
    var c = Object.keys(noteProgMap(S.t, name, s, false)).length;
    if (c > n){ n = c; best = s; }
  });
  return best || subs[0] || '';
}

/* ── ① 문자·카톡에 붙여넣을 텍스트 표 ── */
function noteText(name, subject){
  var st = noteStats(name, subject), units = noteUnits(subject);
  var out = '[엠앤제이수학학원] ' + name + ' 학생 ' + subject + ' 진도 현황 (' +
    st.done + '/' + st.total + '단원 · ' + st.pct + '%)';
  out += '\n기준일 ' + noteDateStr();
  units.forEach(function(u){
    var s = noteStatusOf(name, subject, u.no);
    out += '\n' + noteStatusMark(s) + ' ' + u.no + '. ' + u.mid + ' [' + noteStatusText(s) + ']';
  });
  return out;
}

/* ── ② 캔버스 이미지 — v57 · 1안 「모던 미니멀 로드맵」 ────────────────
 * 학부모에게 보내는 진도표 한 장 — A4 로드맵(2안)·학부모 링크(v49)와 같은 결.
 *   ① 머리 — 학원명 · 「개념노트 학습 로드맵」 · 학생명 · 과목 · 기준일 + 오른쪽 진도율 배지(68% · 15/22단원 완료)
 *   ② 진행 트랙 — 단원 수만큼 칸을 나눠 완료(청록→블루)·예정(연회색)  (v64 — 진행 중 단계 없앰)
 *   ③ 「최근 완료한 단원」 포커스 카드 — 마지막으로 완료한 단원, 없으면 아직 시작 전
 *   ④ 대단원별 2열 로드맵 스텝 — 소제목 + 달성률 배지, 단원 카드는 완료/예정 두 모양
 *   ⑤ 꼬리말 — 학원명·기준일 + 범례(완료·예정)
 * 글자 폭을 실제로 재서(measureText) 줄 수·칸 높이·캔버스 높이를 그때그때 계산합니다 — 겹침·잘림 0.
 * 미리보기·「🖼️ 이미지 저장(PNG)」·「🖼️ 이미지 복사」가 모두 이 그림 하나(2배율)를 씁니다.
 * 🔒 교사 메모는 여기서도 그리지 않습니다(단원 상태·완료 날짜만).
 */
var NOTE_CV = { w: 760, pad: 30, gap: 12, rowMin: 46, lineH: 15.5, nameSz: 12.8, scale: 2 };
var NOTE_CV_COL = ['#0e9f6e', '#2563eb', '#7c5cf0', '#e0a33c', '#0ea5a0', '#d97706', '#0f766e', '#9333ea'];

/** 대단원별 묶음 — `교재목차`의 대단원(major)으로 나눕니다. 없으면 전체를 한 묶음으로. */
function noteGroups(subject){
  var out = [], cur = null;
  noteUnits(subject).forEach(function(u){
    var mj = String(u.major == null ? '' : u.major).trim() || '전체 단원';
    if (!cur || cur.major !== mj){ cur = { major: mj, units: [] }; out.push(cur); }
    cur.units.push(u);
  });
  return out;
}
/** 지금 위치 — 마지막으로 완료한 단원 → (없으면) 첫 단원(state 'none'). v64 — 진행 중 단계 없음 */
function noteFocusUnit(name, subject){
  var units = noteUnits(subject), done = null;
  units.forEach(function(u){
    if (noteStatusOf(name, subject, u.no) === 'done') done = u;
  });
  if (done) return { unit: done, state: 'done' };
  return { unit: units[0] || null, state: 'none' };
}
/** 단원을 완료한 날 — 서버가 주는 `bookUnitAt` {선생님:{학생:{과목:{순번:'YYYY-MM-DD HH:mm'}}}}. 없으면 ''. */
function noteUnitAt(name, subject, no){
  try {
    var tm = (S.bookUnitAt || {})[S.t] || {};
    var sm = tm[name] || {};
    var um = sm[subject] || {};
    var v = String(um[String(no)] == null ? '' : um[String(no)]);
    return v ? v.slice(0, 10) : '';
  } catch(e){ return ''; }
}
/** 'YYYY-MM-DD' → 'YYYY.MM.DD' (없으면 '') */
function noteDateDot(v){ v = String(v == null ? '' : v); return v ? v.slice(0, 10).replace(/-/g, '.') : ''; }

/** 글꼴이 없는 곳(검사기)에서 쓰는 **보수적** 어림폭 — 한글 1.02em · 영문 0.62em · 숫자 0.60em · 공백 0.34em */
function noteEstW(s, size){
  s = String(s == null ? '' : s);
  var w = 0;
  for (var i = 0; i < s.length; i++){
    var ch = s.charAt(i), c = s.charCodeAt(i);
    if (c === 32) w += 0.34;
    else if (c < 128) w += (/[0-9]/.test(ch) ? 0.60 : 0.62);
    else w += 1.02;
  }
  return w * size;
}
/** 캔버스에 실제로 재기 (없으면 어림폭) */
function noteMeasW(g, txt, size, weight){
  var s = String(txt == null ? '' : txt);
  if (!g || typeof g.measureText !== 'function') return noteEstW(s, size);
  try { g.font = (weight || 700) + ' ' + size + 'px ' + NOTE_FONT; } catch(e){}
  var m = g.measureText(s);
  return (m && typeof m.width === 'number') ? m.width : noteEstW(s, size);
}
function noteRoundRect(g, x, y, w, h, r){
  var rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}
/** 한 줄에 맞게 말줄임 (넘치면 …) */
function noteFit(g, text, maxW){
  var s = String(text == null ? '' : text);
  return noteClip(g ? function(t){ return noteMeasW(g, t, 13, 700); } : null, s, 13, 700, maxW);
}
function noteClip(meas, txt, size, weight, maxW){
  var s = String(txt == null ? '' : txt);
  var M = function(t){ return meas ? meas(t, size, weight) : noteEstW(t, size); };
  if (M(s) <= maxW) return s;
  var cut = s;
  while (cut.length > 1 && M(cut + '…') > maxW) cut = cut.slice(0, -1);
  return cut + '…';
}
/** 최대 2줄로 나누기 — 공백 자리에서 고르게, 없으면 글자 수로. 둘째 줄도 넘치면 말줄임. */
function noteWrap2(meas, txt, size, weight, maxW){
  var s = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
  var M = function(t){ return meas ? meas(t, size, weight) : noteEstW(t, size); };
  if (!s) return [''];
  if (M(s) <= maxW) return [s];
  var best = -1, bestDiff = 1e9, idx = -1;
  while ((idx = s.indexOf(' ', idx + 1)) >= 0){
    var a = s.slice(0, idx), b = s.slice(idx + 1);
    if (!a || !b) continue;
    var wa = M(a), wb = M(b);
    if (wa > maxW || wb > maxW) continue;
    var d = Math.abs(wa - wb);
    if (d < bestDiff){ bestDiff = d; best = idx; }
  }
  if (best > 0) return [s.slice(0, best), s.slice(best + 1)];
  var cut2 = s.length;
  while (cut2 > 1 && M(s.slice(0, cut2)) > maxW) cut2--;
  var l1 = s.slice(0, cut2), l2 = s.slice(cut2);
  if (!l2) return [l1];
  return [l1, noteClip(meas, l2, size, weight, maxW)];
}

/** 캔버스 배치 계산 — 글자 폭 meas(없으면 어림폭)로 줄 수·칸 높이·전체 높이를 정합니다.
 *  그리기(noteCvPaint)는 여기서 나온 좌표만 씁니다. */
function noteCanvasLayout(name, subject, meas){
  var W = NOTE_CV.w, PAD = NOTE_CV.pad, CW = W - PAD * 2, GAP = NOTE_CV.gap;
  var COLW = Math.floor((CW - GAP) / 2);
  var units = noteUnits(subject), st = noteStats(name, subject), groups = noteGroups(subject);
  var focus = noteFocusUnit(name, subject);
  var M = function(t, size, weight){ return meas ? meas(t, size, weight) : noteEstW(t, size); };
  var L = { w: W, h: 0, scale: NOTE_CV.scale, pad: PAD, cw: CW, colw: COLW,
    units: units, stats: st, groups: groups, groupCount: groups.length, cells: [], secs: [], empty: !units.length };

  // ① 머리
  L.hd = { rule: 6, lab: 30, name: 86, meta: 112 };
  L.badge = { x: W - PAD - 138, y: 34, w: 138, h: 88 };
  L.name = noteClip(meas, name, 34, 800, L.badge.x - 16 - PAD);
  L.subj = noteClip(meas, subject, 11.5, 800, CW - 160 - 200);
  L.subjPill = { x: PAD, y: L.hd.meta - 14, w: M(L.subj, 11.5, 800) + 20, h: 20 };

  // ② 진행 트랙 패널
  var pn = L.panel = { x: PAD, y: 138, w: CW, h: 94 };
  pn.headY = pn.y + 27; pn.capY = pn.y + 76;
  var n = units.length, tx = pn.x + 18, tw = pn.w - 36, tg = n > 24 ? 3 : 4;
  var sw = n ? (tw - tg * (n - 1)) / n : tw;
  pn.track = { x: tx, y: pn.y + 42, h: 14, w: tw, segs: units.map(function(u, i){
    return { x: tx + i * (sw + tg), w: sw, st: noteStatusOf(name, subject, u.no), no: u.no };
  }) };

  // ③ 「최근 완료한 단원」 포커스 카드 (v64 — 진행 중 단계 없음)
  var fcY = pn.y + pn.h + 16;
  var fc = L.focus = { x: PAD, y: fcY, w: CW, h: 118, state: focus.state,
    label: focus.state === 'done' ? '최근 완료한 단원' : '아직 시작 전',
    major: '', unit: '', meta: '' };
  if (focus.unit){
    var at = noteDateDot(noteUnitAt(name, subject, focus.unit.no));
    fc.major = noteClip(meas, focus.unit.major || '', 11, 800, CW - 48);
    fc.unit = noteClip(meas, String(focus.unit.no) + '. ' + focus.unit.mid, 21, 800, CW - 48);
    fc.meta = focus.state === 'done' ? (at ? '완료 ' + at : '최근 완료한 단원') : '아직 시작 전';
  } else {
    fc.unit = '단원 정보가 없습니다';
    fc.meta = '교재목차 시트를 확인해 주세요';
  }

  // ④ 대단원별 2열 로드맵
  var sy = fcY + fc.h + 22;
  if (L.empty){
    L.emptyBox = { x: PAD, y: sy, w: CW, h: 84 };
    L.footY = sy + 84 + 26;
    L.h = L.footY + 34;
    return L;
  }
  groups.forEach(function(grp, gi){
    var gDone = 0;
    grp.units.forEach(function(u){
      if (noteStatusOf(name, subject, u.no) === 'done') gDone++;
    });
    var total = grp.units.length, pct = total ? Math.round(gDone * 100 / total) : 0;
    var txt = gDone + '/' + total + ' 완료' + (pct >= 100 || pct <= 0 ? '' : ' · ' + pct + '%');
    var kind = gDone >= total ? 'full' : (gDone ? 'part' : 'none');
    var bw = M(txt, 10, 800) + 20;
    var bx = W - PAD - bw;
    var sec = { y: sy, major: grp.major, gi: gi,
      dot: NOTE_CV_COL[gi % NOTE_CV_COL.length],
      title: noteClip(meas, grp.major, 12, 800, bx - (PAD + 18) - 16),
      titleX: PAD + 18, titleY: sy + 21,
      badge: { x: bx, y: sy + 5, w: bw, h: 20, txt: txt, kind: kind },
      rows: [] };
    var ry = sy + 34;
    for (var i = 0; i < grp.units.length; i += 2){
      var pair = [grp.units[i], grp.units[i + 1] || null];
      var made = pair.map(function(u, ci){ return u ? noteCellBox(u, ci, ry, name, subject, COLW, PAD, GAP, M) : null; });
      var need = NOTE_CV.rowMin;
      made.forEach(function(c){ if (c && c.need > need) need = c.need; });
      var rowH = Math.ceil(need);
      made.forEach(function(c){ if (c) noteCellFit(c, rowH); });
      sec.rows.push(made);
      made.forEach(function(c){ if (c) L.cells.push(c); });
      ry += rowH + 8;
    }
    sec.bottom = ry - 8;
    L.secs.push(sec);
    sy = ry + 14;
  });
  L.footY = sy + 4;
  L.h = L.footY + 34;
  return L;
}
/** 단원 카드 하나의 좌표·줄 — 높이는 줄에서 정해집니다(noteCellFit). */
function noteCellBox(u, col, rowY, name, subject, COLW, PAD, GAP, M){
  var st = noteStatusOf(name, subject, u.no);
  var x = PAD + col * (COLW + GAP);
  var c = { x: x, y: rowY, w: COLW, no: u.no, mid: u.mid, state: st,
    cx: x + 24, r: 9, nameX: x + 64, lines: [], date: '', need: NOTE_CV.rowMin };
  if (st === 'done') c.date = noteDateDot(noteUnitAt(name, subject, u.no));
  var nameMax = x + COLW - 12 - c.nameX;
  c.lines = noteWrap2(M, String(u.no) === '' ? u.mid : u.mid, NOTE_CV.nameSz, 700, nameMax);
  c.need = 9 + c.lines.length * NOTE_CV.lineH + (c.date ? 12 : 0) + 7;
  return c;
}
/** 줄 높이가 정해진 뒤 카드 안 글자 위치를 잡습니다. */
function noteCellFit(c, rowH){
  c.h = rowH;
  c.nameBase = c.y + 9 + 11.5;
  c.dateBase = c.nameBase + (c.lines.length - 1) * NOTE_CV.lineH + 12.5;
  c.cy = c.y + 17;
}

/* ── 그리기 도우미 (없는 API 는 조용히 건너뜁니다 — 검사기·옛 브라우저) ── */
function noteCvGrad(g, x0, y0, x1, y1, stops){
  if (!g || typeof g.createLinearGradient !== 'function') return null;
  try {
    var lg = g.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) lg.addColorStop(stops[i][0], stops[i][1]);
    return lg;
  } catch(e){ return null; }
}
function noteCvRR(g, x, y, w, h, r, fill, stroke, lw, dash){
  g.beginPath(); noteRoundRect(g, x, y, w, h, r);
  if (fill){ g.fillStyle = fill; g.fill(); }
  if (stroke && typeof g.stroke === 'function'){
    if (typeof g.save === 'function') g.save();
    if (dash && typeof g.setLineDash === 'function') g.setLineDash(dash);
    g.lineWidth = lw || 1; g.strokeStyle = stroke; g.stroke();
    if (dash && typeof g.setLineDash === 'function') g.setLineDash([]);
    if (typeof g.restore === 'function') g.restore();
  }
}
function noteCvCircle(g, cx, cy, r){ noteRoundRect(g, cx - r, cy - r, r * 2, r * 2, r); }
function noteCvDot(g, cx, cy, r, fill){ g.beginPath(); noteCvCircle(g, cx, cy, r); g.fillStyle = fill; g.fill(); }
function noteCvRing(g, cx, cy, r, color, lw){
  if (typeof g.stroke !== 'function') return;
  if (typeof g.save === 'function') g.save();
  g.beginPath(); noteCvCircle(g, cx, cy, r);
  g.lineWidth = lw || 1.5; g.strokeStyle = color; g.stroke();
  if (typeof g.restore === 'function') g.restore();
}
function noteCvText(g, txt, x, y, size, weight, color, align){
  g.font = (weight || 700) + ' ' + size + 'px ' + NOTE_FONT;
  g.fillStyle = color;
  if (align) g.textAlign = align;
  g.fillText(String(txt == null ? '' : txt), x, y);
  if (align) g.textAlign = 'left';
}
/** 자간을 준 작은 라벨 (letterSpacing 이 없는 캔버스용) */
function noteCvSpaced(g, txt, x, y, size, weight, color, sp){
  var s = String(txt == null ? '' : txt), cur = x;
  g.font = (weight || 800) + ' ' + size + 'px ' + NOTE_FONT;
  g.fillStyle = color;
  for (var i = 0; i < s.length; i++){
    g.fillText(s.charAt(i), cur, y);
    cur += noteMeasW(g, s.charAt(i), size, weight) + sp;
  }
  return cur - x;
}
function noteCvSpacedW(g, txt, size, weight, sp){
  var s = String(txt == null ? '' : txt), w = 0;
  for (var i = 0; i < s.length; i++) w += noteMeasW(g, s.charAt(i), size, weight) + sp;
  return Math.max(0, w - sp);
}

/** 미리보기 캔버스에 학원 카드를 그립니다. 캔버스가 없는 환경(검사기)에서는 false. */
function noteDraw(){ return noteDrawInto($('#noteCanvas'), NOTE.name, NOTE.subject); }
/** 주어진 캔버스에 그 학생·과목의 진도표 카드를 그립니다 (v43 — 문자 카드의 바로 저장도 같은 그림) */
function noteDrawInto(cv, name, subject){
  if (!cv || typeof cv.getContext !== 'function') return false;
  var g = null;
  try { g = cv.getContext('2d'); } catch(e){ g = null; }
  if (!g) return false;
  try {
    var meas = function(txt, size, weight){ return noteMeasW(g, txt, size, weight); };
    var L = noteCanvasLayout(name, subject, meas), s = L.scale;
    cv.width = L.w * s; cv.height = L.h * s;
    if (g.setTransform) g.setTransform(s, 0, 0, s, 0, 0);
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, L.w, L.h);
    noteCvPaint(g, L, name, subject);
    return true;
  } catch(e2){ return false; }
}
/** 카드 한 장을 그립니다 — 좌표는 모두 noteCanvasLayout 이 정해 둔 값입니다. */
function noteCvPaint(g, L, name, subject){
  var W = L.w, PAD = L.pad, CW = L.cw, st = L.stats;

  // ① 위 그린→블루 띠
  g.fillStyle = noteCvGrad(g, 0, 0, W, 0,
    [[0, '#10b981'], [0.36, '#0ea5a0'], [1, '#2563eb']]) || '#0ea5a0';
  g.fillRect(0, 0, W, L.hd.rule);

  // ② 머리 — 학원명 · M&J MATH ACADEMY  |  개념노트 학습 로드맵
  noteCvText(g, '엠앤제이수학학원', PAD, L.hd.lab, 12, 800, '#0f1a2b');
  var hw = noteMeasW(g, '엠앤제이수학학원', 12, 800);
  g.fillStyle = '#ccd6e2'; g.fillRect(PAD + hw + 10, L.hd.lab - 9, 1, 11);
  noteCvSpaced(g, 'M&J MATH ACADEMY', PAD + hw + 20, L.hd.lab, 8.5, 700, '#8a97a9', 1.6);
  var tag = '개념노트 학습 로드맵';
  var tagW = noteCvSpacedW(g, tag, 9.5, 800, 1.4);
  noteCvSpaced(g, tag, W - PAD - tagW, L.hd.lab, 9.5, 800, '#98a4b6', 1.4);

  // ③ 이름 · 과목 알약 · 기준일
  noteCvText(g, L.name, PAD, L.hd.name, 34, 800, '#0f1a2b');
  noteCvRR(g, L.subjPill.x, L.subjPill.y, L.subjPill.w, L.subjPill.h, 10, '#eef2f8');
  noteCvText(g, L.subj, L.subjPill.x + 10, L.hd.meta, 11.5, 800, '#33455c');
  noteCvText(g, '기준일 ' + noteDateStr(), L.subjPill.x + L.subjPill.w + 12, L.hd.meta, 11, 700, '#748196');

  // ④ 진도율 배지 (오른쪽 위)
  var bd = L.badge, bm = bd.x + bd.w / 2;
  noteCvRR(g, bd.x, bd.y, bd.w, bd.h, 16, '#e9eef6');
  var lab = '진도율', labW = noteCvSpacedW(g, lab, 8.5, 800, 2);
  noteCvSpaced(g, lab, bm - labW / 2, bd.y + 20, 8.5, 800, '#8a97a9', 2);
  noteCvText(g, st.pct + '%', bm, bd.y + 53, 25, 800, '#0f1a2b', 'center');
  noteCvText(g, st.done + ' / ' + st.total + '단원 완료', bm, bd.y + 73, 9.5, 700, '#5d6f88', 'center');

  // ⑤ 진행 현황 패널 + 단원 수만큼의 트랙
  var pn = L.panel;
  noteCvRR(g, pn.x, pn.y, pn.w, pn.h, 16, '#f7f9fc', '#e8edf4', 1);
  noteCvText(g, '진행 현황', pn.x + 18, pn.headY, 12.5, 800, '#0f1a2b');
  var phw = noteMeasW(g, '진행 현황', 12.5, 800);
  noteCvSpaced(g, 'PROGRESS', pn.x + 18 + phw + 9, pn.headY, 8.5, 800, '#a7b3c2', 2);
  noteCvText(g, '완료 ' + st.done + ' · 예정 ' + st.todo,
    pn.x + pn.w - 18, pn.headY, 10, 700, '#748196', 'right');

  var tr = pn.track;
  var doneGrad = noteCvGrad(g, tr.x, 0, tr.x + tr.w, 0,
    [[0, '#10b981'], [0.45, '#16a394'], [1, '#2563eb']]);
  tr.segs.forEach(function(sg){
    var rr = Math.min(4, sg.w / 2);
    if (sg.st === 'done'){
      noteCvRR(g, sg.x, tr.y, sg.w, tr.h, rr, doneGrad || '#12a184');
    } else {
      noteCvRR(g, sg.x, tr.y, sg.w, tr.h, rr, '#e3e9f2');
    }
  });
  noteCvText(g, '각 칸 = 1개 단원', pn.x + 18, pn.capY, 9, 600, '#a1adbd');
  noteCvText(g, '단원 ' + st.total + '개 · 대단원 ' + L.groupCount + '개',
    pn.x + pn.w - 18, pn.capY, 9, 600, '#a1adbd', 'right');

  // ⑥ 「최근 완료한 단원」 포커스 카드 (v64 — 진행 중 단계 없음)
  var fc = L.focus;
  var tone = fc.state === 'done'
    ? { fill: noteCvGrad(g, fc.x, fc.y, fc.x + fc.w, fc.y + fc.h, [[0, '#f0faf5'], [0.62, '#f6fcf9'], [1, '#fbfefd']]) || '#f4fbf7',
        stroke: '#c9e9da', accent: '#0e9f6e', label: '#0b8a63', major: '#3f8c72', unit: '#12233f', meta: '#4c7f6d' }
    : { fill: '#f7f9fc', stroke: '#e8edf4', accent: '#c3cddb', label: '#8592a6', major: '#98a4b6', unit: '#5d6f88', meta: '#98a4b6' };
  noteCvRR(g, fc.x, fc.y, fc.w, fc.h, 16, tone.fill, tone.stroke, 1);
  noteCvRR(g, fc.x + 1, fc.y + 12, 5, fc.h - 24, 3, tone.accent);
  noteCvDot(g, fc.x + 25, fc.y + 26.5, 3.5, tone.accent);
  noteCvSpaced(g, fc.label, fc.x + 35, fc.y + 30, 10, 800, tone.label, 1.4);
  if (fc.major) noteCvText(g, fc.major, fc.x + 22, fc.y + 52, 11, 800, tone.major);
  noteCvText(g, fc.unit, fc.x + 22, fc.y + 84, 21, 800, tone.unit);
  noteCvText(g, fc.meta, fc.x + 22, fc.y + 106, 10.5, 700, tone.meta);

  // ⑦ 대단원별 2열 로드맵
  if (L.empty){
    var eb = L.emptyBox;
    noteCvRR(g, eb.x, eb.y, eb.w, eb.h, 14, '#fbfcfe', '#e7ecf3', 1, [4, 4]);
    noteCvText(g, '교재목차 시트에 이 과목 단원이 없습니다.', eb.x + 20, eb.y + 34, 12.5, 700, '#7d8a9c');
    noteCvText(g, '교재목차 탭에 과목·순번·대단원·중단원을 한 줄씩 적으면 여기에 로드맵이 그려집니다.',
      eb.x + 20, eb.y + 58, 10.5, 600, '#a7b3c2');
  } else {
    L.secs.forEach(function(sec){
      // 소제목 — 점 · 이름 · 점선 · 달성률 배지
      noteCvRR(g, sec.titleX - 16, sec.titleY - 9, 8, 8, 2.5, sec.dot);
      noteCvText(g, sec.title, sec.titleX, sec.titleY, 12, 800, '#2e3f58');
      var tw2 = noteMeasW(g, sec.title, 12, 800);
      var lx0 = sec.titleX + tw2 + 10, lx1 = sec.badge.x - 10;
      if (lx1 > lx0 + 6){
        for (var dx = lx0; dx < lx1; dx += 6){
          g.fillStyle = '#dfe6ef';
          g.fillRect(dx, sec.titleY - 4, Math.min(3, lx1 - dx), 1);
        }
      }
      var kb = sec.badge;
      var kc = kb.kind === 'full' ? { bg: '#e9f9f1', tx: '#0b8a63', ln: '#c7ecd9' }
        : (kb.kind === 'part' ? { bg: '#fdf3e1', tx: '#a2650a', ln: '#f3dfba' }
          : { bg: '#eef1f6', tx: '#8592a6', ln: '#e3e9f2' });
      noteCvRR(g, kb.x, kb.y, kb.w, kb.h, 10, kc.bg, kc.ln, 1);
      noteCvText(g, kb.txt, kb.x + kb.w / 2, kb.y + 14, 10, 800, kc.tx, 'center');
      // 단원 카드
      sec.rows.forEach(function(row){
        row.forEach(function(c){ if (c) noteCvCell(g, c); });
      });
    });
  }

  // ⑧ 꼬리말 — 학원명·기준일 + 범례
  var fy = L.footY;
  g.fillStyle = '#e9eef4'; g.fillRect(PAD, fy, CW, 1);
  noteCvText(g, '엠앤제이수학학원 · ' + noteDateStr() + ' 기준', PAD, fy + 22, 9.5, 600, '#98a4b6');
  var lg = [{ st: 'done', t: '완료' }, { st: 'todo', t: '예정' }];   // v64 — 진행 중 단계 없음
  var rx = W - PAD;
  for (var i = lg.length - 1; i >= 0; i--){
    var tW = noteMeasW(g, lg[i].t, 9.5, 700);
    rx -= tW;
    noteCvText(g, lg[i].t, rx, fy + 22, 9.5, 700, '#98a4b6');
    rx -= 12;
    if (lg[i].st === 'done') noteCvDot(g, rx + 3, fy + 18.5, 3.5, '#12a184');
    else noteCvRing(g, rx + 3, fy + 18.5, 3.5, '#cbd5e1', 1.5);
    rx -= 22;
  }
}
/** 단원 카드 하나 — 완료(체크·에메랄드) / 예정(점선·빈 원). v64 — 진행 중 단계 없음 */
function noteCvCell(g, c){
  var done = c.state === 'done';
  var fill = done ? '#f6fcf9' : '#fbfcfe';
  var line = done ? '#d8eede' : '#e8edf4';
  noteCvRR(g, c.x, c.y, c.w, c.h, 10, fill, line, 1, done ? null : [4, 4]);
  // 상태 원
  if (done){
    noteCvDot(g, c.cx, c.cy, c.r, noteCvGrad(g, c.cx, c.cy - c.r, c.cx, c.cy + c.r, [[0, '#10b981'], [1, '#2f6ed8']]) || '#12a184');
    noteCvText(g, '✓', c.cx, c.cy + 4, 10.5, 800, '#ffffff', 'center');
  } else {
    noteCvRing(g, c.cx, c.cy, c.r, '#d7dfe9', 1.5);
  }
  // 번호 · 이름
  noteCvText(g, String(c.no), c.nameX - 8, c.nameBase, 10, 800, done ? '#3f9d78' : '#a7b3c2', 'right');
  var nc = done ? '#26343f' : '#7d8a9c';
  var nw = done ? 700 : 600;
  c.lines.forEach(function(ln, i){
    noteCvText(g, ln, c.nameX, c.nameBase + i * NOTE_CV.lineH, NOTE_CV.nameSz, nw, nc);
  });
  if (c.date) noteCvText(g, c.date + ' 완료', c.nameX, c.dateBase, 9, 700, '#6fae95');
}

/* ── 모달 ── */
function noteOpen(name, subject, src){
  if (!name) return;
  /* v73 — 개념노트 지연 묶음(목차·진도·링크)이 아직 없으면 먼저 받아 온 뒤 엽니다.
     받아 오는 동안은 안내만 하고, 도착하면(nlazyFinish) 이 함수를 다시 불러 모달을 엽니다. */
  if (!nlazyReady()){
    if (S.noteLazy !== 'busy') toast('개념노트 정보를 불러오는 중입니다…');
    nlazyEnsure(function(ok){
      if (ok) noteOpen(name, subject, src);
      else noteLoadThen(name, subject, src);      // 지연 응답에 실패하면 옛 apiNoteBook 경로로 한 번 더
    });
    return;
  }
  var subs = noteSubjects();
  if (!subs.length){ noteLoadThen(name, subject, src); return; }
  NOTE.open = true;
  NOTE.name = name;
  NOTE.touched = false;
  NOTE.fromInput = (src === 'input');   // v42 — 「오늘의 수업 입력」에서 열면 오늘 진도 칸에 함께 적습니다
  NOTE.today = true;                    // v46 — 「📋 오늘 진도에 적기」는 열 때마다 ON
  NOTE.bulk = false;                    // v46 — 「⚡ 여기까지 일괄 완료」는 열 때마다 OFF
  NOTE.auto = {};
  NOTE.dirty = {};                     // v44 — 새로 열면 저장할 변경은 없습니다
  NOTE.rowEl = {};
  NOTE.savedT = 0;
  NOTE.subject = (subject && subs.indexOf(subject) >= 0) ? subject : noteAutoSubject(name);
  notePrepReset();      // v82 — 새로 열면 수업준비 결과 바를 지웁니다
  var box = $('#noteModal');
  if (box) box.classList.remove('hidden');
  noteEnsureHist(name);
  noteRender();
}
/** 목차를 아직 못 받았으면 서버에서 한 번 받아 옵니다. */
function noteLoadThen(name, subject, src){
  call('apiNoteBook', [S.t], function(res){
    if (res && res.ok){
      if (res.bookToc) S.bookToc = res.bookToc;
      if (res.bookProg) S.bookProg = res.bookProg;
      if (res.bookProgAt) S.bookProgAt = res.bookProgAt;      // v43
      if (res.bookUnitAt) S.bookUnitAt = res.bookUnitAt;      // v57 — 단원별 완료 날짜
      if (res.noteLinks){ S.noteLinks = S.noteLinks || {}; S.noteLinks[res.teacher || S.t] = res.noteLinks; }   // v45
      if (S.bookToc && S.bookToc.subjects && S.bookToc.subjects.length){
        S.noteLazy = 'ready'; nlazyCacheSet();   // v73 — 다음에는 서버를 다시 부르지 않게 기기에 저장
      }
    }
    if (noteSubjects().length) noteOpen(name, subject, src);
    else toast('교재목차 시트에 과목·단원이 없습니다. 시트에 목차를 넣어 주세요.', true);
  }, function(){ toast('개념노트 목차를 불러오지 못했습니다.', true); });
}
/* v44 — 닫을 때 한 번만 저장합니다.
 * 모달이 열려 있는 동안 단원을 아무리 많이 눌러도 서버와 통신하지 않고(S.noteProg·화면만 즉시 갱신),
 * 닫는 순간(`✕`·배경 클릭·Esc)에 바뀐 단원만 모아 apiNoteProgressBatch 1회로 보냅니다. */
function noteClose(){
  if (!NOTE.open) return;
  NOTE.open = false;
  if (NOTE.drawT){ try { clearTimeout(NOTE.drawT); } catch(e){} NOTE.drawT = 0; }
  NOTE.rowEl = {};
  var box = $('#noteModal');
  if (box) box.classList.add('hidden');
  notePrepReset();      // v82 — 수업준비 합본 결과 바 정리
  noteFlush();          // 실제로 바뀐 게 없으면 호출조차 하지 않습니다
}
function noteEnsureHist(name){
  if (!S.slim || S.histFull[S.t]) return;
  fetchHist(name, 'all', function(){
    if (!NOTE.open || NOTE.name !== name) return;
    if (!NOTE.touched) NOTE.subject = noteAutoSubject(name);
    NOTE.histDone = 1;
    noteRender();
  });
}
/* ── v46 · 모달 위 스위치 두 개 ─────────────────────────────────
 * ① 「📋 오늘 진도에 적기」 (열 때마다 ON) — 「오늘의 수업 입력」에서 연 모달에만 나옵니다.
 *    ON  이면 단원을 누를 때 그 학생의 「오늘 진도 입력」 칸에 «[개념노트] 과목 중단원» 을 보태고,
 *    OFF 이면 진도표 상태만 바꾸고 오늘 진도 칸은 건드리지 않습니다.
 *    「🔍 학생별 진도 조회」에서 연 모달(fromInput=false)은 오늘 진도 칸이 없어 스위치를 감춥니다.
 * ② 「⚡ 여기까지 일괄 완료」 (열 때마다 OFF) — 켜고 단원(k)을 누르면 그 과목의 1~k단원을 한 번에 「완료」로
 *    채웁니다. 일괄 완료로 채운 단원은 오늘 진도 칸에 적지 않고, 한 번 적용하면 실수로 다음 단원까지
 *    덮지 않도록 스스로 OFF 로 돌아간 뒤 「1~k단원 완료 반영 · 닫을 때 저장」을 보여 줍니다.
 * 화면만 즉시 바꾸고 서버 저장은 v44 그대로 모달을 닫을 때 apiNoteProgressBatch 1회입니다. */
/** 두 스위치와 안내 줄을 지금 상태에 맞춰 칠합니다 (모달을 다시 그리지 않음) */
function noteOptPaint(){
  var t = $('#noteTodayTog'), b = $('#noteBulkTog'), m = $('#noteOptMsg');
  var inInput = !!NOTE.fromInput;
  if (t){
    t.classList.toggle('hidden', !inInput);          // 조회에서 열면 오늘 진도 칸이 없습니다
    t.classList.toggle('on', !!NOTE.today);
    t.setAttribute('aria-pressed', NOTE.today ? 'true' : 'false');
  }
  if (b){
    b.classList.toggle('on', !!NOTE.bulk);
    b.setAttribute('aria-pressed', NOTE.bulk ? 'true' : 'false');
  }
  if ($('#noteBody')) $('#noteBody').classList.toggle('bulk', !!NOTE.bulk);
  if (m){
    m.className = 'noptmsg' + ((NOTE.bulk || !NOTE.today) ? ' amber' : '');
    if (NOTE.bulk){
      m.innerHTML = '원하는 단원을 누르면 <b>1번부터 그 단원까지</b> 한꺼번에 「완료」로 채웁니다 · 오늘 진도 칸에는 적지 않습니다';
    } else if (!inInput || !NOTE.today){
      m.innerHTML = '진도표에만 기록됩니다 · 오늘 진도 칸 제외';
    } else {
      m.innerHTML = '오늘 진도 칸에도 함께 적힙니다';
    }
  }
}
/** 모달 아래 안내 — 스위치 상태에 따라 문구가 바뀝니다 */
function noteHintPaint(){
  var el = $('#noteHint');
  if (!el) return;
  var hN = Object.keys(noteHints(NOTE.name, NOTE.subject)).length;
  var tail = '';
  if (NOTE.fromInput){
    tail = NOTE.today
      ? ' <span class="nfillhint">📋 오늘 진도 칸에도 함께 적힙니다</span>'
      : ' <span class="nopthint">📋 오늘 진도 칸 제외 — 진도표에만 기록됩니다</span>';
  }
  el.innerHTML = (hN ? '💬 ' + hN + '개 단원 이름이 누적기록에 있습니다.' : '단원을 누르면 예정 ↔ 완료로 바뀝니다.') + tail;
}
function noteRender(){
  if (!NOTE.open) return;
  var name = NOTE.name, subs = noteSubjects();
  var subj = NOTE.subject;
  if (subs.indexOf(subj) < 0) subj = NOTE.subject = subs[0] || '';
  if ($('#noteWho')) $('#noteWho').innerHTML = esc(name) + (schTagHtml(name) ? ' ' + schTagHtml(name) : '');
  var chips = subs.map(function(s){
    return '<button type="button" class="nsub' + (s === subj ? ' on' : '') + '" data-nsub="' + esc(s) + '">' + esc(s) + '</button>';
  }).join('');
  if ($('#noteSubj')) $('#noteSubj').innerHTML = chips;
  var st = noteStats(name, subj);
  if ($('#noteRate')) $('#noteRate').innerHTML = '전체 <b>' + st.total + '</b>단원 중 <b>' + st.done + '</b>단원 완료 · <b>' +
    st.pct + '%</b>';
  if ($('#noteBar')) $('#noteBar').style.width = st.pct + '%';
  var hints = noteHints(name, subj);
  var html = '', lastMajor = null;
  noteUnits(subj).forEach(function(u){
    if (u.major !== lastMajor){
      lastMajor = u.major;
      html += '<div class="nsec">' + esc(u.major || '단원') + '</div>';
    }
    var s2 = noteStatusOf(name, subj, u.no);
    /* v82 — 단원 줄(완료 토글) 옆에 `🖨️ 세트` 버튼(수업준비 합본 PDF). 버튼을 눌러도 단원 상태는 바뀌지 않습니다 */
    html += '<div class="nrowwrap">' +
      '<button type="button" class="nrow ' + s2 + '" data-nkey="' + u.no + '"' +
      ' title="' + NOTE_ROW_TITLE + '">' +
      '<span class="nmk">' + noteStatusMark(s2) + '</span>' +
      '<span class="nno">' + u.no + '</span>' +
      '<span class="nnm">' + esc(u.mid) + '</span>' +
      (hints[String(u.no)] ? '<span class="nhintb" title="누적기록에 이 단원 이름이 나옵니다">💬</span>' : '') +
      (u.page ? '<span class="npg">p.' + esc(u.page) + '</span>' : '') +
      '<span class="nst">' + noteStatusText(s2) + '</span>' +
      '</button>' +
      '<button type="button" class="nprep" data-nprep="' + u.no + '"' +
        ' title="' + esc('수업준비 세트 — 이 단원 블랭크테스트 · 필수예제 · 다음 단원 개념노트를 PDF 1개로 합쳐 인쇄합니다') + '">🖨️ 세트</button>' +
      '</div>';
  });
  if (!noteUnits(subj).length) html = '<div class="nphempty">교재목차 시트에 이 과목 단원이 없습니다.</div>';
  if ($('#noteBody')) $('#noteBody').innerHTML = html;
  NOTE.rowEl = noteRowMap();            // v44 — 클릭할 때 그 줄만 고칠 수 있게 요소를 모아 둡니다
  var hN = Object.keys(hints).length;
  noteHintPaint();                      // v46 — 스위치 상태에 맞는 안내
  noteOptPaint();                       // v46 — 스위치 두 개·안내 줄
  noteQuickPaint();                     // v88 — ⏱️ 최근 뽑은 단원 · ➡️ 다음 단원 빠른 선택 칩
  if ($('#noteAuto')) $('#noteAuto').classList.toggle('hidden', !hN);
  noteSaveStatus();
  noteDraw();
}
/* ── v44 · 0ms 화면 갱신 도우미 ────────────────────────────────────
 * 클릭 한 번에 모달 전체를 다시 그리지 않고, 그 줄의 클래스·표시·라벨과 위 요약만 고칩니다.
 * 무거운 PNG 미리보기는 클릭이 멈춘 뒤(400ms)에만 다시 그리고, 서버와는 닫을 때 한 번만 통신합니다. */
/** 지금 모달에서 아직 저장하지 않은 변경 수 — {과목|순번: {s,k,st,prev}} */
function noteDirtyCount(){ return Object.keys(NOTE.dirty || {}).length; }
/** #noteBody 의 단원 줄 요소 — {순번: element} (v82 — 줄이 .nrowwrap 안의 .nrow 로 들어갑니다) */
function noteRowMap(){
  var box = $('#noteBody'), out = {};
  if (!box) return out;
  var els = (box.querySelectorAll ? box.querySelectorAll('[data-nkey]') : []);
  for (var i = 0; i < els.length; i++){
    var el = els[i];
    if (el && el.dataset && el.dataset.nkey != null && el.dataset.nkey !== '') out[String(el.dataset.nkey)] = el;
  }
  return out;
}
/** 한 줄만 상태에 맞춰 고칩니다 (전체 다시 그리기 없음) */
function notePaintRow(key, st){
  var row = (NOTE.rowEl || {})[String(key)];
  if (!row) return false;
  row.className = 'nrow ' + st;
  var mk = row.querySelector ? row.querySelector('.nmk') : null;
  if (mk) mk.textContent = noteStatusMark(st);
  var lab = row.querySelector ? row.querySelector('.nst') : null;
  if (lab) lab.textContent = noteStatusText(st);
  return true;
}
/** 위쪽 진도율 요약·막대만 고칩니다 */
function notePaintStats(){
  if (!NOTE.open || !NOTE.name || !NOTE.subject) return;
  var st = noteStats(NOTE.name, NOTE.subject);
  if ($('#noteRate')) $('#noteRate').innerHTML = '전체 <b>' + st.total + '</b>단원 중 <b>' + st.done + '</b>단원 완료 · <b>' +
    st.pct + '%</b>';
  if ($('#noteBar')) $('#noteBar').style.width = st.pct + '%';
  noteSaveStatus();
  noteDrawLater();
}
/** 모달 아래 작은 저장 상태 — «변경 N건 · 닫으면 저장» / «저장 중…» / «✓ 저장됨» */
function noteSaveStatus(txt){
  var el = $('#noteSave');
  if (!el) return;
  var n = noteDirtyCount();
  var s = (txt == null) ? (n ? '변경 ' + n + '건 · 닫으면 저장' : '닫을 때 자동 저장') : txt;
  el.textContent = s;
  el.className = 'nsave' + (!s ? '' : (/실패/.test(s) ? ' bad' : (/저장 중/.test(s) ? ' busy' : (/저장됨/.test(s) ? ' ok' : ' on'))));
}
/** 미리보기 PNG는 클릭이 멈춘 뒤 400ms에 한 번만 다시 그립니다 (서버 통신 없음) */
function noteDrawLater(){
  if (typeof setTimeout !== 'function') return;
  if (NOTE.drawT){ try { clearTimeout(NOTE.drawT); } catch(e){} }
  NOTE.drawT = setTimeout(function(){
    NOTE.drawT = 0;
    if (NOTE.open) noteDraw();
  }, 400);
}
/** 단원 한 줄 누름 — 예정 ↔ 완료 (v64 — 한 번 누르면 바로 완료)
 *  v46 — 「⚡ 여기까지 일괄 완료」가 켜져 있으면 1번부터 그 단원까지 채웁니다. */
function noteTap(key){
  if (NOTE.bulk){ noteBulkFill(key); return; }
  var cur = noteStatusOf(NOTE.name, NOTE.subject, key);
  noteApply(key, noteNext(cur), true);   // v42 — 손으로 누른 단원은 「오늘 진도」에도 적습니다
}
/** v46 — 「📋 오늘 진도에 적기」 스위치 */
function noteTodayToggle(){
  if (!NOTE.fromInput) return;
  NOTE.today = !NOTE.today;
  noteOptPaint();
  noteHintPaint();
  toast(NOTE.today ? '📋 오늘 진도 칸에도 함께 적습니다.' : '📋 진도표에만 기록합니다 · 오늘 진도 칸 제외');
}
/** v46 — 「⚡ 여기까지 일괄 완료」 스위치 (켜고 끄기만, 채우지는 않음) */
function noteBulkToggle(){
  NOTE.bulk = !NOTE.bulk;
  noteOptPaint();
  if (NOTE.bulk) toast('⚡ 여기까지 일괄 완료 — 원하는 단원을 누르면 1번부터 그 단원까지 「완료」로 채웁니다.');
}
/** v46 — 1번부터 key 번 단원까지 한 번에 「완료」 (오늘 진도 칸은 건드리지 않음)
 *  화면·메모리만 즉시 바꾸고 저장은 닫을 때 한 번(v44). 적용 뒤에는 스스로 OFF 로 돌아갑니다. */
function noteBulkFill(key){
  if (!NOTE.open) return;
  var name = NOTE.name, subj = NOTE.subject, teacher = S.t;
  var target = Number(key) || 0;
  if (!target) return;
  var map = noteProgMap(teacher, name, subj, true), dirty = NOTE.dirty || (NOTE.dirty = {});
  var changed = 0;
  noteUnits(subj).forEach(function(u){
    var n = Number(u.no) || 0;
    if (!n || n > target) return;
    var k = String(u.no), prev = map[k] || 'todo';
    if (prev === 'done') return;
    map[k] = 'done';
    var dk = subj + '|' + k, rec = dirty[dk];
    if (rec && rec.prev === 'done') delete dirty[dk];
    else dirty[dk] = { s: subj, k: k, st: 'done', prev: rec ? rec.prev : prev };
    notePaintRow(k, 'done');
    changed++;
  });
  NOTE.bulk = false;                    // 한 번 적용하면 스스로 OFF — 다음 단원까지 덮지 않게
  noteOptPaint();
  notePaintStats();
  noteSaveStatus(changed ? '1~' + target + '단원 완료 반영 · 닫을 때 저장' : undefined);
  toast(changed
    ? '1~' + target + '단원을 「완료」로 채웠습니다 · 모달을 닫을 때 저장됩니다'
    : '1~' + target + '단원은 이미 모두 「완료」입니다.');
}
/* ── v42 「오늘의 수업 입력」 칸 채우기 / v43 [개념노트] 표시 ─────────────
 * 「📊 진도표」 모달을 「오늘의 수업 입력」 학생 줄에서 열었을 때만 동작합니다.
 * 단원을 완료로 바꾸면(v64 — 한 번 누르면 바로 완료) 그 학생의 「오늘 진도 입력」 칸에 «[개념노트] 과목 중단원» 을 더하고,
 * 예정으로 되돌리면 이번에 자동으로 적은 단원만 뺍니다(직접 쓴 글은 건드리지 않습니다).
 * v43 — 이미 «[개념노트] …» 줄이 있으면 **같은 형식(그 줄)** 에 「 / 단원」으로 이어 붙입니다.
 * 이미 적혀 있는 단원은 겹쳐 넣지 않습니다. */
var NOTE_AUTO_SEP = '\n';
var NOTE_TODAY_TAG = '[개념노트]';   // v43 — 오늘 진도 칸에서 개념노트 진도를 구분하는 표시
/** 단원 키(순번) → 「[개념노트] 과목 중단원」 (예: [개념노트] 공통수학1 다항식의 연산) */
function noteTodayLabel(subj, key){
  var u = null;
  noteUnits(subj).forEach(function(x){ if (String(x.no) === String(key)) u = x; });
  return u ? (NOTE_TODAY_TAG + ' ' + subj + ' ' + u.mid) : '';
}
/** 라벨에서 표시를 뺀 「과목 중단원」 */
function noteTodayUnit(label){
  return String(label == null ? '' : label).replace(NOTE_TODAY_TAG, '').trim();
}
/** 오늘 진도 칸의 [개념노트] 줄에 그 단원을 더합니다 — 없으면 새 줄로 */
function noteTodayAdd(cur, label){
  var unit = noteTodayUnit(label);
  var lines = String(cur == null ? '' : cur).split(/\r?\n/);
  for (var i = 0; i < lines.length; i++){
    if (lines[i].trim().indexOf(NOTE_TODAY_TAG) !== 0) continue;
    if (lines[i].indexOf(unit) >= 0) return String(cur);
    lines[i] = lines[i].replace(/\s+$/, '') + ' / ' + unit;
    return lines.join(NOTE_AUTO_SEP);
  }
  var body = String(cur == null ? '' : cur).replace(/\s+$/, '');
  return (body ? body + NOTE_AUTO_SEP : '') + label;
}
/** 오늘 진도 칸에서 그 단원만 뺍니다 — [개념노트] 줄이 비면 줄째로 지웁니다 */
function noteTodayDel(cur, label){
  var unit = noteTodayUnit(label);
  var out = String(cur == null ? '' : cur).split(/\r?\n/).map(function(line){
    if (line.indexOf(unit) < 0) return line;
    if (line.trim() === label) return '';
    var hasTag = line.trim().indexOf(NOTE_TODAY_TAG) === 0;
    var parts = line.split(/\s*\/\s*|\s*,\s*/).filter(function(p){
      var q = p.replace(NOTE_TODAY_TAG, '').trim();
      return q && q !== unit;
    });
    if (!parts.length) return '';
    var joined = parts.join(' / ');
    if (hasTag && joined.indexOf(NOTE_TODAY_TAG) < 0) joined = NOTE_TODAY_TAG + ' ' + joined;
    return joined;
  }).filter(function(l){ return l.trim(); });
  return out.join(NOTE_AUTO_SEP);
}
/** 오늘 진도 칸에 단원을 더하거나 뺍니다. 실제로 바뀌었으면 true. */
function noteTodayPut(name, label, mode){
  if (!name || !label) return false;
  var tr = rowByName(name);
  var ta = tr ? tr.querySelector('td.today textarea') : null;
  var dk = k2(S.date, name);
  var cur = ta ? String(ta.value || '') : String(((S.drafts[dk] || {}).content) || '');
  var unit = noteTodayUnit(label);
  var next;
  if (mode === 'add'){
    if (cur.indexOf(unit) >= 0) return false;                 // 이미 있는 단원은 겹쳐 넣지 않습니다
    next = noteTodayAdd(cur, label);
  } else {
    if (cur.indexOf(unit) < 0) return false;
    next = noteTodayDel(cur, label);
  }
  if (next === cur) return false;
  if (ta){
    ta.value = next;
    // 초안 보관·자동 높이·저장 표시가 그대로 돌도록 실제 입력과 같은 이벤트를 냅니다
    var ev;
    try { ev = new Event('input', { bubbles: true }); } catch(e0){ ev = document.createEvent('Event'); ev.initEvent('input', true, true); }
    ta.dispatchEvent(ev);
  }
  var d = S.drafts[dk];
  if (d) d.content = next;
  else S.drafts[dk] = { content: next, note: '', test: '', memo: '' };
  return true;
}
/** 한 단원 상태 바꾸기 — v44: 서버를 기다리지 않고 메모리·그 줄·위 요약만 즉시(0ms) 고칩니다.
 *  실제 저장은 모달을 닫을 때 noteFlush() 가 바뀐 단원만 모아 한 번에 합니다. */
function noteApply(key, status, fromTap){
  if (!NOTE.open) return;
  var name = NOTE.name, subj = NOTE.subject, teacher = S.t, k = String(key);
  var map = noteProgMap(teacher, name, subj, true);
  var prev = map[k] || 'todo';
  if (status === prev) return;
  if (status === 'todo') delete map[k]; else map[k] = status;
  // v42 — 「오늘의 수업 입력」에서 연 모달: 단원 상태에 맞춰 오늘 진도 칸도 함께 고칩니다
  // v46 — 「📋 오늘 진도에 적기」가 ON 일 때만 (OFF·조회에서 열면 진도표만)
  // v64 — 한 번 누르면 바로 완료라 「오늘 진도」에도 그 클릭에서 한 번만 적힙니다(완료를 풀면 뺌)
  if (fromTap && NOTE.fromInput && NOTE.today){
    var alabel = noteTodayLabel(subj, k), akey = subj + '|' + k;
    if (status === 'todo'){
      if (NOTE.auto[akey] && noteTodayPut(name, alabel, 'del')) delete NOTE.auto[akey];
    } else if (noteTodayPut(name, alabel, 'add')){
      NOTE.auto[akey] = 1;
    }
  }
  // 아직 저장하지 않은 변경 — 이번 모달에서 처음 바뀌기 전 상태(prev)를 남깁니다
  var dk = subj + '|' + k, dirty = NOTE.dirty || (NOTE.dirty = {});
  var rec = dirty[dk], prev0 = rec ? rec.prev : prev;
  if (status === prev0) delete dirty[dk];      // 원래대로 돌아옴 → 보낼 것 없음
  else dirty[dk] = { s: subj, k: k, st: status, prev: prev0 };
  notePaintRow(k, status);                     // 그 줄만
  notePaintStats();                            // 요약·막대만 (미리보기는 400ms 뒤)
}
/** 모달을 닫을 때 — 바뀐 단원만 모아 apiNoteProgressBatch 1회로 저장합니다.
 *  실제로 바뀐 게 없으면 서버를 부르지 않습니다. 저장 중에 다시 열어 눌러도 끊기지 않습니다. */
function noteFlush(){
  var dirty = NOTE.dirty || {}, keys = Object.keys(dirty);
  if (!keys.length) return;
  var teacher = S.t, name = NOTE.name, items = [], snap = {};
  var seq = ++NOTE.seq;                       // 늦게 도착한 옛 응답이 새 값을 덮지 않게
  keys.forEach(function(dk){
    var r = dirty[dk];
    snap[dk] = { s: r.s, k: r.k, st: r.st, prev: r.prev };
    items.push({ subject: r.s, unitKey: r.k, status: r.st });
  });
  NOTE.dirty = {};
  NOTE.busy++;
  noteSaveStatus('저장 중…');
  call('apiNoteProgressBatch', [{ teacher: teacher, student: name, items: items }], function(res){
    NOTE.busy = Math.max(0, NOTE.busy - 1);
    if (!res || !res.ok){
      noteRevert(teacher, name, snap);
      if (NOTE.open) notePaintStats();
      noteSaveStatus('저장 실패');
      toast((res && res.message) ? res.message : '진도를 저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.', true);
      return;
    }
    if (seq > (NOTE.applied || 0)){ NOTE.applied = seq; noteMergeProg(teacher, name, res.prog, res.progAt); }
    noteSetLink(teacher, name, res.link);      // v45 — 처음 저장한 학생도 바로 🔗 진도표 링크를 쓸 수 있게
    if (nlazyReady()) nlazyCacheSet();         // v73 — 기기에 둔 개념노트 지연 묶음도 함께 최신으로
    noteIfOpenStats();
    noteSaved();
  }, function(){
    NOTE.busy = Math.max(0, NOTE.busy - 1);
    noteRevert(teacher, name, snap);
    noteIfOpenStats();
    noteSaveStatus('저장 실패');
    toast('진도를 저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.', true);
  });
}
/** 모달이 열려 있을 때만 요약을 다시 그립니다(닫힌 뒤 응답이 와도 그리지 않음) */
function noteIfOpenStats(){ if (NOTE.open) notePaintStats(); }
/** 저장 실패 — 보낸 단원 상태와 그 단원의 「오늘 진도」 칸을 보내기 전으로 되돌립니다 */
function noteRevert(teacher, name, snap){
  Object.keys(snap || {}).forEach(function(dk){
    var r = snap[dk];
    var m = noteProgMap(teacher, name, r.s, true);
    if (r.prev === 'todo') delete m[r.k]; else m[r.k] = r.prev;
    if (!NOTE.fromInput || NOTE.name !== name) return;
    var akey = r.s + '|' + r.k, alabel = noteTodayLabel(r.s, r.k);
    if (!alabel) return;
    if (r.prev === 'todo'){
      if (noteTodayPut(name, alabel, 'del')) delete NOTE.auto[akey];
    } else if (noteTodayPut(name, alabel, 'add')){
      NOTE.auto[akey] = 1;
    }
  });
}
/** 저장 성공 — 서버가 돌려준 진도로 메모리를 맞춥니다.
 *  저장이 오가는 사이 다시 눌러 둔 단원(dirty)은 그대로 둡니다. prog: {과목: {순번: 상태}} */
function noteMergeProg(teacher, name, prog, progAt){
  var d = NOTE.dirty || {};
  prog = prog || {};
  Object.keys(prog).forEach(function(sub){
    var m = noteProgMap(teacher, name, sub, true);
    Object.keys(prog[sub]).forEach(function(k){
      if (d[sub + '|' + k]) return;
      m[k] = prog[sub][k];
    });
    Object.keys(m).forEach(function(k){
      if (d[sub + '|' + k]) return;
      if (!prog[sub][k]) delete m[k];
    });
  });
  Object.keys(progAt || {}).forEach(function(sub){ noteTouchAt(teacher, name, sub, progAt[sub]); });
}
/** 「✓ 저장됨」을 잠깐 보여 주고 지웁니다 */
function noteSaved(){
  noteSaveStatus('✓ 저장됨');
  if (typeof setTimeout !== 'function') return;
  if (NOTE.savedT){ try { clearTimeout(NOTE.savedT); } catch(e){} }
  NOTE.savedT = setTimeout(function(){
    NOTE.savedT = 0;
    if (!noteDirtyCount()) noteSaveStatus();
  }, 2200);
}
/** 누적기록에 나온 단원을 「완료」로 한 번에 채웁니다 — v44: 화면만 즉시, 저장은 닫을 때 한 번 */
function noteAutoFill(){
  if (!NOTE.open) return;
  var name = NOTE.name, subj = NOTE.subject, teacher = S.t;
  var hints = noteHints(name, subj), keys = [];
  Object.keys(hints).forEach(function(k){
    if (noteStatusOf(name, subj, k) === 'todo') keys.push(String(k));
  });
  if (!keys.length){ toast('누적기록에서 새로 채울 단원을 찾지 못했습니다.'); return; }
  var map = noteProgMap(teacher, name, subj, true), dirty = NOTE.dirty || (NOTE.dirty = {});
  keys.forEach(function(k){
    var dk = subj + '|' + k, rec = dirty[dk], prev = map[k] || 'todo';
    map[k] = 'done';
    if (!rec || rec.prev !== 'done') dirty[dk] = { s: subj, k: k, st: 'done', prev: rec ? rec.prev : prev };
    notePaintRow(k, 'done');
  });
  notePaintStats();
  toast(keys.length + '개 단원을 「완료」로 채웠습니다. 다르면 단원을 눌러 바꿔 주세요. (모달을 닫을 때 저장됩니다)');
}
/** 📋 텍스트 표 복사 */
function noteCopyText(){
  if (!NOTE.open) return;
  var text = noteText(NOTE.name, NOTE.subject);
  writeClipboard(text, function(){
    toast(NOTE.name + ' ' + NOTE.subject + ' 진도표를 복사했습니다. 문자·카톡에 붙여넣기 하세요.');
  }, function(){
    toast('복사하지 못했습니다. 이미지로 저장해 보내 주세요.', true);
  });
}
/** 🖼️ PNG 저장 (다운로드가 막히면 새 창으로 엽니다) */
function noteDownload(){
  var cv = $('#noteCanvas');
  if (!cv || typeof cv.toDataURL !== 'function'){ toast('이 화면에서는 이미지 저장이 어렵습니다. 화면을 캡처해 주세요.', true); return; }
  if (!noteDraw()){ toast('이미지를 그리지 못했습니다.', true); return; }
  noteSavePng(cv, NOTE.name, NOTE.subject);
}
/** 캔버스를 PNG 파일로 저장 — 모달의 「🖼️ 이미지 저장(PNG)」과 문자 카드의 「🖼️ 진도표 이미지」가 함께 씁니다 */
function noteSavePng(cv, name, subject){
  if (!cv) return;
  var url = '';
  try { url = cv.toDataURL('image/png'); } catch(e){ toast('이미지를 만들지 못했습니다.', true); return; }
  var fname = '개념노트진도표_' + name + '_' + subject + '_' + noteDateStr().replace(/\./g, '') + '.png';
  try {
    var a = document.createElement('a');
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast('진도표 이미지를 저장했습니다. 카톡·문자에 사진으로 첨부하세요.');
  } catch(e2){
    try { window.open(url, '_blank'); toast('새 창에 뜬 이미지를 길게 눌러 저장해 주세요.'); }
    catch(e3){ toast('이미지를 저장하지 못했습니다. 화면을 캡처해 주세요.', true); }
  }
}
/* v45 — 📩 학부모 문자 카드의 「🖼️ 진도표 이미지」 버튼은 없앴습니다(컴퓨터에 PNG가 쌓이지 않게).
 * 진도표 그림은 「📊 개념노트 진도표」 모달의 「🖼️ 이미지 저장(PNG)」에서 그대로 만들 수 있습니다. */
/** 🖼️ 이미지 클립보드 복사 (지원하는 브라우저만) */
function noteCopyImage(){
  var cv = $('#noteCanvas');
  var clip = (typeof navigator !== 'undefined') ? navigator.clipboard : null;
  if (!cv || typeof cv.toBlob !== 'function' || !clip || typeof clip.write !== 'function' || typeof ClipboardItem === 'undefined'){
    toast('이 브라우저는 이미지 복사를 지원하지 않습니다. 「이미지 저장(PNG)」을 눌러 주세요.');
    return;
  }
  noteDraw();
  cv.toBlob(function(blob){
    if (!blob) return;
    try {
      clip.write([new ClipboardItem({ 'image/png': blob })]).then(function(){
        toast('진도표 이미지를 복사했습니다. 카톡·문자에 붙여넣기 하세요.');
      }, function(){
        toast('이미지 복사가 막혔습니다. 「이미지 저장(PNG)」을 눌러 주세요.', true);
      });
    } catch(e){ toast('이미지 복사가 막혔습니다. 「이미지 저장(PNG)」을 눌러 주세요.', true); }
  }, 'image/png');
}

/* ═════════════════ v82 · 🖨️ 수업준비 3종 세트 (블랭크 · 필수예제 · 다음 단원 개념노트) ═════════════════
 * 개념노트 진도표 모달의 단원 줄 오른쪽 `🖨️ 세트` 버튼을 누르면
 *   ① 그 단원 블랭크테스트  ② 그 단원 필수예제(없으면 문제)  ③ 다음 순서 단원 개념노트
 * 를 서버(apiPrepSetPdfs)가 Drive 에서 찾아 base64 로 내려 주고, 여기서 pdf-lib 으로 PDF 1개로 합칩니다.
 *  · 합치면 숨긴 iframe 으로 인쇄를 한 번 시도하고, 모달 안 결과 바에
 *    [🖨️ 다시 인쇄] [⬇️ PDF 저장] [새 탭 열기] 버튼을 띄웁니다(팝업 차단·모바일 대비).
 *  · pdf-lib 을 못 불러왔거나 파일이 없으면 각 파일의 Google Drive 열기 링크를 대신 보여 줍니다.
 *  · 버튼 누름은 단원 완료 토글과 분리합니다 — noteBodyClick 이 e.stopPropagation() 으로 끊습니다.
 */
var NOTE_PREP = { state: '', seq: 0, unitKey: '', subject: '', unitTitle: '', nextUnitTitle: '', pages: 0, blanks: 0,
  blobUrl: '', fname: '', files: [], missing: [], msg: '', printT: 0, printed: 0, outMsg: '' };

/** 대단원 이름 앞의 로마숫자(Ⅰ·Ⅱ·Ⅲ … 또는 I·II·III) → 번호. 없으면 0 */
function noteMajorNo(major){
  var m = String(major == null ? '' : major).replace(/^\s+/, '');
  var map = { 'Ⅰ': 1, 'Ⅱ': 2, 'Ⅲ': 3, 'Ⅳ': 4, 'Ⅴ': 5, 'Ⅵ': 6, 'Ⅶ': 7, 'Ⅷ': 8, 'Ⅸ': 9, 'Ⅹ': 10 };
  var ch = m.charAt(0);
  if (map[ch]) return map[ch];
  var mm = m.match(/^([IVX]+)\b/);
  if (mm){
    var s = mm[1], v = 0, i, c, nxt;
    var rv = { I: 1, V: 5, X: 10 };
    for (i = 0; i < s.length; i++){
      c = rv[s.charAt(i)] || 0; nxt = rv[s.charAt(i + 1)] || 0;
      v += (c < nxt) ? -c : c;
    }
    return v;
  }
  return 0;
}
/** 과목 단원 목록 순서대로 단원 코드 4자리(대단원 번호 2자리 + 그 안의 순번 2자리) — 0101, 0102 … 0201 …
 *  대단원 이름이 `Ⅲ. 함수와 그래프` 처럼 로마숫자로 시작하면 그 번호를 쓰고, 없으면 나온 순서(1, 2 …)를 씁니다. */
function noteUnitCodes(subject){
  var units = noteUnits(subject), out = [], maj = null, mi = 0, ui = 0, i, u, mj, num;
  for (i = 0; i < units.length; i++){
    u = units[i]; mj = String(u.major == null ? '' : u.major);
    if (i === 0 || mj !== maj){
      maj = mj; ui = 0;
      num = noteMajorNo(mj);
      mi = num || (mi + 1);
    }
    ui++;
    out.push(('0' + mi).slice(-2) + ('0' + ui).slice(-2));
  }
  return out;
}
/** idx 번째 단원의 문자열 `0101.중복순열` (서버가 코드·제목을 나눠 Drive 파일과 맞춥니다) */
function notePrepUnitStr(subject, idx){
  var units = noteUnits(subject), codes = noteUnitCodes(subject), u = units[idx];
  if (!u) return '';
  return String(codes[idx] || '') + '.' + String(u.mid == null ? '' : u.mid);
}
/* ───── v88 — ⏱️ 최근 뽑은 단원 / ➡️ 다음 단원 빠른 선택 칩 ─────
 *  · 수업준비 세트(🖨️ 세트)를 만든 단원을 localStorage 에 최근 5개까지 기억합니다 — {subj, code, title}.
 *  · 개념노트 진도표 모달 위에서 「⏱️ 최근 뽑은 단원」과 「➡️ 다음 단원」(그 학생이 지금 진행 중인 과목의
 *    아직 완료하지 않은 첫 단원)을 칩으로 띄우고, 누르면 과목을 바꿔 그 단원 수업준비 세트를 바로 시작합니다. */
var PREP_RECENT_KEY = 'mj_prep_recent_v1';
var PREP_RECENT_MAX = 5;
function notePrepRecentLoad(){
  try {
    var raw = localStorage.getItem(PREP_RECENT_KEY);
    if (!raw) return [];
    var a = JSON.parse(raw);
    if (!a || !a.length) return [];
    return a.filter(function(x){ return x && x.subj && x.code !== undefined && x.code !== null && String(x.code) !== ''; }).slice(0, PREP_RECENT_MAX);
  } catch(e){ return []; }
}
function notePrepRecentSave(list){
  try { localStorage.setItem(PREP_RECENT_KEY, JSON.stringify(list || [])); } catch(e){}
}
/** 수업준비 세트를 만든 단원을 최근 목록 맨 앞에 기억합니다(같은 과목·단원은 하나만) */
function notePrepRemember(subj, code, title){
  if (!subj || code === undefined || code === null || String(code) === '') return;
  var list = notePrepRecentLoad().filter(function(x){ return !(x.subj === subj && String(x.code) === String(code)); });
  list.unshift({ subj: String(subj), code: String(code), title: String(title || '') });
  if (list.length > PREP_RECENT_MAX) list = list.slice(0, PREP_RECENT_MAX);
  notePrepRecentSave(list);
  noteQuickPaint();
}
/** 그 학생이 지금 진행 중인 과목(우선: noteRateSubject)에서 아직 완료하지 않은 첫 단원 — 없으면 다음 과목 순서로 — 모두 끝났으면 null */
/** 그 학생이 지금 진행 중인 과목(우선: noteRateSubject)에서 아직 완료하지 않은 첫 단원.
 *  · 그 과목을 다 끝냈으면 교육과정상 뒤(다음) 과목 중 아직 시작 안 한 첫 과목의 첫 단원 — 없으면 null(전 단원 완료). */
function notePrepNextUnit(name){
  var subs = noteSubjects();
  if (!subs.length || !name) return null;
  function firstOf(subj){
    var units = noteUnits(subj);
    for (var i = 0; i < units.length; i++){
      if (noteStatusOf(name, subj, units[i].no) !== 'done'){
        return { subj: subj, code: String(units[i].no), title: notePrepUnitStr(subj, i) };
      }
    }
    return null;
  }
  var cur = '';
  try { cur = noteRateSubject(name) || ''; } catch(e){ cur = ''; }
  if (!cur) cur = NOTE.subject || '';
  if (subs.indexOf(cur) < 0) cur = '';
  if (cur){
    var a = firstOf(cur);
    if (a) return a;
    var ci = subs.indexOf(cur);
    for (var k = ci + 1; k < subs.length; k++){
      if (noteStats(name, subs[k]).done === 0){ var b = firstOf(subs[k]); if (b) return b; }
    }
    return null;
  }
  for (var j = 0; j < subs.length; j++){
    if (noteStats(name, subs[j]).pct < 100){ var c = firstOf(subs[j]); if (c) return c; }
  }
  return null;
}
/** 모달 위 빠른 선택 칩을 그립니다 — 최근 뽑은 단원(최대 5개) + 다음 단원 */
function noteQuickPaint(){
  var bar = $('#noteQuick');
  if (!bar) return;
  if (!NOTE.open){ bar.classList.add('hidden'); bar.innerHTML = ''; return; }
  var h = '';
  var recent = notePrepRecentLoad();
  if (recent.length){
    h += '<div class="nqrow"><span class="nqlab">⏱️ 최근 뽑은 단원</span>';
    recent.forEach(function(x){
      var ttl = x.title || (String(x.subj) + ' ' + String(x.code));
      h += '<button type="button" class="nqchip recent" data-nqsub="' + esc(x.subj) + '" data-nqcode="' + esc(String(x.code)) + '"' +
        ' title="' + esc('누르면 바로 수업준비 세트를 준비합니다 — ' + x.subj + ' ' + ttl) + '">' +
        '<span class="nqsubj">' + esc(x.subj) + '</span>' + esc(ttl) + '</button>';
    });
    h += '</div>';
  }
  var nx = notePrepNextUnit(NOTE.name);
  if (nx){
    h += '<div class="nqrow"><span class="nqlab">➡️ 다음 단원</span>' +
      '<button type="button" class="nqchip next" data-nqsub="' + esc(nx.subj) + '" data-nqcode="' + esc(nx.code) + '"' +
      ' title="' + esc('누르면 바로 수업준비 세트를 준비합니다 — ' + nx.subj + ' ' + nx.title) + '">' +
      '<span class="nqsubj">' + esc(nx.subj) + '</span>' + esc(nx.title) + '</button></div>';
  } else if (NOTE.name){
    h += '<div class="nqrow"><span class="nqlab">➡️ 다음 단원</span><span class="nqnone">진행 중인 단원이 없습니다(전 단원 완료).</span></div>';
  }
  bar.innerHTML = h;
  bar.classList.toggle('hidden', !h);
}
/** 빠른 선택 칩 클릭 — 과목을 바꾸고 그 단원 수업준비 세트를 바로 시작합니다 */
function noteQuickClick(e){
  var b = (e && e.target && e.target.closest) ? e.target.closest('[data-nqsub]') : null;
  if (!b) return;
  var subj = b.getAttribute('data-nqsub') || '';
  var code = b.getAttribute('data-nqcode') || '';
  if (!code) return;
  if (noteSubjects().indexOf(subj) >= 0 && NOTE.subject !== subj){
    NOTE.subject = subj;
    noteRender();
  }
  notePrepStart(code);
}

/** 수업준비 결과 바 · 상태를 처음으로 되돌립니다 */
function notePrepReset(){
  if (NOTE_PREP.printT){ try { clearTimeout(NOTE_PREP.printT); } catch(e){} }
  if (NOTE_PREP.blobUrl){ try { if (typeof URL !== 'undefined' && URL.revokeObjectURL) URL.revokeObjectURL(NOTE_PREP.blobUrl); } catch(e2){} }
  NOTE_PREP = { state: '', seq: (NOTE_PREP.seq || 0) + 1, unitKey: '', subject: '', unitTitle: '', nextUnitTitle: '',
    pages: 0, blanks: 0, blobUrl: '', fname: '', files: [], missing: [], msg: '', printT: 0, printed: 0, outMsg: '' };
  var bar = $('#notePrep'); if (bar) bar.className = 'nprepbar hidden';
  var msg = $('#notePrepMsg'); if (msg) msg.innerHTML = '';
  var acts = $('#notePrepActs'); if (acts) acts.classList.add('hidden');
  var det = $('#notePrepFiles'); if (det){ det.innerHTML = ''; det.classList.add('hidden'); }
}
/** 단원 줄 클릭 — `🖨️ 세트` 버튼이면 수업준비 세트(완료 토글과 분리 · stopPropagation), 아니면 예정 ↔ 완료 */
function noteBodyClick(e){
  var t = e && e.target;
  if (!t || !t.closest) return;
  var pb = t.closest('[data-nprep]');
  if (pb){
    if (e.stopPropagation) e.stopPropagation();      // v82 — 단원 완료 토글과 이벤트 버블링 분리
    notePrepStart(pb.getAttribute('data-nprep'));
    return;
  }
  var b = t.closest('[data-nkey]');
  if (b) noteTap(b.getAttribute('data-nkey'));
}
/** `🖨️ 세트` 시작 — 지금 단원과 교재목차상 바로 다음 단원을 서버에 보내 PDF 를 받아 옵니다 */
function notePrepStart(key){
  if (!NOTE.open) return;
  var subj = NOTE.subject, units = noteUnits(subj), idx = -1, i;
  for (i = 0; i < units.length; i++){ if (String(units[i].no) === String(key)){ idx = i; break; } }
  if (idx < 0){ toast('단원을 찾지 못했습니다.', true); return; }
  var curTitle = notePrepUnitStr(subj, idx);
  var nextTitle = (idx + 1 < units.length) ? notePrepUnitStr(subj, idx + 1) : '';
  var seq = (NOTE_PREP.seq || 0) + 1;
  if (NOTE_PREP.blobUrl){ try { if (typeof URL !== 'undefined' && URL.revokeObjectURL) URL.revokeObjectURL(NOTE_PREP.blobUrl); } catch(e0){} }
  NOTE_PREP = { state: 'busy', seq: seq, unitKey: String(key), subject: subj, unitTitle: curTitle,
    nextUnitTitle: nextTitle, pages: 0, blanks: 0, blobUrl: '', fname: '', files: [], missing: [], msg: '', printT: 0, printed: 0, outMsg: '' };
  notePrepPaint();
  call('apiPrepSetPdfs', [subj, curTitle, nextTitle], function(res){
    if (NOTE_PREP.seq !== seq) return;                 // 그동안 다른 세트를 눌렀으면 무시
    notePrepHandle(res, seq);
  }, function(err){
    if (NOTE_PREP.seq !== seq) return;
    NOTE_PREP.state = 'error';
    NOTE_PREP.msg = '수업준비 세트를 불러오지 못했습니다: ' + ((err && err.message) || '네트워크 오류');
    notePrepPaint();
    toast(NOTE_PREP.msg, true);
  });
}
/** 서버 응답 처리 — 파일이 있으면 pdf-lib 으로 합치고, 없거나 도구가 없으면 Drive 링크 안내 */
function notePrepHandle(res, seq){
  if (!res){
    NOTE_PREP.state = 'error'; NOTE_PREP.msg = '서버 응답이 없습니다.'; notePrepPaint(); return;
  }
  if (!res.ok){
    NOTE_PREP.state = 'error';
    NOTE_PREP.msg = res.message || '수업준비 세트를 만들지 못했습니다.';
    NOTE_PREP.files = res.files || [];
    notePrepPaint();
    toast(NOTE_PREP.msg, true);
    return;
  }
  var pdfs = res.pdfs || [];
  NOTE_PREP.missing = res.missing || [];
  NOTE_PREP.files = pdfs.map(function(p){ return { role: p.role, label: p.label, id: p.id, name: p.name, size: p.size }; });
  if (!pdfs.length){
    NOTE_PREP.state = 'error';
    NOTE_PREP.msg = '드라이브에서 세트로 묶을 파일을 찾지 못했습니다.' +
      ((res.missing && res.missing.length) ? ' (' + res.missing.join(', ') + ')' : '');
    notePrepPaint();
    toast(NOTE_PREP.msg, true);
    return;
  }
  var PL = (typeof window !== 'undefined' && window.PDFLib) ? window.PDFLib : null;
  if (!PL || !PL.PDFDocument){
    NOTE_PREP.state = 'error';
    NOTE_PREP.msg = 'PDF 합치기 도구(pdf-lib)를 불러오지 못했습니다. 아래 Google Drive 링크에서 파일을 하나씩 열어 주세요.';
    notePrepPaint();
    return;
  }
  NOTE_PREP.state = 'merge';
  notePrepPaint();
  notePrepMerge(pdfs, PL, function(err, blobUrl, pages, fname, blankAdded){
    if (NOTE_PREP.seq !== seq) return;
    if (err || !blobUrl){
      NOTE_PREP.state = 'error';
      NOTE_PREP.msg = 'PDF 를 합치지 못했습니다. 아래 Google Drive 링크에서 파일을 하나씩 열어 주세요.';
      notePrepPaint();
      return;
    }
    NOTE_PREP.state = 'done';
    NOTE_PREP.blobUrl = blobUrl;
    NOTE_PREP.pages = pages;
    NOTE_PREP.blanks = blankAdded || 0;      // v83 — 양면 인쇄용으로 넣은 빈 페이지 수
    NOTE_PREP.fname = fname;
    try { notePrepRemember(NOTE_PREP.subject, NOTE_PREP.unitKey, NOTE_PREP.unitTitle); } catch (eRem) {}   // v88 — ⏱️ 최근 뽑은 단원에 기억
    notePrepPaint();
    notePrepPrint();
    /* v91 · 3안 — 합본 PDF 가 실제로 만들어졌을 때만(성공) 그 학생의 「🖨️ 출력됨」 보관 배지를 자동 저장(새 단원으로 덮어쓰기).
       오류·파일 없음·합치기 실패 때는 여기까지 오지 않으므로 기록하지 않습니다. */
    try {
      if (typeof prnAutoRecord === 'function' && NOTE.name && NOTE_PREP.unitTitle){
        /* v94b — 과목명이 있으면 `과목명 + ' ' + 단원코드.단원명` 으로 저장(예: `대수 0101.지수`) — 이미 앞에 과목명이 있으면 중복으로 붙이지 않습니다 */
        var prnName = NOTE.name;
        var prnLabel = (typeof prnAutoLabel === 'function') ? prnAutoLabel(NOTE_PREP.subject, NOTE_PREP.unitTitle) : NOTE_PREP.unitTitle;
        prnAutoRecord(prnName, prnLabel, function(ok){
          if (NOTE_PREP.seq !== seq) return;     // 그동안 다른 세트를 눌렀으면 결과 바는 그대로 둡니다(보관 저장은 이미 반영)
          if (ok){ NOTE_PREP.outMsg = '🖨️ 출력됨 표시됨'; notePrepPaint(); }
        });
      }
    } catch (ePrnAuto) {}
  });
}
/** base64 → Uint8Array */
function notePrepBytes(b64){
  var bin = atob(String(b64 || ''));
  var n = bin.length, out = new Uint8Array(n), i;
  for (i = 0; i < n; i++) out[i] = bin.charCodeAt(i);
  return out;
}
/** 서버가 내려준 PDF 들(블랭크 → 필수예제 → 다음 개념노트 순서)을 PDF 1개로 합칩니다
 *  v83 — 양면 인쇄용 빈 페이지: 한 자료 묶음(role)이 홀수 쪽으로 끝나고 다음 자료가 남아 있으면
 *        직전 페이지 크기(구하기 어려우면 A4 595.28×841.89)의 빈 페이지 1장을 넣어 다음 자료가
 *        새 종이 앞면(홀수 쪽)에서 시작하게 합니다.
 *        example 묶음(필수예제1·2·3…)은 파일 사이가 아니라 묶음 전체가 끝난 뒤에만 확인합니다.
 *        맨 마지막 자료(다음 개념노트 등) 뒤에는 넣지 않습니다.
 *  cb(err, url, pages, fname, blankAddedCount) */
function notePrepMerge(pdfs, PL, cb){
  var done = false;
  function fin(err, url, pages, fname, blanks){
    if (done) return; done = true;
    cb(err, url, pages, fname, blanks || 0);
  }
  try {
    PL.PDFDocument.create().then(function(outDoc){
      var i = 0, blanks = 0;
      function step(){
        if (i >= pdfs.length){
          return outDoc.save().then(function(bytes){
            var blob = new Blob([bytes], { type: 'application/pdf' });
            var url = URL.createObjectURL(blob);
            var fname = notePrepFname(NOTE_PREP.subject, NOTE_PREP.unitTitle);
            fin(null, url, outDoc.getPageCount(), fname, blanks);
          });
        }
        var p = pdfs[i++];
        var bytes = notePrepBytes(p.b64);
        return PL.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function(src){
          var cnt = src.getPageCount(), idxs = [], k;
          for (k = 0; k < cnt; k++) idxs.push(k);
          return outDoc.copyPages(src, idxs).then(function(copies){
            for (k = 0; k < copies.length; k++) outDoc.addPage(copies[k]);
            /* v83 — 이 자료 묶음(role)이 끝나고 다음 자료가 남아 있는데 쪽수가 홀수면 빈 페이지 1장 */
            var nxt = (i < pdfs.length) ? pdfs[i] : null;
            if (nxt && String(nxt.role || '') !== String(p.role || '') && (outDoc.getPageCount() % 2 === 1)){
              var sz = null;
              try { sz = outDoc.getPage(outDoc.getPageCount() - 1).getSize(); } catch(e1){ sz = null; }
              var bw = (sz && sz.width) ? sz.width : 595.28;
              var bh = (sz && sz.height) ? sz.height : 841.89;
              outDoc.addPage([bw, bh]);
              blanks++;
            }
            return step();
          });
        });
      }
      return step();
    }).then(null, function(err){ fin(err || new Error('merge')); });
  } catch(e){ fin(e); }
}
/** 합본 파일 이름 — 수업준비세트_확률과통계_0101.중복순열_20261219.pdf */
function notePrepFname(subject, unitTitle){
  var d = '';
  try { d = String(todayYmd() || '').replace(/-/g, ''); } catch(e){ d = ''; }
  var u = String(unitTitle || '').replace(/[\s\\/:*?"<>|]+/g, ' ').replace(/^\s+|\s+$/g, '').slice(0, 40);
  return '수업준비세트_' + String(subject || '') + '_' + u + (d ? '_' + d : '') + '.pdf';
}
/** 결과 바에 적을 「묶은 파일」 라벨 목록(겹치지 않게 등장 순서대로) */
function notePrepFoundLabels(){
  var out = [], i, p, lb, files = NOTE_PREP.files || [];
  for (i = 0; i < files.length; i++){
    p = files[i]; lb = p.label || p.role || '';
    if (lb && out.indexOf(lb) < 0) out.push(lb);
  }
  return out;
}
/** 누락 안내 — 예: `필수예제 파일이 드라이브에 없어 블랭크테스트 + 다음 단원 개념노트만 묶었습니다.` */
function notePrepMissingText(){
  var m = NOTE_PREP.missing || [];
  if (!m.length) return '';
  var found = notePrepFoundLabels();
  if (!found.length) return m.join(', ') + ' 파일을 드라이브에서 찾지 못했습니다.';
  return m.join(', ') + ' 파일이 드라이브에 없어 ' + found.join(' + ') + '만 묶었습니다.';
}
/** 파일 목록 → Google Drive 열기 링크 (pdf-lib 실패·용량 초과 때 하나씩 열 수 있게) */
function notePrepLinksHtml(files){
  var h = '<span class="npreplinks">', i, f, url;
  for (i = 0; i < files.length; i++){
    f = files[i]; url = f.url || ('https://drive.google.com/file/d/' + f.id + '/view');
    h += '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc((f.label || '') + ' · ' + (f.name || '')) + '</a>';
  }
  return h + '</span>';
}
/** 모달 안 결과 바를 상태에 맞춰 칠합니다 */
function notePrepPaint(){
  var bar = $('#notePrep'), msg = $('#notePrepMsg'), acts = $('#notePrepActs'), det = $('#notePrepFiles');
  if (!bar) return;
  var p = NOTE_PREP;
  if (!p.state){ bar.className = 'nprepbar hidden'; return; }
  bar.className = 'nprepbar ' + (p.state === 'done' ? 'ok' : (p.state === 'error' ? 'bad' : p.state));
  var html = '';
  if (p.state === 'busy' || p.state === 'merge'){
    html = '🖨️ 블랭크·필수예제·다음 개념노트 모으는 중...';
  } else if (p.state === 'error'){
    html = '⚠️ ' + esc(p.msg || '수업준비 세트를 만들지 못했습니다.');
    if (p.files && p.files.length) html += notePrepLinksHtml(p.files);
  } else if (p.state === 'done'){
    var full = (String(p.nextUnitTitle || '') !== '') && !(p.missing || []).length;
    html = '✅ ' + (full ? '3종 합본 PDF 준비 완료' : '수업준비 세트 PDF 준비 완료') + ' <b>(' + p.pages + '쪽' +
      (p.blanks ? ' · 양면 빈 페이지 ' + p.blanks + '장 포함' : '') + ')</b>';
    if (p.outMsg) html += '<span class="nprepout">' + esc(p.outMsg) + '</span>';   // v91 · 3안 — 자동 보관 안내
    var miss = notePrepMissingText();
    if (miss) html += '<span class="nprepmiss">' + esc(miss) + '</span>';
  }
  if (msg) msg.innerHTML = html;
  if (acts) acts.classList.toggle('hidden', p.state !== 'done' || !p.blobUrl);
  if (det){
    if (p.state === 'done' && p.files.length){
      var names = [], i, f;
      for (i = 0; i < p.files.length; i++){ f = p.files[i]; names.push(esc((f.label || '') + ': ' + (f.name || ''))); }
      det.innerHTML = '📎 ' + names.join(' · ');
      det.classList.remove('hidden');
    } else { det.innerHTML = ''; det.classList.add('hidden'); }
  }
}
/** 숨긴 iframe 으로 합본 PDF 인쇄를 시도합니다(팝업 차단·모바일이면 결과 바의 버튼을 씁니다) */
function notePrepPrint(){
  var p = NOTE_PREP;
  if (!p.blobUrl) return;
  try {
    var fr = (document.getElementById ? document.getElementById('notePrepFrame') : null);
    if (!fr){
      fr = document.createElement('iframe');
      fr.id = 'notePrepFrame';
      fr.setAttribute('aria-hidden', 'true');
      fr.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;border:0;';
      document.body.appendChild(fr);
    }
    fr.src = p.blobUrl;
    var go = function(){
      try { if (fr.contentWindow){ fr.contentWindow.focus(); fr.contentWindow.print(); NOTE_PREP.printed = 1; } } catch(e){}
    };
    if (fr.addEventListener) fr.addEventListener('load', go);
    if (typeof setTimeout === 'function'){ NOTE_PREP.printT = setTimeout(go, 900); }
  } catch(e){ toast('인쇄 창을 열지 못했습니다. [⬇️ PDF 저장]으로 받아 열어 주세요.', true); }
}
/** ⬇️ PDF 저장 — 합본 PDF 를 파일로 내려받습니다 */
function notePrepSave(){
  var p = NOTE_PREP;
  if (!p.blobUrl) return;
  try {
    var a = document.createElement('a');
    a.href = p.blobUrl;
    a.download = p.fname || '수업준비세트.pdf';
    document.body.appendChild(a);
    if (typeof a.click === 'function') a.click();
    if (a.remove) a.remove(); else if (document.body.removeChild) document.body.removeChild(a);
    toast('⬇️ ' + a.download + ' 저장을 시작했습니다.');
  } catch(e){ toast('PDF 저장을 시작하지 못했습니다. [새 탭 열기]로 열어 저장해 주세요.', true); }
}
/** 새 탭 열기 — 합본 PDF 를 새 탭에서 엽니다 */
function notePrepOpen(){
  var p = NOTE_PREP;
  if (!p.blobUrl) return;
  try {
    var w = (typeof window !== 'undefined' && typeof window.open === 'function') ? window.open(p.blobUrl, '_blank') : null;
    if (!w) toast('새 탭이 막혔습니다. [⬇️ PDF 저장]으로 받아서 열어 주세요.', true);
  } catch(e){ toast('새 탭을 열지 못했습니다. [⬇️ PDF 저장]을 눌러 주세요.', true); }
}

/* ───────────────────────── 📝 할일 · 자유 메모 (v58 · v59 보드) ─────────────────────────
 * 서버는 apiBootstrap 에 todos(공통 + 지금 선생님) · freeNotes 를 함께 내려 줍니다.
 * 그래서 탭을 누르면 서버 호출 없이 S.todos 로 바로 그립니다(0ms).
 * 추가·체크·상태 이동·수정·삭제는 **화면에 먼저** 반영하고 서버에는 순서대로 비동기 저장하며(TQ 큐),
 * 실패하면 이전 상태로 되돌리고 토스트로 알립니다. 저장이 끝나면 서버가 돌려준 todos·freeNotes 로 한 번 더 맞춥니다.
 * v59 — 할일마다 status('todo' 할 일 · 'doing' 진행 중 · 'done' 완료)가 있고,
 *   📋 목록(한 줄)과 🗂️ 보드(3열 칸반) 두 가지로 봅니다. 보기는 기기별로 기억합니다(mj_todo_view).
 *   목록·보드를 **둘 다 그려 두고** 보이기만 바꿈니다 — 전환이 0ms 이고 화면 둘이 서로 어긋나지 않습니다.
 */
var TQ = { items: [], busy: false };   // 저장 큐 — 한 번에 하나씩 보내 순서가 뒤바뀌지 않게
var TNS = '공통';                      // 추가 줄에서 고른 구분 ('공통' | 'me')
var TSTAR = false;                     // 추가 줄의 ⭐ 중요 켜짐
var TDEL = { id: '', timer: 0 };       // 🗑 한 번 누른 항목 (한 번 더 누르면 지웁니다)
var TVIEWKEY = 'mj_todo_view';         // v59 — 📋 목록 | 🗂️ 보드 (기기별 기억)
var DRAG = { id: '', el: null };       // v59 — 지금 끌고 있는 카드 id·요소

/** 할일의 상태 — status 가 없으면(예전 저장본) done 으로 알아냅니다 */
function todoStatusOf(x){
  if (!x) return 'todo';
  var st = String(x.status || '');
  if (st === 'todo' || st === 'doing' || st === 'done') return st;
  return x.done ? 'done' : 'todo';
}
function todoIsOpen(x){ return todoStatusOf(x) !== 'done'; }
