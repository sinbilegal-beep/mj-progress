/* 40-exams.js
 * 📅 학사일정 탭 · ＋ 보강 추가 모달
 */
/* ───── 📅 학사일정 탭 ───── */
function paintExamF(){
  var wrap = $('#examF');
  if (!wrap) return;
  var all = S.exams || [];
  var html = '<button class="mfchip' + (S.examF === '전체' ? ' on' : '') + '" data-ef="전체">전체<span class="n">' + all.length + '</span></button>';
  EXAM_KINDS.forEach(function(k){
    var n = all.filter(function(r){ return r.kind === k; }).length;
    html += '<button class="mfchip' + (S.examF === k ? ' on' : '') + '" data-ef="' + k + '">' + k + '<span class="n">' + n + '</span></button>';
  });
  wrap.innerHTML = html;
}
function examRowSort(a, b){
  var ka = (a.kind === '정기고사') ? 0 : 1, kb = (b.kind === '정기고사') ? 0 : 1;
  if (ka !== kb) return ka - kb;
  var as = a.start || '9999-12-31', bs = b.start || '9999-12-31';   // v48 — 날짜 없는 안내 줄(※)은 맨 뒤로
  if (as !== bs) return as < bs ? -1 : 1;
  return String(a.grade) < String(b.grade) ? -1 : 1;
}
/** 그 학교·학년 재원생 — 지금 선생님 반을 먼저, 그다음 다른 선생님 반 (학생DB 학교·학년 기준) */
function examStudents(school, grade){
  var res = [], seen = {};
  var ts = Object.keys(S.schools || {});
  ts.sort(function(a, b){ return (a === S.t ? -1 : 0) - (b === S.t ? -1 : 0); });
  ts.forEach(function(t){
    var m = (S.schools || {})[t] || {};
    var names = (t === S.t && (S.students || []).length) ? S.students.slice() : Object.keys(m);
    names.forEach(function(n){
      var inf = m[n];
      if (!inf || inf.school !== school) return;
      if (grade !== undefined && !gradeMatch(grade, inf.grade)) return;
      var k = n + '|' + t;
      if (seen[k]) return;
      seen[k] = 1;
      res.push({ name: n, teacher: t, grade: inf.grade || '' });   // v61 — 학년별 인원을 세려고 학년도 함께 넘깁니다
    });
  });
  return res;
}
/** v61 — 재원생 목록 → 학년별 인원 (학년 번호 오름차순) + 학년 미지정 인원
 *  · 학생DB 학년(K열)은 '고1'·'중2'처럼 오지만, 학교 줄마다 학교급이 하나라 화면에는 '1학년'으로 적습니다.
 *  · 같은 학교에 중·고가 섞여 같은 번호가 겹칠 때만 앞 글자를 붙입니다('중3·고3학년'). */
function examGradeStat(kids){
  var map = {}, order = [], unknown = 0;
  (kids || []).forEach(function(k){
    var g = String(k.grade == null ? '' : k.grade).trim();
    var n = gradeNum(g);
    if (!n){ unknown++; return; }                       // 학년이 비어 있는 학생
    var key = String(n);
    if (!map[key]){ map[key] = { n: n, count: 0, raw: {} }; order.push(key); }
    map[key].count++;
    map[key].raw[g.replace(/학년$/, '').replace(/\s+/g, '') || key] = 1;
  });
  order.sort(function(a, b){ return (+a) - (+b); });
  var parts = order.map(function(key){
    var x = map[key], raw = Object.keys(x.raw);
    var label = x.n + '학년';
    if (raw.length > 1){
      var pre = raw.filter(function(r){ return /[^\d]/.test(r); });
      if (pre.length > 1) label = pre.join('·') + '학년';
    }
    return { n: x.n, label: label, count: x.count };
  });
  return { total: (kids || []).length, parts: parts, unknown: unknown };
}
/** v61 — 학년별 인원 한 줄 ('1학년 2명 · 2학년 4명 · 학년 미지정 1명') */
function examGradeLine(gs){
  var out = gs.parts.map(function(p){ return p.label + ' ' + p.count + '명'; });
  if (gs.unknown) out.push('학년 미지정 ' + gs.unknown + '명');
  return out.join(' · ');
}
/** v61 — 학교 줄의 학생 수 칸: 한 학년뿐이면 '2학년 6명', 여러 학년이면 '6명' + 학년별 줄 */
function examStuCountHtml(m){
  var kids = m.students || [];
  if (!kids.length) return '<span class="sNum">' +
    (m.b.mok.length ? '고3 일정 ' + exMokDated(m.b.mok) + '건' : '재원생 없음') + '</span>';
  var gs = examGradeStat(kids);
  if (gs.parts.length === 1 && !gs.unknown)
    return '<span class="sNum">' + esc(gs.parts[0].label) + ' ' + gs.total + '명</span>';
  return '<span class="sNum">' + gs.total + '명</span>';
}
/** v61 — 학년별 인원은 따로 한 줄(.sGrd). 학교 이름·총원·상태 배지가 먼저 앉고 그 아래로 갑니다. */
function examGrdHtml(m){
  var kids = m.students || [];
  if (!kids.length) return '';
  var gs = examGradeStat(kids);
  if (gs.parts.length === 1 && !gs.unknown) return '';
  return '<span class="sGrd">' + esc(examGradeLine(gs)) + '</span>';
}
/** 일정 하나 → 비교 표에서 어느 열로 가는가 (v25 · v48 모의고사 열) */
function examBucketOf(r){
  var t = String((r && r.title) || '');
  var k = (r && r.kind) || '정기고사';
  if (k === '정기고사') return 'exam';
  if (k === '고3') return 'mok';    // v54 — 고3(학평·모평·수능·사설 + 수시·정시 입시) 전용 열
  if (t.indexOf('방학') >= 0) return 'vac';
  return 'etc';                       // 개학식 · 종업식 · 졸업식 · 재량휴업 등
}
/** 'YYYY-MM-DD' → '12.11(금)' */
function mdWd(iso){
  var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return mdDot(iso);
  var wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()];
  return mdDot(iso) + '(' + wd + ')';
}
/** 일정 기간 → '12.10~12.16' */
function exSpanText(r){
  var a = mdDot((r && r.start) || '');
  return a + (r.end && r.end !== r.start ? '~' + mdDot(r.end) : '');
}
/** 일정명 → 짧은 이름 (종업식 → 종업, 종업식·졸업식 → 졸업·종업) */
function exShortTitle(title){
  var t = String(title || ''), out = [];
  if (t.indexOf('졸업') >= 0) out.push('졸업');
  if (t.indexOf('종업') >= 0) out.push('종업');
  if (t.indexOf('개학') >= 0) out.push('개학');
  if (t.indexOf('재량휴업') >= 0) out.push('재량휴업');
  if (out.length) return out.join('·');
  if (t.indexOf('방학') >= 0) return '방학';
  return t;
}
/** 열 제목 — 실제 일정명에 맞춰 (2학기 기말 / 겨울방학) */
function examColLabels(){
  var ex = [], vac = [];
  (S.exams || []).forEach(function(r){
    var b = examBucketOf(r), t = String(r.title || '');
    if (b === 'exam') ex.push(t);
    if (b === 'vac') vac.push(t);
  });
  var exAll = ex.length && ex.every(function(t){ return t.indexOf('기말') >= 0; });
  var vacAll = vac.length && vac.every(function(t){ return t.indexOf('겨울방학') >= 0; });
  return {
    exam: exAll ? '2학기 기말' : '정기고사',
    math: '수학 시험일',
    mok: '고3',                        // v54 — 고3(학평·모평·수능·사설 + 수시·정시 입시)
    vac: vacAll ? '겨울방학' : '방학',
    etc: '개학·종업·휴업'
  };
}
/** 그 구분을 고를 때 이 열을 밝게 볼지 */
function examColOn(key, f){
  if (!f || f === '전체') return true;
  if (key === 'mok') return f === '고3';   // v54
  if (key === 'exam' || key === 'math') return f === '정기고사';
  if (key === 'vac') return f === '방학·개학';
  return f === '휴업·행사' || f === '방학·개학';
}
/** 학년별 기간 줄 — 기간이 같으면 학년만 옆에 붙입니다 */
function exGradeSpans(list){
  var out = [], seen = {};
  list.forEach(function(r){
    var g = gradeTagOf(r.grade), k = g + '§' + r.start + '§' + (r.end || r.start);
    if (seen[k]) return;
    seen[k] = 1;
    out.push({ grade: g, span: exSpanText(r) });
  });
  return out;
}
function exCellExam(list){
  if (!list.length) return '<span class="none">—</span>';
  var gs = exGradeSpans(list);
  var same = gs.length > 1 && gs.every(function(g){ return g.span === gs[0].span; });
  if (same){
    var grades = gs.map(function(g){ return g.grade; }).filter(function(x){ return x; });
    grades = grades.map(function(x){ return x.replace(/학년$/, ''); }).join('·');
    return '<span class="ln"><b class="dt">' + esc(gs[0].span) + '</b>' +
      (grades ? '<span class="dp"> ' + esc(grades) + '학년</span>' : '') + '</span>';
  }
  return gs.map(function(g){
    return '<span class="ln">' + (g.grade ? '<span class="gl">' + esc(g.grade) + '</span>' : '') +
      '<b class="dt">' + esc(g.span) + '</b></span>';
  }).join('');
}
function exCellMath(list){
  var lines = [];
  list.forEach(function(r){
    var g = gradeTagOf(r.grade), items = parseMathItems(r);
    if (!items.length){ lines.push({ grade: g, html: '<span class="none">시험일 미게시</span>' }); return; }
    items.forEach(function(it, i){
      lines.push({
        grade: i === 0 ? g : '',
        html: '<b class="dt">' + esc(mdWd(it.date)) + '</b>' +
          (it.subject ? '<span class="dp"> ' + esc(it.subject) + '</span>' : '') +
          (it.time ? '<span class="dp"> ' + esc(it.time) + '</span>' : '')
      });
    });
  });
  if (!lines.length) return '<span class="none">—</span>';
  return lines.map(function(x){
    return '<span class="ln">' + (x.grade ? '<span class="gl">' + esc(x.grade) + '</span>' : '') + x.html + '</span>';
  }).join('');
}
function exCellVac(list){
  if (!list.length) return '<span class="none">—</span>';
  return list.map(function(r){
    var rest = String(r.title || '').replace(/겨울방학|봄방학|여름방학|학년말방학/, '').trim();
    return '<span class="ln"><b class="dt">' + esc(exSpanText(r)) + '</b>' +
      (rest ? '<span class="dp"> ' + esc(rest) + '</span>' : '') + '</span>';
  }).join('');
}
function exCellEtc(list){
  if (!list.length) return '<span class="none">—</span>';
  return '<span class="ln wrap">' + list.map(function(r){
    var g = gradeTagOf(r.grade), sp = exSpanText(r);
    var date = r.start && r.end && r.end !== r.start ? sp : mdDot(r.start || '');
    return '<span class="it">' + (g ? '<span class="gl">' + esc(g.replace(/학년$/, '')) + '</span>' : '') +
      '<em>' + esc(exShortTitle(r.title)) + '</em><b class="dt">' + esc(date) + '</b></span>';
  }).join('<span class="sepdot">·</span>') + '</span>';
}
/** v54 — 고3 일정 한 건의 성격. 제목 꼬리표([교육청]·[평가원]·[수능]·[대입]·[대성 더프]·[종로])로 세 층을 나눕니다.
 *   t1 = 평가원·교육청·수능(공식) / t2 = 대입 입시(수시·정시·추가모집) / t3 = 사설 모의고사 */
function mokItemOf(r){
  var title = String((r && r.title) || '');
  var m = title.match(/^\s*\[([^\]]+)\]\s*(.*)$/);
  var tag = m ? String(m[1]).trim() : '';
  var body = m ? String(m[2]).trim() : title.trim();
  var tier = /^(교육청|평가원|수능)$/.test(tag) ? 't1' : (tag === '대입' ? 't2' : 't3');
  return { tag: tag, body: body, tier: tier, name: mokNameOf(tag, body) };
}
/** 일정명 → 칸에 넣을 짧은 이름 (3월 학평 · 6월 모평 · 2028 수능 · 수시 원서접수 · 더프) */
function mokNameOf(tag, body){
  var s = String(body || '').replace(/\s+/g, ' ').trim();
  if (tag === '교육청' || tag === '평가원'){
    return s.replace(/전국연합학력평가/g, '학평').replace(/모의평가/g, '모평').trim() || tag;
  }
  if (tag === '수능'){
    if (s.indexOf('성적') >= 0) return '성적통지';
    var y = (s.match(/(\d{4})/) || [])[1];
    return (y ? y + ' ' : '') + '수능';
  }
  if (tag === '대입'){
    return s.replace(/합격자\s*/g, '').replace(/전형기간/g, '전형').replace(/미등록\s*/g, '').replace(/\s+/g, ' ').trim() || tag;
  }
  if (tag) return tag.replace(/^대성\s*/, '');   // 대성 더프 → 더프 · 종로 → 종로
  return s;
}
/** 일정 기간 → 칸에 넣을 짧은 날짜 (03.24 / 09.20~23 / 01.31~02.07) */
function mokDateText(r){
  var a = String((r && r.start) || ''), b = String((r && r.end) || '');
  if (!a) return '';
  if (!b || b === a) return mdDot(a);
  if (a.slice(0, 7) === b.slice(0, 7)) return mdDot(a) + '~' + b.slice(8);
  return mdDot(a) + '~' + mdDot(b);
}
/** v54 — 고3 칸: 달마다 한 줄로 묶고(1~12월, 다음 해 1~2월은 연도를 붙임) 날짜 옆에 일정 이름을 붙입니다.
 *  유형별 배지(t1 공식 · t2 대입 · t3 사설)로 위계를 주고, 날짜 없는 안내 줄(※)은 상세에서 봅니다. */
function exCellMok(list){
  if (!list.length) return '<span class="none">—</span>';
  var byM = {}, order = [], notes = 0, tips = [];
  list.forEach(function(r){
    var a = String((r && r.start) || '');
    var title = String((r && r.title) || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a)){ notes++; tips.push(title); return; }   // 날짜 없는 안내 줄(※)은 상세에서
    var k = a.slice(0, 7);
    if (!byM[k]) { byM[k] = []; order.push(k); }
    byM[k].push(r);
    tips.push(mokDateText(r) + ' ' + title + (r.memo ? ' — ' + r.memo : ''));
  });
  order.sort();
  var y0 = order.length ? order[0].slice(0, 4) : '';
  var html = order.map(function(k){
    var y = k.slice(0, 4), mo = +k.slice(5, 7);
    var arr = byM[k].slice().sort(function(a, b){
      var as = String(a.start), bs = String(b.start);
      return as < bs ? -1 : (as > bs ? 1 : 0);
    });
    var wide = (y !== y0);
    var items = arr.map(function(r){
      var it = mokItemOf(r);
      return '<span class="mi ' + it.tier + '"><b>' + esc(mokDateText(r)) + '</b><i>' + esc(it.name) + '</i></span>';
    }).join('');
    return '<span class="mm' + (wide ? ' wide' : '') + '"><em class="mo">' + (wide ? '<i class="yr">' + y + '</i>' : '') + mo + '월</em>' +
      '<span class="mis">' + items + '</span></span>';
  }).join('');
  if (notes) html += '<span class="mnote">※ 안내 ' + notes + '건 · 펼쳐 보기</span>';
  return '<span title="' + esc(tips.join(' / ')) + '">' + html + '</span>';
}
/** 학교별 비교 표 모델 — 학교마다 열별 일정 + 재원생 + 가장 급한 상태 */
function examSchoolModel(date){
  var byS = {}, order = [];
  (S.exams || []).forEach(function(r){
    var s = r.school || '(학교 미지정)';
    if (!byS[s]) { byS[s] = []; order.push(s); }
    byS[s].push(r);
  });
  return order.map(function(school){
    var list = byS[school].slice().sort(examRowSort);
    var b = { exam: [], math: [], mok: [], vac: [], etc: [] }, hasKind = {};
    list.forEach(function(r){
      var k = examBucketOf(r);
      b[k].push(r);
      if (k === 'exam') b.math.push(r);          // 수학 시험일은 정기고사 줄에서 뽑습니다
      var kd = r.kind || '정기고사';
      hasKind[kd] = (hasKind[kd] || 0) + 1;
    });
    var prio = 99, best = null;
    list.forEach(function(r){
      var t = examTagOf(examStateOf(r, date));
      if (t && t.prio < prio){ prio = t.prio; best = t; }
    });
    return { school: school, list: list, students: examStudents(school),
      level: schoolLevel(school, list),
      book: bookOf(school),                       // v29 — 📚 수학교과서·부교재
      best: best, prio: prio, b: b, hasKind: hasKind };
  });
}
/** v54 — 고3 줄에서 **날짜가 있는 일정 수** (날짜 없는 안내 줄 ※ 은 빼고 셈) */
function exMokDated(list){
  var n = 0;
  (list || []).forEach(function(r){ if (/^\d{4}-\d{2}-\d{2}$/.test(String((r && r.start) || ''))) n++; });
  return n;
}
/** 표 한 줄(요약) + 펼쳤을 때의 상세 */
function examRowHtml(m, date, f){
  var on = !!S.examOpen[m.school];
  function cellCls(key){
    return 'cell c' + key.charAt(0).toUpperCase() + key.slice(1) +
      (examColOn(key, f) ? '' : ' dimc') +
      (m.b[key].length ? '' : ' empty');
  }
  var dimRow = (f && f !== '전체' && !m.hasKind[f]) ? ' dim' : '';
  var bk = m.book || { book: '', sub: '' };
  function bookCell(field, label, mlbl, val){
    return '<div class="cell cBook' + (val ? '' : ' bnone') + '" data-eact="book" data-field="' + field + '"' +
      ' data-school="' + esc(m.school) + '" data-label="' + esc(label) + '" data-mlabel="' + esc(mlbl) + '"' +
      ' role="button" tabindex="0" title="' + esc((val || (label + ' 없음')) + ' — 클릭해서 수정') + '">' +
      (val ? '<span class="bk">' + esc(val) + '</span>' : '<span class="none">—</span>') +
      '<i class="pen">✏︎</i></div>';
  }
  return '<div class="exRow' + (on ? ' open' : '') + dimRow + '" data-school="' + esc(m.school) + '">' +
    '<div class="exSum" data-eact="toggle" role="button" tabindex="0" aria-expanded="' + (on ? 'true' : 'false') + '">' +
      '<div class="cSch"><span class="sWho"><b>' + esc(m.school) + '</b>' +
        examStuCountHtml(m) + '</span>' +                     // v61 — 이름과 총원은 한 줄에 붙여 둡니다
        (m.best ? '<span class="st ' + m.best.cls + '">' + esc(m.best.text) + '</span>' : '') +
        examGrdHtml(m) +                                     // v61 — 학년별 인원은 그 아래 한 줄
      '</div>' +
      bookCell('book', '수학교과서', '교과서', bk.book) +
      bookCell('sub', '부교재', '부교재', bk.sub) +
      '<div class="' + cellCls('exam') + '" data-label="' + esc(examColLabels().exam) + '" data-mlabel="기말">' + exCellExam(m.b.exam) + '</div>' +
      '<div class="' + cellCls('math') + '" data-label="수학 시험일" data-mlabel="수학일">' + exCellMath(m.b.math) + '</div>' +
      '<div class="' + cellCls('mok') + '" data-label="고3" data-mlabel="고3">' + exCellMok(m.b.mok) + '</div>' +
      '<div class="' + cellCls('vac') + '" data-label="' + esc(examColLabels().vac) + '" data-mlabel="방학">' + exCellVac(m.b.vac) + '</div>' +
      '<div class="' + cellCls('etc') + '" data-label="개학·종업·휴업" data-mlabel="개학·종업">' + exCellEtc(m.b.etc) + '</div>' +
      '<div class="cMore"><span class="mlbl">상세</span><i class="ar">▾</i></div>' +
    '</div>' +
    examDetHtml(m, date) +
  '</div>';
}
function examDetHtml(m, date){
  var rows = m.list.map(function(r){
    var st = examStateOf(r, date), tag = examTagOf(st);
    var math = st.math.map(function(it){
      return mdWd(it.date) + (it.time ? ' ' + it.time : '') + (it.subject ? ' ' + it.subject : '');
    }).join(' / ');
    var g = gradeTagOf(r.grade);
    return '<div class="drow" data-row="' + r.row + '">' +
      (g ? '<span class="dg">' + esc(g) + '</span>' : '') +
      '<span class="dk ' + (EXAM_KIND_CLS[r.kind] || 'k1') + '">' + esc(r.kind || '정기고사') + '</span>' +
      '<b class="dti">' + esc(r.title) + '</b>' +
      '<span class="dsp">' + esc(exSpanText(r)) + '</span>' +
      (tag ? '<span class="st ' + tag.cls + '">' + esc(tag.text) + '</span>' : '') +
      (((r.kind || '정기고사') === '정기고사' && math) ? '<span class="dm">수학 ' + esc(math) + '</span>' : '') +
      (r.memo ? '<span class="dmemo">' + esc(r.memo) + '</span>' : '') +
      '<span class="dact">' +
        '<button data-eact="edit" title="이 일정 수정">✏️ 수정</button>' +
        '<button class="del" data-eact="del" title="이 일정 삭제">🗑</button>' +
      '</span>' +
    '</div>';
  }).join('');
  var kids = m.students || [];
  var gstat = examGradeStat(kids);          // v61 — 학년별 인원 요약
  var gline = kids.length ? examGradeLine(gstat) : '';
  var stu = kids.length ? kids.map(function(k){
    var gn = gradeNum(k.grade);
    return '<button class="exstu' + (k.teacher === S.t ? '' : ' other') + '" data-eact="gostu" data-name="' + esc(k.name) +
      '" data-teacher="' + esc(k.teacher) + '" title="' + esc(k.name + ' (' + k.teacher + ' 반' + (gn ? ' · ' + gn + '학년' : '') + ') 진도 조회로 이동') + '">' +
      esc(k.name) + (k.teacher === S.t ? '' : '<i>' + esc(k.teacher) + '</i>') +
      (gn ? '<i class="gr" title="' + esc(String(k.grade).trim() || gn + '학년') + '">' + gn + '학년</i>' : '') + '</button>';
  }).join('') : '<span class="detEmpty">명단 관리에서 이 학교·학년을 넣으면 여기에 나옵니다.</span>';
  return '<div class="exDet">' +
    bookDetHtml(m) +
    '<div class="detSec"><div class="detH">세부 일정 <span class="n">' + m.list.length + '</span>' +
      '<span class="detEmpty" style="font-weight:700">일정 줄의 ✏️ 수정 · 🗑 으로 고치거나 지웁니다</span></div>' + rows + '</div>' +
    '<div class="detSec"><div class="detH">재원생 <span class="n">' + kids.length + '명</span>' +
      (kids.length ? '<span class="dgr">' + esc(gline) + '</span>' : '') + '</div>' +
      '<div class="detStu">' + stu + '</div></div>' +
  '</div>';
}
/** 펼친 상세의 교재 줄 (v29) */
function bookDetHtml(m){
  var bk = m.book || { book: '', sub: '', memo: '' };
  if (!bk.book && !bk.sub && !bk.memo) return '';
  return '<div class="detSec booksec"><div class="detH">📚 수학교과서 · 부교재' +
      '<span class="detEmpty" style="font-weight:700">표의 교과서·부교재 칸을 눌러 바로 고칩니다</span></div>' +
    '<div class="bookrow"><span class="bl">교과서</span><b>' + esc(bk.book || '—') + '</b>' +
      '<span class="bl">부교재</span><b>' + esc(bk.sub || '—') + '</b></div>' +
    (bk.memo ? '<div class="bmemo">' + esc(bk.memo) + '</div>' : '') +
  '</div>';
}
function renderExams(){
  var wrap = $('#examList');
  if (!wrap) return;
  var date = S.examDate || S.date || ymd(new Date());
  S.examDate = date;
  var dEl = $('#examDate');
  if (dEl && dEl.value !== date) dEl.value = date;
  paintTodayBtns();
  paintExamF();
  paintExamUnreg();       // v40 — 학사일정 미등록 학교 안내
  var f = S.examF || '전체';
  var empty = $('#examEmpty');
  if (!(S.exams || []).length){
    wrap.innerHTML = '';
    if (empty){
      empty.classList.remove('hidden');
      empty.innerHTML = S.booted
        ? '<div class="emptybox"><div class="big">등록된 학사일정이 없습니다.</div>' +
          '<div class="sub">＋ 학사일정 추가로 학교별 기말고사·방학·개학을 넣어 두면<br>입력 화면 D-day와 학생 이름 옆 배지에 자동으로 나옵니다.</div></div>'
        : '<div class="emptybox"><div class="big">학사일정을 불러오는 중입니다.</div>' +
          '<div class="sub">시트에서 일정을 읽고 있습니다. 잠시 기다리거나 위의 ⟳ 동기화를 눌러 주세요.</div></div>';
    }
    return;
  }
  if (empty) empty.classList.add('hidden');
  var labels = examColLabels();
  var model = examSchoolModel(date);
  model.sort(function(a, b){
    if (f !== '전체'){
      var ha = a.hasKind[f] ? 0 : 1, hb = b.hasKind[f] ? 0 : 1;
      if (ha !== hb) return ha - hb;
    }
    if (a.prio !== b.prio) return a.prio - b.prio;
    return a.school < b.school ? -1 : (a.school > b.school ? 1 : 0);
  });
  function hcls(key){
    if (f === '전체') return '';
    return examColOn(key, f) ? ' on' : ' off';
  }
  var head = '<div class="exHead">' +
    '<div class="hd">학교</div>' +
    '<div class="hd hbook">수학교과서</div>' +
    '<div class="hd hbook">부교재</div>' +
    '<div class="hd' + hcls('exam') + '">' + esc(labels.exam) + '</div>' +
    '<div class="hd' + hcls('math') + '">' + esc(labels.math) + '</div>' +
    '<div class="hd' + hcls('mok') + '">' + esc(labels.mok) + '</div>' +
    '<div class="hd' + hcls('vac') + '">' + esc(labels.vac) + '</div>' +
    '<div class="hd' + hcls('etc') + '">' + esc(labels.etc) + '</div>' +
    '<div class="hd"></div>' +
  '</div>';
  // v26 — 고등학교 / 중학교 섹션으로 나눠 그립니다 (섹션 안은 시험 임박 순 그대로)
  paintExamLv(model);
  var lv = S.examLv || '전체';
  var SECTIONS = [
    { key: '고', label: '🏫 고등학교', cls: 'lv-h' },
    { key: '중', label: '🎒 중학교', cls: 'lv-m' },
    { key: '', label: '🏷️ 학교급 미지정', cls: 'lv-n' }
  ];
  var byLv = { '고': [], '중': [], '': [] };
  model.forEach(function(m){ (byLv[m.level || ''] || (byLv[m.level || ''] = [])).push(m); });
  var body = '', shown = 0;
  SECTIONS.forEach(function(sec){
    if (lv !== '전체' && sec.key !== (lv === '고등학교' ? '고' : '중')) return;
    var arr = byLv[sec.key] || [];
    if (!arr.length) return;
    shown += arr.length;
    body += '<div class="exSec ' + sec.cls + '"><b>' + sec.label + '</b>' +
      '<span class="n">' + arr.length + '개교</span><span class="ln"></span></div>' +
      arr.map(function(m){ return examRowHtml(m, date, f); }).join('');
  });
  if (!shown){
    wrap.innerHTML = '<div class="exTbl">' + head + '<div class="exSec ' + (lv === '중학교' ? 'lv-m' : 'lv-h') + '">' +
      '<b>' + esc(lv) + '</b><span class="n">0개교</span><span class="ln"></span></div>' +
      '<div class="detEmpty" style="padding:16px 18px">' + esc(lv) + ' 일정이 없습니다.</div></div>';
    return;
  }
  wrap.innerHTML = '<div class="exTbl">' + head + body + '</div>';
}
/** 📅 학사일정 학교급 필터 칩 (고등학교 7 · 중학교 4 …) — v26 */
function paintExamLv(model){
  var wrap = $('#examLv');
  if (!wrap) return;
  var lv = S.examLv || '전체';
  var m = model || examSchoolModel(S.examDate || S.date || ymd(new Date()));
  var h = 0, j = 0;
  m.forEach(function(x){ if (x.level === '고') h++; else if (x.level === '중') j++; });
  wrap.innerHTML =
    '<button class="mfchip' + (lv === '전체' ? ' on' : '') + '" data-lv="전체">전체 학교<span class="n">' + m.length + '</span></button>' +
    '<button class="mfchip' + (lv === '고등학교' ? ' on' : '') + '" data-lv="고등학교">🏫 고등학교<span class="n">' + h + '</span></button>' +
    '<button class="mfchip' + (lv === '중학교' ? ' on' : '') + '" data-lv="중학교">🎒 중학교<span class="n">' + j + '</span></button>';
}
/** v25 — 학교 줄 접기/펼치기 (다시 그리지 않고 그 자리에서) */
function toggleExamRow(sum){
  var host = sum.closest('.exRow');
  if (!host) return;
  var sch = host.dataset.school || '';
  var on = !host.classList.contains('open');
  if (sch) S.examOpen[sch] = on;
  host.classList.toggle('open', on);
  sum.setAttribute('aria-expanded', on ? 'true' : 'false');
}

/** 학사일정 편집 모달 열기 (row 없으면 새 일정) */
function openExamModal(row){
  S.exRow = row ? row.row : 0;
  var t = $('#examModalTitle');
  if (t) t.textContent = row ? '✏️ 학사일정 수정' : '📅 학사일정 추가';
  var schools = examSchools();
  var dl = $('#exSchoolList');
  if (dl) dl.innerHTML = schools.map(function(s){ return '<option value="' + esc(s) + '"></option>'; }).join('');
  $('#exSchool').value = row ? row.school : '';
  $('#exGrade').value = row ? (row.grade || '') : (examSchools().length ? '' : '');
  $('#exKind').value = row ? (row.kind || '정기고사') : '정기고사';
  $('#exTitle').value = row ? row.title : '';
  $('#exStart').value = row ? (row.start || '') : (S.examDate || S.date || '');
  $('#exEnd').value = row ? (row.end || '') : (S.examDate || S.date || '');
  $('#exMath').value = row ? (row.math || '') : '';
  $('#exSubject').value = row ? (row.subject || '') : '';
  $('#exMemo').value = row ? (row.memo || '') : '';
  $('#exHint').innerHTML = row
    ? '이 일정만 바뀝니다. 지우면 입력 화면 배지에서도 바로 빠집니다.'
    : '학생 이름 옆 배지와 입력 화면 D-day 바에 바로 반영됩니다.';
  $('#examModal').classList.remove('hidden');
  setTimeout(function(){ var el = $('#exSchool'); if (el) el.focus(); }, 30);
}
function closeExamModal(){ $('#examModal').classList.add('hidden'); }
function saveExam(){
  var payload = {
    row: S.exRow || 0,
    school: ($('#exSchool').value || '').trim(),
    grade: ($('#exGrade').value || '').trim(),
    kind: $('#exKind').value,
    title: ($('#exTitle').value || '').trim(),
    start: $('#exStart').value,
    end: $('#exEnd').value || $('#exStart').value,
    math: ($('#exMath').value || '').trim(),
    subject: ($('#exSubject').value || '').trim(),
    memo: ($('#exMemo').value || '').trim()
  };
  if (!payload.school){ toast('학교 이름을 넣어 주세요.'); $('#exSchool').focus(); return; }
  if (!payload.title){ toast('일정명을 넣어 주세요.'); $('#exTitle').focus(); return; }
  if (!payload.start && payload.kind !== '고3'){ toast('시작일을 넣어 주세요.'); $('#exStart').focus(); return; }
  var btn = $('#exSave');
  btn.disabled = true; btn.textContent = '저장 중…';
  call('apiExamSave', [payload], function(res){
    btn.disabled = false; btn.textContent = '저장';
    if (!res || !res.ok){ toast((res && res.message) || '학사일정을 저장하지 못했습니다.', true); return; }
    S.exams = res.exams || S.exams;
    closeExamModal();
    renderExams();
    renderDday();
    renderRows();
    toast(payload.school + ' · ' + payload.title + (res.updated ? ' 일정을 고쳤습니다.' : ' 일정을 넣었습니다.'));
  }, function(err){
    btn.disabled = false; btn.textContent = '저장';
    toast('저장 실패: ' + (err && err.message ? err.message : err), true);
  });
}
function deleteExam(row, btn){
  call('apiExamDelete', [{ row: row.row, school: row.school, grade: row.grade, title: row.title }], function(res){
    if (!res || !res.ok){ toast((res && res.message) || '삭제하지 못했습니다.', true); return; }
    S.exams = res.exams || S.exams.filter(function(r){ return r.row !== row.row; });
    renderExams();
    renderDday();
    renderRows();
    toast(row.school + ' · ' + row.title + ' 일정을 지웠습니다.');
  }, function(err){
    toast('삭제 실패: ' + (err && err.message ? err.message : err), true);
  });
}
function examRowByNum(n){ var hit = null; (S.exams || []).forEach(function(r){ if (r.row === n) hit = r; }); return hit; }

/* ── v29 — 📚 학교 줄의 수학교과서·부교재 칸을 그 자리에서 고칩니다 (v30 — 여러 줄) ── */
function startBookEdit(cell){
  if (!cell || cell.dataset.editing === '1') return;
  var school = cell.dataset.school || '';
  var field = cell.dataset.field === 'sub' ? 'sub' : 'book';
  if (!school) return;
  var label = cell.dataset.label || (field === 'sub' ? '부교재' : '수학교과서');
  var cur = bookOf(school)[field] || '';
  var lines = String(cur).split('\n').length;
  cell.dataset.editing = '1';
  cell.classList.remove('bnone');
  cell.innerHTML = '<textarea class="bkEdit" rows="' + Math.max(2, Math.min(8, lines)) + '" maxlength="400"' +
    ' placeholder="' + esc(label + ' 입력 — Enter 저장, Shift+Enter 줄바꿈') + '">' + esc(cur) + '</textarea>';
  var inp = cell.querySelector('textarea');
  if (!inp) return;
  var done = false;
  function fit(){
    inp.style.height = 'auto';
    inp.style.height = Math.min(180, Math.max(18, inp.scrollHeight + 2)) + 'px';
  }
  function finish(save){
    if (done) return;
    done = true;
    var val = String(inp.value || '').trim();
    if (!save || val === cur){ renderExams(); return; }
    var payload = { school: school };
    payload[field] = val;
    cell.classList.add('saving');
    call('apiBookSave', [payload], function(res){
      if (!res || !res.ok){ toast((res && res.message) || '교과서 정보를 저장하지 못했습니다.', true); renderExams(); return; }
      S.books = res.bySchool || S.books;
      renderExams();
      toast(school + ' ' + label + ' ' + (val ? '저장했습니다.' : '칸을 비웠습니다.'));
    }, function(err){
      toast('저장 실패: ' + (err && err.message ? err.message : err), true);
      renderExams();
    });
  }
  inp.addEventListener('keydown', function(e){
    // Enter 저장 · Shift+Enter(또는 Alt+Enter) 줄바꿈 · Esc 취소
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey){ e.preventDefault(); finish(true); }
    else if (e.key === 'Escape'){ e.preventDefault(); finish(false); }
  });
  inp.addEventListener('input', fit);
  inp.addEventListener('blur', function(){ finish(true); });
  setTimeout(function(){ try { inp.focus(); inp.select(); fit(); } catch(eM){} }, 20);
}

/* ───────────────────── 🕒 시간표 탭 (v26) ─────────────────────
 * 학생DB 한 곳(S.allDays·S.slots·S.schools)에서 바로 그립니다 — 명단 관리에서 요일·시간대·
 * 학교·학년을 바꾸거나 입력 화면 배지로 시간대를 바꾸면 이 탭도 그대로 따라옵니다.
 *   · 세로: 1부 / 2부 / 시간 미지정 · 가로: 월~토
 *   · 평일 1부 '5시'(17:00~20:00) · 2부 '7시'(19:00~22:00)
 *     토요일 1부 '10시'(10:00~13:00) · 2부 '12시'(12:00~15:00)
 *   · 보강(오늘 이후만)
 *     ① 보강예약 시트 — '＋ 보강 추가' · '오늘만 학생 추가(보강)' 으로 넣은 보강 (새로고침 유지)
 *     ② 누적기록에 저장된 보강 — 그 날짜 요일이 학생DB 정규 요일에 없는 학생의 기록
 *     지난 날짜 보강은 서버(보강예약)에서도 정리되고 화면에서도 빠집니다. 누적기록은 그대로.
 */
var ttSlotSel = '';   // 보강 추가 모달에서 고른 시간대 (그 날짜 요일 이름표 | '')
var CURTAB = 'input'; // 지금 보고 있는 탭 ('input' | 'tt' | 'lookup' | 'msg' | 'exam' | 'todo') — 보강 바로가기가 어느 날짜를 바꿀지 (v28)

function todayYmd(){ return ymd(new Date()); }

/** 이번 주(월요일 시작) 그 요일의 날짜 'YYYY-MM-DD' */
function ttWeekDate(day){
  var now = new Date();
  var i = DAYS.indexOf(day);
  var dow = now.getDay();                              // 0=일 … 6=토
  var mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((dow + 6) % 7));
  return ymd(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
}
/** 시간표에 보일 선생님 목록 (선생님DB + 학생DB) */
function ttTeacherList(){
  var out = [];
  (S.teachers || []).forEach(function(t){ if (t && out.indexOf(t) < 0) out.push(t); });
  Object.keys(S.allDays || {}).forEach(function(t){ if (t && out.indexOf(t) < 0) out.push(t); });
  return out;
}
/** 그 선생님·그 요일의 정규 명단 (지금 고른 선생님이 아니어도 조회) */
function rosterOfDay(teacher, day){
  var m = (S.allDays || {})[teacher];
  return (m && m[day]) ? m[day] : [];
}
function inRosterOf(teacher, name, day){ return rosterOfDay(teacher, day).indexOf(name) >= 0; }
/** 그 선생님 반 학생의 그 요일 시간대 — 그 요일 이름표 | '' */
function ttSlotOf(teacher, name, day){
  var m = (S.slots || {})[teacher];
  var o = m ? m[name] : null;
  return (o && o[day]) ? slotForDay(o[day], day) : '';
}
function ttOrderRank(teacher){
  var rank = {};
  ((S.orders || {})[teacher] || []).forEach(function(n, i){ rank[n] = i; });
  return rank;
}
/** ❄️ 그 선생님·그 요일의 특강 학생 (반 순서 · 휴원생 제외) — v55 */
function ttSpecialOf(teacher, day){
  if (!spMode() || !day) return [];
  var m = (S.special || {})[teacher] || {};
  var order = ttOrderRank(teacher);
  var out = Object.keys(m).filter(function(n){
    var sp = m[n];
    if (!sp || !sp.on) return false;
    if ((sp.days || []).indexOf(day) < 0) return false;
    return !isWonStudent(n, teacher);
  });
  out.sort(function(a, b){ var ra = order[a] === undefined ? 1e9 : order[a], rb = order[b] === undefined ? 1e9 : order[b]; return ra - rb; });
  return out;
}
/** '영동일고2' — 학교 + 학년 숫자 (학교·학년이 없으면 있는 것만) */
function ttPrefixOf(teacher, name){
  var m = ((S.schools || {})[teacher] || {})[name] || {};
  var sch = String(m.school || '').trim();
  var gr = String(m.grade || '').trim();
  var gn = (gr.match(/\d/) || [''])[0];
  if (sch && gn) return sch + gn;
  if (sch) return sch;
  return gr;
}
/**
 * 그 선생님·그 요일의 보강 — [{date, name, slot, day, res, rec, inReg, done}]
 *   res = 보강예약(＋ 보강 추가·오늘만 추가), rec = 누적기록에 저장된 보강
 * v116 — 그 요일 정규 명단에 있는 학생의 보강(같은 날 정규 수업 + 보강)도 포함합니다(inReg:true → 정규 칸 이름 옆 +보강 배지).
 *         정규 명단에 없는 학생은 예전 그대로 독립 보강 항목(ex · ✕)입니다.
 * 오늘(Asia/Seoul) 이전 날짜는 넣지 않습니다.
 */
function ttExtrasOf(teacher, day){
  var today = todayYmd();
  var out = [], seen = {};
  function add(x){
    if (!x.name || !x.date) return;
    if (isXdOf(teacher, x.date, x.name)) return;     // v28 — 오늘 목록에서 ✕로 뺀 보강은 시간표에도 안 보입니다
    var k = x.date + '|' + x.name;
    if (seen[k]) return;
    seen[k] = 1;
    var wd = x.day || dayOfDate(x.date) || day || '';
    var inReg = inRosterOf(teacher, x.name, wd);
    x.inReg = inReg;
    x.done = (inReg && x.res) ? extraDoneFor(teacher, x.date, x.name) : false;
    out.push(x);
  }
  // ① 이번 화면에서 방금 추가한 보강 (아직 서버에 저장되기 전일 수 있음)
  Object.keys(S.extra || {}).forEach(function(k){
    var p = k.split('|'), t = p[0], d = p[1];
    if (t !== teacher || !d || d < today) return;
    if (dayOfDate(d) !== day) return;
    (S.extra[k] || []).forEach(function(x){
      add({ date: d, name: x.n, slot: slotForDay(x.s || '', day), day: day, res: true });
    });
  });
  // ② 보강예약 시트 (새로고침해도 남는 보강) — v116 같은 날 정규 수업일 학생도 포함
  (S.extras || []).forEach(function(e){
    if (e.teacher !== teacher || !e.date || e.date < today) return;
    if ((e.day || dayOfDate(e.date)) !== day) return;
    add({ date: e.date, name: e.name, slot: slotForDay(e.slot || '', day), day: day, res: true });
  });
  // ③ 누적기록에 이미 저장된 보강 — 그 날짜 요일이 정규 요일에 없는 학생 (기존 그대로)
  (S.byT[teacher] || []).forEach(function(r){
    if (!r.date || r.date < today) return;
    var wd = dayOfDate(r.date);
    if (!wd || wd !== day) return;
    if (inRosterOf(teacher, r.name, wd)) return;
    add({ date: r.date, name: r.name, slot: '', day: wd, rec: true });
  });
  out.sort(function(a, b){ return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
  return out;
}
/** 한 칸(선생님 · 요일 · 부)에 들어갈 사람 — rank 0=1부, 1=2부, 2=시간 미지정
 *  v116 — exIn: 같은 날 정규 수업일 학생의 보강(정규 칸의 이름 옆 +보강 배지로 그립니다 · 중복 2줄 없음) */
function ttCell(teacher, day, rank){
  var order = ttOrderRank(teacher);
  var reg = rosterOfDay(teacher, day).filter(function(n){
    return slotRank(ttSlotOf(teacher, n, day)) === rank;
  }).sort(function(a, b){
    var ra = order[a] === undefined ? 1e9 : order[a];
    var rb = order[b] === undefined ? 1e9 : order[b];
    if (ra !== rb) return ra - rb;
    return a < b ? -1 : (a > b ? 1 : 0);
  });
  var exIn = {}, ex = [];
  ttExtrasOf(teacher, day).forEach(function(e){
    if (e.inReg) exIn[e.name] = e;
    else if (slotRank(e.slot) === rank) ex.push(e);
  });
  return { reg: reg, ex: ex, exIn: exIn };
}
function ttRowLabel(rank){
  // v151 — 하루 시간 순서(🌅 미라클 → ❄️ 특강 → 📅 정규)에 맞춰 정규 줄 이름표 앞에 📅 정규 를 붙입니다
  if (rank === 0) return { t: '📅 정규 1부', a: '5시 · 17:00~20:00', b: '토 10시 · 10:00~13:00' };
  if (rank === 1) return { t: '📅 정규 2부', a: '7시 · 19:00~22:00', b: '토 12시 · 12:00~15:00' };
  return { t: '📅 정규 미지정', a: '요일만 정해진 학생', b: '' };
}
/* ───── v151 — 📅 정규 시간표 안의 🌅 미라클모닝 줄 (정현+민지애 통합 · 어느 선생님 반을 보든 같은 전체 명단) ─────
 *  · 주간 기준: 이번 주(월~토)에 미라클모닝 기록이 있으면 이번 주, 없으면 1월 4일 개강주(MM_OPEN_MON) 의 같은 요일 날짜로 매칭.
 *  · 기록이 한 주에도 없으면 각 선생님 표/카드 위에 `🌅 미라클모닝 — … 주 등록된 학생이 없습니다 · 🌅 미라클모닝 탭에서 등록하세요` 안내 한 줄.
 */
function ttMiracleBaseMon(){
  var mon = spMonOf(todayYmd()), list = mmList();
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].date >= mon && list[i].date <= spAddDays(mon, 5)) return mon;
  return MM_OPEN_MON;
}
function ttMiracleDateOf(day){ return spAddDays(ttMiracleBaseMon(), Math.max(0, DAYS.indexOf(day))); }
function ttMiracleOf(day){ return mmOn(ttMiracleDateOf(day)); }
function ttMiracleWeekLabel(){ var m = ttMiracleBaseMon(); return spFmtMD(m) + '~' + spFmtMD(spAddDays(m, 5)); }
/** 🌅 미라클모닝 학생 한 명 — 이름 옆 정/민 작게 · 상태는 비예정만 작게 · 누르면 진도 조회 (data-name/data-teacher) */
function ttMiraHtml(it){
  var nm = String((it && it.name) || '');
  var tchr = String((it && it.teacher) || '') || mmTeacherOf(nm);
  var pre = tchr ? ttPrefixOf(tchr, nm) : '';
  var st = mmNormStat(it && it.status);
  var scls = (st === '출석') ? ' att' : (st === '결석' ? ' abs' : (st === '지각' ? ' late' : ''));
  var tip = nm + ' · 🌅 미라클모닝' + (tchr ? ' (' + tchr + ')' : '') + ' · ' + st + (it && it.memo ? ' · ' + it.memo : '') + ' — 누르면 진도 조회로 이동';
  return '<div class="ttstu mirastu' + scls + '" data-name="' + esc(nm) + '" data-teacher="' + esc(tchr) + '" role="button" tabindex="0" title="' + esc(tip) + '">' +
    (pre ? '<i class="sc">' + esc(pre) + '</i> ' : '') + '<b>' + esc(nm) + '</b>' +
    (tchr ? '<em class="mmtc" title="' + esc(tchr + ' 선생님 반') + '">' + esc(mmTchrChar(tchr)) + '</em>' : '') +
    (st === '출석' ? '<span class="mmstt">✓</span>' : (st === '지각' ? '<span class="mmstt">지각</span>' : (st === '결석' ? '<span class="mmstt">결석</span>' : ''))) +
  '</div>';
}
/** 학생 한 명 — 학교학년 이름 (누르면 진도 조회) · v116 mk: 같은 날 정규 수업 + 보강이면 이름 옆에 작은 +보강 배지 */
function ttStuHtml(teacher, name, mk){
  var pre = ttPrefixOf(teacher, name);
  var tip = name + (pre ? ' · ' + pre : ' · 학교·학년 미지정') +
    (mk ? ' · ' + (mk.slot ? mk.slot + ' ' : '') + '보강 포함' + (mk.done ? ' (보강완료)' : '') + ' — 정규 칸에 +보강 배지로 표시' : '') +
    ' — 누르면 진도 조회로 이동';
  return '<div class="ttstu' + (mk ? ' has-mk' + (mk.done ? ' done' : '') : '') + '" data-name="' + esc(name) + '" data-teacher="' + esc(teacher) + '" role="button" tabindex="0"' +
    ' title="' + esc(tip) + '">' +
    (pre ? '<i class="sc">' + esc(pre) + '</i> ' : '') + '<b>' + esc(name) + '</b>' +
    (mk ? '<em class="bx mk">+보강</em>' + (mk.res ? '<button class="ttx" data-ttrm="' + esc(mk.date) + '" data-name="' + esc(name) + '" title="이 날 보강만 빼기 (정규 칸은 그대로)">✕</button>' : '') : '') +
  '</div>';
}
/** 보강 한 명 — 이름 + `보강` 배지 + (오늘이 아니면) 날짜 + 예약이면 ✕ */
function ttExHtml(teacher, e){
  var pre = ttPrefixOf(teacher, e.name);
  var today = todayYmd();
  var md = mdDot(e.date);
  var when = (e.date === today) ? '오늘' : md + '(' + (dayOfDate(e.date) || '') + ')';
  var tip = when + ' 보강' + (e.slot ? ' · ' + e.slot : ' · 시간 미지정') +
    (e.rec ? ' · 누적기록에 저장된 보강' : ' · 보강예약') + ' — 이름을 누르면 진도 조회';
  return '<div class="ttstu ex" data-name="' + esc(e.name) + '" data-teacher="' + esc(teacher) + '" role="button" tabindex="0"' +
    ' title="' + esc(tip) + '">' +
    (pre ? '<i class="sc">' + esc(pre) + '</i> ' : '') + '<b>' + esc(e.name) + '</b>' +
    '<em class="bx">보강</em>' + (e.date !== today ? '<span class="bd">' + esc(md) + '</span>' : '') +
    (e.res ? '<button class="ttx" data-ttrm="' + esc(e.date) + '" data-name="' + esc(e.name) + '"' +
      ' title="보강 취소 — 보강예약에서 뺍니다 (누적기록은 그대로)">✕</button>' : '') +
  '</div>';
}
function ttCellHtml(teacher, day, rank){
  var c = ttCell(teacher, day, rank);
  return c.reg.map(function(n){ return ttStuHtml(teacher, n, c.exIn[n]); }).join('') +
    c.ex.map(function(e){ return ttExHtml(teacher, e); }).join('');
}
/** 그 선생님 반 — 서로 다른 재원생 수 + 이번 주 보강 수 */
function ttBlockCounts(teacher){
  var seen = {}, reg = 0, ex = 0;
  DAYS.forEach(function(d){
    rosterOfDay(teacher, d).forEach(function(nm){ if (!seen[nm]) { seen[nm] = 1; reg++; } });
    ex += ttExtrasOf(teacher, d).length;
  });
  return { reg: reg, ex: ex };
}
/** 선생님 한 분 시간표 — PC 표 */
function ttBlockHtml(teacher){
  var today = todayYmd(), td = dayOfDate(today);
  var cnt = ttBlockCounts(teacher), regN = cnt.reg, exN = cnt.ex;
  var head = '<tr><th class="ttc0">시간</th>' + DAYS.map(function(d){
    // v116 — 같은 날 정규 수업일 보강은 정규 명단에 이미 들어 있으므로 인원에 두 번 세지 않습니다
    var n = rosterOfDay(teacher, d).length + ttExtrasOf(teacher, d).filter(function(e){ return !e.inReg; }).length;
    return '<th class="ttd' + (d === td ? ' today' : '') + '">' + d + '<span class="n">' + n + '</span></th>';
  }).join('') + '</tr>';
  function row(rank){
    var L = ttRowLabel(rank);
    var cells = DAYS.map(function(d){
      var inner = ttCellHtml(teacher, d, rank);
      return '<td class="ttcell r' + rank + (d === td ? ' today' : '') + (inner ? '' : ' empty') + '">' + inner + '</td>';
    }).join('');
    return '<tr class="r' + rank + '"><th class="ttc0"><b>' + L.t + '</b><span>' + L.a + '</span>' +
      (L.b ? '<span>' + L.b + '</span>' : '') + '</th>' + cells + '</tr>';
  }
  var anyUn = DAYS.some(function(d){ var c = ttCell(teacher, d, 2); return c.reg.length || c.ex.length; });
  // ❄️ 특강 줄 (v55) — 그 요일 특강 수강생이 한 명이라도 있으면 추가 (v151 — 🌅 미라클 줄 다음 · 📅 정규 줄 앞)
  var anySp = spMode() && DAYS.some(function(d){ return ttSpecialOf(teacher, d).length; });
  function rowSp(){
    var cells = DAYS.map(function(d){
      var list = ttSpecialOf(teacher, d);
      var inner = list.map(function(n){ return ttStuHtml(teacher, n); }).join('');
      return '<td class="ttcell sp' + (d === td ? ' today' : '') + (inner ? '' : ' empty') + '">' + inner + '</td>';
    }).join('');
    return '<tr class="rsp"><th class="ttc0"><b>❄️ 특강</b><span>13:00~16:00</span></th>' + cells + '</tr>';
  }
  // v151 — 🌅 미라클 줄 (맨 위 · 하루 시간 순서 09:00~12:00) — 정현+민지애 통합 전체 명단 · 어느 선생님 반을 보든 같습니다
  var anyMira = DAYS.some(function(d){ return ttMiracleOf(d).length; });
  function rowMira(){
    var cells = DAYS.map(function(d){
      var list = ttMiracleOf(d);
      var inner = list.map(ttMiraHtml).join('');
      return '<td class="ttcell mira' + (d === td ? ' today' : '') + (inner ? '' : ' empty') + '">' + inner + '</td>';
    }).join('');
    return '<tr class="rmira"><th class="ttc0"><b>🌅 미라클</b><span>09:00~12:00</span><span>' + ttMiracleWeekLabel() + ' 주 · 통합</span></th>' + cells + '</tr>';
  }
  var spN = 0;
  DAYS.forEach(function(d){ spN += ttSpecialOf(teacher, d).length; });
  return '<div class="ttblock" data-teacher="' + esc(teacher) + '">' +
    '<div class="ttbh"><b>' + esc(teacher) + '</b><span class="role">선생님</span>' +
      '<span class="st">재원생 <b>' + regN + '</b>명</span>' +
      (exN ? '<span class="st ex">보강 <b>' + exN + '</b>명</span>' : '') +
      (spN ? '<span class="st sp">특강 <b>' + spN + '</b>명</span>' : '') +
    '</div>' +
    (!anyMira ? '<div class="ttmmnote">🌅 미라클모닝 — ' + ttMiracleWeekLabel() + ' 주 등록된 학생이 없습니다 · 🌅 미라클모닝 탭에서 등록하세요</div>' : '') +
    '<table class="mjtt"><colgroup><col class="c0">' + DAYS.map(function(){ return '<col>'; }).join('') + '</colgroup>' +
    '<thead>' + head + '</thead><tbody>' + rowMira() + (anySp ? rowSp() : '') + row(0) + row(1) + (anyUn ? row(2) : '') + '</tbody></table>' +
  '</div>';
}
/** 선생님 한 분 시간표 — 모바일: 요일별 세로 카드 */
function ttCardsBlockHtml(teacher){
  var today = todayYmd(), td = dayOfDate(today);
  var cnt = ttBlockCounts(teacher), regN = cnt.reg, exN = cnt.ex;
  var anyMira = DAYS.some(function(d){ return ttMiracleOf(d).length; });
  var cards = DAYS.map(function(d){
    var spList = spMode() ? ttSpecialOf(teacher, d) : [];
    var miraList = ttMiracleOf(d);   // v151 — 🌅 미라클모닝 (정현+민지애 통합 · 어느 선생님 카드든 같은 명단)
    var n = rosterOfDay(teacher, d).length + ttExtrasOf(teacher, d).filter(function(e){ return !e.inReg; }).length + spList.length;   // v116 — 같은 날 정규 수업일 보강은 두 번 세지 않음
    var regParts = '';
    [0, 1, 2].forEach(function(rank){
      var c = ttCell(teacher, d, rank);
      if (!c.reg.length && !c.ex.length) return;
      var L = ttRowLabel(rank);
      var sub = (rank === 2) ? '요일만' : partLabel(d, rank + 1);
      regParts += '<div class="ttdr"><span class="pl">' + L.t + '<i>' + esc(sub) + '</i></span>' +
        '<div class="ttdv">' + ttCellHtml(teacher, d, rank) + '</div></div>';
    });
    var miraPart = miraList.length
      ? '<div class="ttdr mira"><span class="pl">🌅 미라클<i>09:00~12:00</i></span>' +
        '<div class="ttdv">' + miraList.map(ttMiraHtml).join('') + '</div></div>'
      : '';
    var spPart = spList.length
      ? '<div class="ttdr sp"><span class="pl">❄️ 특강<i>13:00~16:00</i></span>' +
        '<div class="ttdv">' + spList.map(function(nm){ return ttStuHtml(teacher, nm); }).join('') + '</div></div>'
      : '';
    var parts = miraPart + spPart + regParts;   // v151 — 하루 시간 순서: 🌅 미라클 → ❄️ 특강 → 📅 정규
    return '<div class="ttdc' + (d === td ? ' today' : '') + '">' +
      '<div class="ttdh"><b>' + d + '</b><span class="d">' + esc(mdDot(ttWeekDate(d))) + '</span>' +
        (d === td ? '<span class="tdy">오늘</span>' : '') +
        '<span class="n">' + n + '명</span></div>' +
      (parts || '<div class="ttdr"><span class="pl">수업 없음</span><div class="ttdv"></div></div>') +
    '</div>';
  }).join('');
  return '<div class="ttmblock" data-teacher="' + esc(teacher) + '">' +
    '<div class="ttbh"><b>' + esc(teacher) + '</b><span class="role">선생님</span>' +
      '<span class="st">재원생 <b>' + regN + '</b>명</span>' +
      (exN ? '<span class="st ex">보강 <b>' + exN + '</b>명</span>' : '') +
    '</div>' +
    (!anyMira ? '<div class="ttmmnote">🌅 미라클모닝 — ' + ttMiracleWeekLabel() + ' 주 등록된 학생이 없습니다 · 🌅 미라클모닝 탭에서 등록하세요</div>' : '') +
    cards + '</div>';
}
function paintTTF(){
  var wrap = $('#ttF');
  if (!wrap) return;
  var f = S.ttF || '전체';
  var html = '<button class="mfchip' + (f === '전체' ? ' on' : '') + '" data-ttf="전체">전체 선생님</button>';
  ttTeacherList().forEach(function(t){
    html += '<button class="mfchip' + (f === t ? ' on' : '') + '" data-ttf="' + esc(t) + '">' + esc(t) + '</button>';
  });
  wrap.innerHTML = html;
}
/* ───── 🕒 v66 — 👥 학원생 전체 목록 (모든 선생님 통합 · 시간표 오른쪽 패널) ─────
 * 부팅 응답(S.allDays·slots·orders·schools·statuses·sum)만으로 만듭니다 — 서버 호출 없음.
 * 목록은 선생님 필터(S.ttF)와 무관하게 항상 전체 학원생입니다.
 *   · 재원생 = 요일이 하나라도 있는 학생 · 신입생 = 비배정 + 상태 '신입' · 휴원생 = 비배정 + 상태 '휴원'
 *   · 휴원생은 기본 숨김(S.ttAllWon=false), 켜면 흐리게 + 「휴원」 배지
 *   · 이름을 누르면 시간표와 똑같이 ttGoStudent() → 🔍 학생별 진도 조회
 */
function ttAllData(){
  var out = [], seen = {}, ts = ttTeacherList();
  ts.forEach(function(t){
    var names = [], nseen = {};
    function add(n){
      n = String(n == null ? '' : n).trim();
      if (n && !nseen[n]){ nseen[n] = 1; names.push(n); }
    }
    ((S.orders || {})[t] || []).forEach(add);
    DAYS.forEach(function(d){ rosterOfDay(t, d).forEach(add); });
    Object.keys((S.slots || {})[t] || {}).forEach(add);
    var scm = (S.schools || {})[t] || {};
    Object.keys(scm).forEach(add);
    Object.keys((S.statuses || {})[t] || {}).forEach(add);
    Object.keys((S.special || {})[t] || {}).forEach(add);
    Object.keys((S.sum || {})[t] || {}).forEach(add);
    if (t === S.t) (S.students || []).forEach(add);
    else (S.byT[t] || []).forEach(function(r){ add(r.name); });
    names.forEach(function(n){
      var k = t + '|' + n;
      if (seen[k]) return;
      seen[k] = 1;
      var st = 'reg';
      if (unassignedOf(t, n)) st = (statusOf(n, t) === '휴원') ? 'won' : 'new';
      var inf = scm[n] || {};
      out.push({ name: n, teacher: t,
        school: String(inf.school || '').trim(), grade: String(inf.grade || '').trim(), status: st });
    });
  });
  return out;
}
/** 검색어에 맞는가 — 이름 일부 · 초성(ㅇㅁㄱ) · 학교/학년 */
function ttAllMatch(stu, q){
  var s = String(q || '').replace(/\s+/g, '').toLowerCase();
  if (!s) return true;
  var n = String(stu.name || '').toLowerCase();
  if (n.indexOf(s) >= 0 || choOf(n).indexOf(s) >= 0) return true;
  var sc = (String(stu.school || '') + String(stu.grade || '')).replace(/\s+/g, '').toLowerCase();
  return sc.indexOf(s) >= 0;
}
/** 선생님 배지 색 — 선생님 목록 순서대로 4색 반복 */
function ttAllTeacherCls(t){
  var ts = ttTeacherList(), i = ts.indexOf(t);
  if (i < 0) i = 0;
  return 'tc' + (i % 4);
}
/** 지금 검색·정렬·방향·휴원 토글로 보일 목록 — v68: 선생님별 묶기 + 안에서 정렬 · v69: 학년순 중·고등 분리
 *   · 가나다순 ↑ 이름 ㄱ→ㅎ / ↓ 이름 ㅎ→ㄱ (동점이면 선생님 순서)
 *   · 학년순   ↑ 중1→중2→중3→고1→고2→고3 / ↓ 고3→고2→고1→중3→중2→중1 (v69 — 중·고등 분리),
 *             학년 미지정은 ↑·↓ 모두 맨 아래, 같은 학년은 이름 ㄱ→ㅎ
 *   · 선생님별(S.ttAllByTeacher) OFF = 전체를 통합 정렬 / ON = 선생님DB 순서(정현 → 민지애)로 묶고
 *     각 선생님 안에서 위 정렬과 방향(↑/↓)을 그대로 적용합니다. 선생님 묶음 순서는 방향과 무관하게 DB 순서입니다.
 */
function ttAllSorted(){
  var q = S.ttAllQ || '', sort = (S.ttAllSort === 'grade') ? 'grade' : 'name', ts = ttTeacherList();
  var desc = (S.ttAllDir === 'desc');
  var tRank = {};
  ts.forEach(function(t, i){ tRank[t] = i; });
  var out = ttAllData().filter(function(stu){
    if (!S.ttAllWon && stu.status === 'won') return false;
    return ttAllMatch(stu, q);
  });
  /** 이름 ㄱ→ㅎ (동점이면 선생님 순서) — ↑·↓ 모두 이 기준을 씁니다 */
  function cmpName(a, b){
    if (a.name !== b.name) return a.name < b.name ? -1 : 1;
    var ra = (tRank[a.teacher] === undefined) ? 99 : tRank[a.teacher];
    var rb = (tRank[b.teacher] === undefined) ? 99 : tRank[b.teacher];
    return ra - rb;
  }
  /** 선생님 한 명 안(또는 전체 통합)에서 적용하는 정렬 — v68 · 학년 키는 v69 */
  function cmpWithin(a, b){
    if (sort === 'grade'){
      // v69 — 숫자만 비교하면 중1·고1이 섞이므로 학교급+학년 키로 비교합니다 (중1=1 … 고3=6, 미지정=99)
      var ga = gradeSortKey(a.grade), gb = gradeSortKey(b.grade);
      if (ga !== gb){
        if (ga === 99) return 1;            // 학년 미지정은 ↑·↓ 모두 맨 아래
        if (gb === 99) return -1;
        return desc ? gb - ga : ga - gb;    // ↓는 고3 → … → 중1
      }
      return cmpName(a, b);
    }
    if (a.name !== b.name) return (desc ? (a.name > b.name) : (a.name < b.name)) ? -1 : 1;
    return cmpName(a, b);
  }
  out.sort(function(a, b){
    if (S.ttAllByTeacher){
      var ta = tRank[a.teacher] === undefined ? 99 : tRank[a.teacher];
      var tb = tRank[b.teacher] === undefined ? 99 : tRank[b.teacher];
      if (ta !== tb){
        if (ta === 99) return 1;            // 목록에 없는 선생님은 항상 맨 뒤
        if (tb === 99) return -1;
        return ta - tb;                     // 선생님DB 순서(정현 → 민지애) — ↑·↓ 무관
      }
    }
    return cmpWithin(a, b);
  });
  return out;
}
/** 선생님별 묶음 — 선생님DB 순서, 검색 결과가 0명인 선생님은 뺌 — v68 */
function ttAllTeacherGroups(rows){
  var ts = ttTeacherList(), seen = {}, out = [];
  ts.forEach(function(t){ seen[t] = 1; });
  (rows || []).forEach(function(stu){
    if (stu.teacher && !seen[stu.teacher]){ seen[stu.teacher] = 1; ts.push(stu.teacher); }
  });
  ts.forEach(function(t){
    var list = (rows || []).filter(function(stu){ return stu.teacher === t; });
    if (list.length) out.push({ teacher: t, rows: list });
  });
  return out;
}
function ttAllGroupHtml(g){
  return '<div class="ttallgrp"><span class="ttallgt">' + esc(g.teacher) + ' 선생님</span>' +
    '<span class="ttallgn">' + g.rows.length + '명</span></div>';
}
/** v71 — 👥 학원생 전체 목록 설정(정렬·방향·선생님별 묶기·휴원생 포함)을 기기에 기억합니다 */
var TTALLKEY = 'mj_ttall_v71';
function ttAllPrefsLoad(){
  try {
    var o = JSON.parse(localStorage.getItem(TTALLKEY) || 'null');
    if (!o || typeof o !== 'object') return;
    if (o.sort === 'grade' || o.sort === 'name') S.ttAllSort = o.sort;
    if (o.dir === 'asc' || o.dir === 'desc') S.ttAllDir = o.dir;
    S.ttAllByTeacher = !!o.byTeacher;
    S.ttAllWon = !!o.won;
  } catch(e){}
}
function ttAllPrefsSave(){
  try {
    localStorage.setItem(TTALLKEY, JSON.stringify({
      sort: (S.ttAllSort === 'grade') ? 'grade' : 'name',
      dir: (S.ttAllDir === 'desc') ? 'desc' : 'asc',
      byTeacher: !!S.ttAllByTeacher,
      won: !!S.ttAllWon
    }));
  } catch(e){}
}
/** v71 — 그 선생님 반 학생의 학부모 전용 진도표 주소 (?p=토큰). 토큰이 없으면 '' (v75 — PV_URL 이 p.html 이라 p.html?p=토큰) */
function ttAllLinkFor(teacher, name){
  var m = (S.noteLinks || {})[teacher] || {};
  var tk = String(m[name] == null ? '' : m[name]);
  return tk ? PV_URL + '?p=' + tk : '';
}
/** v71 — 전체 목록 행의 🔗 버튼 — 학부모 진도표 링크를 클립보드에 복사 (휴원생은 기존 정책대로 막음) */
function ttAllCopyLink(btn){
  if (!btn) return false;
  var name = btn.dataset.name || '', teacher = btn.dataset.teacher || S.t;
  var stu = null;
  ttAllData().forEach(function(x){ if (!stu && x.name === name && x.teacher === teacher) stu = x; });
  if (stu && stu.status === 'won'){
    toast(name + ' 님은 휴원생이라 학부모 진도표 링크를 제공하지 않습니다.', true);
    return false;
  }
  var link = ttAllLinkFor(teacher, name);
  if (!link){
    if (!nlazyReady()){        // v73 — 개념노트 지연 묶음을 아직 받는 중이면 받아 온 뒤 다시 누르게 안내
      nlazyEnsure();
      toast(name + ' 학부모 진도표 링크를 불러오는 중입니다. 잠시 후 다시 눌러 주세요.');
      return false;
    }
    toast(name + ' 님은 개념노트 진도 기록이 아직 없어 학부모 진도표 링크가 없습니다.', true);
    return false;
  }
  writeClipboard(link, function(){
    toast(name + ' 학부모용 진도표 링크를 복사했습니다. 보낼 곳에 붙여넣기 하세요.');
  }, function(){
    toast('복사하지 못했습니다. 링크를 직접 선택해 복사해 주세요.', true);
  });
  return true;
}
function ttAllRowHtml(stu){
  var cls = 'ttallrow' + (stu.status === 'won' ? ' won' : '');
  var sb = stu.status === 'new' ? '<span class="sb new">신입</span>'
    : (stu.status === 'won' ? '<span class="sb won">휴원</span>' : '');
  var meta = (stu.school || stu.grade)
    ? esc(stu.school || '학교 미지정') + (stu.grade ? ' · ' + esc(stu.grade) : '')
    : '<i>학교·학년 미지정</i>';
  // v71 — 학부모 전용 진도표 링크(?p=) 원클릭 복사 — 휴원생·기록 없는 학생은 비활성(안내 툴팁)
  var link = (stu.status === 'won') ? '' : ttAllLinkFor(stu.teacher, stu.name);
  var cpOn = (stu.status !== 'won' && !!link);
  var waiting = (stu.status !== 'won' && !link && !nlazyReady());   // v73 — 지연 묶음 도착 전
  var cpTip = stu.status === 'won'
    ? '휴원생은 학부모 진도표 링크를 제공하지 않습니다 — 재원하면 다시 열립니다'
    : (link ? '학부모 전용 진도표 링크 복사 — ' + link
            : (waiting ? (S.noteLazy === 'error'
                ? '학부모 진도표 링크를 불러오지 못했습니다 — 시간표 탭을 다시 열면 다시 시도합니다'
                : '학부모 진도표 링크를 불러오는 중입니다…')
              : '개념노트 진도 기록이 아직 없어 학부모 링크가 없습니다'));
  return '<div class="' + cls + '" data-name="' + esc(stu.name) + '" data-teacher="' + esc(stu.teacher) + '"' +
    ' role="button" tabindex="0" title="' + esc(stu.name + ' · ' + stu.teacher + ' 선생님 — 누르면 진도 조회로 이동') + '">' +
    '<b class="nm">' + esc(stu.name) + '</b>' + sb +
    '<span class="meta">' + meta + '</span>' +
    '<span class="tb ' + ttAllTeacherCls(stu.teacher) + '">' + esc(stu.teacher) + '</span>' +
    /* v88 — 🔍 진도 조회 · 📁 자료함 (🔗 학부모 링크 복사 옆) */
    '<button type="button" class="ttallcp" data-ttq="lookup" data-name="' + esc(stu.name) + '" data-teacher="' + esc(stu.teacher) + '"' +
      ' title="' + esc(stu.name + ' 학생 진도 조회로 이동') + '" aria-label="' + esc(stu.name + ' 진도 조회') + '">🔍</button>' +
    (fileVaultOn(stu.teacher)
      ? '<button type="button" class="ttallcp" data-ttq="files" data-name="' + esc(stu.name) + '" data-teacher="' + esc(stu.teacher) + '"' +
        ' title="' + esc(stu.name + ' 학생 자료함 열기') + '" aria-label="' + esc(stu.name + ' 자료함') + '">📁</button>'
      : '') +
    '<button type="button" class="ttallcp' + (cpOn ? '' : ' dis') + '" data-ttcopy="1" data-name="' + esc(stu.name) +
      '" data-teacher="' + esc(stu.teacher) + '"' + (cpOn ? '' : ' disabled') +
      ' title="' + esc(cpTip) + '" aria-label="' + esc(stu.name + ' 학부모 진도표 링크 복사') + '">🔗</button>' +
    '</div>';
}
function paintTTAllChips(){
  var wrap = $('#ttAllSort'), desc = (S.ttAllDir === 'desc');
  if (wrap) $$('[data-ttsort]', wrap).forEach(function(b){
    var on = (b.dataset.ttsort || 'name') === (S.ttAllSort || 'name');
    b.classList.toggle('on', on);
    // v67 — 활성 칩에만 방향 화살표(↑/↓)를 붙여 지금 오름·내림차순인지 한눈에 보이게
    var lbl = (b.dataset && b.dataset.ttl) || String(b.textContent || '').replace(/[\u2191\u2193]/g, '').trim() || '정렬';
    b.textContent = on ? (lbl + (desc ? ' ↓' : ' ↑')) : lbl;
    if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = on
      ? (lbl + (desc ? ' 내림차순' : ' 오름차순') + ' — 한 번 더 누르면 ' + (desc ? '오름차순' : '내림차순') + '으로 바뀝니다')
      : (lbl + '로 정렬합니다');
  });
  // v68 — 선생님별 묶기 토글 칩
  var byBtn = $('#ttAllByTeacher');
  if (byBtn){
    var onBy = !!S.ttAllByTeacher;
    byBtn.classList.toggle('on', onBy);
    if (byBtn.setAttribute) byBtn.setAttribute('aria-pressed', onBy ? 'true' : 'false');
    byBtn.title = onBy
      ? '선생님별 묶기 켜짐 — 다시 누르면 전체 통합 정렬로 돌아갑니다'
      : '선생님별로 묶어 보기 — 각 선생님 안에서 지금 정렬을 적용합니다';
  }
  var ck = $('#ttAllWon');
  if (ck) ck.checked = !!S.ttAllWon;
}
function paintTTAllList(){
  var list = $('#ttAllList');
  if (!list) return;
  var rows = ttAllSorted();
  var nEl = $('#ttAllN');
  if (nEl) nEl.textContent = rows.length + '명';
  if (!rows.length){
    list.innerHTML = '<div class="ttallempty">' + ((S.ttAllQ || '').trim() ? '검색 결과가 없습니다.' : '표시할 학생이 없습니다.') + '</div>';
    return;
  }
  if (S.ttAllByTeacher){
    list.innerHTML = ttAllTeacherGroups(rows).map(function(g){
      return ttAllGroupHtml(g) + g.rows.map(ttAllRowHtml).join('');
    }).join('');
  } else {
    list.innerHTML = rows.map(ttAllRowHtml).join('');
  }
}
function renderTTAll(){
  var q = $('#ttAllSearch');
  if (q && q.value !== (S.ttAllQ || '')) q.value = S.ttAllQ || '';
  paintTTAllChips();
  paintTTAllList();
}
function renderTT(){
  var grid = $('#ttGrid'), cards = $('#ttCards'), empty = $('#ttEmpty');
  if (!grid || !cards) return;
  paintTTF();
  /* v110 — 🕒 시간표 탭 서브탭: 📅 정규 시간표 | ❄️ 특강 일정표 */
  var spSub = (S.ttSub === 'sp');
  var mmSub = (S.ttSub === 'mm');   // v149 — 🌅 미라클모닝 통합 일정표
  var view = $('#view-tt');
  if (view){ view.classList.toggle('sub-sp', spSub); view.classList.toggle('sub-mm', mmSub); }
  var tw = $('#ttWrap'), sw = $('#spWrap'), mw = $('#mmWrap');
  if (tw) tw.classList.toggle('hidden', spSub || mmSub);
  if (sw) sw.classList.toggle('hidden', !spSub);
  if (mw) mw.classList.toggle('hidden', !mmSub);
  paintTTSub();
  if (spSub){ paintSpSched(); return; }
  if (mmSub){ paintMmSched(); return; }
  renderTTAll();   // v66 — 👥 학원생 전체 목록도 함께 최신화
  var today = todayYmd();
  var tEl = $('#ttToday');
  if (tEl){
    var dow = dayOfDate(today);
    tEl.innerHTML = today.slice(5).replace('-', '.') + (dow ? '(' + dow + ')' : '') +
      '<i>이번 주 ' + mdDot(ttWeekDate('월')) + '~' + mdDot(ttWeekDate('토')) + ' · 보강은 오늘 이후만</i>';
  }
  var ts = ttTeacherList();
  var f = S.ttF || '전체';
  var list = (f === '전체') ? ts : ts.filter(function(t){ return t === f; });
  if (!ts.length || !list.length){
    grid.innerHTML = ''; cards.innerHTML = '';
    if (empty){
      empty.classList.remove('hidden');
      empty.innerHTML = '<div class="emptybox"><div class="big">' + (ts.length ? '이 선생님 반 학생이 없습니다.' : '아직 학생 명단이 없습니다.') + '</div>' +
        '<div class="sub">👥 명단 관리에서 학생과 요일(5시·7시 / 토 10시·12시)을 넣으면<br>이 시간표에 그대로 나옵니다.</div>' +
        '<button class="btn primary" data-act="openroster">명단 관리 열기</button></div>';
    }
    return;
  }
  if (empty) empty.classList.add('hidden');
  grid.innerHTML = list.map(ttBlockHtml).join('');
  cards.innerHTML = list.map(ttCardsBlockHtml).join('');
}
/** 시간표 탭이 보일 때만 다시 그립니다 (다른 화면에서 데이터가 바뀌었을 때 부름) */
function paintTT(){
  var v = $('#view-tt');
  if (!v || v.classList.contains('hidden')) return;
  renderTT();
}
/** 학생 이름 → 🔍 학생별 진도 조회 */
function ttGoStudent(name, teacher){
  if (!name) return;
  if (teacher && teacher !== S.t && (S.teachers || []).indexOf(teacher) >= 0) setTeacher(teacher);
  showTab('lookup');
  selectStudent(name);
}
/** 보강예약(서버) → S.extras + S.extra(그 선생님·그 날짜 목록) */
function applyExtras(list){
  S.extras = (list || []).slice();
  var today = todayYmd();
  var map = {};
  S.extras.forEach(function(e){
    if (!e || !e.date || e.date < today) return;
    var k = e.teacher + '|' + e.date;
    var arr = map[k] || (map[k] = []);
    if (!arr.some(function(x){ return x.n === e.name; })) arr.push({ n: e.name, s: e.slot || '' });
  });
  S.extra = map;
}
/** 보강 저장 — 화면 먼저, 서버는 뒤 (새로고침해도 남게) */
function addExtraFor(teacher, date, name, slot, cb){
  var key = teacher + '|' + date;
  setXdOf(teacher, date, name, false);      // v28 — 전에 ✕로 뺐어도 다시 넣으면 보입니다
  var arr = (S.extra[key] || []).slice();
  arr = arr.filter(function(x){ return x.n !== name; });
  arr.push({ n: name, s: slot || '' });
  S.extra[key] = arr;
  if (!(S.extras || []).some(function(e){ return e.teacher === teacher && e.date === date && e.name === name; })){
    S.extras = (S.extras || []).concat([{ date: date, teacher: teacher, name: name, slot: slot || '', day: dayOfDate(date) }]);
  }
  call('apiExtraAdd', [{ teacher: teacher, date: date, name: name, slot: slot || '' }], function(res){
    if (!res || !res.ok){
      toast('보강 저장 실패: ' + ((res && res.message) || '알 수 없는 오류') + ' — 시트에서 다시 불러옵니다.', true);
      sync(true);
      return;
    }
    applyExtras(res.extras);
    if (teacher === S.t && date === S.date) renderRows();
    paintTT();
    paintExJump();
    if (cb) cb(res);
  }, function(err){
    toast('보강 저장 실패: ' + (err && err.message ? err.message : err) + ' — 시트에서 다시 불러옵니다.', true);
    sync(true);
  });
}
/** 보강 취소 — 보강예약에서 뺍니다 (누적기록의 수업 내용은 지우지 않습니다) */
function removeExtra(teacher, date, name, silent){
  var key = teacher + '|' + date;
  setXdOf(teacher, date, name, true);        // v28 — 그 날짜 목록에서 뺀 보강은 다시 넣지 않습니다
  if (S.extra[key]){
    S.extra[key] = S.extra[key].filter(function(x){ return x.n !== name; });
    if (!S.extra[key].length) delete S.extra[key];
  }
  S.extras = (S.extras || []).filter(function(e){
    return !(e.teacher === teacher && e.date === date && e.name === name);
  });
  if (teacher === S.t && date === S.date) renderRows();
  paintTT();
  paintExJump();
  call('apiExtraRemove', [{ teacher: teacher, date: date, name: name }], function(res){
    if (!res || !res.ok){
      toast('보강 취소 실패: ' + ((res && res.message) || '알 수 없는 오류') + ' — 시트에서 다시 불러옵니다.', true);
      sync(true);
      return;
    }
    applyExtras(res.extras);
    if (teacher === S.t && date === S.date) renderRows();
    paintTT();
    if (!silent) toast(name + ' 님 보강을 취소했습니다.');
  }, function(err){
    toast('보강 취소 실패: ' + (err && err.message ? err.message : err) + ' — 시트에서 다시 불러옵니다.', true);
    sync(true);
  });
}
/* ── ＋ 보강 추가 모달 ── */
function ttModalDay(){
  var d = $('#ttDate') ? ($('#ttDate').value || '') : '';
  return dayOfDate(d) || dayOfDate(todayYmd());
}
function buildTTSlotChips(){
  var wrap = $('#ttSlotChips');
  if (!wrap) return;
  var day = ttModalDay() || '월';
  var L = partLabels(day);
  wrap.innerHTML =
    '<button class="dchip" type="button" data-slot="' + L[0] + '">' + L[0] + '</button>' +
    '<button class="dchip" type="button" data-slot="' + L[1] + '">' + L[1] + '</button>' +
    '<button class="dchip" type="button" data-slot="">미지정</button>';
  ttSlotSel = slotForDay(ttSlotSel, day);
  paintTTSlotChips();
}
function paintTTSlotChips(){
  $$('#ttSlotChips .dchip').forEach(function(b){
    var s = b.dataset.slot || '';
    b.className = dchipClass(s === ttSlotSel, s);
  });
}
function openTTModal(){
  var ts = ttTeacherList();
  var sel = $('#ttTeacherSel');
  if (sel){
    sel.innerHTML = ts.map(function(t){ return '<option value="' + esc(t) + '">' + esc(t) + ' 선생님</option>'; }).join('');
    var pref = (S.ttF && S.ttF !== '전체') ? S.ttF : (S.t || ts[0] || '');
    if (ts.indexOf(pref) < 0) pref = ts[0] || '';
    sel.value = pref;
  }
  var d = (S.date && S.date >= todayYmd()) ? S.date : todayYmd();
  if ($('#ttDate')) $('#ttDate').value = d;
  if ($('#ttName')) $('#ttName').value = '';
  ttSlotSel = '';
  buildTTSlotChips();
  fillDatalist();
  if ($('#ttHint')) $('#ttHint').innerHTML = '그 날짜·그 시간대에만 들어갑니다. 명단은 그대로입니다.';
  $('#ttModal').classList.remove('hidden');
  setTimeout(function(){ if ($('#ttName')) $('#ttName').focus(); }, 30);
}
function closeTTModal(){ $('#ttModal').classList.add('hidden'); }
function addExtraFromModal(){
  var teacher = $('#ttTeacherSel') ? $('#ttTeacherSel').value : S.t;
  var date = $('#ttDate') ? ($('#ttDate').value || '') : '';
  var name = $('#ttName') ? ($('#ttName').value || '').trim() : '';
  if (!name){ toast('학생 이름을 입력해 주세요.'); if ($('#ttName')) $('#ttName').focus(); return; }
  if (!dayOfDate(date)){ toast('날짜를 골라 주세요. (일요일은 수업이 없습니다)'); return; }
  if (date < todayYmd()){ toast('지난 날짜에는 보강을 넣을 수 없습니다.', true); return; }
  var day = dayOfDate(date);
  var sameDayReg = inRosterOf(teacher, name, day);   // v116 — 같은 날 정규 수업이 있어도 보강으로 넣을 수 있습니다 (정규 줄에 + 보강 배지)
  var slot = slotForDay(ttSlotSel, day);
  var btn = $('#ttAdd');
  if (btn){ btn.disabled = true; btn.textContent = '추가 중…'; }
  addExtraFor(teacher, date, name, slot, function(){
    if (btn){ btn.disabled = false; btn.textContent = '추가'; }
    closeTTModal();
    toast(name + ' 님을 ' + mdDot(date) + '(' + day + ') ' + (slot || '시간 미지정') + ' 보강으로 넣었습니다.' +
      (sameDayReg ? ' 정규 줄에 + 보강 배지로 표시됩니다.' : ''));
  });
}
function onTTClick(e){
  var rm = e.target.closest('[data-ttrm]');
  if (rm){
    var host = rm.closest('.ttstu');
    var t = (host && host.dataset.teacher) || S.t;
    removeExtra(t, rm.dataset.ttrm, rm.dataset.name);
    return;
  }
  var st = e.target.closest('.ttstu');
  if (!st) return;
  ttGoStudent(st.dataset.name, st.dataset.teacher);
}

/* ═════════════════ v110 — ❄️ 특강 일정표 (날짜별 방학특강 일정) ═════════════════
 * 시간표 탭 서브탭 `❄️ 특강 일정표` — 월~토 6열 · 주별 행(4주씩) · 날짜 칸마다 학생 칩.
 *  · 데이터: S.specialSched[선생님] = [{date, student, kind:'정규'|'보강', status:'예정'|'결석', memo}]
 *    부팅 응답(apiVerifyPinAndBoot → applyBoot)에 함께 옴 — 추가 왕복 0회.
 *  · 저장: apiSpecialSchedSave(teacher, { op:'add'|'update'|'delete'|'copyWeek', ... }) → 응답 items 로 S.specialSched[teacher] 교체.
 *    화면 먼저(낙관적) → 실패 때만 되돌림 + 안내.
 *  · 날짜 칸 ＋ 모달: 이름을 여러 줄/쉼표로 바로 적기(파싱) + 명단 칩(초성검색) 다중 선택 + 직접 이름 입력.
 *  · 날짜 칸 빠른 입력칸(.spqin): 이름+Enter 로 한 명씩 톡톡 추가 (예: 윤여명 3시 · 김가영(결석) · 박시후 보강).
 *  · 칩 클릭 1탭 팝오버: 출석(예정)↔결석 · 정규↔보강 · 메모 수정 · 삭제.
 *  · 주 행 `↺ 지난주 복사`: 직전 주(월~토) 명단을 이 주로 (결석 → 예정 초기화 · 이미 있으면 건너뜀).
 *  · 오늘의 수업 입력 specialEntries(day, date) 가 그 날짜 특강일정을 우선 사용 (20-cache.js).
 *  · v113 — 8주(1·2월 전체)를 1월 4주 · 2월 4주 두 블록으로(PC 좌우 2열 · 모바일 위아래) ·
 *    학생 이름 옆 누적 수강횟수 배지(spCountMapOf · 결석 제외 · 보강 포함) · 쉬는 날(공휴일·휴강) 표시와 직접 토글.
 */
var SP_WEEKS = 8;                 // 한 화면에 보여 줄 주 수 (월~토) — 1·2월 전체 8주
var SP_BLOCK_WEEKS = 4;           // 한 달 블록 = 4주 (1월 4주 + 2월 4주)
var SP_OPEN_MON = '2027-01-04';   // 1월 4일 개강주 (월요일) — 빠른 이동 버튼

function spDateObj(s){ var p = String(s || '').split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
function spAddDays(date, n){ var d = spDateObj(date); d.setDate(d.getDate() + Number(n || 0)); return ymd(d); }
/** 그 날짜가 속한 주의 월요일 'YYYY-MM-DD' */
function spMonOf(date){
  var d = spDateObj(date || todayYmd());
  var wd = d.getDay();             // 0=일 … 6=토
  d.setDate(d.getDate() - ((wd + 6) % 7));
  return ymd(d);
}
function spFmtMD(date){ return String(date || '').slice(5).replace('-', '.'); }
function spDateTitle(date){ var w = dayOfDate(date) || ''; return spFmtMD(date) + (w ? '(' + w + ')' : ''); }
/** 지금 특강 일정표에 보여 주는 4주 첫 주의 월요일 (S.spSchedMon 없으면 이번 주) */
function spRangeStart(){
  return (S.spSchedMon && /^\d{4}-\d{2}-\d{2}$/.test(S.spSchedMon)) ? spMonOf(S.spSchedMon) : spMonOf(todayYmd());
}
function spMonthName(date){ var p = String(date || '').split('-'); return Number(p[0]) + '년 ' + Number(p[1]) + '월'; }

/* ───── v113 — 쉬는 날(공휴일 · 학원 휴강) ─────
 *  · 기본 내장(검증 완료): 2026-12-25(금) 성탄절 · 2026-12-31(목)~2027-01-03(일) 학원 휴강(12/31 · 01/02 · 01/03) ·
 *    2027-01-01(금) 신정 · 2027-02-06(토)~02-08(월) 설 연휴(설날 02-07 일) · 2027-02-09(화) 설 대체공휴일.
 *    (출처: 2027년도 월력요항 · 한국천문연구원 특일 정보 · 학원 구글 캘린더 `휴강` 12/31~01/03)
 *  · 직접 토글: localStorage['mj_sp_off_v1'] = { 'YYYY-MM-DD': '휴강' | '' }
 *      — '' 는 기본 공휴일 해제(그 날은 수업일) · 기본에 없는 날을 켜면 '휴강' — 이 기기(브라우저)에만 저장.
 */
var SP_OFF_KEY = 'mj_sp_off_v1';
var SP_OFF_BUILTIN = {
  '2026-12-25': '성탄절',
  '2026-12-31': '휴강',
  '2027-01-01': '신정',
  '2027-01-02': '휴강',
  '2027-01-03': '휴강',
  '2027-02-06': '설 연휴',
  '2027-02-07': '설날',
  '2027-02-08': '설 연휴',
  '2027-02-09': '설 대체'
};
var SP_OFF_SEASON = ['2026-12-01', '2027-02-28'];   // 안내 줄에 보여 줄 계절 범위 (2026-12 ~ 2027-02)
function spOffStore(){
  try {
    var raw = localStorage.getItem(SP_OFF_KEY);
    var o = raw ? JSON.parse(raw) : {};
    return (o && typeof o === 'object') ? o : {};
  } catch (e) { return {}; }
}
function spOffSave(o){
  try { localStorage.setItem(SP_OFF_KEY, JSON.stringify(o || {})); } catch (e) {}
}
function spOffLabelOf(st, date){
  var ds = String(date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return '';
  if (st && Object.prototype.hasOwnProperty.call(st, ds)){
    if (!st[ds]) return '';                      // '' = 해제(수업하는 날)
    return SP_OFF_BUILTIN[ds] || '휴강';
  }
  return SP_OFF_BUILTIN[ds] || '';
}
/** 그 날짜의 쉬는 날 라벨 — '' 이면 수업일. 기본 공휴일/휴강 + 직접 토글(localStorage) 반영 */
function spOffLabel(date){ return spOffLabelOf(spOffStore(), date); }
function spOffIs(date){ return !!spOffLabel(date); }
/** 날짜 칸 머리 휴 버튼 — 쉬는 날이면 해제(수업일), 수업일이면 휴강으로 지정 (이 기기에 저장) */
function spOffToggle(date){
  var ds = String(date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return '';
  var st = spOffStore();
  if (spOffLabelOf(st, ds)){
    if (SP_OFF_BUILTIN[ds]) st[ds] = '';       // 기본 공휴일 해제 → '' 로 기록해 다시 켜지지 않게
    else delete st[ds];                        // 직접 지정한 휴강 해제
  } else if (SP_OFF_BUILTIN[ds]){
    delete st[ds];                             // 해제했던 기본 공휴일 다시 켜기 → 내장 라벨 복원
  } else {
    st[ds] = '휴강';                            // 수업일을 쉬는 날로 직접 지정
  }
  spOffSave(st);
  try { paintSpSched(); } catch (e) {}
  try { if (typeof paintMmSched === 'function') paintMmSched(); } catch (eMM) {}   // v149 — 🌅 미라클모닝 칸에도 쉬는 날 바로 반영
  try { if (typeof SPSTU !== 'undefined' && SPSTU && SPSTU.open){ paintSpStuCal(); paintSpStuSum(); } } catch (e2) {}
  try { if (typeof MMSTU !== 'undefined' && MMSTU && MMSTU.open){ paintMmStuCal(); paintMmStuSum(); } } catch (e3) {}   // v151 — 미라클모닝 달력에도 쉬는 날 바로 반영
  return spOffLabelOf(st, ds);
}
/** 이 계절(2026-12 ~ 2027-02)에 지금 켜져 있는 쉬는 날 목록 [{date, label}] — 날짜 오름차순 */
function spOffList(){
  var out = [], st = spOffStore(), d = SP_OFF_SEASON[0];
  for (var i = 0; i < 120 && d <= SP_OFF_SEASON[1]; i++){
    var lbl = spOffLabelOf(st, d);
    if (lbl) out.push({ date: d, label: lbl });
    d = spAddDays(d, 1);
  }
  return out;
}
/** 학생별 누적 수강횟수 — 그 선생님의 전체 특강일정(spSchedOf)을 날짜 오름차순으로 세어
 *  { 학생: { total: N, seq: { 'YYYY-MM-DD': M } } } · 결석은 세지 않음(보강은 실제 듣는 날이라 포함) */
function spCountMapOf(teacher){
  var list = spSchedOf(teacher).slice().sort(function(a, b){
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.student < b.student ? -1 : (a.student > b.student ? 1 : 0);
  });
  var out = {};
  list.forEach(function(it){
    if (!it || !it.student || !it.date) return;
    var o = out[it.student] || (out[it.student] = { total: 0, seq: {} });
    if (it.status === '결석') return;
    o.total += 1;
    o.seq[it.date] = o.total;
  });
  return out;
}
function spCountOf(cmap, student, date){
  var o = cmap && cmap[student];
  if (!o) return { total: 0, n: 0 };
  return { total: o.total || 0, n: (o.seq && o.seq[date]) || 0 };
}
function spSchedFind(teacher, date, student){
  var list = (S.specialSched || {})[teacher] || [];
  for (var i = 0; i < list.length; i++) if (list[i].date === date && list[i].student === student) return list[i];
  return null;
}
function spSchedSortList(list){
  list.sort(function(a, b){
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.student < b.student ? -1 : (a.student > b.student ? 1 : 0);
  });
}
function spSnap(teacher){ return JSON.parse(JSON.stringify((S.specialSched || {})[teacher] || [])); }
function spSchedSet(teacher, items){
  S.specialSched = S.specialSched || {};
  S.specialSched[teacher] = (items || []).slice();
}
/** 특강일정이 바뀌면: 시간표(특강 일정표) + 오늘의 수업 입력(그 날짜 특강 줄)을 함께 다시 그립니다 */
function spSchedRepaint(){
  try {
    if (S.t && S.date && S.day && typeof renderRows === 'function') renderRows();
  } catch (eR) {}
  try { paintTT(); } catch (eT) {}
}
/** 저장 실패 — 보내기 전 목록으로 되돌리고 안내 */
function spSchedFail(teacher, snap, err, res){
  S.specialSched = S.specialSched || {};
  S.specialSched[teacher] = snap;
  spSchedRepaint();
  if (SPPOP) spPopFill();
  toast('특강 일정 저장 실패: ' + ((res && res.message) || (err && err.message) || '알 수 없는 오류'), true);
}

/* ───── 서브탭: 📅 정규 시간표 | ❄️ 특강 일정표 ───── */
function paintTTSub(){
  var cur = (S.ttSub === 'sp') ? 'sp' : ((S.ttSub === 'mm') ? 'mm' : 'reg');   // v149 — 🌅 미라클모닝 서브탭 추가
  $$('#ttSub [data-ttsub]').forEach(function(b){
    var on = (b.dataset.ttsub === cur);
    b.classList.toggle('on', on);
    if (b.setAttribute) b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}
function ttSubSet(sub){
  S.ttSub = (sub === 'sp') ? 'sp' : ((sub === 'mm') ? 'mm' : 'reg');   // v149
  renderTT();
}
/** 오늘의 수업 입력 `❄️ 특강` 필터의 「특강 일정표 열기 →」 — 지금 보는 날짜가 있는 주로 이동 */
function openSpSchedFromInput(){
  S.ttSub = 'sp';
  S.spOne = false;   // v151 — 특강 1·2월 한눈에를 보던 중이어도 그 날짜가 있는 주의 일정표(주별)로 이동
  if (S.date) S.spSchedMon = spMonOf(S.date);
  showTab('tt');
  renderTT();
}
/** 특강 일정표 4주 이동 — dir: '1' | '-1' | 'open'(1월 4일 개강주) | 'today'(이번 주) */
function spNavGo(dir){
  S.spOne = false;   // v151 — 주 이동·1·2월 전체·이번 주로 는 특강 주별/블록 일정표로 (한눈에에서 빠져나옴)
  var start = spRangeStart();
  if (dir === '1') S.spSchedMon = spAddDays(start, SP_WEEKS * 7);
  else if (dir === '-1') S.spSchedMon = spAddDays(start, -SP_WEEKS * 7);
  else if (dir === 'open') S.spSchedMon = SP_OPEN_MON;
  else if (dir === 'today') S.spSchedMon = spMonOf(todayYmd());
  paintSpSched();
}

/* ───── 그리기 ───── */
function spChipHtml(teacher, it, cmap){
  var abs = (it.status === '결석'), ex = (it.kind === '보강');
  var cls = 'spchip' + (ex ? ' kex' : ' kreg') + (abs ? ' sab' : '');
  var c = spCountOf(cmap, it.student, it.date);
  var showCnt = (!abs && c.n > 0);
  var cntTxt = (c.total > 0) ? ((abs ? ' · 누적 총 ' + c.total + '회(결석 제외)' : ' · 총 ' + c.total + '회 중 ' + c.n + '회')) : '';
  var tip = it.student + cntTxt + ' · ' + (ex ? '보강' : '정규') + ' · ' + (abs ? '결석' : '예정') +
    (it.memo ? ' · ' + it.memo : '') + ' — 누르면 출석·보강·메모·삭제';
  return '<button type="button" class="' + cls + '" data-spchip="1" data-teacher="' + esc(teacher) + '" data-date="' + esc(it.date) +
    '" data-student="' + esc(it.student) + '" title="' + esc(tip) + '">' +
    '<b>' + esc(it.student) + '</b>' +
    (showCnt ? ' <span class="spcnt">' + c.n + '회</span>' : '') +
    (it.memo ? ' <i>' + esc(it.memo) + '</i>' : '') +
    (ex ? ' <em>보강</em>' : '') +
    (abs ? ' <span class="abt">(결석)</span>' : '') +
  '</button>';
}
function spDayHtml(teacher, date, items, today, cmap){
  var wd = dayOfDate(date) || '';
  var offLbl = spOffLabel(date);
  var chips = items.map(function(it){ return spChipHtml(teacher, it, cmap); }).join('');
  return '<div class="spday' + (date === today ? ' today' : '') + (offLbl ? ' off' : '') + (items.length ? '' : ' empty') + '" data-spdate="' + esc(date) + '" data-teacher="' + esc(teacher) + '">' +
    '<div class="spdh"><span class="d">' + spFmtMD(date) + '</span><span class="w">' + wd + '</span>' +
      (date === today ? '<span class="tdy">오늘</span>' : '') +
      '<button type="button" class="spoffbtn' + (offLbl ? ' on' : '') + '" data-spoff="' + esc(date) + '" aria-pressed="' + (offLbl ? 'true' : 'false') +
        '" title="' + esc(offLbl ? (spDateTitle(date) + ' · 쉬는 날(' + offLbl + ') — 누르면 해제(수업하는 날로)') : (spDateTitle(date) + ' · 쉬는 날로 지정 (휴강) — 이 기기에 저장')) +
        '" aria-label="' + esc(spDateTitle(date) + (offLbl ? ' 휴강 해제' : ' 휴강 지정')) + '">' + (offLbl ? esc(offLbl) : '휴') + '</button>' +
      '<button type="button" class="spadd" data-spadd="' + esc(date) + '" data-teacher="' + esc(teacher) +
        '" title="' + esc(spDateTitle(date) + ' — 이 날짜에 학생 추가 (여러 명 한꺼번에도 OK)') + '" aria-label="' + esc(spDateTitle(date) + ' 학생 추가') + '">＋</button></div>' +
    '<div class="spchips">' + chips + '</div>' +
    '<input type="text" class="spqin" data-spquick="' + esc(date) + '" data-teacher="' + esc(teacher) +
      '" placeholder="＋ 이름 입력 후 Enter" autocomplete="off" maxlength="60" aria-label="' + esc(spDateTitle(date) + ' 빠른 입력') + '">' +
  '</div>';
}
/** 한 달 블록(4주) — 월 라벨 `2027년 1월 · 01.04~01.30` + 주별 행 */
function spMonthBlockHtml(teacher, bStart, today, cmap){
  var headCells = '<div class="spwc0">주</div>' + DAYS.map(function(d){ return '<div class="spwd">' + d + '</div>'; }).join('');
  var weeks = '';
  for (var w = 0; w < SP_BLOCK_WEEKS; w++){
    var wMon = spAddDays(bStart, w * 7);
    var wSat = spAddDays(wMon, 5);
    var cells = '';
    for (var i = 0; i < 6; i++){
      var date = spAddDays(wMon, i);
      cells += spDayHtml(teacher, date, spSchedOn(date, teacher), today, cmap);
    }
    weeks += '<div class="spwrow spweek" data-week="' + w + '">' +
      '<div class="spwc0"><b>' + (w === 0 ? '1주' : (w + 1) + '주') + '</b>' +
        '<span class="r">' + spFmtMD(wMon) + '~' + spFmtMD(wSat) + '</span>' +
        '<button type="button" class="spcopy" data-spcopy="' + esc(wMon) + '" data-teacher="' + esc(teacher) + '" title="' +
          esc(spFmtMD(spAddDays(wMon, -7)) + '~' + spFmtMD(spAddDays(wMon, -1)) + ' 주 명단을 이 주로 복사 (결석 → 예정 초기화 · 이미 있으면 건너뜀)') +
          '">↺ 지난주 복사</button></div>' + cells + '</div>';
  }
  return '<div class="spmonth" data-mstart="' + esc(bStart) + '">' +
    '<div class="spmh"><b>' + spMonthName(bStart) + '</b><span class="r">' + spFmtMD(bStart) + '~' + spFmtMD(spAddDays(bStart, SP_BLOCK_WEEKS * 7 - 2)) + '</span></div>' +
    '<div class="spweeks"><div class="spwrow spwhead">' + headCells + '</div>' + weeks + '</div>' +
  '</div>';
}
function spSchedBlockHtml(teacher, start){
  var all = spSchedOf(teacher);
  var today = todayYmd();
  var cmap = spCountMapOf(teacher);
  var inRange = 0;
  for (var w = 0; w < SP_WEEKS; w++){
    for (var gi = 0; gi < 6; gi++) inRange += spSchedOn(spAddDays(start, w * 7 + gi), teacher).length;
  }
  var blocks = '';
  for (var b = 0; b < Math.ceil(SP_WEEKS / SP_BLOCK_WEEKS); b++){
    blocks += spMonthBlockHtml(teacher, spAddDays(start, b * SP_BLOCK_WEEKS * 7), today, cmap);
  }
  return '<div class="spblock" data-teacher="' + esc(teacher) + '">' +
    '<div class="spbh"><b>' + esc(teacher) + '</b><span class="role">선생님</span>' +
      '<span class="st">이 ' + SP_WEEKS + '주 <b>' + inRange + '</b>건</span>' +
      '<span class="st all">전체 <b>' + all.length + '</b>건</span></div>' +
    '<div class="spmonths">' + blocks + '</div>' +
  '</div>';
}
/** 쉬는 날 안내 줄 — 지금 켜져 있는 쉬는 날(공휴일 + 직접 지정 휴강)을 한 줄로 나열 */
function spOffBarHtml(){
  var list = spOffList();
  if (!list.length) return '';
  return '<b>🛑 쉬는 날</b>' + list.map(function(x){
    var w = dayOfDate(x.date) || (spDateObj(x.date).getDay() === 0 ? '일' : '');
    return '<span class="oi"><i>' + esc(spFmtMD(x.date) + (w ? '(' + w + ')' : '')) + '</i>' + esc(x.label) + '</span>';
  }).join('');
}
/** 그리드를 다시 그리기 전에 빠른 입력칸에 커서가 있었으면 기억 (다시 그린 뒤 같은 칸에 포커스) */
function spActiveQuick(){
  try {
    var a = document.activeElement;
    if (a && a.classList && a.classList.contains('spqin') && a.dataset) return { date: a.dataset.spquick, teacher: a.dataset.teacher };
  } catch (e) {}
  return null;
}
function spSchedRefocus(act){
  if (!act) return;
  try {
    $$('#spGrid .spqin').forEach(function(el){
      if (el.dataset && el.dataset.spquick === act.date && el.dataset.teacher === act.teacher){ try { el.focus(); } catch (eF) {} }
    });
  } catch (e) {}
}
/* ───── v151 — ❄️ 특강 1·2월 한눈에 (특강만 · 8주 두 블록 · 정현+민지애 통합 · S.ttF 필터) ─────
 *  · 특강 일정표 nav `❄️ 1·2월 한눈에`(#btnSpOne · S.spOne) — 1월 4일 개강주부터 8주를 1월·2월 두 블록으로.
 *  · 날짜 칸에는 특강 학생만(정현+민지애 통합 · 이름 옆 정/민 작게 · 결석 취소선 · 보강 점선 밑줄 · N명) — 🌅 미라클모닝 줄 없음.
 *  · 날짜 칸을 누르는 기능은 없음(보기 전용) — 넣고 고치려면 주별 특강 일정표(1·2월 전체 · 이전/다음) 로. 쉬는 날 빗금 그대로.
 */
function spOneDayHtml(date, ts){
  var wd = dayOfDate(date) || '', offLbl = spOffLabel(date), today = todayYmd();
  var items = [];
  (ts || []).forEach(function(t){
    spSchedOn(date, t).forEach(function(x){
      if (x && x.student) items.push({ teacher: t, student: x.student, kind: x.kind, status: x.status, memo: x.memo || '' });
    });
  });
  items.sort(function(a, b){ return a.student < b.student ? -1 : (a.student > b.student ? 1 : 0); });
  var names = items.map(function(x){
    var cls = (x.status === '결석' ? ' abs' : '') + (x.kind === '보강' ? ' ex' : '');
    var tc = mmTchrChar(x.teacher);
    return '<i class="mmn spn' + cls + '" title="' + esc(x.student + ' (' + x.teacher + ') · ' + (x.kind === '보강' ? '보강' : '정규') + ' · ' + (x.status === '결석' ? '결석' : '예정') + (x.memo ? ' · ' + x.memo : '')) + '">' +
      esc(x.student) + (tc ? '<b class="mmtc">' + esc(tc) + '</b>' : '') + '</i>';
  }).join('');
  return '<div class="spday mmday mmone spone' + (date === today ? ' today' : '') + (offLbl ? ' off' : '') + '" data-spone="' + esc(date) + '">' +
    '<div class="spdh"><span class="d">' + spFmtMD(date) + '</span><span class="w">' + wd + '</span>' +
      (date === today ? '<span class="tdy">오늘</span>' : '') +
      (offLbl ? '<span class="mmofflbl">' + esc(offLbl) + '</span>' : '') + '</div>' +
    '<div class="mmrow mmpm"><div class="mmlab"><span class="ml">❄️ 오후 특강</span><b>' + items.length + '명</b></div>' +
      '<div class="mmnames">' + (names || '<span class="mmnone">—</span>') + '</div></div>' +
  '</div>';
}
function spOneBlockHtml(bStart, today, ts){
  var headCells = '<div class="spwc0">주</div>' + DAYS.map(function(d){ return '<div class="spwd">' + d + '</div>'; }).join('');
  var weeks = '';
  for (var w = 0; w < SP_BLOCK_WEEKS; w++){
    var wMon = spAddDays(bStart, w * 7), wSat = spAddDays(wMon, 5), cells = '';
    for (var i = 0; i < 6; i++) cells += spOneDayHtml(spAddDays(wMon, i), ts);
    weeks += '<div class="spwrow mmwrow spweek" data-week="' + w + '">' +
      '<div class="spwc0"><b>' + (w === 0 ? '1주' : (w + 1) + '주') + '</b><span class="r">' + spFmtMD(wMon) + '~' + spFmtMD(wSat) + '</span></div>' +
      cells + '</div>';
  }
  return '<div class="spmonth mmmonth" data-mstart="' + esc(bStart) + '">' +
    '<div class="spmh"><b>' + spMonthName(bStart) + '</b><span class="r">' + spFmtMD(bStart) + '~' + spFmtMD(spAddDays(bStart, SP_BLOCK_WEEKS * 7 - 2)) + '</span></div>' +
    '<div class="spweeks"><div class="spwrow spwhead">' + headCells + '</div>' + weeks + '</div></div>';
}
function spOneCountInRange(ts){
  var from = SP_OPEN_MON, to = spAddDays(SP_OPEN_MON, SP_WEEKS * 7 - 1), n = 0;
  (ts || []).forEach(function(t){ spSchedOf(t).forEach(function(x){ if (x && x.date >= from && x.date <= to) n++; }); });
  return n;
}
function spOneToggle(on){
  var want = (on === undefined) ? !S.spOne : !!on;
  S.spOne = want;
  if (want) S.spSchedMon = SP_OPEN_MON;
  paintSpSched();
  return S.spOne;
}
function paintSpSched(){
  var box = $('#spGrid');
  if (!box) return;
  var one = !!S.spOne;   // v151 — ❄️ 특강 1·2월 한눈에 (특강만)
  var start = one ? SP_OPEN_MON : spRangeStart();
  var rangeEl = $('#spRange');
  if (rangeEl) rangeEl.textContent = spFmtMD(start) + ' ~ ' + spFmtMD(spAddDays(start, SP_WEEKS * 7 - 2));
  var oneBtn = $('#btnSpOne');
  if (oneBtn){
    oneBtn.classList.toggle('on', one);
    if (oneBtn.setAttribute) oneBtn.setAttribute('aria-pressed', one ? 'true' : 'false');
  }
  var offBar = $('#spOffBar');
  if (offBar) offBar.innerHTML = spOffBarHtml();
  var ts = ttTeacherList();
  var f = S.ttF || '전체';
  var list = (f === '전체') ? ts : ts.filter(function(t){ return t === f; });
  var emp = $('#spEmpty');
  if (!ts.length || !list.length){
    box.innerHTML = '';
    if (emp){
      emp.classList.remove('hidden');
      emp.innerHTML = '<div class="emptybox"><div class="big">' + (ts.length ? '이 선생님 반 학생이 없습니다.' : '아직 선생님·학생 명단이 없습니다.') + '</div>' +
        '<div class="sub">👥 명단 관리에서 선생님과 학생을 넣으면<br>여기에 날짜별 ❄️ 특강 일정표가 나옵니다.</div>' +
        '<button class="btn primary" data-act="openroster">명단 관리 열기</button></div>';
    }
    return;
  }
  if (emp) emp.classList.add('hidden');
  if (one){
    var today = todayYmd(), blocks = '';
    for (var b = 0; b < Math.ceil(SP_WEEKS / SP_BLOCK_WEEKS); b++){
      blocks += spOneBlockHtml(spAddDays(SP_OPEN_MON, b * SP_BLOCK_WEEKS * 7), today, list);
    }
    box.innerHTML = '<div class="spblock sponeblock">' +
      '<div class="spbh"><b>❄️ 특강 1·2월 한눈에</b><span class="role">' + (f === '전체' ? '정현 + 민지애 통합' : esc(f) + ' 선생님') + '</span>' +
        '<span class="st">1·2월 특강 <b>' + spOneCountInRange(list) + '</b>건</span></div>' +
      '<div class="spmonths">' + blocks + '</div></div>';
    return;
  }
  var act = spActiveQuick();
  box.innerHTML = list.map(function(t){ return spSchedBlockHtml(t, start); }).join('');
  spSchedRefocus(act);
}

/* ───── 이름 파싱 — 엑셀처럼 바로 적기 ─────
 *  '윤여명 3시' → 이름 윤여명 · 정규 · 예정 · 메모 '3시'
 *  '김가영(결석)' → 결석 · '박시후 보강'/'박시후보강' → 보강 · '홍은빈(2부)' → 메모 '(2부)' · '최시연(국어감)' → 메모 '(국어감)'
 *  여러 명은 줄바꿈·쉼표로 구분. 괄호 안이 결석/보강이 아니면 괄호째 메모로 보관합니다. */
function spParseLine(raw){
  var s = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
  if (!s) return null;
  var kind = '정규', status = '예정', memo = '', kindSet = false, statSet = false;
  s = s.replace(/\(([^)]*)\)/g, function(_, inner){
    var t = String(inner || '').trim();
    if (/결석/.test(t)){ status = '결석'; statSet = true; return ' '; }
    if (/보강/.test(t)){ kind = '보강'; kindSet = true; return ' '; }
    if (t && !memo) memo = '(' + t + ')';
    return ' ';
  });
  s = s.replace(/\s+/g, ' ').trim();
  var mt = s.match(/^(.*\S)\s*(보강|결석|정규)$/);   // '박시후 보강' · '박시후보강' · '김가영 결석'
  if (mt && mt[1].trim()){
    if (mt[2] === '보강'){ kind = '보강'; kindSet = true; }
    else if (mt[2] === '결석'){ status = '결석'; statSet = true; }
    s = mt[1].trim();
  }
  var parts = s.split(' ');
  var name = (parts.shift() || '').trim();
  var rest = parts.join(' ').trim();
  if (rest) memo = memo ? (memo + ' ' + rest) : rest;
  if (!name) return null;
  return { student: name.substring(0, 20), kind: kind, status: status, memo: memo.trim().substring(0, 40), kindSet: kindSet, statSet: statSet };
}
function spParseMany(text){
  var out = [];
  String(text == null ? '' : text).split(/[\n,，、;；]+/).forEach(function(seg){
    var it = spParseLine(seg);
    if (it && it.student) out.push(it);
  });
  return out;
}

/* ───── 저장 (낙관적 반영 → 서버) ───── */
function spSchedAdd(teacher, date, items, okMsg){
  teacher = teacher || S.t;
  if (!date || !items || !items.length) return 0;
  var snap = spSnap(teacher);
  var list = S.specialSched[teacher] || (S.specialSched[teacher] = []);
  var send = [];
  items.forEach(function(it){
    var nm = String((it && it.student) || '').trim();
    if (!nm) return;
    var x = { student: nm, kind: (it.kind === '보강' ? '보강' : '정규'), status: (it.status === '결석' ? '결석' : '예정'), memo: String(it.memo || '').trim() };
    send.push(x);
    var hit = null;
    for (var i = 0; i < list.length; i++) if (list[i].date === date && list[i].student === nm){ hit = list[i]; break; }
    if (hit){ hit.kind = x.kind; hit.status = x.status; hit.memo = x.memo; }
    else list.push({ date: date, student: x.student, kind: x.kind, status: x.status, memo: x.memo });
  });
  if (!send.length) return 0;
  spSchedSortList(list);
  spSchedRepaint();
  call('apiSpecialSchedSave', [teacher, { op: 'add', date: date, items: send }], function(res){
    if (res && res.ok){ spSchedSet(teacher, res.items); spSchedRepaint(); if (okMsg) toast(okMsg); }
    else spSchedFail(teacher, snap, null, res);
  }, function(err){ spSchedFail(teacher, snap, err, null); });
  return send.length;
}
function spSchedUpdate(teacher, date, student, patch, okMsg){
  teacher = teacher || S.t;
  var cur = spSchedFind(teacher, date, student);
  if (!cur){ toast('그 특강 일정을 찾지 못했습니다.', true); return false; }
  var snap = spSnap(teacher);
  var payload = { op: 'update', date: date, student: student };
  if ('kind' in patch){ payload.kind = (patch.kind === '보강' ? '보강' : '정규'); cur.kind = payload.kind; }
  if ('status' in patch){ payload.status = (patch.status === '결석' ? '결석' : '예정'); cur.status = payload.status; }
  if ('memo' in patch){ payload.memo = String(patch.memo == null ? '' : patch.memo).trim(); cur.memo = payload.memo; }
  spSchedRepaint();
  call('apiSpecialSchedSave', [teacher, payload], function(res){
    if (res && res.ok){ spSchedSet(teacher, res.items); spSchedRepaint(); if (okMsg) toast(okMsg); }
    else spSchedFail(teacher, snap, null, res);
  }, function(err){ spSchedFail(teacher, snap, err, null); });
  return true;
}
function spSchedDelete(teacher, date, student, okMsg){
  teacher = teacher || S.t;
  var snap = spSnap(teacher);
  var list = S.specialSched[teacher] || [];
  S.specialSched[teacher] = list.filter(function(x){ return !(x.date === date && x.student === student); });
  spSchedRepaint();
  call('apiSpecialSchedSave', [teacher, { op: 'delete', date: date, student: student }], function(res){
    if (res && res.ok){ spSchedSet(teacher, res.items); spSchedRepaint(); if (okMsg) toast(okMsg); }
    else spSchedFail(teacher, snap, null, res);
  }, function(err){ spSchedFail(teacher, snap, err, null); });
  return true;
}
/** 각 주 `↺ 지난주 복사` — 직전 주(월~토) 명단을 이 주로 · 결석은 예정으로 초기화 · 이미 있으면 건너뜀 */
function spSchedCopyWeek(teacher, wMon){
  teacher = teacher || S.t;
  var fromStart = spAddDays(wMon, -7), toStart = wMon;
  var snap = spSnap(teacher);
  var list = S.specialSched[teacher] || (S.specialSched[teacher] = []);
  var fromEnd = spAddDays(fromStart, 5), adds = [], seen = {};
  list.forEach(function(x){
    if (!(x.date >= fromStart && x.date <= fromEnd)) return;
    var nd = spAddDays(x.date, 7), key = nd + '|' + x.student;
    if (seen[key]) return;
    if (list.some(function(y){ return y.date === nd && y.student === x.student; })) return;
    seen[key] = 1;
    adds.push({ date: nd, student: x.student, kind: x.kind, status: (x.status === '결석' ? '예정' : x.status), memo: x.memo || '' });
  });
  adds.forEach(function(a){ list.push(a); });
  spSchedSortList(list);
  spSchedRepaint();
  call('apiSpecialSchedSave', [teacher, { op: 'copyWeek', fromStart: fromStart, toStart: toStart, resetAbsent: true }], function(res){
    if (res && res.ok){
      spSchedSet(teacher, res.items); spSchedRepaint();
      toast(res.copied ? ('지난주 일정 ' + res.copied + '건을 이 주로 복사했습니다.' + (res.skipped ? ' (이미 있던 ' + res.skipped + '건은 그대로)' : ''))
        : ('이 주에 이미 같은 일정이 ' + (res.skipped || 0) + '건 있어 새로 복사한 것이 없습니다.'));
    } else spSchedFail(teacher, snap, null, res);
  }, function(err){ spSchedFail(teacher, snap, err, null); });
  return adds.length;
}
/** 날짜 칸 바로 아래 빠른 입력칸에서 Enter — 한 줄(또는 쉼표 여러 명)을 파싱해 바로 추가 */
function spQuickAdd(inp){
  if (!inp) return 0;
  var txt = String(inp.value || '').trim();
  if (!txt) return 0;
  var teacher = inp.dataset.teacher || S.t, date = inp.dataset.spquick;
  var lines = spParseMany(txt);
  if (!lines.length){ toast('이름을 적어 주세요. 예: 윤여명 3시'); return 0; }
  inp.value = '';
  return spSchedAdd(teacher, date, lines, null);
}

/* ───── 날짜 칸 ＋ — 학생 추가 모달 (텍스트로 여러 명 바로 적기 + 명단 칩 초성검색 다중 선택) ───── */
var SPADD = { open: false, teacher: '', date: '', sel: {}, kind: '정규' };

function spAddCand(teacher){
  if (typeof mpClassList === 'function') return mpClassList(teacher || S.t);
  return ((S.orders || {})[teacher || S.t] || []).slice();
}
function spAddOpen(teacher, date){
  SPADD.open = true; SPADD.teacher = teacher || S.t; SPADD.date = date; SPADD.sel = {}; SPADD.kind = '정규';
  var m = $('#spAddModal'); if (m) m.classList.remove('hidden');
  var ttl = $('#spAddTitle'); if (ttl) ttl.textContent = '❄️ 특강 일정 추가 — ' + spDateTitle(date);
  var sub = $('#spAddSub'); if (sub) sub.textContent = SPADD.teacher + ' 선생님';
  var ta = $('#spAddText'); if (ta) ta.value = '';
  var q = $('#spAddQ'); if (q) q.value = '';
  var mm = $('#spAddMemo'); if (mm) mm.value = '';
  paintSpAddKind(); paintSpAddChips(); paintSpAddPrev();
  try { if (ta) ta.focus(); } catch (e) {}
}
function spAddClose(){
  SPADD.open = false;
  var m = $('#spAddModal'); if (m) m.classList.add('hidden');
}
function spAddApplyKind(k){
  SPADD.kind = (k === '보강') ? '보강' : '정규';
  paintSpAddKind(); paintSpAddPrev();
}
function paintSpAddKind(){
  $$('#spAddKindSeg [data-spkind]').forEach(function(b){
    var on = (b.dataset.spkind === SPADD.kind);
    b.classList.toggle('on', on);
    if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
function paintSpAddChips(){
  var box = $('#spAddChips'); if (!box) return;
  var qEl = $('#spAddQ'); var q = (qEl && qEl.value) || '';
  var list = spAddCand(SPADD.teacher).filter(function(n){ return mpMatch(n, q); });
  var html = list.map(function(n){
    var on = !!SPADD.sel[n];
    return '<button type="button" class="spcand' + (on ? ' on' : '') + '" data-spcand="' + esc(n) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(n) + '</button>';
  }).join('');
  if (!list.length && q.trim()) html = '<div class="spnone">명단에 없습니다 — 위 칸에 <b>' + esc(q.trim()) + '</b> 를 직접 적어 주세요 (명단에 없는 이름도 그대로 등록됩니다)</div>';
  box.innerHTML = html;
  var n = Object.keys(SPADD.sel).length;
  var el = $('#spAddSelN'); if (el) el.textContent = n + '명 선택';
}
function spAddToggle(name){
  if (!name) return;
  if (SPADD.sel[name]) delete SPADD.sel[name]; else SPADD.sel[name] = 1;
  paintSpAddChips(); paintSpAddPrev();
}
/** 모달에 지금 적힌 것 + 고른 칩 → 추가할 항목 목록 [{student, kind, status, memo}] */
function spAddItems(){
  var out = [], seen = {};
  var memoEl = $('#spAddMemo'); var memoD = (memoEl && memoEl.value || '').trim();
  var ta = $('#spAddText');
  var lines = spParseMany(ta && ta.value || '');
  lines.forEach(function(it){
    var nm = String(it.student || '').trim();
    if (!nm || seen[nm]) return;
    seen[nm] = 1;
    /* 적은 글은 그 자체로 해석(윤여명 3시 · 김가영(결석) · 박시후 보강) — 모달 유형·메모는 아래 명단 칩에만 적용 */
    out.push({ student: nm, kind: it.kind, status: it.status, memo: (it.memo || '').trim() });
  });
  Object.keys(SPADD.sel).forEach(function(nm){
    if (seen[nm]) return;
    seen[nm] = 1;
    out.push({ student: nm, kind: SPADD.kind, status: '예정', memo: memoD });
  });
  return out;
}
function paintSpAddPrev(){
  var el = $('#spAddPrev'); if (!el) return;
  var items = spAddItems();
  if (!items.length){ el.innerHTML = '<span class="lbl">이름을 적거나 아래 명단에서 고르세요</span>'; return; }
  el.innerHTML = '<span class="lbl">해석</span>' + items.map(function(it){
    return '<span class="spw">' + esc(it.student) +
      (it.kind === '보강' ? ' <em>보강</em>' : '') +
      (it.status === '결석' ? ' <u>결석</u>' : '') +
      (it.memo ? ' <i>' + esc(it.memo) + '</i>' : '') + '</span>';
  }).join('') + '<b class="n">' + items.length + '명</b>';
}
function spAddSave(){
  var items = spAddItems();
  if (!items.length){ toast('추가할 학생을 적어 주세요. 예: 윤여명 3시'); try { $('#spAddText').focus(); } catch (e) {} return; }
  var teacher = SPADD.teacher, date = SPADD.date;
  spAddClose();
  spSchedAdd(teacher, date, items, items.length + '명을 ' + spDateTitle(date) + ' 특강 일정에 넣었습니다.');
}

/* ───── 학생 칩 1탭 팝오버: 출석↔결석 · 정규↔보강 · 메모 · 삭제 ───── */
var SPPOP = null;   // { teacher, date, student }

function spPopFill(){
  if (!SPPOP) return;
  var it = spSchedFind(SPPOP.teacher, SPPOP.date, SPPOP.student);
  if (!it){ spPopClose(); return; }
  var nm = $('#spPopName'); if (nm) nm.textContent = SPPOP.student;
  var dt = $('#spPopDate'); if (dt) dt.textContent = spDateTitle(SPPOP.date) + ' · ' + SPPOP.teacher + ' · ' + (it.kind === '보강' ? '보강' : '정규');
  var cntEl = $('#spPopCnt');
  if (cntEl){
    var c = spCountOf(spCountMapOf(SPPOP.teacher), SPPOP.student, SPPOP.date);
    cntEl.textContent = '누적 수강 ' + c.total + '회 (결석 제외)' +
      (it.status === '결석' ? ' · 이 날은 결석' : (c.n > 0 ? ' · 이 날 ' + c.n + '회차' : ''));
  }
  var st = $('#spPopStat');
  if (st){
    st.textContent = (it.status === '결석') ? '✕ 결석 → 출석(예정)으로' : '✅ 출석(예정) → 결석으로';
    st.classList.toggle('on', it.status === '결석');
  }
  var kd = $('#spPopKind');
  if (kd){ kd.textContent = (it.kind === '보강') ? '유형: 보강 → 정규로' : '유형: 정규 → 보강으로'; kd.classList.toggle('on', it.kind === '보강'); }
  var mm = $('#spPopMemo'); if (mm) mm.value = it.memo || '';
}
function spPopOpen(teacher, date, student, anchor){
  var it = spSchedFind(teacher, date, student);
  if (!it) return;
  SPPOP = { teacher: teacher, date: date, student: student };
  var p = $('#spPop'); if (!p) return;
  spPopFill();
  p.classList.remove('hidden');
  try {
    var r = (anchor && anchor.getBoundingClientRect) ? anchor.getBoundingClientRect() : null;
    if (r && window.innerWidth > 768){
      p.style.position = 'fixed';
      var pw = p.offsetWidth || 280, ph = p.offsetHeight || 220;
      var px = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - pw - 8));
      var py = r.bottom + 6;
      if (py + ph > window.innerHeight - 8) py = Math.max(8, r.top - ph - 6);
      p.style.left = px + 'px'; p.style.top = py + 'px';
    } else { p.style.position = ''; p.style.left = ''; p.style.top = ''; }
  } catch (e) {}
}
function spPopClose(){
  SPPOP = null;
  var p = $('#spPop'); if (p) p.classList.add('hidden');
}
function spPopToggleStat(){
  if (!SPPOP) return;
  var it = spSchedFind(SPPOP.teacher, SPPOP.date, SPPOP.student); if (!it) return;
  spSchedUpdate(SPPOP.teacher, SPPOP.date, SPPOP.student, { status: (it.status === '결석') ? '예정' : '결석' },
    (it.status === '결석') ? SPPOP.student + ' 님을 출석(예정)으로 바꿨습니다.' : SPPOP.student + ' 님을 특강 결석으로 표시했습니다.');
  spPopFill();
}
function spPopToggleKind(){
  if (!SPPOP) return;
  var it = spSchedFind(SPPOP.teacher, SPPOP.date, SPPOP.student); if (!it) return;
  spSchedUpdate(SPPOP.teacher, SPPOP.date, SPPOP.student, { kind: (it.kind === '보강') ? '정규' : '보강' },
    SPPOP.student + ' 님을 ' + ((it.kind === '보강') ? '정규' : '보강') + '로 바꿨습니다.');
  spPopFill();
}
function spPopSaveMemo(){
  if (!SPPOP) return;
  var it = spSchedFind(SPPOP.teacher, SPPOP.date, SPPOP.student); if (!it) return;
  var mm = $('#spPopMemo'); var val = String((mm && mm.value) || '').trim();
  if (val !== (it.memo || '')) spSchedUpdate(SPPOP.teacher, SPPOP.date, SPPOP.student, { memo: val }, '메모를 저장했습니다.');
  spPopClose();
}
function spPopDelete(){
  if (!SPPOP) return;
  var c = SPPOP; SPPOP = null;
  spSchedDelete(c.teacher, c.date, c.student, c.student + ' 님을 ' + spDateTitle(c.date) + ' 특강 일정에서 지웠습니다.');
  spPopClose();
}
/** #spGrid 클릭 — ＋(추가 모달) · 칩(팝오버) · ↺ 지난주 복사 */
function onSpGridClick(e){
  var off = e.target.closest('[data-spoff]');
  if (off){ spPopClose(); spOffToggle(off.dataset.spoff); return; }
  var add = e.target.closest('[data-spadd]');
  if (add){ spPopClose(); spAddOpen(add.dataset.teacher || S.t, add.dataset.spadd); return; }
  var chip = e.target.closest('[data-spchip]');
  if (chip){ spPopOpen(chip.dataset.teacher || S.t, chip.dataset.date, chip.dataset.student, chip); return; }
  var cp = e.target.closest('[data-spcopy]');
  if (cp){ spPopClose(); spSchedCopyWeek(cp.dataset.teacher || S.t, cp.dataset.spcopy); return; }
}

/* ═════════════════ v112 — 🗓️ 학생별 날짜 찍기 모달 (1안 · 학생 먼저 고르고 달력에서 날짜만 톡톡) ═════════════════
 *  · 진입: 시간표 → ❄️ 특강 일정표 상단 툴바 `🗓️ 학생별 날짜 찍기` (#btnSpStu) → #spStuModal
 *  · ① 선생님(드롭다운 · 기본은 지금 필터의 선생님, 없으면 S.t) + 학생 1명(이름·초성 칩 · 명단에 없는 이름 직접 입력 + Enter)
 *    → 고르면 그 선생님의 S.specialSched 에서 그 학생의 기존 날짜를 달력에 미리 체크(결석은 점 · 메모·보강 표시)
 *  · ② 월~토 6열 미니 달력 다중 선택 — 일요일은 만들지 않음(학원 휴무)
 *    · PC(>768px)는 연속 2개월 나란히 · 모바일(390px)은 1개월씩 · ‹ 이전 / 다음 › 한 달 이동 + 1월 · 2월 빠른 점프
 *    · 날짜 칸 클릭 = 0ms 즉시 토글 — 기존 등록 날짜를 해제하면 `삭제 예정`(−) · 새 날짜는 `추가 예정`(＋)
 *    · 옵션(유형 정규/보강 · 메모)은 새로 추가되는 날짜에만 적용
 *    · 요약 바 `윤여명 · 선택 8일 (+5 추가 · -1 삭제)` · 변경 없으면 저장 버튼 비활성
 *  · 저장: 화면(S.specialSched)에 0ms 낙관적 반영 + spSchedRepaint() → 바뀐 날짜(diff)만 기존 apiSpecialSchedSave 로 순차 저장
 *    — 추가 N건은 op:'add'(dates:[…] · items:[{student, kind, status:'예정', memo}]) 1회,
 *      삭제 M건은 날짜마다 op:'delete'({date, student}) · 실패하면 해당 항목 스냅샷 복구 + 안내 토스트
 *  · Esc · 바깥 배경 클릭으로 닫힘. 기존 #spAddModal · 빠른 입력칸(.spqin) · 칩 팝오버 · ↺ 지난주 복사 는 그대로.
 */
var SPSTU = { open: false, teacher: '', name: '', sel: {}, months: [], kind: '정규' };
var SPSTU_JUMP = [{ ym: '2027-01', lbl: '1월' }, { ym: '2027-02', lbl: '2월' }];

function spStuPad2(n){ return (n < 10 ? '0' : '') + n; }
function spStuMonthOf(date){ return String(date || '').slice(0, 7); }
function spStuMonthAdd(ym, n){
  var p = String(ym || '').split('-');
  var d = new Date(Number(p[0]), Number(p[1]) - 1 + Number(n || 0), 1);
  return d.getFullYear() + '-' + spStuPad2(d.getMonth() + 1);
}
function spStuMonthLabel(ym){
  var p = String(ym || '').split('-');
  return Number(p[0]) + '년 ' + Number(p[1]) + '월';
}
/** PC(넓은 화면)면 연속 2개월 · 모바일이면 1개월 */
function spStuTwo(){ try { return (typeof window !== 'undefined' && window && Number(window.innerWidth) > 768); } catch (e) { return false; } }
function spStuDefaultTeacher(){
  var ts = ttTeacherList();
  if (S.ttF && S.ttF !== '전체' && ts.indexOf(S.ttF) >= 0) return S.ttF;
  if (S.t) return S.t;
  return ts[0] || '';
}
/** 기본 월 — 특강 일정표를 옮겨 본 주가 있으면 그 달, 아니면 1월 4일 개강 기준(2027-01) */
function spStuDefaultMonth(){
  if (S.spSchedMon && /^\d{4}-\d{2}-\d{2}$/.test(S.spSchedMon)) return spStuMonthOf(spRangeStart());
  return spStuMonthOf(SP_OPEN_MON);
}
/** 그 학생의 기존 특강일정 날짜 지도 {date: item} (그 선생님 목록 안에서) */
function spStuOrigMap(name){
  var out = {}, list = (S.specialSched || {})[SPSTU.teacher] || [];
  var nm = String(name || SPSTU.name || '');
  if (!nm) return out;
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].student === nm && list[i].date) out[list[i].date] = list[i];
  return out;
}
/** 지금 달력에 보여 줄 달들 — v113: PC·모바일 모두 연속 2개월 [기준달, 다음달] (PC 가로 2열 · 모바일 위아래) */
function spStuMonths(){
  var base = (SPSTU.months && SPSTU.months[0]) || spStuMonthOf(SP_OPEN_MON);
  return [base, spStuMonthAdd(base, 1)];
}
/** 그 선생님 특강일정 기준 학생 1명의 누적 수강횟수(결석 제외) */
function spStuTotalOf(name){
  var cm = spCountMapOf(SPSTU.teacher);
  var o = cm[String(name || SPSTU.name || '')];
  return (o && o.total) || 0;
}
/** 선택(sel)과 기존 등록(orig)의 차이 — adds: 새로 추가할 날짜 · dels: 삭제할 날짜 · n: 최종 선택 일수 */
function spStuDiff(){
  if (!SPSTU.name) return { adds: [], dels: [], n: 0 };
  var orig = spStuOrigMap(SPSTU.name), sel = SPSTU.sel || {}, adds = [], dels = [], n = 0;
  Object.keys(sel).sort().forEach(function(d){ n++; if (!orig[d]) adds.push(d); });
  Object.keys(orig).sort().forEach(function(d){ if (!sel[d]) dels.push(d); });
  return { adds: adds, dels: dels, n: n };
}
function spStuSumText(name, diff){
  if (!name) return '학생을 먼저 골라 주세요';
  var chg;
  if (diff.adds.length || diff.dels.length){
    var ps = [];
    if (diff.adds.length) ps.push('+' + diff.adds.length + ' 추가');
    if (diff.dels.length) ps.push('-' + diff.dels.length + ' 삭제');
    chg = '(' + ps.join(' · ') + ')';
  } else chg = '(변경 없음)';
  return name + ' · 선택 ' + diff.n + '일 ' + chg;
}

/* ───── 그리기 ───── */
function paintSpStuTeachers(){
  var sel = $('#spStuT'); if (!sel) return;
  var ts = ttTeacherList();
  sel.innerHTML = ts.map(function(t){
    return '<option value="' + esc(t) + '"' + (t === SPSTU.teacher ? ' selected' : '') + '>' + esc(t) + ' 선생님</option>';
  }).join('');
  try { sel.value = SPSTU.teacher; } catch (e) {}
}
function spStuCandidates(){ return spAddCand(SPSTU.teacher); }
function paintSpStuChips(){
  var box = $('#spStuChips'); if (!box) return;
  var qEl = $('#spStuQ'); var q = (qEl && qEl.value) || '';
  var cand = spStuCandidates();
  var list = cand.filter(function(n){ return mpMatch(n, q); });
  var html = list.map(function(n){
    var on = (SPSTU.name === n);
    return '<button type="button" class="spcand' + (on ? ' on' : '') + '" data-spcand="' + esc(n) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(n) + '</button>';
  }).join('');
  if (!list.length) html = '<div class="spnone">' + (q.trim()
    ? '명단에 없습니다 — 아래 <b>‘' + esc(q.trim()) + '’ 이름으로 선택</b> 또는 Enter 로 그대로 고를 수 있습니다.'
    : '이 선생님 반 학생이 없습니다. 이름을 직접 적어 주세요.') + '</div>';
  box.innerHTML = html;
  var addBtn = $('#spStuAdd');
  if (addBtn){
    var qq = String(q || '').trim();
    var exact = cand.indexOf(qq) >= 0;
    if (qq && !exact){
      addBtn.innerHTML = '＋ ‘' + esc(qq) + '’ 이름으로 선택';
      addBtn.classList.remove('hidden');
    } else {
      addBtn.innerHTML = '＋ 이름으로 선택';
      addBtn.classList.add('hidden');
    }
  }
}
function paintSpStuKind(){
  $$('#spStuKindSeg [data-spstukind]').forEach(function(b){
    var on = (b.dataset.spstukind === SPSTU.kind);
    b.classList.toggle('on', on);
    if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
function paintSpStuSum(){
  var el = $('#spStuSum');
  var diff = spStuDiff();
  var totHtml = SPSTU.name ? ' <span class="tot">결석 제외 누적 ' + spStuTotalOf(SPSTU.name) + '회</span>' : '';
  if (el){
    if (!SPSTU.name){
      el.innerHTML = '학생을 먼저 골라 주세요';
      el.classList.add('none');
    } else if (diff.adds.length || diff.dels.length){
      var ps = [];
      if (diff.adds.length) ps.push('<span class="plus">+' + diff.adds.length + ' 추가</span>');
      if (diff.dels.length) ps.push('<span class="minus">-' + diff.dels.length + ' 삭제</span>');
      el.innerHTML = '<b>' + esc(SPSTU.name) + '</b> · 선택 ' + diff.n + '일 <span class="chg">(' + ps.join(' · ') + ')</span>' + totHtml;
      el.classList.remove('none');
    } else {
      el.innerHTML = '<b>' + esc(SPSTU.name) + '</b> · 선택 ' + diff.n + '일 <span class="chg">(변경 없음)</span>' + totHtml;
      el.classList.add('none');
    }
  }
  var btn = $('#spStuSave');
  if (btn) btn.disabled = (!SPSTU.name || (!diff.adds.length && !diff.dels.length));
  var one = $('#spStuOne');
  if (one){
    if (SPSTU.name){ one.innerHTML = '✓ ' + esc(SPSTU.name) + ' <i>' + esc(SPSTU.teacher) + ' 선생님</i>'; one.classList.add('on'); }
    else { one.innerHTML = '아직 선택 안 함'; one.classList.remove('on'); }
  }
}
function spStuCellHtml(ds, d, origIt, today){
  var inSel = !!SPSTU.sel[ds];
  var offLbl = spOffLabel(ds);
  var cls = 'spstuc';
  if (origIt) cls += ' orig';
  if (!origIt && inSel) cls += ' add';
  if (origIt && !inSel) cls += ' del';
  if (inSel) cls += ' on';
  if (origIt && origIt.status === '결석') cls += ' abs';
  if (origIt && origIt.kind === '보강') cls += ' ex';
  if (offLbl) cls += ' off';
  if (ds === today) cls += ' today';
  var sm = '';
  if (origIt) sm = origIt.memo ? String(origIt.memo).substring(0, 4) : (origIt.kind === '보강' ? '보강' : '');
  var tg = '';
  if (!origIt && inSel) tg = '＋';
  else if (origIt && !inSel) tg = '−';
  var tip = spDateTitle(ds);
  if (offLbl) tip += ' · 쉬는 날(' + offLbl + ')';
  if (origIt) tip += ' · 기존 등록(' + (origIt.kind === '보강' ? '보강' : '정규') + ' · ' + (origIt.status === '결석' ? '결석' : '예정') +
    (origIt.memo ? ' · ' + origIt.memo : '') + ') — 누르면 ' + (inSel ? '해제(삭제 예정)' : '다시 체크');
  else tip += ' — 누르면 ' + (inSel ? '추가 예정 해제' : '추가 예정');
  return '<button type="button" class="' + cls + '" data-spstud="' + esc(ds) + '" aria-pressed="' + (inSel ? 'true' : 'false') +
    '" aria-label="' + esc(tip) + '" title="' + esc(tip) + '">' +
    (origIt && inSel ? '<span class="ck">✓</span>' : '') +
    '<span class="dn">' + d + '</span>' +
    (origIt && origIt.status === '결석' ? '<span class="abdot"></span>' : '') +
    (offLbl && !sm ? '<span class="offlbl">' + esc(offLbl) + '</span>' : '') +
    (sm ? '<span class="sm">' + esc(sm) + '</span>' : '') +
    (tg ? '<span class="tg">' + tg + '</span>' : '') +
  '</button>';
}
function spStuMonthHtml(ym){
  var y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
  var days = new Date(y, m, 0).getDate();
  var orig = spStuOrigMap(SPSTU.name);
  var today = todayYmd();
  var cells = [], pad = 0;
  for (var d = 1; d <= days; d++){
    var wd = new Date(y, m - 1, d).getDay();
    if (wd === 0) continue;                       // 일요일 휴무 — 칸 자체를 만들지 않습니다
    var col = (wd + 6) % 7;                        // 월=0 … 토=5
    while (pad < col){ cells.push('<span class="spstuc blank"></span>'); pad++; }
    var ds = ym + '-' + spStuPad2(d);
    cells.push(spStuCellHtml(ds, d, orig[ds] || null, today));
    pad = (col + 1) % 6;
  }
  while (pad !== 0){ cells.push('<span class="spstuc blank"></span>'); pad = (pad + 1) % 6; }
  var head = DAYS.map(function(x){ return '<span class="spstuwd">' + x + '</span>'; }).join('');
  return '<div class="spstumonth" data-month="' + esc(ym) + '">' +
    '<div class="spstuw">' + head + '</div>' +
    '<div class="spstugrid">' + cells.join('') + '</div>' +
  '</div>';
}
function paintSpStuCal(){
  var box = $('#spStuMonths'); if (!box) return;
  var mons = spStuMonths();
  var base = mons[0];
  var lbl = $('#spStuBase');
  if (lbl) lbl.innerHTML = spStuMonthLabel(base) + (mons.length > 1 ? ' – ' + spStuMonthLabel(mons[1]) : '');
  $$('#spStuJump [data-spstujump]').forEach(function(b){
    b.classList.toggle('on', b.dataset.spstujump === base);
  });
  if (box.classList) box.classList.toggle('two', spStuTwo());
  if (!SPSTU.name){
    box.innerHTML = '<div class="spstuempty">① 학생을 먼저 골라 주세요 —<br>학생을 고르면 그 학생의 기존 특강 날짜가 달력에 미리 체크됩니다.</div>';
    return;
  }
  box.innerHTML = mons.map(spStuMonthHtml).join('');
}
function paintSpStuAll(){
  paintSpStuTeachers(); paintSpStuKind(); paintSpStuChips(); paintSpStuCal(); paintSpStuSum();
}

/* ───── 열기 · 고르기 · 토글 ───── */
function spStuOpen(teacher){
  var ts = ttTeacherList();
  SPSTU.open = true;
  SPSTU.teacher = (teacher && ts.indexOf(teacher) >= 0) ? teacher : spStuDefaultTeacher();
  SPSTU.name = ''; SPSTU.sel = {}; SPSTU.kind = '정규';
  SPSTU.months = [spStuDefaultMonth()];
  var m = $('#spStuModal'); if (m) m.classList.remove('hidden');
  var qEl = $('#spStuQ'); if (qEl) qEl.value = '';
  var mm = $('#spStuMemo'); if (mm) mm.value = '';
  try { var bd = document.querySelector('#spStuModal .spstubody'); if (bd) bd.scrollTop = 0; } catch (eB) {}
  paintSpStuAll();
}
function spStuClose(){
  SPSTU.open = false;
  var m = $('#spStuModal'); if (m) m.classList.add('hidden');
}
function spStuSetTeacher(t){
  t = String(t == null ? '' : t).trim();
  if (!t) return false;
  SPSTU.teacher = t;
  SPSTU.name = ''; SPSTU.sel = {};
  var qEl = $('#spStuQ'); if (qEl) qEl.value = '';
  paintSpStuTeachers(); paintSpStuChips(); paintSpStuCal(); paintSpStuSum();
  return true;
}
function spStuKindSet(k){
  SPSTU.kind = (k === '보강') ? '보강' : '정규';
  paintSpStuKind();
}
/** 학생 1명 선택 — 기존 등록 날짜를 즉시 sel 에 채워 달력에 미리 체크 (있으면 그 첫 달로 이동) */
function spStuPick(name){
  name = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().substring(0, 20);
  if (!name) return false;
  SPSTU.name = name;
  var orig = spStuOrigMap(name), sel = {};
  Object.keys(orig).sort().forEach(function(d){ sel[d] = 1; });
  SPSTU.sel = sel;
  if (Object.keys(orig).length) SPSTU.months = [spStuMonthOf(Object.keys(orig).sort()[0])];
  else if (!SPSTU.months || !SPSTU.months[0]) SPSTU.months = [spStuMonthOf(SP_OPEN_MON)];
  var qEl = $('#spStuQ'); if (qEl) qEl.value = '';
  paintSpStuChips(); paintSpStuCal(); paintSpStuSum();
  return true;
}
/** 검색칸 Enter — 정확히 같은 이름 → 1명만 남으면 그 학생 → 아니면 적은 이름 그대로(명단에 없는 이름도 OK) */
function spStuEnter(){
  var qEl = $('#spStuQ'); var q = String((qEl && qEl.value) || '').trim();
  if (!q) return false;
  var cand = spStuCandidates();
  if (cand.indexOf(q) >= 0) return spStuPick(q);
  var list = cand.filter(function(n){ return mpMatch(n, q); });
  if (list.length === 1) return spStuPick(list[0]);
  return spStuPick(q);
}
function spStuNav(dir){
  var base = (SPSTU.months && SPSTU.months[0]) || spStuMonthOf(SP_OPEN_MON);
  SPSTU.months = [spStuMonthAdd(base, Number(dir || 0))];
  paintSpStuCal();
}
function spStuJump(ym){
  ym = String(ym == null ? '' : ym);
  if (!/^\d{4}-\d{2}$/.test(ym)) return false;
  var mons = spStuMonths();
  if (mons.indexOf(ym) < 0){
    SPSTU.months = [ym];
    paintSpStuCal();
  } else {
    /* 이미 보이는 달이면 달을 바꾸지 않고 그 달 블록으로 부드럽게 이동 (모바일 위아래 2개월) */
    try {
      var el = document.querySelector('#spStuMonths .spstumonth[data-month="' + ym + '"]');
      var body = document.querySelector('#spStuModal .spstubody');
      if (el && body && el.getBoundingClientRect && body.getBoundingClientRect){
        var top = body.scrollTop + (el.getBoundingClientRect().top - body.getBoundingClientRect().top) - 4;
        if (body.scrollTo) body.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); else body.scrollTop = Math.max(0, top);
      }
    } catch (e) {}
    $$('#spStuJump [data-spstujump]').forEach(function(b){ b.classList.toggle('on', b.dataset.spstujump === SPSTU.months[0]); });
  }
  return true;
}
/** 'YYYY-MM-DD' 실제 달력 날짜이고 일요일(휴무)이 아닌지 */
function spStuValidDate(date){
  var m = String(date == null ? '' : date).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return false;
  return d.getDay() !== 0;                      // 일요일 휴무 — 일요일 날짜는 고를 수 없습니다
}
function spStuToggle(date){
  if (!SPSTU.name) return false;
  date = String(date == null ? '' : date);
  if (!spStuValidDate(date)) return false;
  var origIt = spStuOrigMap(SPSTU.name)[date] || null;
  var offLbl = spOffLabel(date);
  /* 쉬는 날 보호 — 이미 등록된 날짜는 해제/재체크 가능 · 빈 휴강일은 실수로 추가되지 않게 안내만 */
  if (offLbl && !origIt && !SPSTU.sel[date]){
    toast('쉬는 날입니다 — 일정표에서 휴강 해제 후 추가할 수 있어요');
    return false;
  }
  if (SPSTU.sel[date]) delete SPSTU.sel[date]; else SPSTU.sel[date] = 1;
  paintSpStuCal(); paintSpStuSum();
  return true;
}

/* ───── 저장 — diff만 순차 저장 (op:'add' dates[] 1회 → op:'delete' 날짜마다) ───── */
function spStuDoneMsg(name, diff){
  var ps = [];
  if (diff.adds.length) ps.push('+' + diff.adds.length + '일');
  if (diff.dels.length) ps.push('-' + diff.dels.length + '일');
  return name + ' 특강 일정 저장: ' + ps.join(' · ');
}
function spStuSnapFind(snap, date, name){
  for (var i = 0; i < (snap || []).length; i++) if (snap[i].date === date && snap[i].student === name) return snap[i];
  return null;
}
function spStuApplyTask(list, task, name){
  if (!task) return list;
  if (task.op === 'add'){
    task.dates.forEach(function(dt){
      var hit = null;
      for (var i = 0; i < list.length; i++) if (list[i].date === dt && list[i].student === name){ hit = list[i]; break; }
      if (hit){ hit.kind = task.item.kind; hit.status = task.item.status; hit.memo = task.item.memo; }
      else list.push({ date: dt, student: name, kind: task.item.kind, status: task.item.status, memo: task.item.memo });
    });
  } else if (task.op === 'delete'){
    var keep = list.filter(function(x){ return !(x.date === task.date && x.student === name); });
    list.length = 0; keep.forEach(function(x){ list.push(x); });
  }
  spSchedSortList(list);
  return list;
}
function spStuCloneList(items){
  return (items || []).map(function(x){ return { date: x.date, student: x.student, kind: x.kind, status: x.status, memo: x.memo || '' }; });
}
/** 서버가 돌려준 items 위에 아직 안 보낸 작업을 다시 얹어 화면을 맞춥니다 */
function spStuShowBasePlus(teacher, base, tasks, name){
  var list = spStuCloneList(base);
  (tasks || []).forEach(function(t){ spStuApplyTask(list, t, name); });
  spSchedSortList(list);
  S.specialSched = S.specialSched || {};
  S.specialSched[teacher] = list;
  spSchedRepaint();
}
/** 실패 — 실패한 항목과 아직 안 보낸 항목을 보내기 전 스냅샷으로 되돌립니다(앞서 성공한 항목은 confirmed 그대로) */
function spStuQueueFail(teacher, snap, confirmed, tasks, idx, name, err, res){
  var base = (idx > 0 && confirmed) ? confirmed : snap;
  var list = spStuCloneList(base);
  for (var i = idx; i < tasks.length; i++){
    var t = tasks[i];
    if (!t) continue;
    if (t.op === 'add'){
      var ds = {}; t.dates.forEach(function(dt){ ds[dt] = 1; });
      var kept = list.filter(function(x){ return !(x.student === name && ds[x.date] && !spStuSnapFind(snap, x.date, name)); });
      list.length = 0; kept.forEach(function(x){ list.push(x); });
    } else if (t.op === 'delete'){
      var orig = spStuSnapFind(snap, t.date, name);
      if (orig && !list.some(function(x){ return x.date === t.date && x.student === name; })){
        list.push({ date: orig.date, student: orig.student, kind: orig.kind, status: orig.status, memo: orig.memo || '' });
      }
    }
  }
  spSchedSortList(list);
  S.specialSched = S.specialSched || {};
  S.specialSched[teacher] = list;
  spSchedRepaint();
  toast('특강 일정 저장 실패: ' + ((res && res.message) || (err && err.message) || '알 수 없는 오류') +
    (idx > 0 ? ' (앞의 ' + idx + '건은 저장됨)' : ''), true);
}
function spStuRunQueue(teacher, tasks, snap, name, diff, idx, confirmed){
  idx = idx || 0;
  if (idx >= tasks.length){
    spSchedSet(teacher, confirmed || []);
    spSchedRepaint();
    toast(spStuDoneMsg(name, diff));
    return;
  }
  var task = tasks[idx];
  var payload = (task.op === 'add')
    ? { op: 'add', dates: task.dates.slice(), items: [task.item] }
    : { op: 'delete', date: task.date, student: name };
  call('apiSpecialSchedSave', [teacher, payload], function(res){
    if (res && res.ok){
      var items = (res.items || []).slice();
      spStuShowBasePlus(teacher, items, tasks.slice(idx + 1), name);
      spStuRunQueue(teacher, tasks, snap, name, diff, idx + 1, items);
    } else {
      spStuQueueFail(teacher, snap, confirmed, tasks, idx, name, null, res);
    }
  }, function(err){
    spStuQueueFail(teacher, snap, confirmed, tasks, idx, name, err, null);
  });
}
function spStuSave(){
  if (!SPSTU.name){ toast('학생을 먼저 골라 주세요.'); return 0; }
  var teacher = SPSTU.teacher, name = SPSTU.name;
  var diff = spStuDiff();
  if (!diff.adds.length && !diff.dels.length){ toast('바꾼 날짜가 없습니다 — 달력에서 날짜를 눌러 주세요.'); return 0; }
  var kind = (SPSTU.kind === '보강') ? '보강' : '정규';
  var memoEl = $('#spStuMemo');
  var memo = String((memoEl && memoEl.value) || '').replace(/\s+/g, ' ').trim().substring(0, 40);
  var snap = spSnap(teacher);
  spStuClose();
  /* ① 화면에 0ms 낙관적 반영 */
  var list = (S.specialSched[teacher] || (S.specialSched[teacher] = [])).slice();
  var delSet = {}; diff.dels.forEach(function(dt){ delSet[dt] = 1; });
  list = list.filter(function(x){ return !(x.student === name && delSet[x.date]); });
  diff.adds.forEach(function(dt){ list.push({ date: dt, student: name, kind: kind, status: '예정', memo: memo }); });
  spSchedSortList(list);
  S.specialSched[teacher] = list;
  spSchedRepaint();
  /* ② 바뀐 날짜(diff)만 순차 저장 — 추가 N건은 op:'add'(dates 배열) 1회 · 삭제 M건은 날짜마다 op:'delete' */
  var tasks = [];
  if (diff.adds.length) tasks.push({ op: 'add', dates: diff.adds.slice(), item: { student: name, kind: kind, status: '예정', memo: memo } });
  diff.dels.forEach(function(dt){ tasks.push({ op: 'delete', date: dt }); });
  spStuRunQueue(teacher, tasks, snap, name, diff, 0, null);
  return diff.adds.length + diff.dels.length;
}


/* ═════════════════ v149 — 🌅 미라클모닝 통합 일정표 + v151 — 미라클모닝 단독 1·2월 한눈에 · 📅 학생별 날짜 찍기
 * 🕒 시간표 탭 서브탭 `🌅 미라클모닝` (v151 서브탭 순서: 🌅 미라클모닝 | ❄️ 특강 일정표 | 📅 정규 시간표) — 정현 + 민지애 두 반이 한 달력(통합).
 *  · 데이터: S.miracleSched = [{date, name, teacher, status, memo}] — 부팅 응답(res.miracleSched · 통합 · 역할 무관)
 *  · 저장: apiMiracleSave({ op:'add'|'update'|'delete'|'copyWeek', ... }) → 응답 items 로 S.miracleSched 교체.
 *    화면 먼저(낙관적) → 실패 때만 되돌림 + 안내.
 *  · 날짜 칸: 이름 옆에 아주 작은 선생님 표시(정/민) · 이름을 누르면 상태 순환(예정 → 출석 → 결석 → 지각 → 예정) · × 로 삭제.
 *  · 칸 아래 빠른 입력(.mmqin): 이름 + Enter 즉시 추가 · 쉼표·줄바꿈 여러 명 · 재원생 초성/이름 제안(누르면 추가) · 명단에 없는 이름도 그대로.
 *  · 주 행 `↺ 지난주 복사`: 직전 주(월~토) 명단을 이 주로(이미 있으면 건너뜀 · 상태 예정 초기화).
 *  · 쉬는 날: 특강 일정표와 같은 spOffLabel/spOffToggle(localStorage mj_sp_off_v1) · 칸 전체에 옅게 표시.
 *  · 상단 요약(#mmSum): 학생별 누적 등원 횟수(결석 제외).
 *  · v151 1·2월 한눈에(#btnMmOne): 1월 4일 개강주부터 8주를 1월·2월 두 블록으로 — 날짜 칸마다 `🌅 미라클모닝`만 넓게 단독
 *    (정현+민지애 통합 · 이름 옆 정/민 작게 · N명 · 쉬는 날 음영 그대로 · ❄️ 오후 특강 줄 제거).
 *  · v151 📅 학생별 날짜 찍기(#btnMmStu → #mmStuModal · MMSTU): 재원생 전체(통합) 고르고 1·2월 달력(월~토 · 2027-01-04~02.27)에서
 *    날짜만 톡톡 → 바뀐 날짜만 apiMiracleSave(op add dates[] · op delete)로 순차 저장. 주간 빠른 입력 · 상태 순환 · × 삭제 그대로.
 */
var MM_OPEN_MON = '2027-01-04';   // 1월 4일 개강주 (월요일)
var MM_WEEKS = 8;                 // 1·2월 한눈에 = 8주 (월~토)
var MM_BLOCK_WEEKS = 4;           // 한 달 블록 = 4주 (1월 4주 + 2월 4주)
var MM_STATS = ['예정', '출석', '결석', '지각'];

function mmNormStat(st){ return MM_STATS.indexOf(st) >= 0 ? st : '예정'; }
function mmNextStatus(st){
  var i = MM_STATS.indexOf(mmNormStat(st));
  return MM_STATS[(i + 1) % MM_STATS.length];
}
function mmStatCls(st){ return st === '출석' ? 'att' : (st === '결석' ? 'abs' : (st === '지각' ? 'late' : 'plan')); }
/** 지금 미라클모닝 주간 보기에 보여 주는 주의 월요일 (S.mmMon 없으면 1월 4일 개강주) */
function mmRangeStart(){
  return (S.mmMon && /^\d{4}-\d{2}-\d{2}$/.test(S.mmMon)) ? spMonOf(S.mmMon) : MM_OPEN_MON;
}
function mmList(){ return (S.miracleSched && S.miracleSched.length !== undefined) ? S.miracleSched : []; }
function mmOn(date){
  var out = [], list = mmList();
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].date === date) out.push(list[i]);
  return out;
}
function mmFind(date, name){
  var list = mmList();
  for (var i = 0; i < list.length; i++) if (list[i].date === date && list[i].name === name) return list[i];
  return null;
}
function mmSortList(list){
  list.sort(function(a, b){
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });
  return list;
}
function mmSnap(){ return JSON.parse(JSON.stringify(mmList())); }
function mmSetItems(items){ S.miracleSched = mmSortList((items || []).slice()); }
/** 학생별 누적 등원 횟수 — 결석 제외 { 이름: {total, seq:{날짜: n}} } */
function mmCountMap(){
  var list = mmList().slice().sort(function(a, b){
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });
  var out = {};
  list.forEach(function(it){
    if (!it || !it.name || !it.date) return;
    var o = out[it.name] || (out[it.name] = { total: 0, seq: {} });
    if (it.status === '결석') return;
    o.total += 1;
    o.seq[it.date] = o.total;
  });
  return out;
}
function mmCountOf(cmap, name, date){
  var o = cmap && cmap[name];
  if (!o) return { total: 0, n: 0 };
  return { total: o.total || 0, n: (o.seq && o.seq[date]) || 0 };
}
/** 선생님 이름 → 1글자 표시 (정현→정 · 민지애→민) */
function mmTchrChar(t){ t = String(t || '').trim(); return t ? t.charAt(0) : ''; }
/** 이름 → 학생DB 선생님 (ttTeacherList 순서 · 없으면 '') */
function mmTeacherOf(name){
  name = String(name || '').trim();
  if (!name) return '';
  var ts = ttTeacherList();
  for (var i = 0; i < ts.length; i++){
    if (((S.orders || {})[ts[i]] || []).indexOf(name) >= 0) return ts[i];
  }
  for (var j = 0; j < ts.length; j++){
    var d = (S.allDays || {})[ts[j]] || {};
    for (var k in d){ if (d[k] && d[k].indexOf(name) >= 0) return ts[j]; }
  }
  return '';
}
/** 재원생 전체 이름 (모든 선생님 반 · 이름 + 선생님) — 빠른 입력 초성/이름 제안용 */
function mmAllStudents(){
  var out = [], ts = ttTeacherList();
  ts.forEach(function(t){
    ((S.orders || {})[t] || []).forEach(function(n){ if (n) out.push({ name: n, teacher: t }); });
  });
  return out;
}
/** 빠른 입력 제안 — q 가 비면 빈 목록 · 초성/이름 일부(mpMatch) 로 최대 limit 명 */
function mmSugFor(q, limit){
  q = String(q || '').replace(/\s+/g, '');
  if (!q) return [];
  limit = limit || 6;
  var out = [], seen = {}, all = mmAllStudents();
  for (var i = 0; i < all.length && out.length < limit; i++){
    var it = all[i];
    if (seen[it.name]) continue;
    var ok = (typeof mpMatch === 'function') ? mpMatch(it.name, q) : (it.name.indexOf(q) >= 0);
    if (!ok) continue;
    seen[it.name] = 1;
    out.push(it);
  }
  return out;
}
function mmSugHtml(q){
  var list = mmSugFor(q);
  if (!list.length) return '';
  return list.map(function(it){
    return '<button type="button" class="mmsugb" data-mmsugname="' + esc(it.name) + '" title="' + esc(it.name + ' (' + it.teacher + ') — 눌러서 이 날짜에 추가') + '">' +
      esc(it.name) + '<i>' + esc(mmTchrChar(it.teacher)) + '</i></button>';
  }).join('');
}
/** 빠른 입력 글 → 이름 목록 ('김민수' · '김민수, 이서연' · 줄바꿈 여러 명 · 앞뒤 공백 정리 · 20자) */
function mmParseNames(text){
  var out = [], seen = {};
  String(text == null ? '' : text).split(/[\n\r,，、;；\t]+/).forEach(function(seg){
    var nm = String(seg || '').replace(/\s+/g, ' ').trim().substring(0, 20);
    if (!nm || seen[nm]) return;
    seen[nm] = 1;
    out.push(nm);
  });
  return out;
}

/* ───── 그리기 ───── */
function mmChipHtml(it){
  var st = mmNormStat(it.status), sc = mmStatCls(st), tc = mmTchrChar(it.teacher);
  var nextSt = mmNextStatus(st);
  var tip = it.name + (it.teacher ? ' (' + it.teacher + ')' : '') + ' · ' + st + (it.memo ? ' · ' + it.memo : '') +
    ' — 누르면 ' + nextSt + '(으)로 바꿉니다';
  return '<span class="mmchip s-' + sc + '" data-mmchip="1" data-mmdate="' + esc(it.date) + '" data-mmname="' + esc(it.name) + '">' +
    '<button type="button" class="mmtog" data-mmtog="1" data-mmdate="' + esc(it.date) + '" data-mmname="' + esc(it.name) + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' +
      '<b>' + esc(it.name) + '</b>' +
      (tc ? '<i class="mmt" title="' + esc(it.teacher + ' 선생님 반') + '">' + esc(tc) + '</i>' : '') +
      (st !== '예정' ? '<span class="mmst">' + esc(st === '출석' ? '✓ 출석' : st) + '</span>' : '') +
      (it.memo ? '<em>' + esc(it.memo) + '</em>' : '') +
    '</button>' +
    '<button type="button" class="mmsmsb" data-mmsms-open="1" data-mmdate="' + esc(it.date) + '" data-mmname="' + esc(it.name) + '" title="' + esc(it.name + ' — 학부모 미라클모닝 종료 문자 만들기 (기본형 · 짧은형 · 원클릭 복사)') + '" aria-label="' + esc(spDateTitle(it.date) + ' ' + it.name + ' 미라클모닝 학부모 문자') + '">💬</button>' +
    '<button type="button" class="mmx" data-mmrm="1" data-mmdate="' + esc(it.date) + '" data-mmname="' + esc(it.name) + '" title="' + esc(it.name + ' — 이 날짜에서 삭제') + '" aria-label="' + esc(spDateTitle(it.date) + ' ' + it.name + ' 삭제') + '">×</button>' +
  '</span>';
}
function mmDayHtml(date){
  var wd = dayOfDate(date) || '';
  var offLbl = spOffLabel(date);
  var items = mmOn(date);
  var today = todayYmd();
  return '<div class="spday mmday' + (date === today ? ' today' : '') + (offLbl ? ' off' : '') + (items.length ? '' : ' empty') + '" data-mmdate="' + esc(date) + '">' +
    '<div class="spdh"><span class="d">' + spFmtMD(date) + '</span><span class="w">' + wd + '</span>' +
      (date === today ? '<span class="tdy">오늘</span>' : '') +
      '<span class="mmcnt">' + (items.length ? items.length + '명' : '') + '</span>' +
      '<button type="button" class="spoffbtn' + (offLbl ? ' on' : '') + '" data-spoff="' + esc(date) + '" aria-pressed="' + (offLbl ? 'true' : 'false') +
        '" title="' + esc(offLbl ? (spDateTitle(date) + ' · 쉬는 날(' + offLbl + ') — 누르면 해제(수업하는 날로)') : (spDateTitle(date) + ' · 쉬는 날로 지정 (휴강) — 이 기기에 저장')) +
        '" aria-label="' + esc(spDateTitle(date) + (offLbl ? ' 휴강 해제' : ' 휴강 지정')) + '">' + (offLbl ? esc(offLbl) : '휴') + '</button></div>' +
    '<div class="spchips mmchips">' + items.map(mmChipHtml).join('') + '</div>' +
    '<div class="mmsug" data-mmsug="' + esc(date) + '"></div>' +
    '<input type="text" class="spqin mmqin" data-mmqin="' + esc(date) + '" placeholder="＋ 이름 입력 후 Enter" autocomplete="off" maxlength="80" aria-label="' + esc(spDateTitle(date) + ' 미라클모닝 학생 빠른 입력') + '">' +
  '</div>';
}
function mmWeekHtml(start){
  var wSat = spAddDays(start, 5), cells = '';
  for (var i = 0; i < 6; i++) cells += mmDayHtml(spAddDays(start, i));
  return '<div class="mmblock spblock" data-mmweek="' + esc(start) + '">' +
    '<div class="spweeks"><div class="spwrow mmweek spweek" data-week="0">' +
      '<div class="spwc0"><b>이 주</b><span class="r">' + spFmtMD(start) + '~' + spFmtMD(wSat) + '</span>' +
        '<button type="button" class="spcopy" data-mmcopy="' + esc(start) + '" title="' + esc(spFmtMD(spAddDays(start, -7)) + '~' + spFmtMD(spAddDays(start, -1)) + ' 주 명단을 이 주로 복사 (이미 있으면 건너뜀 · 상태 예정 초기화)') + '">↺ 지난주 복사</button></div>' +
      cells +
    '</div></div></div>';
}
/** 상단 요약 — 학생별 누적 등원 횟수(결석 제외) */
function mmSumHtml(){
  var cmap = mmCountMap(), names = Object.keys(cmap);
  if (!names.length) return '<span class="mmsum0">아직 미라클모닝 기록이 없습니다 — 날짜 칸 아래에서 이름 + Enter 로 넣어 보세요.</span>';
  names.sort(function(a, b){ var d = (cmap[b].total || 0) - (cmap[a].total || 0); if (d) return d; return a < b ? -1 : (a > b ? 1 : 0); });
  return '<b>👥 누적 등원</b>' + names.map(function(n){
    var t = mmTeacherOf(n);
    return '<span class="mmsumi" title="' + esc(n + (t ? ' (' + t + ')' : '') + ' · 결석 제외 ' + cmap[n].total + '회') + '">' + esc(n) +
      (t ? '<i>' + esc(mmTchrChar(t)) + '</i>' : '') + ' <b>' + cmap[n].total + '회</b></span>';
  }).join('');
}
/** v151 — 🌅 미라클모닝 단독 칸 (정현+민지애 통합 · 이름 옆 정/민 작게 · 넓고 시원하게 · ❄️ 오후 특강 줄 없음) */
function mmOneDayHtml(date){
  var wd = dayOfDate(date) || '';
  var offLbl = spOffLabel(date);
  var today = todayYmd();
  var mm = mmOn(date);
  var mmNames = mm.map(function(it){
    var st = mmNormStat(it.status);
    var tc = mmTchrChar(it.teacher || mmTeacherOf(it.name));
    return '<i class="mmn mmn-' + mmStatCls(st) + '" title="' + esc(it.name + (it.teacher ? ' (' + it.teacher + ')' : '') + ' · ' + st + (it.memo ? ' · ' + it.memo : '')) + '">' +
      esc(it.name) + (tc ? '<b class="mmtc" title="' + esc((it.teacher || mmTeacherOf(it.name)) + ' 선생님 반') + '">' + esc(tc) + '</b>' : '') +
      (st === '출석' ? '✓' : (st === '지각' ? '·지' : (st === '결석' ? '·결' : ''))) + '</i>';
  }).join('');
  return '<div class="spday mmday mmone mmonly' + (date === today ? ' today' : '') + (offLbl ? ' off' : '') + '" data-mmone="' + esc(date) + '">' +
    '<div class="spdh"><span class="d">' + spFmtMD(date) + '</span><span class="w">' + wd + '</span>' +
      (date === today ? '<span class="tdy">오늘</span>' : '') +
      (offLbl ? '<span class="mmofflbl">' + esc(offLbl) + '</span>' : '') + '</div>' +
    '<div class="mmrow mmam"><div class="mmlab"><span class="ml">🌅 미라클모닝</span><b>' + mm.length + '명</b></div>' +
      '<div class="mmnames">' + (mmNames || '<span class="mmnone">—</span>') + '</div></div>' +
  '</div>';
}
function mmOneBlockHtml(bStart, today){
  var headCells = '<div class="spwc0">주</div>' + DAYS.map(function(d){ return '<div class="spwd">' + d + '</div>'; }).join('');
  var weeks = '';
  for (var w = 0; w < MM_BLOCK_WEEKS; w++){
    var wMon = spAddDays(bStart, w * 7), wSat = spAddDays(wMon, 5), cells = '';
    for (var i = 0; i < 6; i++) cells += mmOneDayHtml(spAddDays(wMon, i));
    weeks += '<div class="spwrow mmwrow spweek" data-week="' + w + '">' +
      '<div class="spwc0"><b>' + (w === 0 ? '1주' : (w + 1) + '주') + '</b><span class="r">' + spFmtMD(wMon) + '~' + spFmtMD(wSat) + '</span></div>' +
      cells + '</div>';
  }
  return '<div class="spmonth mmmonth" data-mstart="' + esc(bStart) + '">' +
    '<div class="spmh"><b>' + spMonthName(bStart) + '</b><span class="r">' + spFmtMD(bStart) + '~' + spFmtMD(spAddDays(bStart, MM_BLOCK_WEEKS * 7 - 2)) + '</span></div>' +
    '<div class="spweeks"><div class="spwrow spwhead">' + headCells + '</div>' + weeks + '</div></div>';
}
function mmTotalInRange(){
  var from = MM_OPEN_MON, to = spAddDays(MM_OPEN_MON, MM_WEEKS * 7 - 1), n = 0;
  mmList().forEach(function(x){ if (x && x.date >= from && x.date <= to) n++; });
  return n;
}
function spTotalInRange(){
  var from = MM_OPEN_MON, to = spAddDays(MM_OPEN_MON, MM_WEEKS * 7 - 1), n = 0;
  ttTeacherList().forEach(function(t){ spSchedOf(t).forEach(function(x){ if (x && x.date >= from && x.date <= to) n++; }); });
  return n;
}
function mmActiveQuick(){
  try {
    var a = document.activeElement;
    if (a && a.classList && a.classList.contains('mmqin') && a.dataset) return a.dataset.mmqin;
  } catch (e) {}
  return null;
}
function mmRefocus(date){
  if (!date) return;
  try {
    $$('#mmGrid .mmqin').forEach(function(el){
      if (el.dataset && el.dataset.mmqin === date){ try { el.focus(); } catch (eF) {} }
    });
  } catch (e) {}
}
function paintMmSched(){
  var box = $('#mmGrid');
  if (!box) return;
  var one = !!S.mmOne;
  var start = mmRangeStart();
  var rangeEl = $('#mmRange');
  if (rangeEl){
    rangeEl.textContent = one ? (spFmtMD(MM_OPEN_MON) + ' ~ ' + spFmtMD(spAddDays(MM_OPEN_MON, MM_WEEKS * 7 - 2)))
      : (spFmtMD(start) + ' ~ ' + spFmtMD(spAddDays(start, 5)));
  }
  var tog = $('#btnMmOne');
  if (tog){
    tog.classList.toggle('on', one);
    if (tog.setAttribute) tog.setAttribute('aria-pressed', one ? 'true' : 'false');
  }
  var offBar = $('#mmOffBar');
  if (offBar) offBar.innerHTML = spOffBarHtml();
  var sumEl = $('#mmSum');
  if (sumEl) sumEl.innerHTML = mmSumHtml();
  if (one){
    var today = todayYmd(), blocks = '';
    for (var b = 0; b < Math.ceil(MM_WEEKS / MM_BLOCK_WEEKS); b++){
      blocks += mmOneBlockHtml(spAddDays(MM_OPEN_MON, b * MM_BLOCK_WEEKS * 7), today);
    }
    box.innerHTML = '<div class="spblock mmoneblock">' +
      '<div class="spbh"><b>🌅 미라클모닝 1·2월 한눈에</b><span class="role">정현 + 민지애 통합</span>' +
        '<span class="st">1·2월 미라클모닝 <b>' + mmTotalInRange() + '</b>건</span></div>' +
      '<div class="spmonths">' + blocks + '</div></div>';
  } else {
    var act = mmActiveQuick();
    box.innerHTML = mmWeekHtml(start);
    mmRefocus(act);
  }
}

/* ───── 저장 (낙관적 반영 → 서버) ───── */
function mmRepaint(){ try { paintMmSched(); } catch (e) {} }
function mmFail(snap, err, res){
  S.miracleSched = snap;
  mmRepaint();
  toast('미라클모닝 저장 실패: ' + ((res && res.message) || (err && err.message) || '알 수 없는 오류'), true);
}
/** 이름을 누르면 상태 순환: 예정 → 출석 → 결석 → 지각 → 예정 */
function mmToggleStatus(date, name){
  var cur = mmFind(date, name);
  if (!cur) return false;
  var next = mmNextStatus(cur.status);
  var snap = mmSnap();
  cur.status = next;
  mmRepaint();
  call('apiMiracleSave', [{ op: 'update', date: date, name: name, status: next, author: S.t || '' }], function(res){
    if (res && res.ok && res.items){ mmSetItems(res.items); mmRepaint(); toast(name + ' — ' + next + ' (' + spFmtMD(date) + ')'); }
    else mmFail(snap, null, res);
  }, function(err){ mmFail(snap, err, null); });
  return true;
}
function mmDelete(date, name){
  var cur = mmFind(date, name);
  if (!cur) return false;
  var snap = mmSnap();
  S.miracleSched = mmList().filter(function(x){ return !(x.date === date && x.name === name); });
  mmRepaint();
  call('apiMiracleSave', [{ op: 'delete', date: date, name: name, author: S.t || '' }], function(res){
    if (res && res.ok && res.items){ mmSetItems(res.items); mmRepaint(); toast(name + ' — ' + spDateTitle(date) + ' 미라클모닝에서 지웠습니다.'); }
    else mmFail(snap, null, res);
  }, function(err){ mmFail(snap, err, null); });
  return true;
}
function mmAdd(date, names){
  names = (names || []).map(function(n){ return String(n || '').replace(/\s+/g, ' ').trim().substring(0, 20); }).filter(function(n){ return !!n; });
  if (!date || !names.length) return 0;
  var snap = mmSnap();
  var list = mmList().slice(), existing = {}, send = [];
  list.forEach(function(x){ if (x.date === date) existing[x.name] = 1; });
  names.forEach(function(nm){
    if (existing[nm]) return;
    existing[nm] = 1;
    send.push(nm);
    list.push({ date: date, name: nm, teacher: mmTeacherOf(nm), status: '예정', memo: '' });
  });
  if (!send.length) return 0;
  mmSetItems(list);
  mmRepaint();
  call('apiMiracleSave', [{ op: 'add', date: date, names: send, author: S.t || '' }], function(res){
    if (res && res.ok && res.items){ mmSetItems(res.items); mmRepaint(); toast(send.join(', ') + ' — ' + spDateTitle(date) + ' 미라클모닝에 넣었습니다.'); }
    else mmFail(snap, null, res);
  }, function(err){ mmFail(snap, err, null); });
  return send.length;
}
/** 날짜 칸 아래 빠른 입력칸에서 Enter — 쉼표·줄바꿈으로 여러 명도 한 번에 */
function mmQuickAdd(inp){
  if (!inp) return 0;
  var txt = String(inp.value || '').trim();
  if (!txt) return 0;
  var date = inp.dataset.mmqin;
  var names = mmParseNames(txt);
  if (!names.length){ toast('이름을 적어 주세요. 예: 김민수'); return 0; }
  inp.value = '';
  var n = mmAdd(date, names);
  if (!n) toast('이 날짜에 이미 있는 이름입니다: ' + names.join(', '));
  return n;
}
/** 주 행 `↺ 지난주 복사` — 직전 주(월~토) 명단을 이 주로 (서버가 이미 있는 줄은 건너뜀 · 상태 예정 초기화) */
function mmCopyWeek(wMon){
  wMon = wMon || mmRangeStart();
  var fromStart = spAddDays(wMon, -7), toStart = wMon;
  call('apiMiracleSave', [{ op: 'copyWeek', fromStart: fromStart, toStart: toStart, resetAbsent: true, author: S.t || '' }], function(res){
    if (res && res.ok && res.items){
      mmSetItems(res.items); mmRepaint();
      toast(res.copied ? ('지난주 미라클모닝 ' + res.copied + '건을 이 주로 복사했습니다.' + (res.skipped ? ' (이미 있던 ' + res.skipped + '건은 그대로)' : ''))
        : ('이 주에 이미 같은 일정이 ' + (res.skipped || 0) + '건 있어 새로 복사한 것이 없습니다.'));
    } else {
      toast('미라클모닝 저장 실패: ' + ((res && res.message) || '알 수 없는 오류'), true);
    }
  }, function(err){
    toast('미라클모닝 저장 실패: ' + ((err && err.message) || '네트워크 오류'), true);
  });
  return true;
}
function mmNavGo(dir){
  var start = mmRangeStart();
  S.mmOne = false;
  if (dir === '1') S.mmMon = spAddDays(start, 7);
  else if (dir === '-1') S.mmMon = spAddDays(start, -7);
  else if (dir === 'open') S.mmMon = MM_OPEN_MON;
  else if (dir === 'today') S.mmMon = spMonOf(todayYmd());
  paintMmSched();
}
function mmToggleOne(on){
  S.mmOne = (on === undefined) ? !S.mmOne : !!on;
  paintMmSched();
  return S.mmOne;
}
/** 특강 일정표 nav 의 `🌅 1·2월 한눈에` — 🌅 미라클모닝 서브탭의 한눈에 화면으로 */
function openMmOne(){
  S.ttSub = 'mm';
  S.mmOne = true;
  showTab('tt');
  renderTT();
}
/* ═════════════════ v151 — 📅 미라클모닝 학생별 날짜 찍기 모달 (#mmStuModal)
 *  · 진입: 🌅 미라클모닝 상단 툴바 `📅 학생별 날짜 찍기` (#btnMmStu) → #mmStuModal
 *  · ① 학생 1명(재원생 전체 · 정현+민지애 통합 · 이름·초성 칩 · 명단에 없는 이름 직접 입력 + Enter)
 *    → 고르면 그 학생의 기존 미라클모닝 날짜가 1·2월 달력에 미리 켜집니다(상태·메모 표시 · 결석 점)
 *  · ② 1·2월 달력(월~토 · 2027-01-04~02-27) 클릭 = 0ms 즉시 토글 — 기존 등록 해제 = 삭제 예정(−) · 새 날짜 = 추가 예정(＋)
 *    · 쉬는 날 빈칸은 추가 안 됨(안내 토스트) · 이미 등록된 날짜는 해제/재체크 가능 · 일요일 칸 없음 · 범위 밖 날짜는 빈칸
 *  · ③ 저장: 화면에 0ms 낙관적 반영 → 바뀐 날짜(diff)만 기존 apiMiracleSave 로 순차 저장
 *    — 추가 N일은 op:'add'(dates:[…] · names:[학생]) 1회 · 삭제 M일은 날짜마다 op:'delete'({date, name}) · 실패하면 스냅샷 복구 + 안내 토스트
 *  · 기존 주간 빠른 입력(.mmqin) · 상태 순환 · × 삭제 · ↺ 지난주 복사 는 그대로. 서버(gs/) 변경 0 · 시트 변경 0.
 */
var MMSTU = { open: false, name: '', sel: {}, months: [] };
var MM_TERM_START = '2027-01-04', MM_TERM_END = '2027-02-27';

/** 재원생 전체 (정현+민지애 통합 · 휴원생 제외 · 이름 순서는 선생님DB·반 순서) */
function mmStuCandidates(){
  var out = [], seen = {};
  ttAllData().forEach(function(stu){
    if (!stu || !stu.name || stu.status === 'won') return;
    if (seen[stu.name]) return;
    seen[stu.name] = 1; out.push(stu.name);
  });
  return out;
}
/** 그 학생의 기존 미라클모닝 날짜 지도 {date: item} — v151: 1·2월 달력 범위(2027-01-04~02-27) 안의 날짜만 (범위 밖 기록은 보이지도 지워지지도 않음) */
function mmStuOrigMap(name){
  var out = {}, list = mmList();
  var nm = String(name || MMSTU.name || '');
  if (!nm) return out;
  for (var i = 0; i < list.length; i++){
    var it = list[i];
    if (!it || it.name !== nm || !it.date) continue;
    if (it.date < MM_TERM_START || it.date > MM_TERM_END) continue;
    out[it.date] = it;
  }
  return out;
}
function mmStuDefaultMonth(){
  if (S.mmMon && /^\d{4}-\d{2}-\d{2}$/.test(S.mmMon)) return spStuMonthOf(mmRangeStart());
  return spStuMonthOf(MM_OPEN_MON);
}
/** 지금 달력에 보여 줄 달들 — PC·모바일 모두 연속 2개월 [기준달, 다음달] (PC 가로 2열 · 모바일 위아래) */
function mmStuMonths(){
  var base = (MMSTU.months && MMSTU.months[0]) || spStuMonthOf(MM_OPEN_MON);
  return [base, spStuMonthAdd(base, 1)];
}
/** 그 학생의 누적 등원 횟수(결석 제외) */
function mmStuTotalOf(name){ var cm = mmCountMap(); var o = cm[String(name || MMSTU.name || '')]; return (o && o.total) || 0; }
/** 선택(sel)과 기존 등록(orig)의 차이 — adds: 새로 추가할 날짜 · dels: 삭제할 날짜 · n: 최종 선택 일수 */
function mmStuDiff(){
  if (!MMSTU.name) return { adds: [], dels: [], n: 0 };
  var orig = mmStuOrigMap(MMSTU.name), sel = MMSTU.sel || {}, adds = [], dels = [], n = 0;
  Object.keys(sel).sort().forEach(function(d){ n++; if (!orig[d]) adds.push(d); });
  Object.keys(orig).sort().forEach(function(d){ if (!sel[d]) dels.push(d); });
  return { adds: adds, dels: dels, n: n };
}

/* ───── 그리기 ───── */
function paintMmStuChips(){
  var box = $('#mmStuChips'); if (!box) return;
  var qEl = $('#mmStuQ'); var q = (qEl && qEl.value) || '';
  var cand = mmStuCandidates();
  var list = cand.filter(function(n){ return mpMatch(n, q); });
  var html = list.map(function(n){
    var on = (MMSTU.name === n);
    var t = mmTeacherOf(n);
    return '<button type="button" class="spcand mmcand' + (on ? ' on' : '') + '" data-mmcand="' + esc(n) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      esc(n) + (t ? '<i>' + esc(mmTchrChar(t)) + '</i>' : '') + '</button>';
  }).join('');
  if (!list.length) html = '<div class="spnone">' + (String(q).trim()
    ? '명단에 없습니다 — 아래 <b>‘' + esc(String(q).trim()) + '’ 이름으로 선택</b> 또는 Enter 로 그대로 고를 수 있습니다.'
    : '재원생이 없습니다. 이름을 직접 적어 주세요.') + '</div>';
  box.innerHTML = html;
  var addBtn = $('#mmStuAdd');
  if (addBtn){
    var qq = String(q || '').trim();
    var exact = cand.indexOf(qq) >= 0;
    if (qq && !exact){
      addBtn.innerHTML = '＋ ‘' + esc(qq) + '’ 이름으로 선택';
      addBtn.classList.remove('hidden');
    } else {
      addBtn.innerHTML = '＋ 이름으로 선택';
      addBtn.classList.add('hidden');
    }
  }
}
function paintMmStuSum(){
  var el = $('#mmStuSum');
  var diff = mmStuDiff();
  var totHtml = MMSTU.name ? ' <span class="tot">누적 등원 ' + mmStuTotalOf(MMSTU.name) + '회</span>' : '';
  if (el){
    if (!MMSTU.name){
      el.innerHTML = '학생을 먼저 골라 주세요';
      el.classList.add('none');
    } else if (diff.adds.length || diff.dels.length){
      var ps = [];
      if (diff.adds.length) ps.push('<span class="plus">+' + diff.adds.length + ' 추가</span>');
      if (diff.dels.length) ps.push('<span class="minus">-' + diff.dels.length + ' 삭제</span>');
      el.innerHTML = '<b>' + esc(MMSTU.name) + '</b> · 선택 ' + diff.n + '일 <span class="chg">(' + ps.join(' · ') + ')</span>' + totHtml;
      el.classList.remove('none');
    } else {
      el.innerHTML = '<b>' + esc(MMSTU.name) + '</b> · 선택 ' + diff.n + '일 <span class="chg">(변경 없음)</span>' + totHtml;
      el.classList.add('none');
    }
  }
  var btn = $('#mmStuSave');
  if (btn) btn.disabled = (!MMSTU.name || (!diff.adds.length && !diff.dels.length));
  var one = $('#mmStuOne');
  if (one){
    if (MMSTU.name){
      var t = mmTeacherOf(MMSTU.name);
      one.innerHTML = '✓ ' + esc(MMSTU.name) + (t ? ' <i>' + esc(t) + ' 선생님</i>' : ' <i>통합 선택</i>');
      one.classList.add('on');
    } else {
      one.innerHTML = '아직 선택 안 함';
      one.classList.remove('on');
    }
  }
}
function mmStuCellHtml(ds, d, origIt, today){
  var inSel = !!MMSTU.sel[ds];
  var offLbl = spOffLabel(ds);
  var cls = 'spstuc';
  if (origIt) cls += ' orig';
  if (!origIt && inSel) cls += ' add';
  if (origIt && !inSel) cls += ' del';
  if (inSel) cls += ' on';
  if (origIt && origIt.status === '결석') cls += ' abs';
  if (offLbl) cls += ' off';
  if (ds === today) cls += ' today';
  var sm = '';
  if (origIt){
    if (origIt.status && origIt.status !== '예정') sm = origIt.status;
    else if (origIt.memo) sm = String(origIt.memo).substring(0, 4);
  }
  var tg = '';
  if (!origIt && inSel) tg = '＋';
  else if (origIt && !inSel) tg = '−';
  var tip = spDateTitle(ds);
  if (offLbl) tip += ' · 쉬는 날(' + offLbl + ')';
  if (origIt) tip += ' · 기존 등록(' + (origIt.status || '예정') + (origIt.memo ? ' · ' + origIt.memo : '') + ') — 누르면 ' + (inSel ? '해제(삭제 예정)' : '다시 체크');
  else tip += ' — 누르면 ' + (inSel ? '추가 예정 해제' : '추가 예정');
  return '<button type="button" class="' + cls + '" data-mmstud="' + esc(ds) + '" aria-pressed="' + (inSel ? 'true' : 'false') +
    '" aria-label="' + esc(tip) + '" title="' + esc(tip) + '">' +
    (origIt && inSel ? '<span class="ck">✓</span>' : '') +
    '<span class="dn">' + d + '</span>' +
    (origIt && origIt.status === '결석' ? '<span class="abdot"></span>' : '') +
    (offLbl && !sm ? '<span class="offlbl">' + esc(offLbl) + '</span>' : '') +
    (sm ? '<span class="sm">' + esc(sm) + '</span>' : '') +
    (tg ? '<span class="tg">' + tg + '</span>' : '') +
  '</button>';
}
/** 한 달 — 월~토 6열 · 일요일 없음 · 2027-01-04~02-27 밖 날짜는 빈칸(누를 수 없음) */
function mmStuMonthHtml(ym){
  var y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
  var days = new Date(y, m, 0).getDate();
  var orig = mmStuOrigMap(MMSTU.name);
  var today = todayYmd();
  var cells = [], pad = 0;
  for (var d = 1; d <= days; d++){
    var wd = new Date(y, m - 1, d).getDay();
    if (wd === 0) continue;                       // 일요일 휴무 — 칸 자체를 만들지 않습니다
    var col = (wd + 6) % 7;                        // 월=0 … 토=5
    while (pad < col){ cells.push('<span class="spstuc blank"></span>'); pad++; }
    var ds = ym + '-' + spStuPad2(d);
    if (ds < MM_TERM_START || ds > MM_TERM_END) cells.push('<span class="spstuc blank"></span>');   // 1·2월 수업 기간 밖 (01.01~01.03 · 02.28~)
    else cells.push(mmStuCellHtml(ds, d, orig[ds] || null, today));
    pad = (col + 1) % 6;
  }
  while (pad !== 0){ cells.push('<span class="spstuc blank"></span>'); pad = (pad + 1) % 6; }
  var head = DAYS.map(function(x){ return '<span class="spstuwd">' + x + '</span>'; }).join('');
  return '<div class="spstumonth" data-month="' + esc(ym) + '">' +
    '<div class="spstuw">' + head + '</div>' +
    '<div class="spstugrid">' + cells.join('') + '</div>' +
  '</div>';
}
function paintMmStuCal(){
  var box = $('#mmStuMonths'); if (!box) return;
  var mons = mmStuMonths();
  var base = mons[0];
  var lbl = $('#mmStuBase');
  if (lbl) lbl.innerHTML = spStuMonthLabel(base) + (mons.length > 1 ? ' – ' + spStuMonthLabel(mons[1]) : '');
  $$('#mmStuJump [data-mmstujump]').forEach(function(b){
    b.classList.toggle('on', b.dataset.mmstujump === base);
  });
  if (box.classList) box.classList.toggle('two', spStuTwo());
  if (!MMSTU.name){
    box.innerHTML = '<div class="spstuempty">① 학생을 먼저 골라 주세요 —<br>학생을 고르면 그 학생의 기존 미라클모닝 날짜가 달력에 미리 켜집니다.</div>';
    return;
  }
  box.innerHTML = mons.map(mmStuMonthHtml).join('');
}
function paintMmStuAll(){
  paintMmStuChips(); paintMmStuCal(); paintMmStuSum();
}

/* ───── 열기 · 고르기 · 토글 ───── */
function mmStuOpen(){
  MMSTU.open = true;
  MMSTU.name = ''; MMSTU.sel = {};
  MMSTU.months = [mmStuDefaultMonth()];
  var m = $('#mmStuModal'); if (m) m.classList.remove('hidden');
  var qEl = $('#mmStuQ'); if (qEl) qEl.value = '';
  try { var bd = document.querySelector('#mmStuModal .spstubody'); if (bd) bd.scrollTop = 0; } catch (eB) {}
  paintMmStuAll();
}
function mmStuClose(){
  MMSTU.open = false;
  var m = $('#mmStuModal'); if (m) m.classList.add('hidden');
}
/** 학생 1명 선택 — 기존 등록 날짜를 즉시 sel 에 채워 달력에 미리 켜 둠 (있으면 그 첫 달로 이동) */
function mmStuPick(name){
  name = String(name == null ? '' : name).replace(/\s+/g, ' ').trim().substring(0, 20);
  if (!name) return false;
  MMSTU.name = name;
  var orig = mmStuOrigMap(name), sel = {};
  Object.keys(orig).sort().forEach(function(d){ sel[d] = 1; });
  MMSTU.sel = sel;
  if (Object.keys(orig).length) MMSTU.months = [spStuMonthOf(Object.keys(orig).sort()[0])];
  else if (!MMSTU.months || !MMSTU.months[0]) MMSTU.months = [spStuMonthOf(MM_OPEN_MON)];
  var qEl = $('#mmStuQ'); if (qEl) qEl.value = '';
  paintMmStuChips(); paintMmStuCal(); paintMmStuSum();
  return true;
}
/** 검색칸 Enter — 정확히 같은 이름 → 1명만 남으면 그 학생 → 아니면 적은 이름 그대로(명단에 없는 이름도 OK) */
function mmStuEnter(){
  var qEl = $('#mmStuQ'); var q = String((qEl && qEl.value) || '').trim();
  if (!q) return false;
  var cand = mmStuCandidates();
  if (cand.indexOf(q) >= 0) return mmStuPick(q);
  var list = cand.filter(function(n){ return mpMatch(n, q); });
  if (list.length === 1) return mmStuPick(list[0]);
  return mmStuPick(q);
}
function mmStuNav(dir){
  var base = (MMSTU.months && MMSTU.months[0]) || spStuMonthOf(MM_OPEN_MON);
  MMSTU.months = [spStuMonthAdd(base, Number(dir || 0))];
  paintMmStuCal();
}
function mmStuJump(ym){
  ym = String(ym == null ? '' : ym);
  if (!/^\d{4}-\d{2}$/.test(ym)) return false;
  var mons = mmStuMonths();
  if (mons.indexOf(ym) < 0){
    MMSTU.months = [ym];
    paintMmStuCal();
  } else {
    try {
      var el = document.querySelector('#mmStuMonths .spstumonth[data-month="' + ym + '"]');
      var body = document.querySelector('#mmStuModal .spstubody');
      if (el && body && el.getBoundingClientRect && body.getBoundingClientRect){
        var top = body.scrollTop + (el.getBoundingClientRect().top - body.getBoundingClientRect().top) - 4;
        if (body.scrollTo) body.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); else body.scrollTop = Math.max(0, top);
      }
    } catch (e) {}
    $$('#mmStuJump [data-mmstujump]').forEach(function(b){ b.classList.toggle('on', b.dataset.mmstujump === MMSTU.months[0]); });
  }
  return true;
}
function mmStuToggle(date){
  if (!MMSTU.name) return false;
  date = String(date == null ? '' : date);
  if (!spStuValidDate(date) || date < MM_TERM_START || date > MM_TERM_END) return false;
  var origIt = mmStuOrigMap(MMSTU.name)[date] || null;
  var offLbl = spOffLabel(date);
  /* 쉬는 날 보호 — 이미 등록된 날짜는 해제/재체크 가능 · 빈 휴강일은 실수로 추가되지 않게 안내만 */
  if (offLbl && !origIt && !MMSTU.sel[date]){
    toast('쉬는 날입니다 — 일정표에서 휴강 해제 후 추가할 수 있어요');
    return false;
  }
  if (MMSTU.sel[date]) delete MMSTU.sel[date]; else MMSTU.sel[date] = 1;
  paintMmStuCal(); paintMmStuSum();
  return true;
}

/* ───── 저장 — diff만 순차 저장 (op:'add' dates[] 1회 → op:'delete' 날짜마다 · 실패 시 스냅샷 복구) ───── */
function mmStuDoneMsg(name, diff){
  var ps = [];
  if (diff.adds.length) ps.push('+' + diff.adds.length + '일');
  if (diff.dels.length) ps.push('-' + diff.dels.length + '일');
  return name + ' 미라클모닝 저장: ' + ps.join(' · ');
}
function mmStuSnapFind(snap, date, name){
  for (var i = 0; i < (snap || []).length; i++) if (snap[i].date === date && snap[i].name === name) return snap[i];
  return null;
}
function mmStuCloneItems(items){
  return (items || []).map(function(x){ return { date: x.date, name: x.name, teacher: x.teacher || '', status: x.status || '예정', memo: x.memo || '' }; });
}
function mmStuApplyTask(list, task, name){
  if (!task) return list;
  if (task.op === 'add'){
    task.dates.forEach(function(dt){
      var hit = false;
      for (var i = 0; i < list.length; i++) if (list[i].date === dt && list[i].name === name){ hit = true; break; }
      if (!hit) list.push({ date: dt, name: name, teacher: mmTeacherOf(name), status: '예정', memo: '' });
    });
  } else if (task.op === 'delete'){
    var keep = list.filter(function(x){ return !(x.date === task.date && x.name === name); });
    list.length = 0; keep.forEach(function(x){ list.push(x); });
  }
  mmSortList(list);
  return list;
}
/** 서버가 돌려준 items 위에 아직 안 보낸 작업을 다시 얹어 화면을 맞춥니다 */
function mmStuShowBasePlus(base, tasks, name){
  var list = mmStuCloneItems(base);
  (tasks || []).forEach(function(t){ mmStuApplyTask(list, t, name); });
  mmSetItems(list);
  mmRepaint();
}
/** 실패 — 실패한 항목과 아직 안 보낸 항목을 보내기 전 스냅샷으로 되돌립니다(앞서 성공한 항목은 confirmed 그대로) */
function mmStuQueueFail(snap, confirmed, tasks, idx, name, err, res){
  var base = (idx > 0 && confirmed) ? confirmed : snap;
  var list = mmStuCloneItems(base);
  for (var i = idx; i < tasks.length; i++){
    var t = tasks[i];
    if (!t) continue;
    if (t.op === 'add'){
      var ds = {}; t.dates.forEach(function(dt){ ds[dt] = 1; });
      var kept = list.filter(function(x){ return !(x.name === name && ds[x.date] && !mmStuSnapFind(snap, x.date, name)); });
      list.length = 0; kept.forEach(function(x){ list.push(x); });
    } else if (t.op === 'delete'){
      var orig = mmStuSnapFind(snap, t.date, name);
      if (orig && !list.some(function(x){ return x.date === t.date && x.name === name; })){
        list.push({ date: orig.date, name: orig.name, teacher: orig.teacher || '', status: orig.status || '예정', memo: orig.memo || '' });
      }
    }
  }
  mmSortList(list);
  mmSetItems(list); mmRepaint();
  toast('미라클모닝 저장 실패: ' + ((res && res.message) || (err && err.message) || '알 수 없는 오류') +
    (idx > 0 ? ' (앞의 ' + idx + '건은 저장됨)' : ''), true);
}
function mmStuRunQueue(name, tasks, snap, diff, idx, confirmed){
  idx = idx || 0;
  if (idx >= tasks.length){
    mmSetItems(confirmed || []);
    mmRepaint();
    toast(mmStuDoneMsg(name, diff));
    return;
  }
  var task = tasks[idx];
  var payload = (task.op === 'add')
    ? { op: 'add', dates: task.dates.slice(), names: [name], author: S.t || '' }
    : { op: 'delete', date: task.date, name: name, author: S.t || '' };
  call('apiMiracleSave', [payload], function(res){
    if (res && res.ok && res.items && res.items.length !== undefined){
      var items = res.items.slice();
      mmStuShowBasePlus(items, tasks.slice(idx + 1), name);
      mmStuRunQueue(name, tasks, snap, diff, idx + 1, items);
    } else {
      mmStuQueueFail(snap, confirmed, tasks, idx, name, null, res);
    }
  }, function(err){
    mmStuQueueFail(snap, confirmed, tasks, idx, name, err, null);
  });
}
function mmStuSave(){
  if (!MMSTU.name){ toast('학생을 먼저 골라 주세요.'); return 0; }
  var name = MMSTU.name;
  var diff = mmStuDiff();
  if (!diff.adds.length && !diff.dels.length){ toast('바꾼 날짜가 없습니다 — 달력에서 날짜를 눌러 주세요.'); return 0; }
  var snap = mmSnap();
  var teacher = mmTeacherOf(name);
  mmStuClose();
  /* ① 화면에 0ms 낙관적 반영 */
  var list = mmList().slice();
  var delSet = {}; diff.dels.forEach(function(dt){ delSet[dt] = 1; });
  list = list.filter(function(x){ return !(x.name === name && delSet[x.date]); });
  diff.adds.forEach(function(dt){ list.push({ date: dt, name: name, teacher: teacher, status: '예정', memo: '' }); });
  mmSetItems(list);
  mmRepaint();
  /* ② 바뀐 날짜(diff)만 순차 저장 — 추가 N일은 op:'add'(dates 배열) 1회 · 삭제 M일은 날짜마다 op:'delete' */
  var tasks = [];
  if (diff.adds.length) tasks.push({ op: 'add', dates: diff.adds.slice() });
  diff.dels.forEach(function(dt){ tasks.push({ op: 'delete', date: dt }); });
  mmStuRunQueue(name, tasks, snap, diff, 0, null);
  return diff.adds.length + diff.dels.length;
}

/** 빠른 입력칸에 치는 글 → 그 칸 아래 제안 (재원생 초성/이름) */
function paintMmSug(inp){
  if (!inp) return;
  var cell = null, boxEl = null;
  try { cell = inp.closest('.spday'); } catch (e) {}
  try { boxEl = cell ? cell.querySelector('.mmsug') : null; } catch (e2) {}
  if (!boxEl) return;
  boxEl.innerHTML = mmSugHtml(inp.value);
}
/** #mmGrid 클릭 — ×(삭제) · 이름(상태 순환) · 제안(추가) · 쉬는 날 토글 */
function onMmGridClick(e){
  var t = e.target;
  var rm = t.closest('[data-mmrm]');
  if (rm){ mmDelete(rm.dataset.mmdate, rm.dataset.mmname); return; }
  var tg = t.closest('[data-mmtog]');
  if (tg){ mmToggleStatus(tg.dataset.mmdate, tg.dataset.mmname); return; }
  var sg = t.closest('[data-mmsugname]');
  if (sg){
    var cell = sg.closest('.spday');
    var date = cell ? cell.dataset.mmdate : '';
    if (date) mmAdd(date, [sg.dataset.mmsugname]);
    return;
  }
  var off = t.closest('[data-spoff]');
  if (off){ spOffToggle(off.dataset.spoff); return; }
  var cp = t.closest('[data-mmcopy]');
  if (cp){ mmCopyWeek(cp.dataset.mmcopy); return; }
  var ms = t.closest('[data-mmsms-open]');   // v157 — 💬 학부모 미라클모닝 종료 문자 모달
  if (ms){ mmSmsOpen(ms.dataset.mmdate, ms.dataset.mmname); return; }
}

/* ═════════════════ v157 — 💬 🌅 미라클모닝 학부모 종료 문자 (2안 · 원장님 직접 톡형) — 공용 헬퍼
 *  · 양식: 「안녕하세요, 엠앤제이수학학원입니다. / 오늘 {이름} 학생 미라클모닝 안내드립니다. / • 항목 : 내용 / 항상 최선을 다하는 엠앤제이수학학원이 되겠습니다.」 (v160 호칭·맺음말)
 *    기본형 — • 출결(등원 시각 · 12:00 종료) · • 플래너(작성 완료/미완료) · • 학습 · • 특이사항(비면 줄 생략) · • 일정
 *    짧은형 — • 출결 · • 학습 · • 일정 (플래너 · 특이사항 줄 없음)
 *  · • 일정 기본값: 그 날짜 ❄️ 특강일정에 그 학생이 있으면 `오후 1시 특강 이어서 진행합니다`,
 *    없으면 `다음 미라클모닝은 {요일} 오전 9시입니다` (예: 월요일) (그 학생의 다음 미라클모닝 등록일 기준 · 고친 값은 그대로 저장).
 *  · 입력값은 이 기기 localStorage['mj_mm_sms_v157'] 에 '날짜|이름' 기준으로 임시 저장 —
 *    🌅 미라클모닝 주간 칩의 💬 모달(#mmSmsModal)과 📩 학부모 문자 탭 🌅 미라클모닝 필터 카드가 같은 저장소·같은 편집칸(mmSmsEditorHtml)을 씁니다.
 *  · 서버 호출 0 · 시트 변경 0 · 자동 문구에 이모지·느낌표·가정지도 문구 없음.
 *  · v158 — 아래 미리보기가 읽기 전용 <pre> 에서 직접 고칠 수 있는 <textarea class="mmsms-prev" data-mmsprev="1"> 로 바뀌었습니다.
 *    · 직접 고친 문구는 저장소의 같은 (날짜|이름) 항목에 customText 로 임시 저장 → `수정함` 배지 · `↺ 자동 문구` 되돌리기 버튼.
 *    · customText 가 있으면 mmSmsBuild · 미리보기 · 📋 문자 복사 모두 그 문구를 그대로 씁니다.
 *    · 위 구조 입력칸(양식·등원 시각·플래너·학습·특이사항·일정·↺ 기본값)을 바꾸면 customText 를 지우고 새 입력값 기준 자동 문구로 다시 만듭니다.
 *    · paintMmSms 는 지금 입력 중인 칸(document.activeElement === textarea)의 값은 덮어쓰지 않습니다(커서 유지 · 모달 ↔ 학부모 문자 카드 동기화).
 *  · v159 — 「오늘의 한마디」 (꾸준함이 최선 주제 30선 · 엠앤제이수학학원 자체 작성 · MM_QUOTES)
 *    · 기본형·짧은형 모두 `• 오늘의 한마디 : <문장>` 줄을 기본 포함(quoteOn 기본 true) — • 일정 줄 다음, 감사합니다 앞.
 *    · 포함/빼기 칩(data-mmsquoteon="1"/"0") · 🎲 다른 한마디(data-mmsqdice) — 30선 중 직전과 다른 문장으로 랜덤 교체(켜며, 직접 고친 문구는 해제).
 *    · 고른 문장은 같은 (날짜|이름) 항목에 quote(0~29) · quoteOn 으로 임시 저장 · 저장 전에는 (날짜|이름) 시드 기반 결정적 인덱스(mmQuoteSeedIdx)로 날짜마다 다르게 돕니다.
 *  · v160 — 종료 문자 문구 2곳(기본형·짧은형 공통): 둘째 줄 `오늘 {이름} 학생 미라클모닝 안내드립니다.`(이름 뒤 ` 학생`) · 마지막 줄 `항상 최선을 다하는 엠앤제이수학학원이 되겠습니다.`(원래 `감사합니다.`).
 *    · MM_QUOTES[5] 문장 다듬기 — `완벽한 하루보다 다시 이어 가는 하루가 공부를 더 오래 이어 갑니다.` (이모지·느낌표 0 · 중복 0).
 */
/* v159 — 「오늘의 한마디」 30선 — 주제: 꾸준함이 최선 (매일의 작은 습관 · 흔들리지 않는 리듬 · 복리처럼 쌓이는 공부 · 완벽보다 지속)
 *  · 학원 자체 작성 문구(인물 출처 없음) · 각 1문장 25~46자 · 이모지 0 · 느낌표 0 · 중복 0 */
var MM_QUOTES = [
  '매일 조금씩 쌓은 시간은 결국 다른 사람이 쉽게 넘지 못하는 실력이 됩니다.',
  '꾸준함은 재능을 이기는 가장 조용한 힘입니다.',
  '오늘 푼 한 문제가 한 달 뒤 풀 수 있는 문제의 범위를 넓힙니다.',
  '잘하는 날보다 해내고 마는 날이 더 오래 기억에 남습니다.',
  '하루의 작은 노력도 헛되이 흩어지지 않고 차곡차곡 쌓입니다.',
  '완벽한 하루보다 다시 이어 가는 하루가 공부를 더 오래 이어 갑니다.',
  '멈추지 않는 사람은 빠르지 않아도 결국 가야 할 곳에 도착합니다.',
  '습관이 된 공부는 의지가 약한 날에도 스스로를 지켜 줍니다.',
  '어제보다 한 줄 더 이해한 것으로 오늘은 충분합니다.',
  '답이 보이지 않는 날을 견딘 시간이 결국 실력의 바탕이 됩니다.',
  '같은 교재를 세 번 보는 끈기가 결국 점수의 차이를 만듭니다.',
  '꾸준한 사람은 매일 새 결심을 하기보다 정해 둔 자리에 다시 앉습니다.',
  '흔들린 날 다음 날 다시 앉는 것이 진짜 꾸준함입니다.',
  '꾸준함에는 시간이 지날수록 이자가 붙어 처음의 노력이 훨씬 큰 결실이 됩니다.',
  '숙제를 미루지 않은 저녁이 다음 날 수업을 가볍게 만듭니다.',
  '성적은 시험 전날이 아니라 지난 두 달의 매일이 만듭니다.',
  '작은 습관 하나가 공부의 순서를 바꾸고, 그 순서가 결과를 바꿉니다.',
  '빠르게 타오르는 열정보다 천천히 오래 가는 리듬이 이깁니다.',
  '모르는 문제를 오늘 하나 줄이는 일이 시험을 가장 확실하게 준비하는 방법입니다.',
  '매일 같은 시간에 책을 펴는 습관은 어떤 의지보다 든든합니다.',
  '결과가 보이지 않는 날에도 실력은 조용히 쌓이고 있습니다.',
  '한 번에 이해하지 못해도 반복하는 사람이 끝내 이해합니다.',
  '지치지 않으려면 오늘 할 만큼만, 그리고 그것을 매일 하면 됩니다.',
  '시험이 가까워질수록 새 문제보다 매일의 복습을 지켜 낸 사람이 강합니다.',
  '매일 아침 스스로 앉아 시작한 그 시간이 가장 믿음직한 준비가 됩니다.',
  '공부는 많이 한 날이 아니라 빠지지 않고 이어 간 날이 남습니다.',
  '오답 하나를 끝까지 정리하는 습관이 한 학기 전체를 든든하게 받쳐 줍니다.',
  '작은 완성이 쌓여 자신감이 되고, 그 자신감이 다시 공부를 이끕니다.',
  '어려운 단원일수록 천천히 여러 번 되짚은 흔적이 시험지에 남습니다.',
  '꾸준함은 어느 날 갑자기 찾아오는 것이 아니라 오늘도 앉아 있기로 하는 선택입니다.'
];
var MMSMS_KEY = 'mj_mm_sms_v157';
var MMSMS = { open: false, date: '', name: '' };   // 모달 상태 (학부모 문자 탭 인라인 편집은 저장소만 공유)
var MMSMS_CACHE = null;                           // localStorage['mj_mm_sms_v157'] 읽어 둔 것

function mmSmsKey(date, name){ return String(date || '') + '|' + String(name || ''); }
/** v159 — (날짜|이름) 시드로 30선 중 하나를 고르는 결정적 인덱스(0~29) — 저장 전에도 날짜·학생마다 다르게 돕니다 */
function mmQuoteSeedIdx(date, name){
  var s = String(date || '') + '|' + String(name || ''), h = 0;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % MM_QUOTES.length;
}
/** v159 — 저장된 quote(0~29 정수)가 있으면 그것, 없으면 시드 인덱스 */
function mmQuoteIdxOf(v, date, name){
  var n = Number(v);
  if (typeof v !== 'boolean' && v !== null && v !== '' && isFinite(n) && Math.floor(n) === n && n >= 0 && n < MM_QUOTES.length) return n;
  return mmQuoteSeedIdx(date, name);
}
/** 이 기기에 저장한 미라클모닝 문자 입력값 — { '날짜|이름': {form, time, planner, study, note, sched, customText} } (60일 지난 것 버림) */
function mmSmsStore(){
  if (MMSMS_CACHE) return MMSMS_CACHE;
  MMSMS_CACHE = {};
  try {
    var raw = localStorage.getItem(MMSMS_KEY), o = raw ? JSON.parse(raw) : null;
    if (o && typeof o === 'object'){
      var from = spAddDays(todayYmd(), -60);
      Object.keys(o).forEach(function(k){
        var dt = String(k).split('|')[0];
        if (/^\d{4}-\d{2}-\d{2}$/.test(dt) && dt >= from && o[k] && typeof o[k] === 'object') MMSMS_CACHE[k] = o[k];
      });
    }
  } catch (e) { MMSMS_CACHE = {}; }
  return MMSMS_CACHE;
}
function mmSmsStoreSave(){ try { localStorage.setItem(MMSMS_KEY, JSON.stringify(mmSmsStore())); } catch (e) {} }
function mmSmsStored(date, name){
  var st = mmSmsStore()[mmSmsKey(date, name)];
  return (st && typeof st === 'object') ? st : null;
}
/** 입력칸 한두 개를 저장소에 반영 (필드 값은 적은 그대로 · 문구 만들 때 앞뒤 공백 정리) */
function mmSmsPatch(date, name, patch){
  var store = mmSmsStore(), k = mmSmsKey(date, name);
  var cur = (store[k] && typeof store[k] === 'object') ? store[k] : {};
  Object.keys(patch || {}).forEach(function(f){ if (patch[f] !== undefined) cur[f] = patch[f]; });
  store[k] = cur;
  mmSmsStoreSave();
  return cur;
}
/** v158 — 구조 입력칸이 바뀌면 직접 고친 문구(customText)를 지웁니다 — 새 입력값 기준 자동 문구로 다시 만듦 */
function mmSmsDropCustom(date, name){
  var store = mmSmsStore(), cur = store[mmSmsKey(date, name)];
  if (cur && Object.prototype.hasOwnProperty.call(cur, 'customText')){ delete cur.customText; mmSmsStoreSave(); return true; }
  return false;
}
/** v158 — 문자 내용 칸을 직접 고침 → 그 (날짜|이름) 항목에 customText 로 임시 저장 (빈 칸도 '직접 고친 문구' 로 유지) */
function mmSmsSetCustom(date, name, text){
  mmSmsPatch(date, name, { customText: String(text == null ? '' : text) });
  return paintMmSms(date, name);
}
/** v158 — ↺ 자동 문구: 직접 고친 문구만 지우고 지금 입력칸 값 기준 자동 문구로 되돌립니다 */
function mmSmsAutoReset(date, name){
  mmSmsDropCustom(date, name);
  return paintMmSms(date, name, true);
}
/** v158 — 직접 수정 칸 높이 자동 맞춤 — 내용 높이(scrollHeight)에 맞춰 늘리고 CSS max-height 에서 멈춥니다 */
function mmSmsFit(prev){
  if (!prev || !prev.style) return;
  try {
    prev.style.height = 'auto';
    var sh = Number(prev.scrollHeight) || 0;
    if (sh > 0) prev.style.height = (sh + 2) + 'px';
  } catch (e) {}
}
/** 그 날짜 미라클모닝 학생 전체 — 정현 + 민지애 통합 (선생님 순서 → 이름 순) [{name, teacher, status, memo}] */
function mmDayStudents(date){
  var list = mmOn(date), seen = {}, out = [], ts = ttTeacherList();
  list.forEach(function(it){
    if (!it || !it.name || seen[it.name]) return;
    seen[it.name] = 1;
    out.push({ name: it.name, teacher: it.teacher || mmTeacherOf(it.name), status: mmNormStat(it.status), memo: it.memo || '', date: date });
  });
  out.sort(function(a, b){
    var ra = ts.indexOf(a.teacher), rb = ts.indexOf(b.teacher);
    if (ra < 0) ra = 99; if (rb < 0) rb = 99;
    if (ra !== rb) return ra - rb;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });
  return out;
}
/** 그 날짜 ❄️ 특강일정에 이 학생이 있는지 (정현·민지애 두 반 통합 · 결석 표시는 제외) */
function mmSmsHasSpecial(date, name){
  var sch = S.specialSched || {}, ts = ttTeacherList();
  Object.keys(sch).forEach(function(t){ if (ts.indexOf(t) < 0) ts.push(t); });
  for (var i = 0; i < ts.length; i++){
    var list = sch[ts[i]] || [];
    for (var j = 0; j < list.length; j++){
      var x = list[j];
      if (x && x.date === date && x.student === name && x.status !== '결석') return true;
    }
  }
  return false;
}
/** 다음 미라클모닝 요일 — 이 날짜 뒤 그 학생의 가장 가까운 등록일 → 없으면 같은 요일 다음 주. '월요일' 꼴 */
function mmSmsNextDow(date, name){
  var list = mmList(), best = '';
  for (var i = 0; i < list.length; i++){
    var x = list[i];
    if (!x || x.name !== name || !x.date || x.date <= date) continue;
    if (!best || x.date < best) best = x.date;
  }
  var w = dayOfDate(best || date) || '';
  return w ? (w + '요일') : '';
}
/** • 일정 기본값 — 그 날짜 특강일정에 있으면 `오후 1시 특강 이어서 진행합니다`, 없으면 `다음 미라클모닝은 {요일} 오전 9시입니다` (예: 월요일) */
function mmSmsDefaultSched(date, name){
  if (mmSmsHasSpecial(date, name)) return '오후 1시 특강 이어서 진행합니다';
  var dow = mmSmsNextDow(date, name);
  return dow ? ('다음 미라클모닝은 ' + dow + ' 오전 9시입니다') : '다음 미라클모닝 일정은 추후 안내드리겠습니다';
}
/** 등원 시각 정리 — '9:00'·'0900'·'9' → '09:00' · 빈 값이면 09:00 */
function mmSmsTimeNorm(v){
  var raw = String(v == null ? '' : v).trim();
  var s = raw.replace(/\s+/g, '').replace(/[.시]/g, ':').replace(/:+$/, '');
  if (!s) return '09:00';
  var m = s.match(/^(\d{1,2}):?(\d{2})?$/);
  if (!m) return raw.substring(0, 5) || '09:00';
  var h = Number(m[1]), mi = (m[2] === undefined ? 0 : Number(m[2]));
  if (h > 23 || mi > 59) return raw.substring(0, 5) || '09:00';
  return (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi;
}
/** 지금 보여 줄 입력값 — 저장본 + 기본값. study/note/sched/time 은 적은 그대로(문구 만들 때 정리) */
function mmSmsState(date, name){
  var defSched = mmSmsDefaultSched(date, name);
  var s = mmSmsStored(date, name) || {};
  var out = {
    form: (s.form === 'short') ? 'short' : 'basic',
    time: (s.time != null && String(s.time) !== '') ? String(s.time).substring(0, 10) : '09:00',
    planner: (s.planner === 'undone') ? 'undone' : 'done',
    study: String(s.study == null ? '' : s.study),
    note: String(s.note == null ? '' : s.note),
    sched: defSched,
    schedOwn: false,
    defSched: defSched,
    hasSpecial: mmSmsHasSpecial(date, name),
    quote: mmQuoteIdxOf(s.quote, date, name),              // v159 — 오늘의 한마디 인덱스(0~29 · 저장 전에는 시드)
    quoteOn: !(s.quoteOn === false || s.quoteOn === 0 || s.quoteOn === '0'),   // v159 — 기본 포함(ON)
    custom: false
  };
  if (Object.prototype.hasOwnProperty.call(s, 'sched')){ out.sched = String(s.sched == null ? '' : s.sched); out.schedOwn = true; }
  if (Object.prototype.hasOwnProperty.call(s, 'customText')){ out.custom = true; out.customText = String(s.customText == null ? '' : s.customText); }
  return out;
}
/** 2안 「원장님 직접 톡형」 미라클모닝 종료 문자 본문 (기본형 / 짧은형) */
function mmSmsBuild(date, name, st){
  st = st || mmSmsState(date, name);
  if (st && Object.prototype.hasOwnProperty.call(st, 'customText')) return String(st.customText == null ? '' : st.customText);   // v158 — 직접 고친 문구가 있으면 그대로
  var study = String(st.study == null ? '' : st.study).replace(/\s+/g, ' ').trim();
  var note = String(st.note == null ? '' : st.note).replace(/\s+/g, ' ').trim();
  var sched = String(st.sched == null ? '' : st.sched).replace(/\s+/g, ' ').trim();
  var L = [];
  L.push('안녕하세요, 엠앤제이수학학원입니다.');
  L.push('오늘 ' + name + ' 학생 미라클모닝 안내드립니다.');   // v160 — 이름 뒤 ` 학생` 호칭
  L.push('');
  L.push('• 출결 : ' + mmSmsTimeNorm(st.time) + ' 등원 / 12:00 종료');
  if (st.form !== 'short') L.push('• 플래너 : ' + (st.planner === 'undone' ? '미완료' : '작성 완료'));
  if (study) L.push('• 학습 : ' + study);
  if (st.form !== 'short' && note) L.push('• 특이사항 : ' + note);
  if (sched) L.push('• 일정 : ' + sched);
  if (st.quoteOn !== false){                                  // v159 — 오늘의 한마디 (기본 포함 · 빼기면 줄 생략 · 기본형·짧은형 공통)
    var qIdx = mmQuoteIdxOf(st.quote, date, name);
    if (MM_QUOTES[qIdx]) L.push('• 오늘의 한마디 : ' + MM_QUOTES[qIdx]);
  }
  L.push('');
  L.push('항상 최선을 다하는 엠앤제이수학학원이 되겠습니다.');   // v160 — 마무리 인사
  return L.join('\n');
}
/* ── 입력값 바꾸기 — 저장소에 반영하고 화면의 같은 편집칸(모달·학부모 문자 카드) 미리보기를 모두 맞춥니다 ── */
function mmSmsSetForm(date, name, form){ mmSmsDropCustom(date, name); mmSmsPatch(date, name, { form: form === 'short' ? 'short' : 'basic' }); return paintMmSms(date, name, true); }
function mmSmsSetPlanner(date, name, pl){ mmSmsDropCustom(date, name); mmSmsPatch(date, name, { planner: pl === 'undone' ? 'undone' : 'done' }); return paintMmSms(date, name, true); }
function mmSmsSetTime(date, name, v){ mmSmsDropCustom(date, name); mmSmsPatch(date, name, { time: String(v == null ? '' : v).substring(0, 10) }); return paintMmSms(date, name); }
function mmSmsSetStudy(date, name, v){ mmSmsDropCustom(date, name); mmSmsPatch(date, name, { study: String(v == null ? '' : v).substring(0, 200) }); return paintMmSms(date, name); }
function mmSmsSetNote(date, name, v){ mmSmsDropCustom(date, name); mmSmsPatch(date, name, { note: String(v == null ? '' : v).substring(0, 200) }); return paintMmSms(date, name); }
function mmSmsSetSched(date, name, v){ mmSmsDropCustom(date, name); mmSmsPatch(date, name, { sched: String(v == null ? '' : v).substring(0, 120) }); return paintMmSms(date, name); }
/** v159 — 오늘의 한마디 포함/빼기 — 직접 고친 문구(customText)는 해제하고 새 자동 문구로 */
function mmSmsSetQuoteOn(date, name, on){ mmSmsDropCustom(date, name); mmSmsPatch(date, name, { quoteOn: !!on }); return paintMmSms(date, name, true); }
/** v159 — 🎲 다른 한마디 — 30선 중 지금 문장과 다른 문장으로 랜덤 교체(켜며 · 직접 고친 문구는 해제) */
function mmSmsQuoteShuffle(date, name){
  var cur = mmSmsState(date, name).quote, n = MM_QUOTES.length, idx = cur;
  if (n > 1){ var r = Math.floor(Math.random() * (n - 1)); idx = (r >= cur) ? (r + 1) : r; if (idx >= n) idx = 0; }
  else if (!n) idx = 0;
  mmSmsDropCustom(date, name);
  mmSmsPatch(date, name, { quote: idx, quoteOn: true });
  return paintMmSms(date, name, true);
}
/** 일정을 기본값으로 되돌리기 (고친 일정만 지우고 나머지 입력값은 그대로 · v158 직접 고친 문구도 함께 해제) */
function mmSmsSchedReset(date, name){
  var store = mmSmsStore(), cur = store[mmSmsKey(date, name)], ch = false;
  if (cur && Object.prototype.hasOwnProperty.call(cur, 'sched')){ delete cur.sched; ch = true; }
  if (cur && Object.prototype.hasOwnProperty.call(cur, 'customText')){ delete cur.customText; ch = true; }
  if (ch) mmSmsStoreSave();
  return paintMmSms(date, name, true);
}
/** 공용 편집칸 + 미리보기 + 📋 문자 복사 — 모달(#mmSmsModal)과 학부모 문자 탭 🌅 미라클모닝 카드가 같은 HTML 을 씁니다 */
function mmSmsEditorHtml(date, name, opts){
  opts = opts || {};
  var st = mmSmsState(date, name), text = mmSmsBuild(date, name, st);
  var tch = ((mmFind(date, name) || {}).teacher) || mmTeacherOf(name);
  var h = '<div class="mmsms' + (st.form === 'short' ? ' short' : '') + '" data-mmsms="1" data-mmsdate="' + esc(date) + '" data-mmsname="' + esc(name) + '">';
  h += '<div class="mmsrow mmstop">' +
    '<span class="mmsseg" role="group" aria-label="문자 양식">' +
      '<button type="button" class="mmsform' + (st.form !== 'short' ? ' on' : '') + '" data-mmsform="basic" aria-pressed="' + (st.form !== 'short' ? 'true' : 'false') + '" title="기본형 — 오후 특강 있는 날 (플래너 · 특이사항 포함)">기본형</button>' +
      '<button type="button" class="mmsform' + (st.form === 'short' ? ' on' : '') + '" data-mmsform="short" aria-pressed="' + (st.form === 'short' ? 'true' : 'false') + '" title="짧은형 — 특이사항 없는 날 (플래너 · 특이사항 줄 없음)">짧은형</button>' +
    '</span>' +
    (st.hasSpecial ? '<span class="mmssp" title="이 날짜 ❄️ 특강일정에 이 학생이 있습니다">❄️ 오후 특강</span>' : '') +
    (tch ? '<span class="mmstchr" title="' + esc(tch + ' 선생님 반') + '">' + esc(tch) + '</span>' : '') +
    (opts.mode === 'modal' ? '' : '<span class="spacer"></span>') +
  '</div>';
  h += '<div class="mmsgrid">' +
    '<label class="mmsf mmsf-time"><span>등원 시각</span><input type="text" class="mmsin" data-mmsf="time" value="' + esc(st.time) + '" maxlength="5" inputmode="numeric" placeholder="09:00" autocomplete="off" spellcheck="false" title="등원 시각 — 09:00 처럼 적습니다 (12:00 종료)"></label>' +
    '<div class="mmsf mmsf-pl"><span>플래너</span><span class="mmspl">' +
      '<button type="button" class="mmsplchip' + (st.planner !== 'undone' ? ' on' : '') + '" data-mmsplanner="done" aria-pressed="' + (st.planner !== 'undone' ? 'true' : 'false') + '">작성 완료</button>' +
      '<button type="button" class="mmsplchip' + (st.planner === 'undone' ? ' on' : '') + '" data-mmsplanner="undone" aria-pressed="' + (st.planner === 'undone' ? 'true' : 'false') + '">미완료</button>' +
    '</span></div>' +
    '<label class="mmsf mmsf-study"><span>학습</span><input type="text" class="mmsin" data-mmsf="study" value="' + esc(st.study) + '" maxlength="120" placeholder="과목 · 교재명 · 단원/쪽수" autocomplete="off" spellcheck="false" title="오늘 푼 학습 — 비우면 • 학습 줄이 빠집니다"></label>' +
    '<label class="mmsf mmsf-note"><span>특이사항 <i>선택</i></span><input type="text" class="mmsin" data-mmsf="note" value="' + esc(st.note) + '" maxlength="120" placeholder="예: 오답 질문 3건 해결 — 비우면 줄이 빠집니다" autocomplete="off" spellcheck="false" title="기본형에만 들어가는 선택 항목 — 비우면 • 특이사항 줄이 빠집니다"></label>' +
    '<label class="mmsf mmsf-sched"><span>일정</span><span class="mmsschedwrap"><input type="text" class="mmsin" data-mmsf="sched" value="' + esc(st.sched) + '" maxlength="80" placeholder="다음 미라클모닝 안내" autocomplete="off" spellcheck="false" title="기본값은 ❄️ 특강일정·다음 미라클모닝 날짜로 만들고, 고친 값은 그대로 저장됩니다">' +
      '<button type="button" class="mmsreset' + (st.schedOwn ? '' : ' hidden') + '" data-mmsreset="1" title="일정을 기본값으로 되돌립니다">↺ 기본값</button></span></label>' +
  '</div>' +
  '<div class="mmsrow mmsqrow">' +
    '<span class="mmsqlbl">오늘의 한마디</span>' +
    '<span class="mmsseg mmsqseg" role="group" aria-label="오늘의 한마디 포함 여부">' +
      '<button type="button" class="mmsqchip' + (st.quoteOn ? ' on' : '') + '" data-mmsquoteon="1" aria-pressed="' + (st.quoteOn ? 'true' : 'false') + '" title="문자에 오늘의 한마디 줄을 넣습니다 (꾸준함 30선)">포함</button>' +
      '<button type="button" class="mmsqchip' + (st.quoteOn ? '' : ' on') + '" data-mmsquoteon="0" aria-pressed="' + (!st.quoteOn ? 'true' : 'false') + '" title="문자에서 오늘의 한마디 줄을 뺍니다">빼기</button>' +
    '</span>' +
    '<span class="spacer"></span>' +
    '<button type="button" class="mmsqbtn" data-mmsqdice="1" title="꾸준함 30선 중 지금과 다른 문장으로 바꿉니다">🎲 다른 한마디</button>' +
  '</div>';
  h += '<div class="mmsprevwrap">' +
    '<div class="mmsrow mmsprevhead">' +
      '<span class="mmsplbl">문자 내용 <i>직접 고쳐도 됩니다</i></span>' +
      '<span class="spacer"></span>' +
      '<span class="mmsed' + (st.custom ? '' : ' hidden') + '" data-mmsedited="1" title="직접 고친 문구입니다 — 위 입력칸을 바꾸면 자동 문구로 새로 만들어집니다">수정함</span>' +
      '<button type="button" class="mmsauto' + (st.custom ? '' : ' hidden') + '" data-mmsauto="1" title="직접 고친 내용을 지우고 지금 입력값 기준 자동 문구로 되돌립니다">↺ 자동 문구</button>' +
    '</div>' +
    '<textarea class="mmsms-prev" data-mmsprev="1" spellcheck="false" aria-label="미라클모닝 문자 내용 직접 수정">' + esc(text) + '</textarea>' +
  '</div>';
  h += '<div class="mmsfoot"><span class="mmshint">문구를 직접 고쳐도 됩니다 · 위 입력칸을 바꾸면 자동으로 새로 만듦 · 이 기기에 임시 저장</span><span class="spacer"></span>' +
    '<button type="button" class="mmscopy" data-mmscopy="1" title="이 문구를 클립보드에 복사합니다 — 보낼 곳에 붙여넣기">📋 문자 복사</button></div>';
  h += '</div>';
  return h;
}
/** 화면에 있는 같은 (날짜·학생) 편집칸의 문자 내용 · 칩 · 입력칸 값을 모두 맞춥니다 (모달 ↔ 학부모 문자 카드)
 *  · force=true(버튼·칩을 눌러 내용을 바꿀 때)면 입력 중인 textarea 라도 새 문구로 바꿉니다 —
 *    터치 기기(Safari·iPad)는 버튼을 눌러도 포커스가 textarea 에 남아 있어, force 가 없으면 미리보기가 낡은 채로 남습니다. */
function paintMmSms(date, name, force){
  var st = mmSmsState(date, name), text = mmSmsBuild(date, name, st);
  try {
    $$('[data-mmsms]').forEach(function(box){
      if (!box || box.dataset.mmsdate !== date || box.dataset.mmsname !== name) return;
      box.classList.toggle('short', st.form === 'short');
      var prev = box.querySelector('[data-mmsprev]');
      if (prev && (force || document.activeElement !== prev)){ prev.value = text; mmSmsFit(prev); }   // v158 — 입력 중인 칸은 덮어쓰지 않음 · v159 force(버튼·칩)면 새 문구로
      var ed = box.querySelector('[data-mmsedited]');
      if (ed) ed.classList.toggle('hidden', !st.custom);
      var au = box.querySelector('[data-mmsauto]');
      if (au) au.classList.toggle('hidden', !st.custom);
      $$('[data-mmsform]', box).forEach(function(b){
        var on = (b.dataset.mmsform === st.form);
        b.classList.toggle('on', on);
        if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      $$('[data-mmsplanner]', box).forEach(function(b){
        var on = (b.dataset.mmsplanner === st.planner);
        b.classList.toggle('on', on);
        if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      ['time', 'study', 'note', 'sched'].forEach(function(f){
        var inp = box.querySelector('[data-mmsf="' + f + '"]');
        if (inp && inp.value !== st[f] && document.activeElement !== inp) inp.value = st[f];
      });
      var rs = box.querySelector('[data-mmsreset]');
      if (rs) rs.classList.toggle('hidden', !st.schedOwn);
      $$('[data-mmsquoteon]', box).forEach(function(b){   // v159 — 오늘의 한마디 포함/빼기 칩
        var on = (b.dataset.mmsquoteon === '1') === st.quoteOn;
        b.classList.toggle('on', on);
        if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  } catch (e) {}
  return text;
}
/** 📋 문자 복사 — 클립보드 + 토스트 (실패하면 textarea.select() 방식으로) */
function mmSmsCopy(date, name, btn){
  var text = mmSmsBuild(date, name);
  var done = function(){
    if (btn){
      btn.classList.add('done'); btn.textContent = '✓ 복사됨';
      clearTimeout(btn._t);
      btn._t = setTimeout(function(){ btn.classList.remove('done'); btn.textContent = '📋 문자 복사'; }, 1600);
    }
    toast(name + ' 미라클모닝 문자를 복사했습니다. 보낼 곳에 붙여넣기 하세요.');
  };
  var fail = function(){
    toast('복사하지 못했습니다. 문자 내용 칸의 글을 직접 선택해 복사해 주세요.', true);
  };
  if (typeof writeClipboard === 'function'){ writeClipboard(text, done, fail); return text; }
  try {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, String(text).length);
    var ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (ok){ done(); return text; }
  } catch (e) {}
  if (navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done, fail); }
  else fail();
  return text;
}
/* ── 편집칸 클릭 · 입력 처리 (모달 · 학부모 문자 카드 공용 · 처리했으면 true) ── */
function mmSmsClick(e){
  var t = e && e.target;
  if (!t || !t.closest) return false;
  var op = t.closest('[data-mmsms-open]');
  if (op){ mmSmsOpen(op.dataset.mmdate, op.dataset.mmname); return true; }
  var box = t.closest('[data-mmsms]');
  if (!box) return false;
  var date = box.dataset.mmsdate, name = box.dataset.mmsname;
  if (!date || !name) return true;
  var fm = t.closest('[data-mmsform]');
  if (fm){ mmSmsSetForm(date, name, fm.dataset.mmsform); return true; }
  var pl = t.closest('[data-mmsplanner]');
  if (pl){ mmSmsSetPlanner(date, name, pl.dataset.mmsplanner); return true; }
  var rs = t.closest('[data-mmsreset]');
  if (rs){ mmSmsSchedReset(date, name); return true; }
  var au = t.closest('[data-mmsauto]');   // v158 — ↺ 자동 문구 (직접 고친 문구만 지우고 자동 문구로)
  if (au){ mmSmsAutoReset(date, name); return true; }
  var qo = t.closest('[data-mmsquoteon]');   // v159 — 오늘의 한마디 포함/빼기
  if (qo){ mmSmsSetQuoteOn(date, name, qo.dataset.mmsquoteon === '1'); return true; }
  var qd = t.closest('[data-mmsqdice]');   // v159 — 🎲 다른 한마디
  if (qd){ mmSmsQuoteShuffle(date, name); return true; }
  var cp = t.closest('[data-mmscopy]');
  if (cp){ mmSmsCopy(date, name, cp); return true; }
  return true;
}
function mmSmsInput(e){
  var t = e && e.target;
  if (!t || !t.closest) return false;
  /* v158 — 문자 내용 칸(<textarea data-mmsprev>) 직접 수정 → customText 로 임시 저장 · `수정함` 배지 · `↺ 자동 문구` 버튼 */
  var pv = t.closest('[data-mmsprev]');
  if (pv && pv.tagName === 'TEXTAREA'){
    var pbox = t.closest('[data-mmsms]');
    if (!pbox) return false;
    var pdate = pbox.dataset.mmsdate, pname = pbox.dataset.mmsname;
    if (!pdate || !pname) return true;
    mmSmsFit(pv);
    mmSmsSetCustom(pdate, pname, pv.value);
    return true;
  }
  if (!t.dataset || !t.dataset.mmsf) return false;
  var box = t.closest('[data-mmsms]');
  if (!box) return false;
  var date = box.dataset.mmsdate, name = box.dataset.mmsname;
  if (!date || !name) return false;
  var f = t.dataset.mmsf, v = String(t.value == null ? '' : t.value);
  if (f === 'time') mmSmsSetTime(date, name, v);
  else if (f === 'study') mmSmsSetStudy(date, name, v);
  else if (f === 'note') mmSmsSetNote(date, name, v);
  else if (f === 'sched') mmSmsSetSched(date, name, v);
  else return false;
  return true;
}
/* ── 💬 미라클모닝 문자 모달 (#mmSmsModal) ── */
function mmSmsOpen(date, name){
  date = String(date == null ? '' : date); name = String(name == null ? '' : name).replace(/\s+/g, ' ').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !name) return false;
  MMSMS.open = true; MMSMS.date = date; MMSMS.name = name;
  var mi = mmFind(date, name), tch = (mi && mi.teacher) || mmTeacherOf(name);
  var m = $('#mmSmsModal'), t = $('#mmSmsTitle'), s = $('#mmSmsSub'), b = $('#mmSmsBody');
  if (t) t.textContent = '💬 ' + name + ' 미라클모닝 문자';
  if (s) s.textContent = spDateTitle(date) + (tch ? ' · ' + tch + ' 선생님 반' : ' · 정현 + 민지애 통합');
  if (b) b.innerHTML = mmSmsEditorHtml(date, name, { mode: 'modal' });
  if (m) m.classList.remove('hidden');
  if (b) $$('[data-mmsprev]', b).forEach(mmSmsFit);   // v158 — 보인 뒤에 높이를 맞춥니다(scrollHeight)
  return true;
}
function mmSmsClose(){
  MMSMS.open = false;
  var m = $('#mmSmsModal'); if (m) m.classList.add('hidden');
}
