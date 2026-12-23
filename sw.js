/* 엠앤제이 수업진도 관리 PWA — 앱 껍데기 캐시 (v108)
 * v72 부터 앱 화면(HTML·CSS·JS)이 이 저장소에서 바로 열립니다. 데이터만 Apps Script(JSON API)로 주고받습니다.
 * v73 — p.html 이 학부모 진도표를 직접 그립니다(apiParentReport JSON). p.html 은 캐시하지 않습니다(아래 참고).
 * v74 — 학부모 p.html 의 포커스 카드가 전 단원 완료 과목에서 「과정 완료」로 바뀝니다.
 * v75 — 학부모 링크(?p=) 속도 최적화: p.html preconnect + localStorage 즉시 렌더, index.html 머리 맨 앞 ?p= 리다이렉트.
 * v76 — 교사 메모(내부메모)·할일 제목/메모 칸이 날짜로 자동 변환되지 않게 서버에서 텍스트 서식('@')으로 저장합니다(화면 변화 없음).
 * v77 — 📁 학생 자료함(정현 클래스 → v84 민지애 클래스까지 확장): 진도 조회에서 학생을 고르면 Google Drive 파일 목록을 지연 로딩하고, 학부모 ?p= 링크에 공개 파일을 보여 줍니다.
 * v78 — 🔍 진도 조회 타임라인 가독성(📘 진도 · 📝 테스트 라벨 카드형) + index.html 에셋에 ?v=78 쿼리를 붙여 즉시 새 스타일이 받아지게 합니다.
 * v79 — 📁 학생 자료함 속도 개선: 학부모 공개 전환이 누르는 즉시 반응(낙관적 UI)하고, 큰 이미지는 올릴 때 1600px·JPEG 0.82 로 줄입니다(서버 공개 전환 경량화·폴더 캐시는 Code.gs). 에셋 ?v=79.
 * v80 — 📝 📁 학생 자료함 파일 이름 변경: 줄마다 `✏️ 이름` 버튼 → 인라인 입력창(저장 · 취소 · Enter · Esc) · 확장자 자동 유지 · 저장하는 순간 화면 이름 전환(낙관적 UI). 서버 apiStudentFileRename(Code.gs). 에셋 ?v=80.
 * v81 — 🏷️ 📁 학생 자료함 파일 이름 `{학생명}_{YYYY-MM-DD}_` 자동 접두: 올릴 때부터 오늘 날짜로 붙고, `✏️ 이름` 편집창은 고정 접두 라벨 + 핵심 내용만 입력(접두 중복 제거 · 확장자 유지). 서버 변경 없음(Code.gs v80 그대로). 에셋 ?v=82.
 * v82 — 🖨️ 개념노트 진도표 모달의 `수업준비 3종 세트`: 단원 줄 오른쪽 `🖨️ 세트` → 블랭크테스트 + 필수예제 + 다음 단원 개념노트를 Drive 에서 찾아 pdf-lib(CDN)으로 PDF 1개로 합쳐 인쇄 · 서버 apiPrepSetPdfs(Code.gs v82). 에셋 ?v=82.
 * v83 — 📄 양면 인쇄용 빈 페이지 자동 삽입: 한 자료 묶음(블랭크 · 필수예제)이 홀수 쪽으로 끝나고 다음 자료가 남아 있으면 직전 페이지 크기의 빈 페이지 1장을 넣어 다음 자료가 새 종이 앞면(홀수 쪽)에서 시작합니다(example 은 묶음 끝에만 · 맨 끝에는 넣지 않음 · 결과 바에 `양면 빈 페이지 N장 포함`). 서버 변경 없음(Code.gs v82 그대로). 에셋 ?v=83.
 * v84 — 📁 학생 자료함 대상을 민지애 선생님 반까지 확장(FILE_TEACHERS = ['정현', '민지애'] · 서버 FILE_VAULT.TEACHERS 도 같게, 배포 125) · 앱 표기 v84 · 에셋 ?v=84 · SW 캐시 mj-shell-v16.
 * v85 — 🎯 예비생·상담 탭: 👥 명단 관리 모달 안에 👥 재원생 명단 · 🎯 예비생·상담 두 탭(등록/수정 폼 · 상태 필터 칩 · 카드 목록 · 상태 빠른 변경 · ✅ 재원생 등록 전환) · 새 시트 `예비생` · apiProspectList/Save/Delete/Convert(Code.gs) · ❄️ 방학특강 모드 스위치 클릭 버그 수정(#spModeBar 직접 연결 · ON/OFF 글자도 토글) · 앱 표기 v85 · 에셋 ?v=85 · SW 캐시 mj-shell-v17.
 * v86 — 🎯 예비생·상담(상태 상담예정) → 📝 할일 자동 연동: 서버 syncProspectTodo_ · 학원메모 할일 id `pr_{예비생 id}` · apiProspectSave/Delete/Convert 응답의 todos 를 화면 배지·할일 뷰에 즉시 반영 · 예비생 폼 학교 셀렉트(등록 학교 + ✏️ 직접 입력...) · 앱 표기 v86 · 에셋 ?v=86 · SW 캐시 mj-shell-v18.
 * v87 — 🎯 예비생·상담 저장(추가·수정)·상태 변경·삭제에 낙관적 UI: 서버 응답을 기다리지 않고 화면(카드·배지·할일)부터 즉시 반영 · 임시 id(tmp_…) → 서버 id 매핑 · 큐(PR.q)로 연타 순서 보장 · 실패 때만 롤백 + 에러 토스트 · 서버는 학원메모 중복 읽기 제거(Code.gs v87) · 앱 표기 v87 · 에셋 ?v=87 · SW 캐시 mj-shell-v19.
 * v91 — 🖨️ 출력됨 · ↪️ 이어서 보관 배지(1안 + 2안 + 3안): 오늘의 수업 입력 학생 줄에 조용한 `🖨️ 출력` · `↪️ 이어서` 버튼 — 보관 중이면 청록 `🖨️ 출력됨 · 단원` · 앰버 `↪️ 이어서 · 내용` 칩이 어느 날짜 화면에도 따라옴(같은 학생 동시 가능) · 누르면 작은 팝오버(저장 · 수정 · ↪️ 오늘 진도에 넣기 · ✅ 사용 완료/완료(해제)) · 시간대 필터 줄 `🖨️ 미출력 N` 칩(결석 저장됨 제외 · 출력됨 배지 없는 학생만) · 진도 저장 시 🖨️ 출력됨 자동 해제 확인(결석 저장은 묻지 않음 · ↪️ 이어서는 수동 해제만) · 개념노트 진도표 `🖨️ 세트` 합본 PDF 성공 시 printed 만 자동 기록(결과 바 「🖨️ 출력됨 표시됨」 · 실패면 기록 안 함) · 서버 `출력보관` 탭 6열(선생님|학생|종류|내용|기록일|수정시각) lazy create · apiPrintedList · apiPrintedSave(배포 137) · 앱 표기 v91 · 에셋 ?v=91 · SW 캐시 mj-shell-v25.
 * v90 — ❄️ 특강 신청 불러오기: 🎯 예비생·상담 탭 상단 `❄️ 특강 신청 불러오기` 버튼 → 겨울방학 특강 신청 현황 시트(`시트1`)에서 새 신청을 읽어(학생명 · 학교/학년 · 신청 강좌 · 연락처 · 이미 재원생/예비생 배지 · 테스트 행 숨김) 고른 학생을 `예비생`·`📝 할일`에 한 번에 넣습니다 · apiSpecialApplicants · apiImportSpecialProspects(서버 v90 · 배포 136) · v89g·v89h 화면 개편 포함 · 앱 표기 v90 · 에셋 ?v=90 · SW 캐시 mj-shell-v24.
 * v89 — 중학교 학기 분리(중2-1 · 중3-1): 교재목차·교재진도 과목명 학기 구분(중1 → 중2-1 → 중3-1 → …) · 수업준비 세트 새 폴더(중2-1 18단원 필수예제1·2·3 · 중3-1 · 미적분1 필수예제 · 대수(심화) 통합 세트) · `_수정.pdf` 우선 · 기기에 캐시된 옛 목차(NLZVER 89) 새로 받기 · 앱 표기 v89 · 에셋 ?v=89 · SW 캐시 mj-shell-v21.
 * v88 — 실전 4종: ① 예비생 상담일을 구글 캘린더(`엠앤제이학원일정`)에 자동 등록(상담시간 선택 입력 · 상담완료·등록·보류·삭제 시 일정 정리 · Code.gs v88) ② 🎯 오늘 날짜 예비생 상담 배지를 오늘의 수업 입력 상단에(누르면 예비생·상담 탭) ③ 🔍 진도 조회 · 📁 자료함 · 🔗 학부모 링크 복사 원클릭 이동(수업 입력 줄·시간표 전체 목록·진도 조회 헤더·자료함 헤더) ④ 수업준비 세트에 ⏱️ 최근 뽑은 단원 · ➡️ 다음 단원 빠른 선택 칩 · 앱 표기 v88 · 에셋 ?v=88 · SW 캐시 mj-shell-v20.
 * v89g — 수업 입력 화면 가독성 개편(화면 전용 · 서버 변경 없음): ① 상단 3줄 띠(🕒 보강 예정 · 🧩 이번 달 결석(보강 미정) · 📝 학사일정 D-day)를 한 줄 요약 바(`보강 1 · 미정결석 10 · D-day 3` 칩 + 📋 보강 관리 + 펼치기 ▾)로 접기 — 기본 접힘, 펼치면 기존 3줄 띠가 부드럽게 열림(칩을 누르면 그 상세까지) ② 학생 줄 「저장됨」 배지 옅은 회색 점으로 낮추고(결석 저장은 그대로 빨강) 🔍 진도 조회 · 📁 자료함 · 🔗 학부모 링크 아이콘은 평소 옅은 모노톤·hover/tap/포커스 때 선명하게 · 앱 표기 v89g · 에셋 ?v=89g · SW 캐시 mj-shell-v22.
 * v89h — 오늘의 수업 입력 PC 학생 행 구분감 개선(화면 전용 · 1안 + 3안): ① 짝수 학생 줄 옅은 하늘 틴트 줄무늬(그룹마다 1번부터) + 학생 행 가로 구분선 1.5px 선명하게 ② 학생 이름 15.5px 굵게(진한 네이비) · 줄 hover 연한 하늘 배경 + 왼쪽 파란 바 · 입력 중(focus-within) 더 분명한 파랑 + 진한 왼쪽 바 · 결석 저장 줄은 빨간 배경 그대로 우선 · 앱 표기 v89h · 에셋 ?v=89h · SW 캐시 mj-shell-v23.
 * v92 — 🖨️ 출력됨 · ↪️ 이어서 평소 숨김 + ⋮ 줄 메뉴(화면 전용 · 서버 변경 없음): 아직 보관하지 않은 조용한 `🖨️ 출력` · `↪️ 이어서` 버튼은 평소 숨김(공간 차지 0, 배지 없는 학생 줄은 이름·결석·아이콘만) · 보관 중 배지(`🖨️ 출력됨 · 단원` · `↪️ 이어서 · 내용`)는 항상 선명하게 그대로 · PC(마우스 ≥769px)는 학생 줄에 마우스를 올리거나 입력 중일 때만 조용히 표시 · 모든 기기 줄 오른쪽 `⋮` 버튼 → 작은 메뉴(`#rowMenu`: 🖨️ 출력됨 표시/관리 · ↪️ 이어서 표시/관리 · 보관 중이면 ✓+내용) → 기존 팝오버 열기 · 모바일은 ⋮ 메뉴로만 · 앱 표기 v92 · 에셋 ?v=93 · SW 캐시 mj-shell-v26.
 * v93 — ✂️ 짧은 코드형 칩 압축 + 즉시 말풍선(화면 전용 · 서버 변경 없음): 보관 배지 글자만 짧게 — `🖨️ 0201` · `↪️ 0201 p.12~` · `↪️ 0201 예제3` · 자유 글자는 앞쪽만 `🖨️ 일차부등식…`(prnShortLabel · 저장 원본·팝오버·오늘 진도에 넣기는 전체 그대로) · 배지에 data-tip="🖨️ 출력됨 · 0201.원과 직선" + PC(hover:hover) :hover/:focus-visible 즉시 뜨는 다크 말풍선 · v92 기능 100% 보존 · 앱 표기 v93 · 에셋 ?v=93 · SW 캐시 mj-shell-v27.
 * v94 — ⚡ 첫 로딩 1왕복 + 🎯 예비생 기기 캐시 + 배지 칩 규칙 통일(과목 약칭 + 단원명)(서버 배포 138 · apiVerifyPinAndBoot · apiBootstrap 에 prospects·printed 포함): PIN 입력 → apiVerifyPinAndBoot 1회로 토큰+부팅(예비생·출력보관 포함)을 받아 바로 그림(구서버 unknown_fn 이면 apiVerifyPin→apiBootstrap 폴백) · 워밍 새로고침·동기화도 apiBootstrap 응답에 prospects·printed 가 있으면 추가 apiProspectList·apiPrintedList 호출 없음 · 예비생 목록도 mj_pros_v1 기기 캐시로 0ms 선표시(잠금 시 삭제) · PC(hover:hover) 배지는 data-tip 말풍선과 겹치는 기본 title 툴팁 제거(aria-label 유지) · 보관 배지 칩 통일(1안): 항상 `아이콘 + 과목 약칭 + 단원명` — `[개념노트] 공통수학2 집합의 뜻` → `🖨️ 공수2 집합` · `[개념노트] 대수(심화) 지수` → `🖨️ 대심 지수` · `[개념노트] 확률과통계 중복순열` → `🖨️ 확통 중복순열` · `0301.부정적분` → `🖨️ 부정적분` · `↪️ 공수2 집합 p.12~` · 과목·코드 없는 자유 글자는 v93 그대로 `🖨️ 일차부등식…` · v93 기능 100% 보존 · 앱 표기 v94 · 에셋 ?v=94 · SW 캐시 mj-shell-v28.
 * v94b — 🖨️ 세트(`prnAutoRecord`) 자동 보관 라벨에 과목명 포함(화면 전용 · 서버 138 그대로): 🖨️ 세트 합본 PDF 성공 시 `과목명 + ' ' + 단원코드.단원명` 으로 저장(예: `대수 0101.지수` → 칩 `🖨️ 대수 지수` · `미적분1 0301.부정적분` → `🖨️ 미적1 부정적분`) · 이미 과목명(약칭 포함)이 앞에 있으면 중복으로 붙이지 않음(prnAutoLabel) · v94 기능 100% 보존 · 앱 표기 v94b · 에셋 ?v=94b · SW 캐시 mj-shell-v29.
 * v95 — 📝 할일 담당 범위 전환(🏫 학원공통 ↔ 👤 선생님) + 서버 배포 139(apiTodoSave op:'update' 의 scope): 할일 목록·보드 카드의 구분 배지를 눌러 담당 범위를 바꿉니다(현재 🏫 공통이면 👤 {선생님}, 아니면 🏫 공통으로 — 낙관적 반영 0ms · apiTodoSave({teacher, op:'update', id, scope}) · 실패 시 원복 + 안내 · 성공 토스트 '학원공통으로 옮겼습니다.' / '{선생님} 할일로 옮겼습니다.') · 보드 카드에도 목록과 같은 구분 배지 모양 · v94b 기능 100% 보존 · 앱 표기 v95 · 에셋 ?v=95 · SW 캐시 mj-shell-v30.
 * v96 — 🧘 오늘의 수업 입력 PC hover 차분하게 정리(화면 전용 · 서버 배포 139 그대로 · 시트 변경 0): PC(마우스) 학생 줄에 마우스를 올려도 줄 배경·왼쪽 파란 띠·배지 색·아이콘·⋮ 색이 바뀌지 않고(줄무늬·입력 중 focus-within 강조는 유지) · 숨은 `🖨️ 출력` · `↪️ 이어서` 버튼은 hover/focus-within 으로 나타나지 않고 ⋮ 메뉴에서만 조작(v92 PC 자동 노출 제거 · 줄 높이 1px 변동 0) · 보관 배지(`.prnbtn.on`)의 다크 말풍선(data-tip ::after)은 그대로 · v95 기능 100% 보존 · 앱 표기 v96 · 에셋 ?v=96 · SW 캐시 mj-shell-v31.
 * v97 — 📐 PC 넓은 화면(≥1441px) 최대 폭 1440px 가운데 정렬(화면 전용 · 서버 배포 139 그대로 · 시트 변경 0): 본문 main 과 상단 헤더 안쪽 내용을 1440px 상자에 가운데 정렬(배경과 네이비 헤더 바는 화면 끝까지 100% 유지 · 헤더 좌우 여백 = (화면폭-1440)/2+20px 로 본문 정렬선과 일치) · 헤더 2줄 배치는 이제 769px 이상 전체에 적용(1440px 상자 안에서는 한 줄에 다 담기지 않으므로) · 1440px 이하 노트북·태블릿·모바일은 변화 0 · v96 hover 정리 · v95 할일 구분 전환 · v94b 칩 · v94 1왕복 100% 보존 · 앱 표기 v97 · 에셋 ?v=97 · SW 캐시 mj-shell-v32.
 * v97b — 🩹 v97 라이브 검증에서 나온 1440px 칸 잘림 2건 수정(화면 전용 · ≥1441px 전용 · 서버 139 그대로): ① 시간표 `.ttstu{flex-wrap:wrap}` — 좁아진 요일 칸에서 `보강 12.28` 배지가 잘리지 않고 다음 줄로 내려갑니다(v97 에서 표 35px 넘침 → 0) ② 학사일정 `.exSum .cSch .sWho{flex-wrap:wrap;white-space:normal}` — `잠실여고 재원생 없음` 같은 학교 칸 글자가 다음 줄로 내려갑니다(v97 에서 20px 넘침 → 0) · 1440px 이하 노트북·태블릿·모바일은 변화 0 · v97 가운데 정렬·v96 hover 정리·v95 할일 구분 전환 100% 보존 · 앱 표기 v97b · 에셋 ?v=97b · SW 캐시 mj-shell-v33.
 * v98 — 🔒 오늘의 수업 입력 `교사 메모` 열 평소 접기(화면 전용 · 서버 139 그대로 · 시트 변경 0): 🔒 교사 메모 열(th·td·col)을 기본으로 접고(localStorage['mj_memo_open'] 로 펼침 기억 · 기본 접힘) 툴바 필터 줄 `🔒 교사 메모 N` 칩으로 즉시 펼침/접힘 · 접힌 채 열이 차지하던 13%(약 182px)를 핵심 4열(지난 수업·오늘 진도·과제·일일테스트)이 나눠 가짐 · 숨김은 CSS display:none 뿐이라 textarea 값은 DOM 에 그대로 남아 접힌 채 저장해도 기존 교사 메모 100% 보존 · 모바일은 빈 메모 칸만 숨기고 값 있는 메모는 표시 · v97b 가운데 정렬·v96 hover·v95 할일 구분 전환 100% 보존 · 앱 표기 v98 · 에셋 ?v=98 · SW 캐시 mj-shell-v34.
 * v99 — 🖥️ PC 가독성 대개편 1~4안(화면 전용 · 서버 139 그대로 · 시트 변경 0): ① 글씨 크기·명암비 확대(학생 이름 16px·지난 수업 13.5px #1e293b 줄간격 1.5·입력값 13.5px 500 #0f172a) + 빈칸 placeholder #cbd5e1 ② 반복 태그 버튼([개념노트][문제풀이][시험대비]) 평소 차분한 중성 톤 — 줄 입력 중(:focus-within)·hover·active 때만 파랑 · 중복 `📋 보강 관리` 1곳(툴바) · PC 학생 칸 ⋮⋮ 드래그 핸들 숨겨 ⋮ 한 개만 ③ 줄 여백(셀 위아래 10~11px) + 입력칸 연한 테두리 #e2e8f0/#f8fafc · hover #cbd5e1 · focus 1.5px #2563eb + 흰 배경 ④ 단축키 안내 → `⌨ 단축키` 칩 다크 말풍선 · 오늘 상담 + 요약 띠 → 한 줄 통합 요약 바(#topBars) 로 표를 위로 · PC 1920×945 표 시작 Y 310→253 (-57px) · v98 교사 메모 접기·v97b 가운데 정렬·v96 hover·v95·v94b 100% 보존 · 앱 표기 v99 · 에셋 ?v=99 · SW 캐시 mj-shell-v35.
 * v100 — 📅 자체 한글 달력 (화면 전용 · 서버 139 그대로 · 시트 변경 0): 10곳의 기본 브라우저 <input type="date"> 팝업을 PC·모바일·태블릿 공통 자체 달력(js/08-datepicker.js)으로 교체 — #dateInput · #msgDate · #examDate · #todoDue · #prDate · #exStart · #exEnd · #ttDate · #mpDate · .gbdate(동적) 모두 문서 이벤트 위임으로 연결 · 고르면 input.value = 'YYYY-MM-DD' 후 실제 input·change 이벤트를 보내 기존 핸들러 그대로 · 점(dot)은 S.exams(보라 · 학사일정 기간·수학시험일) · S.extras(민트 · 보강)만 읽어 추가 API 0회 · .gbdate 만 오늘 이전·일요일 선택 불가 · PC 팝오버(오른쪽·아래 모자라면 뒤집기) · 모바일 백드롭 카드(터치 40px+) · v99 PC 가독성·v98 교사 메모 접기·v97b 가운데 정렬·v96 hover 100% 보존 · 앱 표기 v100 · 에셋 ?v=100 · SW 캐시 mj-shell-v36.
 * v101 — 📅 자체 달력 점 정리 — 학사일정·보강 점 제거(화면 전용 · 서버 139 그대로 · 시트 변경 0): 자체 한글 달력(js/08-datepicker.js)에서 학교 학사일정(S.exams 보라 점 has-ex · 기간·수학시험일)과 보강 예약(S.extras 민트 점 has-mk) 표시·범례(`학사일정`/`보강`)·요약 로직을 전부 제거하고, 이미 메모리에 있는 앱 안의 할일 마감일(S.todos 미완료 due · 앰버 점 has-todo #d97706)과 예비생·상담일(S.prospects 상담예정 consultDate · 민트 점 has-pr #0d9488)만 깔끔하게 표시(추가 API 호출 0회) · 하단 범례 `● 할일` · `● 상담`(데이터 없으면 그 항목 숨김) · 1줄 요약 `12.23(수) · 할일 1 · 상담 1` / `12.26(토) · 할일 1건 · 보람외출` / `12.23(수) · 상담 1건 · 이혜강` · 일정 없는 날은 요약 빈 칸 · v100 자체 달력 10곳 연결·PC 팝오버/모바일 카드·월 이동·.gbdate 오늘 이전/일요일 비활성·오늘/지우기/닫기·Esc 닫기와 v99 PC 가독성(표 top 253 · 1440px 가운데 · 교사 메모 접기 · hover 차분함) 100% 보존 · 앱 표기 v101 · 에셋 ?v=101 · SW 캐시 mj-shell-v37.
 * v102 — 🗓️ 날짜 칸 한글 표시 'YYYY.MM.DD(요일)' 통일(화면 전용 · 서버 139 그대로 · 시트 변경 0): 앱 안 모든 날짜 칸(10곳 — 정적 9곳 #dateInput · #msgDate · #examDate · #todoDue · #prDate · #exStart · #exEnd · #ttDate · #mpDate + 동적 .gbdate)의 표시 형식을 브라우저 기본(12/23/2026) 대신 `2026.12.23(수)` 로 통일 · <input type="date"> 의 값(YYYY-MM-DD)·id·class·input/change 이벤트는 그대로 두고 글자만 투명 처리한 뒤 그 위 .dtp-disp 로 표시(pointer-events:none — 누르면 자체 달력 열림) · 빈 값은 회색(#94a3b8) 안내(#todoDue `마감일` · #prDate `상담일` · #exEnd `종료일` · 기본 `날짜 선택`) · JS 가 el.value 를 직접 바꿔도(오늘 버튼 · 모달 · 부팅 · 지우기) 표시가 어긋나지 않게 HTMLInputElement value setter 감싸기 + input/change 캡처 + dtpSyncAll + MutationObserver(.gbdate 자동) · v101 자체 달력(할일·상담 점)과 v99 PC 가독성 100% 보존 · 앱 표기 v102 · 에셋 ?v=102 · SW 캐시 mj-shell-v38.
 * v103 — 📱 모바일(≤768px) 오늘의 수업 입력 상단 2줄·필터·도구 접기·하단 고정 저장 바(화면 전용 · PC ≥769px 100% 그대로 · 서버 139 그대로 · 시트 변경 0): 상단 1줄 `[2026.12.23(수) · 오늘 · 🔍 · 필터 ▾]` + 2줄 `[월~토]` 슬림 · 필터 칩(전체·5시·7시·특강·미출력·학년순·메모)·검색·보강 추가·보강 관리는 `필터 ▾`(또는 🔍) 를 눌렀을 때만 펼쳐지는 패널(모바일 기본 닫힘) · 조건이 켜지면 `필터 · N` 표시 · 🎯 오늘 상담 중복 라벨 제거 후 `🎯 이혜강(정신여고1)` 1줄 칩으로 보강·미정결석·펼치기와 한 줄(34px 가로 스크롤)로 통합 · 선택 저장·전체 일괄 저장은 화면 하단 고정 저장 바(50:50 · 오늘의 수업 입력 탭에서만 보임 · 맨 아래 96px 여유) · 앱 표기 v103 · 에셋 ?v=103 · SW 캐시 mj-shell-v39.
 * v104 — 🖥️ PC(≥769px) 오늘의 수업 입력 열 너비 조정(화면 전용 · 서버 139 그대로 · 시트 변경 0): `과제 및 특이사항` 이 12.2%≈170px 로 좁고 `일일테스트` 가 19.6%≈274px 로 넓어 균형이 안 맞던 것을 열 비율 반전 — 접힘(memo-off) 7열 `과제 18.0%` · `일일테스트 13.8%`(합계 31.8% 그대로 · 1920 기준 251.6px · 192.9px) · 펼침(memo-on) 8열 `과제 15%` · `일일테스트 14%`(교사 메모 12% · 지난 수업/오늘 진도 16% 로 최소 조정 · 합계 73% 그대로) · `일일테스트` placeholder 2줄(`시험명 (예: 고차방정식)` · `점수 (예: 8/10, 85점)`) 1920·1280 모두 잘림 0 · 모바일(≤768px) 카드 레이아웃은 col 폭 무영향(100% 보존) · 앱 표기 v104 · 에셋 ?v=104 · SW 캐시 mj-shell-v40.
 * v105 — 🎛️ 브라운 / 인더스트리얼 하드웨어 테마 전환 추가(화면 전용 · 서버 139 그대로 · 시트 변경 0): documents/braun-design-system.md 명세의 브라운 테마를 `css/theme-braun.css` 로 추가 — 모든 규칙은 `html[data-theme="braun"]` 아래로만 스코프해 기본(네이비/화이트) 테마는 100% 보존 · 상단 헤더 `#btnTheme` 한 번 누름으로 기본 ↔ 브라운 1탭 전환(localStorage['mj_theme'] 기억 · <head> 인라인 스크립트가 paint 전 복원) · 캔버스 #EAE9E4 · 패널 #2C2D30 · 디스플레이 #1C1C1E · 분할선 #CFCEC8 · 주요 버튼 #FF5500 화면당 1개(16px/700 · 48px · translateY(2px)) · 입력칸 #DCDBD5 + inset · inset bevel · 알약 999px 버튼 0 · backdrop-filter 유리 0 · 한글 12px 미만 0 · v104 열 너비·v103 모바일·v102/v101 달력 100% 보존 · 앱 표기 v105 · 에셋 ?v=106 · SW 캐시 mj-shell-v41.
 * v106 — 🖥️ 브라운 테마 '밝은 매트 본문' 전환 (화면 전용 · CSS only · 서버 139 그대로 · 시트 변경 0): theme-braun.css 의 표·카드 본문 바탕을
 *        #2C2D30 → 밝은 매트 #F7F6F2 (짝수 줄 #F0EFEA · 그룹 머리줄 #E3E2DC) · 잉크 #1C1C1E / 보조 #5B5B57 · 입력칸 #FFFFFF + 1px #C8C7C1
 *        · 결석 저장 줄 #F8ECEA + #C43D2F 포인트 선 · 수정 저장 #3F7A4E(흰 글자) — 상단 헤더 · 네비 탭 · LCD 날짜(.dtp-wrap) · 자체 한글 달력(.dtp-pop)
 *        · 입력 표 머리글(thead) · 모바일 하단 도크 는 다크 하드웨어 계기판으로 유지. 앱 표기 v106 · 에셋 ?v=106 · SW 캐시 mj-shell-v42
 * v107 — 🗂️ 노션 클린 워크스페이스 테마 추가(3번째 테마 · 화면 전용 · 서버 139 그대로 · 시트 변경 0): css/theme-notion.css 신규 —
 *        모든 규칙은 html[data-theme="notion"] 아래로만 스코프(기본·브라운 테마 100% 보존) · 상단 #btnTheme 한 번 누르면
 *        기본 → 브라운 → 노션 → 기본 3단 순환(localStorage['mj_theme'] 기억 · <head> 인라인 복원 · meta theme-color #FFFFFF)
 *        · 흰 캔버스 #FFFFFF · 중첩 #F9FAFB · 호버 #F3F4F6 · 구분선 #E5E7EB · 잉크 #111827/#4B5563 · 액센트 #111827
 *        · Pretendard Notion 400/500/600/700 · 굵기 800+ 0 · 컬러 카드 0 · 그라데이션 0 · 강한 그림자 0 · 라운드 20+ 0
 *        · 앱 표기 v107 · 에셋 ?v=107 · SW 캐시 mj-shell-v43
 * v108 — 🧱 학생 칸(.who / .row2) 3줄 고정 정렬 통일(화면 전용 · 서버 139 그대로 · 시트 변경 0): 1줄 번호·이름 …… 시간대 배지 ·
 *        2줄 .r2l(결석 · 저장됨 …) …… .r2r(🔍 📁 🔗 ⋮) 한 줄 고정 · 3줄 🖨️ 출력됨(.prngrp.on) 단독 줄(2줄로 안 올라감 · 보관 없으면 자리 0) ·
 *        td.who 위쪽 정렬 고정으로 출력됨 유무·행 높이와 무관하게 1·2줄 X·Y 좌표 동일 · 모바일(≤768px)도 같은 원리(카드 높이 그대로) ·
 *        기본·브라운·노션 3테마 공통(브라운은 PC 간격만 미세 조정) · 앱 표기 v108 · 에셋 ?v=108 · SW 캐시 mj-shell-v44
 *  · 온라인이면 항상 새 파일을 먼저 받아 옵니다(수업 중 낡은 화면이 뜨지 않게).
 *  · 오프라인이면 마지막으로 받아 둔 껍데기를 보여 주고, 데이터 요청은 원래대로 실패합니다.
 *  · 학부모 진도표(p.html)는 네트워크로만 엽니다(토큰 주소를 캐시에 남기지 않습니다).
 */
const CACHE_NAME = 'mj-shell-v44';
const SHELL = [
  './',
  './index.html',
  './p.html',
  './css/app.css?v=108',
  './css/theme-braun.css?v=108',
  './css/theme-notion.css?v=108',
  './js/00-api.js?v=108',
  './js/08-datepicker.js?v=108',
  './js/10-core.js?v=108',
  './js/20-cache.js?v=108',
  './js/30-queue.js?v=108',
  './js/40-exams.js?v=108',
  './js/45-common.js?v=108',
  './js/50-input.js?v=108',
  './js/55-roster.js?v=108',
  './js/60-lookup.js?v=108',
  './js/65-files.js?v=108',
  './js/70-note.js?v=108',
  './js/80-todo.js?v=108',
  './js/90-events.js?v=108',
  './js/99-boot.js?v=108',
  './manifest.json',
  './offline.html',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png',
  './icons/favicon-32.png',
  './icons/favicon.ico'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 다른 출처(Apps Script 데이터 API)는 서비스 워커가 건드리지 않는다.
  if (url.origin !== self.location.origin) return;

  // 학부모 진도표(?p=토큰)는 캐시하지 않는다.
  if (url.pathname.endsWith('/p.html')) return;

  // 페이지 이동: 네트워크 우선, 실패하면 캐시 → 오프라인 안내
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html') || caches.match('./offline.html')))
    );
    return;
  }

  // 앱 파일(CSS·JS·아이콘): 네트워크 우선(늘 최신), 실패하면 캐시
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
