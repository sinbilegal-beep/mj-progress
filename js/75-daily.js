/* 75-daily.js
 * 📝 일일테스트 독립 선택 칸 (v119) + 🧾 클큐 오답번호 입력 칸 (v121)
 *
 * 「오늘의 수업 입력」 학생 줄 「📝 일일테스트 · 학부모 문자 포함」 칸 시험명 입력칸 위 `📝 시험지·오답` 버튼 → #dailyModal
 *   (v124 부터 이 위치 — 그 전에는 「오늘 진도 입력」 칸 위 `📝 일일테스트` 버튼이었습니다).
 *   · 과목 칩(교재목차 13과목) → 단원 목록(0101~ · 오늘 진도·개념노트와 무관하게 지난 단원 자유 선택)
 *     → 회차 (1)(B) · (2)(B) [· (3)(B) · (4)(B) — 유형 20개+ 단원: 공통수학2 0203 · 중3-2 0101 · 중2-1 0101·0102·0103·0105·0304 · 공통수학1 0103·0104·0105·0201]
 *       [· 공통수학1 0209 일차부등식 · 0211 연립이차부등식은 1회차가 회차 번호 없는 `(B)` — v132 · v137 2회차 `(2)(B)` 추가].
 *   · 고른 시험지 이름은 `과목 코드.단원(회차)(B)` — 예: `공통수학2 0101.두 점 사이의 거리(1)(B)` (1회차가 회차 번호 없는 단원은 1회차 `(B)` · 2회차부터 `(2)(B)`).
 *     (교재목차의 중단원 이름으로 만듭니다 — 드라이브 PDF 파일 이름과 같습니다.)
 *   · v127 — 드라이브 PDF 5과목(공통수학2 45쌍 · 대수 34쌍 · 중3-1 26쌍 · 중3-2 17쌍 · 중2-1 43쌍 = 165쌍)을
 *     아래 DAILY_TEST_PDF_MAP 에 연결했습니다. 연결된 회차는 `📄 시험지 PDF` · `📘 해설지` · `🖨️ 인쇄` 버튼이
 *     바로 뜨고, 아직 PDF 가 없는 과목·회차는 `📄 PDF 대기` 그대로입니다.
 *   · v128 — 중3-1 0201.다항식의 곱셈(3)(B) 1쌍을 더해 중3-1 27쌍(27종 전부) 완주 · 5과목 166쌍입니다.
 *     DAILY_TEST_EXTRA_ROUNDS 에 `'중3-1 0201': 3` 이 돌아와 (3)(B) 회차 버튼이 다시 생깁니다.
 *     맵 값은 `{ id: 시험지 PDF File ID, sol: _해설지.pdf File ID }` — 코드 수정 없이 데이터만 채우면 됩니다.
 *   · `📝 시험명 칸에 넣기` — 고른 시험지 이름을 그 학생 오늘 줄 「일일테스트」 시험명 칸에 1탭으로 넣습니다.
 *     (칸의 값만 채우고 초안 표시까지 — 시트 저장은 그 줄의 저장 버튼 그대로 · 서버 쓰기 0)
 *   · `🖨️ 출력 체크` — 이 기기에만 저장하는 학생별 출력 체크(최근 1건) — 다음에 열면 `최근 선택` 칩으로 보입니다.
 *   · 화면 전용(v119) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v121 — 🧾 클큐 오답번호 (틀린 번호 · 1~12번 빠른 토글 · 교사 메모 태그)
 *   · #dailyModal 안 `클큐 오답번호` 섹션 — 선택한 시험지 이름 자동 표시 · 틀린 번호 입력칸
 *     (placeholder `예: 3, 7, 11 (다 맞으면 비워둠)`) · 1~12번 미니 칩 토글(누르면 입력칸에 넣기/빼기 · 13번 이상은 직접 입력).
 *   · `📝 오답번호 기록하기` → 오늘 줄의 🔒 교사 메모(누적기록 F열 · 학부모에게 보내지 않는 메모)에 표준 태그로 기록:
 *       [클큐오답: 공통수학1 0202.이차방정식의풀이(1)(B) | 3, 7, 11]   (다 맞으면 | 만점)
 *     이미 같은 시험지의 태그가 있으면 새로 덧붙이지 않고 그 태그만 덮어쓰기(교체). 저장은 그 줄의 저장 버튼 그대로.
 *   · 미리보기 — 학생 카드 📝 시험지·오답 버튼 옆 `.qbprev`(`오답: 3, 7, 11` / `만점` · td.test .dtbar) · 모달의 `오늘 기록됨 · 오답: …`.
 *   · 학부모 문자 미노출 — 교사 메모는 문자에 쓰지 않고, 진도·과제·일일테스트 칸에 태그가 섞여도 clqStrip 으로 지웁니다(60-lookup.js).
 *   · 화면 전용(v121) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v129 — 🧹 클큐 오답번호 `초기화` 버튼 (#dailyWrongReset · `📝 오답번호 기록하기` 옆 · ghost/danger 은은한 톤)
 *   · 입력칸(#dailyWrongInput)과 1~12번 칩 토글 상태를 모두 비웁니다.
 *   · 오늘 줄 🔒 교사 메모(누적기록 F열)에 고른 시험지의 `[클큐오답: 시험지 | …]` 태그가 이미 저장돼 있으면
 *     확인 창(`「{시험지}」 오답 기록을 지울까요?`)을 한 번 띄운 뒤, 그 태그만 지우고 오늘 줄을 시트에 저장합니다
 *     (다른 메모 · 다른 시험지의 태그 · `[과제: …]` 태그는 그대로 · dailyWrongMemoWithout).
 *   · 미저장 입력·초안만 있을 때는 확인 없이 바로 비웁니다. 저장 뒤 상태 배지 · 학생 카드 .qbprev · `오늘 기록 없음` 은 즉시 갱신.
 *   · 화면 전용(v129) — 서버(gs/) 변경 0 · 저장은 기존 apiSave(줄 저장) 그대로.
 *
 * v130 — 📄 오답노트 열기·출력 버튼 (#dailyNote · 학생 줄 .qbnote)
 *   · 오늘 줄 🔒 교사 메모(누적기록 F열 · 학부모 비공개)의 비공개 태그:
 *       [오답노트: 시험지명 | https://drive.google.com/file/d/FILE_ID/view]   또는   [오답노트: https://…]  (시험지 이름 생략)
 *   · #dailyModal 클큐 오답번호 아래(#dailyNote) — 고른 시험지의 오답노트 링크가 있으면 `📄 오답노트 열기`(새 탭 · Drive view)
 *     + `🖨️ 오답노트 출력`(Drive preview 새 탭 → 도구 모음의 🖨️ 인쇄), 없으면 작은 안내 문구만.
 *   · 학생 줄 td.test .dtbar — 오답노트가 있는 줄만 `오답노트` 배지(.qbnote · 누르면 새 탭으로 열기).
 *   · URL 은 https:// 만 허용(javascript: · data: · http: 차단). 학부모 문자·진도 링크 미노출 — clqStrip 이 [오답노트: …] 도 지웁니다.
 *   · 화면 전용(v130) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v131 — 📝 오답번호 기록하기 자동 저장 (dailyWrongRecord)
 *   · `📝 오답번호 기록하기` 를 누르면 태그를 메모에 넣는 것에서 끝나지 않고 v129 초기화와 같은 줄 저장(saveRows([tr], '이 학생') → apiSave)까지
 *     바로 합니다. 토스트: 「{시험지}」 오답({번호})을 기록하고 시트에 저장했습니다.(다 맞으면 `만점`).
 *   · 이미 같은 태그가 저장돼 있으면 시트를 다시 저장하지 않습니다. 줄·메모 칸이 없으면 기존처럼 안내 토스트만, 모달은 열린 채.
 *   · 다른 메모 · [과제: …] · 다른 시험지 [클큐오답] · [오답노트: …] 태그는 그대로 보존. 화면 전용(v131) — 서버(gs/) 변경 0.
 *   · 📥 바로 다운로드 — Drive 파일 ID가 있는 [오답노트] 태그는 #dailyNote 첫 버튼·학생 줄 .qbnote 배지를
 *     `https://drive.google.com/uc?export=download&id=<ID>`(dailyNoteDownloadUrl)로 바꿉니다(클릭 1번에 다운로드 · 🖨️ 출력 버튼 그대로).
 *   · 🔍 학생별 진도 조회 「오답노트 모음」 — 그 학생 누적기록의 [오답노트] 태그를 최신 날짜순으로 모아(날짜 · 시험지명 · 📥 다운로드 · 🖨️ 출력).
 *
 * v132 — 📝 일일테스트 PDF 공통수학1 48쌍(96개) 추가 — 6과목 214쌍
 *   · DAILY_TEST_PDF_MAP 에 공통수학1 22단원 48쌍을 더합니다(공통수학2 45 + 대수 34 + 중3-1 27 + 중3-2 17 + 중2-1 43 + 공통수학1 48 = 214쌍).
 *   · 회차 — 0103:3 · 0104:4 · 0105:3 · 0201:4 는 DAILY_TEST_EXTRA_ROUNDS. 0209 일차부등식 · 0211 연립이차부등식은 PDF 가 1회뿐이라
 *     EXTRA_ROUNDS 값 1 → 회차 버튼 하나 `(B)` · 시험지 이름도 `공통수학1 0209.일차부등식(B)` (회차 번호 없음 · 드라이브 파일 이름과 같음).
 *   · 키는 앱 이름(dailyTestName · 교재목차 중단원 이름) — 드라이브 파일 이름은 공백이 없는 곳이 많아(다항식의계산 · 이차방정식의풀이 · 최대최소 …)
 *     줄 끝 주석에 적었습니다. 화면 전용(v132) — 서버(gs/) 변경 0 · 시트 변경 0.
 *   · 📈 일일테스트 추이 그래프 1안 — 과목 필터 칩(전체 + 기록에 있는 과목 · 판별 불가 기타) · 전체 모드는 과목별 색 점 + 옅은 점선 + 범례 ·
 *     과목을 고르면 그 과목만 진한 실선 · 점 클릭/탭(PC hover) 상세 줄(날짜 · 과목 색점 · 시험지명 · 점수) · 그래프 아래 최신순 기록 목록.
 *
 * v133 — 📝 일일테스트 PDF 중2-2 33쌍(66개) 추가 — 7과목 247쌍
 *   · DAILY_TEST_PDF_MAP 에 중2-2 16단원 33쌍을 더합니다(공통수학2 45 + 대수 34 + 중2-1 43 + 공통수학1 48 + 중2-2 33 + 중3-1 27 + 중3-2 17 = 247쌍).
 *   · 회차 — 0501 경우의 수 3회((1)(B)~(3)(B)) 는 DAILY_TEST_EXTRA_ROUNDS 에 `'중2-2 0501': 3` 추가. 나머지 15단원은 2회씩.
 *   · 키 이름(교재목차 중단원 이름)이 드라이브 PDF 파일 이름과 33/33 일치합니다(공백·괄호 차이 없음).
 *     화면 전용(v133) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v134 — 🔒 교사 메모에는 선생님이 직접 쓴 글만(화면 전용 · 서버 변경 0 · 시트 변경 0)
 *   · F열 교사 메모의 시스템 태그([클큐오답: …] · [오답노트: …] · [과제: …])를 분리해 textarea 에는 순수 메모만 표시합니다(50-input.js memoSplit/rowMemoFull/rowMemoSet).
 *   · 이 파일의 오답번호 기록하기(dailyWrongRecord) · 🧹 초기화(dailyWrongReset) · 과제 3칩(hwToggle) · hwPaintRow · dailyMemoOf · dailyNoteMemo 는
 *     전체 메모(rowMemoFull)에서 태그를 읽고 바꾼 뒤 다시 순수 메모/시스템 태그로 나눠 넣습니다 — 저장 때 F열에 태그가 다시 합쳐집니다(무손실).
 *
 * v136 — 📝 일일테스트 PDF 미적분1 44쌍(88개) 추가 — 8과목 291쌍
 *   · DAILY_TEST_PDF_MAP 에 미적분1 22단원 44쌍을 더합니다(공통수학2 45 + 대수 34 + 중2-1 43 + 공통수학1 48 + 중2-2 33 + 중3-1 27 + 중3-2 17 + 미적분1 44 = 291쌍).
 *   · 회차 — 미적분1 22단원 모두 2회씩((1)(B) · (2)(B)) — DAILY_TEST_EXTRA_ROUNDS 변경 없음(15줄 그대로).
 *   · 키 이름(교재목차 중단원 이름)이 드라이브 PDF 파일 이름과 22/22 단원 일치합니다 — PDF 파일 이름은 공백이 없는 곳이 많아
 *     (`함수의극한` · `도함수의활용` 등) 키는 앱 이름으로 두고 실제 PDF 파일 이름은 줄 끝 주석에 적었습니다.
 *     단, 0210 은 교재목차 이름 `절댓값 그래프와 속도와 가속도` · 드라이브 파일 이름 `속도와가속도` 로 다릅니다(키 = 앱 이름).
 *   · 화면 전용(v136) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v137 — 📝 일일테스트 PDF 공통수학1 0209·0211 2회차 2쌍(4개) 추가 — 8과목 293쌍
 *   · DAILY_TEST_PDF_MAP 에 `공통수학1 0209.일차부등식(2)(B)` · `공통수학1 0211.연립이차부등식(2)(B)` 2쌍을 더합니다
 *     (공통수학2 45 + 대수 34 + 중2-1 43 + 공통수학1 50 + 중2-2 33 + 중3-1 27 + 중3-2 17 + 미적분1 44 = 293쌍).
 *   · 공통수학1 0209·0211 — DAILY_TEST_EXTRA_ROUNDS 값 1 은 「1회차 이름이 회차 번호 없는 `(B)`」 표시(그대로 유지).
 *     1회차 `(B)` 키·ID 는 v132 그대로 · 맵의 `(2)(B)` PDF 를 dailyRoundsFor 가 보고 회차 2 로 늘립니다.
 *   · 회차 버튼 — dailyRoundBare(값 1 인 단원의 1회차 = `(B)`) · dailyRoundLabel 로 `(B)` 와 `(2)(B)` 두 버튼이 함께 나옵니다(v137).
 *   · 화면 전용(v137) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v138 — 📝 일일테스트 PDF 확률과통계 32쌍(64개) 추가 — 9과목 325쌍
 *   · DAILY_TEST_PDF_MAP 에 확률과통계 16단원 32쌍을 더합니다
 *     (공통수학2 45 + 대수 34 + 중2-1 43 + 공통수학1 50 + 중2-2 33 + 중3-1 27 + 중3-2 17 + 미적분1 44 + 확률과통계 32 = 325쌍).
 *   · 회차 — 확률과통계 16단원 모두 2회씩((1)(B) · (2)(B)) — DAILY_TEST_EXTRA_ROUNDS 변경 없음(15줄 그대로).
 *   · 키 이름(교재목차 중단원 이름)과 드라이브 PDF 파일 이름이 같은 단원은 0101 중복순열 · 0103 중복조합 · 0104 이항정리 · 0203 조건부확률 · 0302 이항분포 5단원,
 *     나머지 11단원은 공백·가운뎃점 차이(`같은것이있는순열` · `시행과사건·확률의뜻` · `이항분포와정규분포의관계` 등)가 있어
 *     키는 앱 이름(dailyTestName)으로 두고 실제 PDF 파일 이름은 줄 끝 주석에 적었습니다.
 *   · 화면 전용(v138) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v139 — 📝 일일테스트 PDF `확률과통계 0305.모집단과 표본(2)(B)` 시험지 PDF ID 1건 교체 — 9과목 325쌍 그대로
 *   · 오류를 고쳐 다시 올린 드라이브 파일로 시험지 PDF ID 만 바꿉니다(해설지 ID 그대로 유지).
 *     기존 1uPm-f4MI3983nKvwdi_61T_xH8K3w2sw (드라이브 `레거시` 폴더로 이동) →
 *     새 1q_G9p0kSRb5IeDmsSidXCT9X52CtTzWN (2026-12-29 11:18 KST · 65,466B · `확률과통계 일일테스트 PDF` 폴더).
 *   · 회차·키·회차 수·다른 324쌍은 v138 그대로.
 *   · 화면 전용(v139) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v140 — 🖨️ 일일테스트 원클릭 인쇄 (#dailyModal `🖨️ 인쇄` → apiDailyPdf → Blob URL → 숨은 iframe print)
 *   · v150 — 🖨️ 인쇄 1페이지 「이름」 칸에 학생 이름 자동으로 찍어 인쇄 (브라우저 메모리 안에서만 · 원본 PDF 무변경 · PDF 벡터 선으로 칸 실측(dailyNameBox) + canvas PNG → pdf-lib drawImage · 모달 ③ 아래 `☑ {학생} 이름 찍어 인쇄` 체크박스 기본 ON · 못 찾거나 실패하면 원본 그대로 · 서버 0 · 아래 v150 블록 참고)
 *   · v154 — 🖨️ 인쇄 1페이지 「날짜」 칸에 수업 날짜(월 / 일) 자동 스탬프 (v150 이름과 함께 · S.date · 인쇄된 `/` 왼쪽에 월·오른쪽에 일 · 전 과목 401개 실측 4서식 DAILY_DATE_TPL · 좁으면 가로만 압축 · 모르면 M/D 가운데 폴백 · 실패해도 이름 스탬프·인쇄 그대로 · 서버 0 · 아래 v154 블록 참고)
 *   · `🖨️ 인쇄` 버튼(anchor.dprint · data-dprint="1")을 누르면 서버 apiDailyPdf(fileId) 로 시험지 PDF 를 받아
 *     (base64) Blob URL 로 만들고 숨은 iframe(#dailyPrintFrame)에서 바로 인쇄 창을 엽니다 —
 *     「수업준비 3종 세트」(notePrepPrint)와 같은 방식입니다. (Drive 직접 fetch 는 CORS 로 막힘 · 서버가 대신 읽음)
 *   · 누르는 동안 버튼은 `⏳ 불러오는 중…` 으로 잠기고 중복 클릭을 막습니다(dailyPrintPaint).
 *   · 실패 · 20초 타임아웃 · 아이패드/아이폰 Safari 는 기존 Drive /preview 새 탭 폴백 + 안내 토스트(dailyPrintFallback).
 *   · `📄 시험지 PDF` · `📘 해설지` 버튼은 그대로 Drive 보기 링크입니다.
 *   · 화면 전용(v140) — 서버 apiDailyPdf(v140) 배포가 함께 필요합니다. 9과목 325쌍 그대로.
 *
 * v142 — 📝 일일테스트 모달 4단계 동선 (현님 수업 플로우대로 위→아래 순차 클릭) + 직전 시험지 (화면 전용 · 서버 변경 0 · 시트 변경 0)
 *   · ① 시험지 선택 — 과목 → 단원 → 회차 → 선택한 시험지 카드 (#dailyStep1 · 기존 그대로)
 *   · ② 시험명 칸에 넣기 (#dailyStep2 · 선택한 시험지 카드 바로 아래 `📝 시험명 칸에 넣기` #dailyPut):
 *       눌러도 모달을 닫지 않고 유지합니다(v142 부터 — 그 전에는 넣고 바로 닫힘). 오늘 줄 「일일테스트」 시험명 칸(.tp-n)에 넣고
 *       `✓ 시험명 칸에 넣었습니다` 토스트 + 상태 배지(#dailyPutState)로 즉시 반영 확인 — 이어서 곧바로 ③ 인쇄 클릭 가능.
 *       이미 같은 시험명이 들어 있으면 다시 쓰지 않고 `✓ 이미 시험명 칸에 들어 있습니다 — <시험지>` 안내만.
 *   · ③ 시험지 열기 · 인쇄 (#dailyStep3) — `🖨️ 인쇄`(v140 원클릭 인쇄 그대로) · `📄 시험지 PDF` · `📘 해설지` · `🖨️ 출력 체크`(이 기기에만)
 *   · ④ 클큐 오답번호 입력 (#dailyStep4 · #dailyWrong) — 1~12번 칩 · `📝 오답번호 기록하기` · `🗑️ 초기화` · 오답노트 열기/다운로드 (v129~v134 그대로)
 *   · 단계마다 작은 번호 배지(1~4) · 기본·브라운 테마 통일. 맨 아래 #dailyLast 는 「이 기기 최근 선택」(localStorage) 으로 이름을 바꿔 구분.
 *   · 맨 위 #dailyPrev — 누적기록(S.idx · S.byT 의 학생별 과거 기록)에서 현재 날짜(S.date)보다 이전에 본
 *       가장 최근 일일테스트(G열 `시험명 | 점수`)를 찾아 `직전 시험지: <날짜> · <시험지명>` (+ 점수) 으로 표시(dailyPrevTest · dailyPrevPaint).
 *       누르면 그 과목·단원의 다음 회차(없으면 그 회차)로 이동(dailyPrevPick · dailyParseTestName). 기록이 없으면 `직전 시험지 기록 없음`.
 *
 * v143 — 📝 일일테스트 ① 시험지 선택: 대단원 탭 묶기 · 단원 통합 검색창(초성) · 직전 시험지 ▶ 다음 회차 / ▶ 다음 단원 (화면 전용 · 서버 변경 0 · 시트 변경 0)
 *   · 대단원 탭(#dailyMajor · 과목 아래 · 단원 목록 위) — 지금 과목의 단원 코드 앞 2자리(01 · 02 · 03 …) 기준 자동 묶기(dailyMajorList).
 *       탭 글자 `1단원 도형의 방정식` — 교재목차의 대단원 이름(u.major `Ⅰ. 도형의 방정식`)에서 로마숫자·번호 접두어를 떼어 짧게(dailyMajorName). 이름이 없으면 `1단원`.
 *       누르면 그 대단원(01xx · 02xx …)의 소단원만 보입니다(#dailyUnits 의 나머지 단원은 .off 로 숨김 · 전 단원은 DOM 에 남아 다른 검사·기능 그대로).
 *       기본은 지금 선택된 단원이 속한 대단원 탭을 자동 활성화(dailyOpen · dailyPick('unit') · dailyPrevPick · dailySearchPick). `전체` 탭도 있습니다.
 *       대단원이 1개뿐인 과목은 탭 줄을 숨깁니다(#dailyMajor.hidden · 전체 없음).
 *   · 단원 검색창(#dailySearch · ① 맨 위) — 한 줄 입력 + × 지우기(#dailySearchClear).
 *       기존 초성 헬퍼 choOf(50-input.js)를 재사용해 키워드(함수) · 초성(ㅎㅅ) · 단원 코드(0301) · 대단원 이름 · 과목 이름을 매칭(dailySearchHit).
 *       검색어가 있으면 전체 과목에서 일치하는 단원을 결과 목록(#dailySearchRes · 현재 과목 먼저)으로 보여 주고, 누르면 그 과목·대단원 탭·단원 1회차로 즉시 이동(dailySearchPick).
 *       검색어가 없으면 지금 과목 + 선택된 대단원 탭 기준 그대로입니다.
 *   · #dailyPrev 직전 시험지 옆/아래 1클릭 버튼 — `▶ 다음 회차`(다음 회차가 있으면 · dailyPrevNextRound) · `▶ 다음 단원`(그 과목의 바로 다음 단원이 있으면 · dailyPrevNextUnit).
 *       누르면 과목 · 대단원 탭 · 단원 · 회차가 바로 선택되고 모달은 열린 채 유지 → ② 시험명 칸에 넣기 를 이어서 누를 수 있습니다.
 *       직전 시험지 이름을 해석할 수 없으면(자유 입력) 기존처럼 정적 표시만 합니다.
 *
 * v146 — 📝 일일테스트 PDF 기하 36쌍(72개) 추가 — 10과목 361쌍
 *   · DAILY_TEST_PDF_MAP 에 기하 18단원 36쌍을 더합니다
 *     (공통수학2 45 + 대수 34 + 중2-1 43 + 공통수학1 50 + 중2-2 33 + 중3-1 27 + 중3-2 17 + 미적분1 44 + 확률과통계 32 + 기하 36 = 361쌍).
 *   · 회차 — 기하 18단원 모두 2회씩((1)(B) · (2)(B)) — DAILY_TEST_EXTRA_ROUNDS 변경 없음(15줄 그대로).
 *   · 키 이름(교재목차 중단원 이름)과 드라이브 PDF 파일 이름이 같은 단원은 0101 포물선 · 0102 타원 · 0103 쌍곡선 · 0203 삼수선정리 · 0204 정사영 · 0205 공간좌표 · 0303 위치벡터 7단원,
 *     나머지 11단원은 공백 차이(`이차곡선의접선의방정식` · `직선과평면의위치관계` · `직선과평면이이루는각` · `구의방정식` · `벡터의뜻` · `벡터의실수배` · `벡터의성분` · `벡터의내적` 등)가 있어
 *     키는 앱 이름(dailyTestName)으로 두고 실제 PDF 파일 이름은 줄 끝 주석에 적었습니다.
 *   · 화면 전용(v146) — 서버(gs/) 변경 0 · 시트 변경 0.
 *
 * v153 — 📝 일일테스트 PDF 공통수학1 (C) 40쌍(80개) 연결 — 11과목 401쌍 · 유형 (B)/(C) 구분
 *   · DAILY_TEST_PDF_MAP 에 공통수학1 (C) 20단원 40쌍을 더합니다
 *     (공통수학2 45 + 대수 34 + 중2-1 43 + 공통수학1 90(B 50 + C 40) + 중2-2 33 + 중3-1 27 + 중3-2 17 + 미적분1 44 + 확률과통계 32 + 기하 36 = 401쌍).
 *   · (C) — 0101~0105(10쌍) · 0201~0211(22쌍) · 0301~0303(6쌍) · 0403(2쌍) · 20단원 모두 2회씩((1)(C) · (2)(C)) · 0401·0402 는 (C) 없음.
 *     키 = `공통수학1 코드.단원(회차)(C)` (dailyTestName(…, 'C') · 교재목차 중단원 이름 · 드라이브 파일 이름과 공백 차이가 있어 줄 끝 주석).
 *     0209·0211 은 (B) 1회차가 회차 번호 없는 `(B)` 이지만 (C) 는 `(1)(C)` · `(2)(C)` — dailyRoundBare 는 (B) 에만 적용.
 *   · 유형 — DAILY.type('B'|'C') · dailyKindNorm · dailyUnitHasC · dailySubjectHasC · dailyRoundsFor(subj, code, mid, kind) · dailyRoundLabel(…, kind) · dailyTestName(…, kind)
 *     · ① 시험지 선택에 `유형` 줄(#dailyKinds · (C) PDF 가 있는 과목에서만 보임 — 지금은 공통수학1) · `(B) 베이직` · `(C) 상위`
 *     · (C) 가 없는 단원(0401·0402)은 (C) 칩 잠금 · (C) 를 보다 (C) 없는 단원을 누르면 (B) 로 안내 · (C) 모드에서는 (C) 없는 단원을 흐리게
 *     · 단원 목록에 (C) 가 있는 단원은 작은 `C` 배지(.dcc) · 회차 버튼 `(1)(C)` `(2)(C)`(주황 톤 .drd.ctype) · 선택한 시험지 카드에 유형 배지 .dnk · 검색 결과에도 `C` 배지
 *     · 직전 시험지(dailyParseTestName)도 (C) 이름을 읽어 ▶ 다음 회차·▶ 다음 단원이 같은 유형으로 이어집니다 · 이 기기 최근 선택(rec·last)에 kind 저장.
 *   · 🖨️ 인쇄 이름 자동 스탬프(v150) — (C) 40개 시험지 PDF 1페이지 머리표 「이름」 칸 실측 결과가 (B) 표준 서식과 같은 좌표(중심 432.10, 746.27 · dailyNameBox 가 매번 실측)라
 *     좌표 코드 변경 없이 그대로 찍힙니다(40/40 실측 · 이름 라벨 오른쪽 빈칸).
 *   · 화면 전용(v153) — 서버(gs/) 변경 0 · 시트 변경 0 · 원본 PDF 무변경.
 *
 * v154 — 🖨️ 일일테스트 인쇄 1페이지 「날짜」 칸에 수업 날짜(월 / 일) 자동으로 찍기 (v150 이름 스탬프 확장)
 *   · 지금 화면에서 고른 수업 날짜(S.date · 'YYYY-MM-DD')를 1페이지 머리표 오른쪽 위 「날짜」 칸에 `월 / 일` 로 나눠 찍습니다.
 *   · 서식 — 머리표 벡터 선 실측 상자(dailyNameBox)의 비율(nameW · dateW · rowH)로 전 과목 401개 시험지 PDF(11과목 401쌍)에서 확인한
 *     4가지 ClassIQ 서식(DAILY_DATE_TPL) 중 하나를 알아내 인쇄된 `/` 와 「날짜」 라벨의 자리를 얻습니다.
 *       표준 321개(공통수학1 (B)·(C) · 기하 · 미적분1 · 중2-1 · 중2-2 · 중3-1 · 중3-2 · 확률과통계) · 공통수학2 45개 · 대수 34개 · 중3-1 0201(3) 1개.
 *   · 배치 — `/` 를 덮지 않고 왼쪽 빈칸 끝에 월(M), `/` 오른쪽에 일(D)을 같은 글자 크기로(예: `1 / 1` · `12 / 31`).
 *       오른쪽 여백이 좁으면(표준의 두 자리 일 · 대수) 글자를 칸 높이(최대 8.5pt · 글자 12pt)에 맞춘 뒤 가로로만 0.78 → 0.62 → 0.52배 순으로 줄여 맞춥니다.
 *       서식을 모르거나 자리가 모자라면 `M/D` 를 날짜 칸 빈칸 가운데에 찍는 안전 폴백. 날짜 단계가 실패해도 이름 스탬프·인쇄는 그대로입니다.
 *   · 모달 ③ 체크박스 문구 `☑ {학생} 이름·1/1 날짜 찍어 인쇄`(기본 ON 유지 · 끄면 둘 다 안 찍음) · 성공 토스트 `🖨️ {학생} 이름·1/1 날짜를 찍어 인쇄 창을 열었습니다.`
 *   · 화면 전용(v154) — 서버(gs/) 변경 0 · 시트 변경 0 · 원본 Drive PDF 무변경.
 */

/* ═══════════════════════════════════════════════════════════════════════════
 * DAILY_TEST_PDF_MAP — 일일테스트 시험지 · 해설지 PDF Drive File ID 맵 (v154)
 *   · 키  = 시험지 이름 `과목 코드.단원(회차)(B)` · (C) 는 `과목 코드.단원(회차)(C)` (dailyTestName 이 만드는 이름 · v153)
 *   · 값  = { id: 시험지 PDF File ID, sol: _해설지.pdf File ID }
 *           Google Drive 주소 `…/file/d/<ID>/view` 의 그 부분
 *   · 2026-12-28 드라이브 `_00.일일테스트` 안 과목별 PDF 폴더를 전수 스캔해 채웠습니다.
 *     1) 2026-12-28 오전 5과목 — 공통수학2 45쌍 · 대수 34쌍 · 중3-1 27쌍 · 중3-2 17쌍 · 중2-1 43쌍 = 166쌍
 *     2) v132 2026-12-28 16:28 KST `_00.일일테스트/공통수학1 일일테스트 PDF` 전수(96 PDF · 48쌍 · 중복 0 · 짝 누락 0) —
 *        공통수학1 22단원 48쌍. 합계 6과목 214쌍(시험지 + _해설지 한 쌍씩).
 *     3) v133 2026-12-28 17:01 KST `_00.일일테스트/중2-2 일일테스트 PDF` 전수(66 PDF · 33쌍 · 중복 0 · 짝 누락 0) —
 *        중2-2 16단원 33쌍. 합계 7과목 247쌍(시험지 + _해설지 한 쌍씩).
 *     4) v136 2026-12-29 07:57 KST `_00.일일테스트/미적분1 일일테스트 PDF`(폴더 ID 17lxd5H-30XbZxvE-C7VhIMAlIGKgmovu) 전수
 *        (88 PDF · 44쌍 · 중복 0 · 짝 누락 0 · `레거시` 폴더 1개 제외) — 미적분1 22단원 44쌍. 합계 8과목 291쌍(시험지 + _해설지 한 쌍씩).
 *     5) v137 2026-12-29 08:33 KST `_00.일일테스트/공통수학1 일일테스트 PDF`(폴더 ID 1PzKTOPxURdcbSDari2edEMZJhRuiDpAs) 에 2회차 4 PDF 추가 —
 *        공통수학1 0209.일차부등식(2)(B) · 0211.연립이차부등식(2)(B) 2쌍(0209 2쌍 · 0211 2쌍 · 공통수학1 50쌍). 합계 8과목 293쌍.
 *        · 1회차 키는 회차 번호 없는 `(B)` 그대로(`공통수학1 0209.일차부등식(B)` · `0211.연립이차부등식(B)`) · 2회차는 `(2)(B)`.
 *     6) v138 2026-12-29 10:44 KST `_00.일일테스트/확률과통계 일일테스트 PDF`(폴더 ID 1RZHdzlo8eVLYoqp9YqCsOYH3OknJRUxg) 전수
 *        (64 PDF · 32쌍 · 중복 0 · 짝 누락 0 · `레거시` 폴더 1개 제외) — 확률과통계 16단원 32쌍. 합계 9과목 325쌍(시험지 + _해설지 한 쌍씩).
 *        · 16단원 모두 2회씩((1)(B) · (2)(B)) · 0201 은 교재목차 이름 `시행과 사건 · 확률의 뜻`, 드라이브 파일 이름 `시행과사건·확률의뜻`(키 = 앱 이름).
 *     7) v139 2026-12-29 11:18 KST `_00.일일테스트/확률과통계 일일테스트 PDF` — `확률과통계 0305.모집단과표본(2)(B).pdf` 오류 수정 후 재업로드본으로 시험지 PDF ID 1건 교체.
 *        기존 1uPm-f4MI3983nKvwdi_61T_xH8K3w2sw 는 `레거시` 폴더로 이동 · 새 ID 1q_G9p0kSRb5IeDmsSidXCT9X52CtTzWN(65,466B) · 해설지 1m-j2a75oUnw6C96czfii9aCm8_tiLzSx 그대로 · 325쌍 그대로.
 *     8) v146 2026-12-30 08:56 KST `_00.일일테스트/기하 일일테스트 PDF`(폴더 ID 12XnlQEWmj6gEDDKppJcIe0OLIvx3UIzy) 전수
 *        (72 PDF · 36쌍 · 중복 0 · 짝 누락 0 · `레거시` 폴더 1개 제외) — 기하 18단원 36쌍. 합계 10과목 361쌍(시험지 + _해설지 한 쌍씩).
 *        · 18단원 모두 2회씩((1)(B) · (2)(B)) · 0101 포물선 · 0102 타원 · 0103 쌍곡선 · 0203 삼수선정리 · 0204 정사영 · 0205 공간좌표 · 0303 위치벡터 7단원은 교재목차 이름과 드라이브 파일 이름이 같고, 나머지 11단원은 공백 차이(키 = 앱 이름).
 *     9) v153 2027-01-01 13:45 KST `_00.일일테스트/공통수학1 일일테스트 PDF`(폴더 ID 1PzKTOPxURdcbSDari2edEMZJhRuiDpAs) — 새 (C) 80 PDF · 40쌍(시험지 + _해설지 · 중복 0 · 짝 누락 0)
 *        공통수학1 20단원 40쌍 — 0101~0105(10쌍) · 0201~0211(22쌍) · 0301~0303(6쌍) · 0403(2쌍). 합계 11과목 401쌍(공통수학1 90쌍 = (B) 50 + (C) 40).
 *        · (C) 20단원 모두 2회씩((1)(C) · (2)(C)) · 0401 행렬의 뜻 · 0402 행렬의 덧셈과 뺄셈, 실수배는 (C) 없음(제작 보류).
 *        · 키는 앱 이름(dailyTestName) — 드라이브 파일 이름과 공백 차이(`다항식의연산` · `이차방정식의풀이` 등)가 있어 줄 끝 주석에 적었습니다.
 *     · 미적분1 — 22단원 모두 2회씩((1)(B) · (2)(B)). PDF 파일 이름은 공백이 없는 곳이 많아(`함수의극한` · `도함수의활용` · `정적분으로정의된함수` …
 *       · 0302.정적분(1)(1)(B) · 0303.정적분(2)(1)(B) 처럼 괄호 중첩 포함) 키는 앱 이름(dailyTestName)으로 두고 줄 끝 주석에 PDF 파일 이름을 적었습니다.
 *       0210 은 교재목차 이름이 `절댓값 그래프와 속도와 가속도`, 드라이브 파일 이름이 `속도와가속도` 로 다릅니다(키 = 앱 이름).
 *     · 중2-2 — 0501 경우의 수만 3회((1)(B)~(3)(B)), 나머지 15단원은 2회씩. 파일 이름이 앱 이름과 모두 같습니다.
 *     · 공통수학1 — 0103 항등식 3회 · 0104 나머지정리와 인수정리 4회 · 0105 인수분해 3회 · 0201 복소수 4회.
 *       0209 일차부등식 · 0211 연립이차부등식은 1회차 시험지 이름이 회차 번호 없는 `(B)`(`공통수학1 0209.일차부등식(B).pdf` · `공통수학1 0211.연립이차부등식(B).pdf`)
 *       라 1회차는 `(B)` 키(DAILY_TEST_EXTRA_ROUNDS 값 1) · v137 더한 2회차는 `(2)(B)` 키로 연결합니다.
 *       나머지 단원은 2회씩. 드라이브 파일 이름은 공백이 없는 경우가 많아(`다항식의계산` · `이차방정식의풀이` · `이차함수의최대최소` 등)
 *       키는 앱 이름(dailyTestName)으로 두고, 실제 PDF 파일 이름은 줄 끝 주석에 적었습니다.
 *     · 확률과통계 — 16단원 모두 2회씩((1)(B) · (2)(B)). 0101 중복순열 · 0103 중복조합 · 0104 이항정리 · 0203 조건부확률 · 0302 이항분포 5단원은
 *       앱 이름과 드라이브 파일 이름이 같고, 나머지 11단원은 공백·가운뎃점 차이(`같은것이있는순열` · `이항계수의성질` · `시행과사건·확률의뜻` ·
 *       `이산확률변수의확률분포` · `이항분포와정규분포의관계` · `모평균과모비율의추정` 등)가 있어 줄 끝 주석에 PDF 파일 이름을 적었습니다.
 *     · 기하 — 18단원 모두 2회씩((1)(B) · (2)(B)). 0101 포물선 · 0102 타원 · 0103 쌍곡선 · 0203 삼수선정리 · 0204 정사영 · 0205 공간좌표 · 0303 위치벡터 7단원은
 *       앱 이름과 드라이브 파일 이름이 같고, 나머지 11단원은 공백 차이(`이차곡선의접선의방정식` · `직선과평면의위치관계` · `직선과평면이이루는각` · `구의방정식` · `벡터의뜻` · `벡터의실수배` · `벡터의성분` · `벡터의내적` 등)가 있어 줄 끝 주석에 PDF 파일 이름을 적었습니다.
 *     · 공통수학1 (C) — 20단원 40쌍 · 모두 (1)(C) · (2)(C) 2회씩 · 0401·0402 없음 · 0209·0211 도 (C) 는 회차 번호 있는 `(1)(C)` · `(2)(C)`.
 *       (B) 와 같은 교재목차 중단원 이름을 쓰고 회차 끝만 `(C)` — 드라이브 파일 이름은 공백이 없는 곳이 많아(`다항식의연산` · `나머지정리와인수정리` · `이차방정식의풀이` …) 줄 끝 주석에 적었습니다.
 *     · 대수는 같은 이름 PDF 가 두 번씩 올라와 있습니다 — 문제 1(0304(2)) · 해설지 4(0101(1)·0104(2)·0303(1)·0305(2)).
 *       둘 중 더 늦게 올라온 파일(2026-12-28 12:29 KST)을 씁니다. (페이지 수·내용 거의 같음)
 *     · v130 — 현님이 2026-12-28 15:53~15:56 KST 에 대수 5건을 새 파일로 교체해 그 Drive File ID 로 갱신했습니다
 *       (해설지 4: 0101.지수(1) · 0104.상용로그(2) · 0303.삼각함수의 그래프(1) · 0305.사인법칙과 코사인법칙(2) / 시험지 1: 0304.삼각방정식과 부등식(2)).
 *       나머지 29쌍 · 다른 과목 · 총 166쌍 그대로입니다.
 *     · 중3-1 0201.다항식의 곱셈(3)(B) 은 2026-12-28 14:01 KST 에 드라이브에 올라와 v128 에서 연결했습니다(ClassIQ 27종 = 27쌍 완주).
 *     · 중3-1 0103·0104·0301·0302·0401·0402 여섯 단원은 교재목차 중단원 이름에 뒤 설명이 붙어 있어
 *       (`근호를 포함한 식의 계산(1) 곱셈과 나눗셈`) 앱 시험지 이름과 드라이브 PDF 파일 이름
 *       (`중3-1 0103.근호를 포함한 식의 계산(1)(1)(B).pdf`) 이 다릅니다. 조회는 앱 이름(dailyTestName)으로 하므로
 *       키는 앱 이름으로 두고, 실제 PDF 파일 이름은 그 줄 끝 주석에 적었습니다.
 *     · 중2-1 은 2026-12-28 13:08 KST 에 43쌍(86 PDF · 18단원)이 다 올라와 v127 에서 연결했습니다.
 *       드라이브 파일 이름은 0101~0204 는 끝에 `(B)` 가 없고, 0104·0203 은 `·` 대신 `.`, 0204 는
 *       `일차부등식의 활용(2)`, 0302 는 `풀이(대입법·가감법)`(띄어쓰기 없음) 처럼 교재목차 이름과 다릅니다.
 *       (0301~0405 는 `(B)` 가 있음) — 키는 앱 이름으로 두고, 실제 PDF 파일 이름은 줄 끝 주석에 적었습니다.
 *   · 이 맵에 없는 과목·회차는 지금처럼 `📄 PDF 대기` 로 보입니다(한컴 PDF 업로드 후 연결).
 * ═══════════════════════════════════════════════════════════════════════════ */
var DAILY_TEST_PDF_MAP = {
  '공통수학2 0101.두 점 사이의 거리(1)(B)': { id: '1BB-Ul4ZP0LkCurdBg0ja30dnAQJ0H1gI', sol: '1qd7ceOetd1rdzYsY3cg7GAk_MWhIh3tB' },
  '공통수학2 0101.두 점 사이의 거리(2)(B)': { id: '1Hh8-TpxYL3ZclCwqUk1h_Qy-3KtbSXRZ', sol: '1KGNWk4tOgGqa4jutIyDnYfaAmZGybOWN' },
  '공통수학2 0102.선분의 내분점과 외분점(1)(B)': { id: '1fU9MGg0nqxV_pu9PmryW1gxMfcvc4YWx', sol: '1zq9k8yi8Jxq7rvbodL46kVc220erS52P' },
  '공통수학2 0102.선분의 내분점과 외분점(2)(B)': { id: '1FbGK3QmfWKIz5s_-nCPPhi5AWmEveTLk', sol: '1E89XgOrqyfaUMW5NlmExpqQhQ-qRi1nA' },
  '공통수학2 0103.직선의 방정식(1)(1)(B)': { id: '1CXdOjJZbcP0iFj5MnsaASp3mIPt9stnU', sol: '1YM6uZxLNqGYevlY5iJCpDnDv5I7N3BWU' },
  '공통수학2 0103.직선의 방정식(1)(2)(B)': { id: '1b4Z1uOg7d8DiTnFJvfq25e-Ol2VXyEcH', sol: '1Fy0HHC1TklU-aGn1lm8fmDCpRfdQlq4x' },
  '공통수학2 0104.직선의 방정식(2)(1)(B)': { id: '1PlU_-2rV1dIR2XRtqzcPXCJ-ftALacVg', sol: '1D0jimv5skdrvB3qCXLo-7ObPfpytO1V0' },
  '공통수학2 0104.직선의 방정식(2)(2)(B)': { id: '1XL4AkCzmjANF-IvtCOH5vBmE4Sw2bd_t', sol: '1q91QreXcWcOZI_2hqjH2IO177NYPYNLi' },
  '공통수학2 0105.원의 방정식(1)(1)(B)': { id: '1H61VXITOCZpTEuNq51BN3zk8DEgsUR4X', sol: '1Fu0sSzbVdRIu73ybrrV4Ck6VMToWM7XN' },
  '공통수학2 0105.원의 방정식(1)(2)(B)': { id: '1dmcvTpBkp1aKzFWonYGK3rNQ8pocxvmg', sol: '1Cuy-FOLPLDdDRKaDH1RnzP9KPKmlyw9Y' },
  '공통수학2 0106.원의 방정식(2)(1)(B)': { id: '18lqDq9qDHDTjpW05wSiGIKqD3S4FyV5z', sol: '18-zjFPDsQ5uUSXi33kct3hQSRzeE0D4O' },
  '공통수학2 0106.원의 방정식(2)(2)(B)': { id: '11d9ZDybC6QJvCV7KNXfGRQoXKbF7v-j1', sol: '1sItRH3VUc8o_ELVB379PHMszUNitacCI' },
  '공통수학2 0107.원의 접선의 방정식(1)(B)': { id: '1WrALXUUm71MwAJys7z4r3itAHxU0EWms', sol: '1tR--Jda2IENr9W0ttoepO25MYcSAEjCa' },
  '공통수학2 0107.원의 접선의 방정식(2)(B)': { id: '1TbBMM8sRfwUEJDSFpbRUhITyk-GR6_0f', sol: '1gomSRPzSZGDqPfSNxakmbAs_T5OtoFrp' },
  '공통수학2 0108.도형의 이동(1) 평행이동(1)(B)': { id: '1gKDZZdD5FwBjtiJxG3XfNy1u8o9IfYmt', sol: '1-M-E1adcjIvPcyIXy1lgjVrNI_b8qYdT' },
  '공통수학2 0108.도형의 이동(1) 평행이동(2)(B)': { id: '1g0ZxNnLSvS8CDFBe7dtqCErSZEgawEi3', sol: '19J6Mr8OC2kQyazbARfhCSr9zyxBq_J-g' },
  '공통수학2 0109.도형의 이동(2) 대칭이동(1)(B)': { id: '1WzXoJC65PUgYRPMcOI0vtDC2Pm3yHRib', sol: '1dPvUKjsDN3-r9-cjWbNA9NtbFAi3umep' },
  '공통수학2 0109.도형의 이동(2) 대칭이동(2)(B)': { id: '1RHfyhu54Vk2gl-QX_x0YoBeLT2jtCNtp', sol: '1kIQpx_KyX-HxDR2c0lXL12c5q-t6akBD' },
  '공통수학2 0201.집합의 뜻(1)(B)': { id: '14qF7cmRhDo3DvAFVfrt5SwRTlFNd8HZm', sol: '1Q-Ec71T4zXGEdeNd4UPj3oihO2ZYfwsK' },
  '공통수학2 0201.집합의 뜻(2)(B)': { id: '1C8OsidQi55LBnCK00YHoQnk0IjyYvTc_', sol: '1sl-cCdDfCn5wa19jE3w7J3VjSrK_o8kS' },
  '공통수학2 0202.집합 사이의 포함관계(1)(B)': { id: '1gxdbtAhzEoMb7HlSrKqDm4IriEh-iEhD', sol: '1K_1-b6YlzmFOUXk5XSPiiAbf6h6LSyF3' },
  '공통수학2 0202.집합 사이의 포함관계(2)(B)': { id: '1QoxujiqUZ-WXqo_-gGYnIRkuP-K-zCs4', sol: '1-Vd-EPaq_1sHz08vTrzqfEKJT2ldYPNx' },
  '공통수학2 0203.집합의 연산(1)(B)': { id: '1QQU1XfgxnCgbfu2lrEHN40lXJq4Qtb7V', sol: '1jiE-AQgqafrw6TfBDAizglEZXd-LlVVh' },
  '공통수학2 0203.집합의 연산(2)(B)': { id: '1tto4PsGhRkT1YX6RwJLqQJ1JlRdEAK8x', sol: '1_f2fsHc00sbqsGCJHeziL_IodSHXbIS9' },
  '공통수학2 0203.집합의 연산(3)(B)': { id: '19g4btwZdBL3n6Deffbz9dPIUFDOVAFNa', sol: '1Y0ABrJUiUOgrtG5PsaQibX9MzIsU-P4M' },
  '공통수학2 0204.명제와 조건(1)(B)': { id: '1Fp4I42n7tUECqVSJ_9BT0wvATPYeSMU7', sol: '1ff9lQ41QW1AjZ4tQiD5fB1lV-h0VzNCo' },
  '공통수학2 0204.명제와 조건(2)(B)': { id: '1OjAoZ3I4V0RbQg8zI1Z8QDea46as3y_y', sol: '1RQ0Gmde6mbrN4yLH7tcTmIkyJSLCNxQZ' },
  '공통수학2 0205.명제 사이의 관계(1)(B)': { id: '1XtLKDS98SD6eCRs76Pbt1Jr2B8Vh7nHK', sol: '1h6M75aIKkx4by__WyKBUpL3F0aLgnkpZ' },
  '공통수학2 0205.명제 사이의 관계(2)(B)': { id: '1Yxq8IcmVydT1TJKwwR3gfJmOu-BXuI-N', sol: '1BLnP8bdxg3DEUnxZRC62oT1OK36dPLmr' },
  '공통수학2 0206.명제의 증명과 절대부등식(1)(B)': { id: '1jRc8DZlMx-jFq-0p-MfWbswlMNqL81aO', sol: '13eSAfb2bE53TeZJ201Hik9kRejxWkhAz' },
  '공통수학2 0206.명제의 증명과 절대부등식(2)(B)': { id: '1WPEJWX7XA267T1vD9_lVTu_-gYN0ntCz', sol: '1GVKxsW2UWU7KM2uMidAQAdD0qaI3Pt_O' },
  '공통수학2 0301.함수(1)(B)': { id: '1koH5oIYXpYCniikgbWIRItlt0qGUjcWd', sol: '1rg34TG-mY5FYp5xJPao9ubz6QtBSutiz' },
  '공통수학2 0301.함수(2)(B)': { id: '16EyXLzH_MnZU0rdjePqnYlfwNedPyTA6', sol: '12pi5N_k3OmuyKP2xI82IbkrpVc4h0Pw1' },
  '공통수학2 0302.합성함수(1)(B)': { id: '1nwsQq96_5w_5j9EO3OCfP_pmhgTG8keD', sol: '1JC5ACiE1UiRDZ063jSheb2V1Q4zSuJJp' },
  '공통수학2 0302.합성함수(2)(B)': { id: '1owUCwU-XYGVF5GA-hqP5kIk12v7W5UC2', sol: '1w_7sauDq3fzr4gRa5T9U03kEa_-Vdpar' },
  '공통수학2 0303.역함수(1)(B)': { id: '1hXSlc69M1q_aQDs4Xis_-faeDM2rUVv9', sol: '1rqjTpNbJQQgSNBiUpf5R3HdUZFuD_Rw5' },
  '공통수학2 0303.역함수(2)(B)': { id: '1ESSDHC7S-uV7SPJaVVpkJozH2UUPk4IK', sol: '1JE6jAjweoqt0dCr6ggZ4UCjNbwJuaFpT' },
  '공통수학2 0304.여러 가지 함수의 그래프(1)(B)': { id: '1WHQQ9TmfGfgn-VlcAnssIac1jRtxlesy', sol: '1dt19vAdSM2Dv8FuS0AfLR4SIZIQTQrY7' },
  '공통수학2 0304.여러 가지 함수의 그래프(2)(B)': { id: '16asODVZN6NcSUxHbzwXIQtcPfyXIXZ2J', sol: '1J246uFtOaS0H2w3xRT_bmERIXlnR2Cvc' },
  '공통수학2 0305.유리식과 무리식(1)(B)': { id: '1jDRPo_mrhtEdlnPxFFB43y6GM2rAVyAN', sol: '1o-cIQRiNaAfLsfU_DiT6Ti0UEXpZQTJE' },
  '공통수학2 0305.유리식과 무리식(2)(B)': { id: '1l2C0RWhS8IBtrpRXrvTBRtcwi4gs7ifs', sol: '1BFBphhQjKrHDV2kC_M6hxL2YdSDH-nNr' },
  '공통수학2 0306.유리함수(1)(B)': { id: '1Fye2ft7j-lhsdNf7Tj-wZqf7-Uyq1YMJ', sol: '1cYMLdx8wA7rGDHZO_bEtlyFx3efCm8JX' },
  '공통수학2 0306.유리함수(2)(B)': { id: '1X26mcVXe6hcEigaM-EIgjfnu3lyHfnnC', sol: '1C6m9yV2J08XaEmu_LwgY5MUz74Hp-0gv' },
  '공통수학2 0307.무리함수(1)(B)': { id: '1oJC-dJ0rthOC3CffrDZrNPI9N5jYGksZ', sol: '1CicKj3AyHoETit43Tb7z4CsAoQqqxUh5' },
  '공통수학2 0307.무리함수(2)(B)': { id: '1MiqNFOJZv1mVhKQcdHeIA1CpovRKLoTy', sol: '1QWw0J4vMBheOQmTQKWkrsITvQfD0kuuv' },
  '대수 0101.지수(1)(B)': { id: '1VQoSXpIwpCHiqXtsRHwoamjqurUCzVTf', sol: '1A-jyQJmxVnXx2aDyFL_B4YAFgSeo7abJ' },   // v130 — 해설지 교체(15:53~15:56 KST)
  '대수 0101.지수(2)(B)': { id: '1y0EL2XOmzAnBDdkX1nuw8kGYPE1kiQwe', sol: '18iW4pH0YqarrnsU5CdpVZzUZpnvfUpJH' },
  '대수 0102.지수의 확장(1)(B)': { id: '1uf7JuvDMRNS1L4rZyrBI7XYECTdCQYME', sol: '1BrxJAplh4hyQORQh4NHga75G5tZIWd8i' },
  '대수 0102.지수의 확장(2)(B)': { id: '1ryhmT5t0UBnFuPYqApC6hMtJphgMzXte', sol: '1yBxB8yGYZdHqvkE5zKJyn9Dwh_Oroo-h' },
  '대수 0103.로그(1)(B)': { id: '1I-A-YBcJ7XA5KVZZphxiAmfLHXqt4LFg', sol: '10hu56yzDSxaEymYq6-UTW9ZuxUeMLrmv' },
  '대수 0103.로그(2)(B)': { id: '107A56Sr4aQj1i19-jA_PMgXjSTBO7Jw-', sol: '12waF6HpXHzwkPyi5Bnqr4xmVXYZt61Kl' },
  '대수 0104.상용로그(1)(B)': { id: '1MGEbBnZUx6Z_cw7xEf05WaYieGXZX6XU', sol: '1UhlkBAmkJIK0ZkiHfyVHOdv0qqg3jMDE' },
  '대수 0104.상용로그(2)(B)': { id: '1lsZei8hjELrxIWbUxrFT1nzLX7WX2TpT', sol: '1JgkOIlX1l8r93LHOc-IkoHk7CLBKTjK4' },   // v130 — 해설지 교체(15:53~15:56 KST)
  '대수 0201.지수함수(1)(B)': { id: '1EJQUBo9c_YJaG_0nCPnQxUqe2CwGfTqz', sol: '1I_QMeVUSoXKcmUt-k3arj99IaTT0TCKJ' },
  '대수 0201.지수함수(2)(B)': { id: '1A6WvVJlBX1HlLq0lHtoMEjQOau09R1qL', sol: '1Ryw8hmjtPZvxdRRWPg52SGZOT8s8IHL6' },
  '대수 0202.로그함수(1)(B)': { id: '1q-YiqrChsxl3m3J-vPqLCDgNHTdBPdho', sol: '1bJiGKktdFkZbQmBcQFKH4TMRyfRvLFll' },
  '대수 0202.로그함수(2)(B)': { id: '1j_S8i2rYWDNHXdyouiLlucLCW524msPN', sol: '1qK0D_NMXNzj4iiLanzF0ihV309EoT9xp' },
  '대수 0203.지수방정식과 부등식(1)(B)': { id: '1FGF5yMCM-dIDkebXqbjCYpYu7g9UuU5O', sol: '14FnN_yoQa8rmIAN7bFqG0ipvzvBAHDrK' },
  '대수 0203.지수방정식과 부등식(2)(B)': { id: '12V_olNUOb569K5roRuoLC3nA80OrM7aa', sol: '185zqBEy0G4NNKGtHEivVpUkoHkGY2uCo' },
  '대수 0204.로그방정식과 부등식(1)(B)': { id: '1SuAZS0GMIHBmMqOID4KNP7VpLei_QhfP', sol: '1BluoRYX0OsCJDcV0F5_mAXHC-s1GyAx8' },
  '대수 0204.로그방정식과 부등식(2)(B)': { id: '1EUlmhGs9sSmLXbvff4i6K_2jlRsc4-up', sol: '1egcltNvbSi1Qv3J0i-ka6fr46Nza1-8P' },
  '대수 0301.일반각과 호도법(1)(B)': { id: '1Hxg2ov4bcE1Xurropy1Z_I8sRr30H4nP', sol: '1SKIl-qaRHMVldNCFk3-AwV00fZh1A5Kx' },
  '대수 0301.일반각과 호도법(2)(B)': { id: '1v8JRNe0EUuAqNN16ZPbFwDP297vqt8IV', sol: '1mqSM-e-pV7T155NdB8CR_whH9HeKRXM2' },
  '대수 0302.삼각함수의 뜻과 성질(1)(B)': { id: '1sxhgIgqP0bUCcKFvuNfD3qK7xdAEWvtD', sol: '1DjPsCItrM75kV-_4s-PC3RaRHppIeTgK' },
  '대수 0302.삼각함수의 뜻과 성질(2)(B)': { id: '1GlxjSLERcQK1L8H7wUqTE4euh_V9108o', sol: '1eMks1s1_miwBrG7XGe9uFyT5hPNh73Nh' },
  '대수 0303.삼각함수의 그래프(1)(B)': { id: '1gO_iJqCBnT7tN2g4Wyl86rBBYSgPhqbk', sol: '1js_-J_vPcGMy22Kf97jHKW5eCATeF8FD' },   // v130 — 해설지 교체(15:53~15:56 KST)
  '대수 0303.삼각함수의 그래프(2)(B)': { id: '1EWY9zuo7bmt8wkp2EaiN4aJpWCUAPfx8', sol: '1taq2uRNNjw4ak3h178izIJ0OV3x7M8ZE' },
  '대수 0304.삼각방정식과 부등식(1)(B)': { id: '1dEBU65rwHyUi7QRXPVj2epKbb6_QXw03', sol: '1SPLlnvEBYQmhkM50sAJGizPESlpgUFv7' },
  '대수 0304.삼각방정식과 부등식(2)(B)': { id: '1NkMv2F-AoPoHvmfFIqq7YqIYmenUGeiE', sol: '1bA37V7Y4iCBOo_xc0gQar2WnQzHXC8oS' },   // v130 — 시험지 교체(15:53~15:56 KST)
  '대수 0305.사인법칙과 코사인법칙(1)(B)': { id: '1iq89WVQr-t3qGpP-fgQV6KCQwoyLRe0J', sol: '1uwu5Z1z_acGHNL6dkLxKzdxEM6XdkHZw' },
  '대수 0305.사인법칙과 코사인법칙(2)(B)': { id: '1ikx13_BOjLU0igFO9lxNo2t1lMWOMvWm', sol: '1D2KU8BzHp7LZCT80BhpauNpqVyvYMbXW' },   // v130 — 해설지 교체(15:53~15:56 KST)
  '대수 0401.등차수열(1)(B)': { id: '11OhG-zuA2-Ox3o1hxmN6WtQjSBOqLSzT', sol: '1YYw1M5lpVQOBxvqoNQSC43dqG3V5ARv8' },
  '대수 0401.등차수열(2)(B)': { id: '1B8g1X28XV1SHm6kPYdOMegfdXBKpyBQg', sol: '1ZT6xHEH7vHHMX6MW2IlIESe2yppegEZs' },
  '대수 0402.등비수열(1)(B)': { id: '1bRNp1Eznga5gt6SZcDOYaZ-V_Lk8tNU3', sol: '1wSdtg1J-QYN53l2oINRWZHInJIOBNM__' },
  '대수 0402.등비수열(2)(B)': { id: '15whDqzphmUyZRL2Zz2q9-DfGi751P6ui', sol: '15P3MmToNdWNJX1atA-BL-ThUlgETE04-' },
  '대수 0403.수열의 합(1)(B)': { id: '1JT3qNZkUW_sRg5R24jHqD7dbNJYSDkRp', sol: '19cVH6BKKQ2GfRSBE6QrlBphvg77iN9w2' },
  '대수 0403.수열의 합(2)(B)': { id: '1dsV--rms3P1Y-AiJl_KMMSjTgRzmqbV1', sol: '1_iGXM1tIRpN3ifgVMZ_oJ6Pe8X387T0K' },
  '대수 0404.수열의 귀납적 정의(1)(B)': { id: '1xJ9-U2H9JvC_RjcGNVH1gtDVSdoaG-LP', sol: '1evmU4ZPsJLoMbBf8JMxHurm-JwHU33lm' },
  '대수 0404.수열의 귀납적 정의(2)(B)': { id: '1vZCQ8diPeH26uZ-KIJeJrkFntb3oqzMB', sol: '1qGuRAh1k-7mFpeH_XdwqFSCUteZE1zzl' },
  '중3-1 0101.제곱근의 뜻과 성질(1)(B)': { id: '18EDHUp0AgnhqqMKcdfLCl5baDCeBWoqE', sol: '1igZdDe1d4cfVNW5qaNH0WodCqqHr_Lzu' },
  '중3-1 0101.제곱근의 뜻과 성질(2)(B)': { id: '1URvr1b6CapTRUuqhV5WRE1uIA7lMIKhP', sol: '1GhqLin8N-hooCNL7ar3bMJnmXGny-BZC' },
  '중3-1 0102.무리수와 실수(1)(B)': { id: '19_KalFX4jApBUWb6X_T8Wx7tI_cOhfCk', sol: '1eAz0xExYPnw-5DmB5XhOZ2ndH7G1-aiU' },
  '중3-1 0102.무리수와 실수(2)(B)': { id: '1Dsgy8bE2g6ytfFfzTGIMEy949LvCWOr6', sol: '1Kk7pCg4ldkhghg3AMTRach9QVwgkR6Id' },
  '중3-1 0103.근호를 포함한 식의 계산(1) 곱셈과 나눗셈(1)(B)': { id: '1BJsYsEtchR5jDkr366WGxC-7s7oc23CW', sol: '13Jq6Mes8bWWuI3mXXa2LxWOmfH5q7FGW' },   // 드라이브 PDF 파일 이름: 중3-1 0103.근호를 포함한 식의 계산(1)(1)(B)
  '중3-1 0103.근호를 포함한 식의 계산(1) 곱셈과 나눗셈(2)(B)': { id: '17n8z710DnuKSCLdn4krEbAm_Zl-wXQe3', sol: '1EcmnPO3PQ5iTchRbsrWiUz2Qzrnmtg2h' },   // 드라이브 PDF 파일 이름: 중3-1 0103.근호를 포함한 식의 계산(1)(2)(B)
  '중3-1 0104.근호를 포함한 식의 계산(2) 덧셈과 뺄셈(1)(B)': { id: '1727ODUwC6q66yUNN1ZqK5HaQZt5tfH3B', sol: '1Fg8qWnVlEtrXNMIIl6EKTUVV8vk9c8F8' },   // 드라이브 PDF 파일 이름: 중3-1 0104.근호를 포함한 식의 계산(2)(1)(B)
  '중3-1 0104.근호를 포함한 식의 계산(2) 덧셈과 뺄셈(2)(B)': { id: '1QmcKnAYS9qkCJndwVjlZ-zf6y0mDfY98', sol: '1r-RLXRJGga6M15LfsQ2BP9R66rFMLaLL' },   // 드라이브 PDF 파일 이름: 중3-1 0104.근호를 포함한 식의 계산(2)(2)(B)
  '중3-1 0201.다항식의 곱셈(1)(B)': { id: '1N3CHq5kHyLfSLMgYLq2YKsZWSPrVUDXh', sol: '1z_Ps0nZLUar-t-q7s2WoprDgRL4vCnIR' },
  '중3-1 0201.다항식의 곱셈(2)(B)': { id: '1yVMkJEGVcsxVkRA6jwyi2JRDd-RMSK_g', sol: '1rDR6hzmE_NIvBYAJWXC8ug2S4MFi0o5W' },
  '중3-1 0201.다항식의 곱셈(3)(B)': { id: '1d1hUIQ4aBtH74OtI_ay1x0UbO_bNslMQ', sol: '1l-tRoUoQNHHnbZCcSG4Npr2Dl3_S-4yZ' },
  '중3-1 0202.인수분해(1)(1)(B)': { id: '1X4HMki35sqKjzM09NSmDWIzE4bNA4cRo', sol: '1rjYwKzv4pU5-UQeyovvwwKo-8b03U3h9' },
  '중3-1 0202.인수분해(1)(2)(B)': { id: '1NgiV0jWaC20BE7FdOp2MW0EfABbn8S_J', sol: '1H_doIHPWfoHB7zLlnl-aZ_kslZsvnr1r' },
  '중3-1 0203.인수분해(2)(1)(B)': { id: '1LAMEOHfX_sWygI45cL8AGU2z-w3fWWV1', sol: '1cIYUsPEXR2W0g1udW8wkwspRtN38KL-o' },
  '중3-1 0203.인수분해(2)(2)(B)': { id: '1my2aDFvmiIsg0N6_ykmyu05jrXaArmvh', sol: '1mrMdkc293l6R7IcrPKjnUWM5absmAAc6' },
  '중3-1 0301.이차방정식의 뜻과 풀이(1) 인수분해(1)(B)': { id: '1ASc6j6hiTibiPp1kgrFMr6VBPttP01lg', sol: '15OicFfs2G39FIwGaaG4mNXRUNZtOW33j' },   // 드라이브 PDF 파일 이름: 중3-1 0301.이차방정식의 뜻과 풀이(1)(1)(B)
  '중3-1 0301.이차방정식의 뜻과 풀이(1) 인수분해(2)(B)': { id: '1oqccHhC1QIe5JmTVZD3GAHr69VLn-U9j', sol: '1GATxnbFBkyXnmM6Tre0vtR0fiG_abXKn' },   // 드라이브 PDF 파일 이름: 중3-1 0301.이차방정식의 뜻과 풀이(1)(2)(B)
  '중3-1 0302.이차방정식의 풀이(2) 근의 공식과 판별식(1)(B)': { id: '1962xw4twwbKYcEALzKFpHKUu1SkiFWoZ', sol: '1rLfDe5LOV0cS2UbtJaxa45hJAnFMTMD5' },   // 드라이브 PDF 파일 이름: 중3-1 0302.이차방정식의 풀이(2)(1)(B)
  '중3-1 0302.이차방정식의 풀이(2) 근의 공식과 판별식(2)(B)': { id: '1grTSvLRV5DFTYS-T6saropCnWsSBc6Bv', sol: '1Y6JiltJvs9sRvjiI7vL2sftVackKmR7u' },   // 드라이브 PDF 파일 이름: 중3-1 0302.이차방정식의 풀이(2)(2)(B)
  '중3-1 0303.이차방정식의 활용(1)(B)': { id: '1z8-OV3EWsAi3qb2GyjkcH-PIQv7893N8', sol: '1eAl72Gz-Vg9_iAMiBNkan5ZuD53hP1Jb' },
  '중3-1 0303.이차방정식의 활용(2)(B)': { id: '1183YVR1HwMiEPpANBmGKgK-0kG-mlQgY', sol: '1H8lndNL7hL46BpKnEH88neFN__uXrubj' },
  '중3-1 0401.이차함수와 그 그래프(1) 표준형(1)(B)': { id: '1y9IdMvKlcD3kFS0KA43u_9Q1kOIZR36Y', sol: '1DmAr3DYbdPIJ4fniib3Jg8ZSAq6OdYPU' },   // 드라이브 PDF 파일 이름: 중3-1 0401.이차함수와 그 그래프(1)(1)(B)
  '중3-1 0401.이차함수와 그 그래프(1) 표준형(2)(B)': { id: '1nCR8aXVUJm-6GYuyhO9RD09jnAmZY2u0', sol: '1c_rBw8RISaBluOXh3LSrMq32eFHBIRke' },   // 드라이브 PDF 파일 이름: 중3-1 0401.이차함수와 그 그래프(1)(2)(B)
  '중3-1 0402.이차함수와 그 그래프(2) 일반형(1)(B)': { id: '1XO2tdgsXLR5dwaa4C9LK1yQvl5bKZJJO', sol: '1i_xr3fXuEvJxf6bch6n9T57brljOwQQk' },   // 드라이브 PDF 파일 이름: 중3-1 0402.이차함수와 그 그래프(2)(1)(B)
  '중3-1 0402.이차함수와 그 그래프(2) 일반형(2)(B)': { id: '1YAo1g9fCJAR1kVwYDvzslf7H4lWEfhzZ', sol: '11-d-Sh7Gogv6PUGQKAh6v164ubo4dIlg' },   // 드라이브 PDF 파일 이름: 중3-1 0402.이차함수와 그 그래프(2)(2)(B)
  '중3-1 0403.이차함수의 식 구하기와 활용(1)(B)': { id: '1BvK899NXewJJg3GiI_fsatlJzqt6JDTe', sol: '1kqjwOBsnhln7pHtEKJQZBfyIbbGncAFT' },
  '중3-1 0403.이차함수의 식 구하기와 활용(2)(B)': { id: '1wMm1j8_wHQejwG-5cbgonq0gKFWmsEAl', sol: '1ZRuQmBOk2qJQrfyjv5d8pTbmzXNFON8o' },
  '중3-2 0101.삼각비(1)(B)': { id: '1QdYnJ58MY2uFPYrKx559meuAYvoghIrt', sol: '1pBNW5xpuIuz_6mkbaRZru9hjHvmzzM3d' },
  '중3-2 0101.삼각비(2)(B)': { id: '1I01FPfYJSUt0b-qR3ndzMbCkigh1kJoG', sol: '1cc3L3dAt8HWcyn2CVnpWkLspcllMygy8' },
  '중3-2 0101.삼각비(3)(B)': { id: '1oyfL_YXM7FEl1ow6mlutH39CPmUBo2YJ', sol: '1rrs62jtr81w60AeRP-PHIaktKwU5b_z9' },
  '중3-2 0102.삼각비의 활용(1)(1)(B)': { id: '1xdIidFBFZHDyPOxCI5EZCdbh6-ph_R8z', sol: '1NAmJvR2C3y_3lptq2rlzcYE02wogCAQH' },
  '중3-2 0102.삼각비의 활용(1)(2)(B)': { id: '1u_ePihCM1x_fgJGpFI4hplPLsloPO061', sol: '1w4jj8qRxP_yPtjU4ymaaC4R1LqBVfhJP' },
  '중3-2 0103.삼각비의 활용(2)(1)(B)': { id: '1GRINZlmvIceT9Ac1Q_ZXUVGlfp8V0xOw', sol: '1_udHDZqdU9a2lHF3eFblu0A0NIYepwRT' },
  '중3-2 0103.삼각비의 활용(2)(2)(B)': { id: '1Iu_n5DGtigHxMKc9Fih8AFW4R3674kZz', sol: '1S74gmRIU055EVRiz9L0KzWhCE2TIamrM' },
  '중3-2 0201.원과 직선(1)(B)': { id: '17sO77AkUAszF2vLzfCWEWMDnOjV8lUjC', sol: '17BLKf9UdOQGCZT404pmcFHHcDSCemHVh' },
  '중3-2 0201.원과 직선(2)(B)': { id: '1hhtTzcBOXxmsDbnPFa81QtG9BY9ltIOv', sol: '1OZOSHFU9JiIJ34Ga4qsrDkcGhe_uzOrU' },
  '중3-2 0202.원주각(1)(B)': { id: '1iUWpjiJOeNJwlOq9Hl0e9v3_iV9gzUW0', sol: '135HPEaFF5KJK2IOwGjy4WzPyEkJfvpgn' },
  '중3-2 0202.원주각(2)(B)': { id: '10I8oSNqWE5sldhUnvvi4iYE1DnDCxFlg', sol: '1kCrlOopt2cV7AUVWlELrze8N2FvqHfXq' },
  '중3-2 0203.원주각의 활용(1)(B)': { id: '1aHvYpDXVCSbA0DjuDAzpgUV5SR7axiRs', sol: '1kfcZyffGevQgazWfgxYLfqErcYAbg7lj' },
  '중3-2 0203.원주각의 활용(2)(B)': { id: '1hujKc6xsafa7FN-tkvISa17Bdzc4Umsp', sol: '1vitGPpYLzgY2qzG-U9bEmX1B6LS7CU63' },
  '중3-2 0301.대푯값과 산포도(1)(B)': { id: '1sIb39hkP-KyjkeCLPfJBdLGrBHEuXGDQ', sol: '1C_loYfzynVx1eKcrdDIbvyL8347U6Lhi' },
  '중3-2 0301.대푯값과 산포도(2)(B)': { id: '1JFw7xTwhU1BEJfuzv4Yv3XhFAbIeRRXg', sol: '1m--Zyoq_CoOY3AP0FSaOBZDw7UFXcHVA' },
  '중3-2 0302.산점도와 상관관계(1)(B)': { id: '1VlKE1OsieW1p-3XtF4NDS3ZA7SUnmAu8', sol: '1zoJa7O7xn1PaEy-2pGPglNMIU1NVhdab' },
  '중3-2 0302.산점도와 상관관계(2)(B)': { id: '1TICe2FxA8FvFpb8qRRCyrZ6yJl3Yz4Rn', sol: '16nN1m0IfYnQyD_w0QANyupZ34BfLn-tV' },
  '중2-1 0101.유리수와 소수의 분류(1)(B)': { id: '1MWLmXs7f7vLvzyK3OhuAbFeBi80bYvf8', sol: '1Lo0UyEr47GFgL8lbVOwHcLkVyKjZpC68' },
  '중2-1 0101.유리수와 소수의 분류(2)(B)': { id: '12vRkaZhMq0vvwYDg8o3jaxIrwkkT7FhR', sol: '1az_JBd-X-2z5bEuQb8OgHboX5FELInjx' },
  '중2-1 0101.유리수와 소수의 분류(3)(B)': { id: '1yI4WkKoJok6en9La-Yl9Xau0hIWN7CgK', sol: '1sJoctd4Z6jgBP0fEP0VRJs8n-bZJPE2p' },
  '중2-1 0101.유리수와 소수의 분류(4)(B)': { id: '1tOv5fPiC_naXZPnMyjp9eb0fNzNoYW3r', sol: '1mbZlmLwsowEfspJGvPrCntNDf_WyBCBj' },
  '중2-1 0102.순환소수의 분수 변환과 계산(1)(B)': { id: '1C9YCNW2DMdYuhLIPlSymePFsfaRbt_4M', sol: '1HZM5Gy6G6wwcJjog5xi64_lFR20k6DFn' },
  '중2-1 0102.순환소수의 분수 변환과 계산(2)(B)': { id: '15NxFjCCxmfwgoyajqZbadehQDyhwO62S', sol: '1Z7Ti4byn2yVg8_hO5mG-CPxb0R0BzUpw' },
  '중2-1 0102.순환소수의 분수 변환과 계산(3)(B)': { id: '1Lm9T225mBmqinhxImBgxITLjQ6ifkmYh', sol: '1SuLbHaoC4NyGu6RxCzKjXVH_GD5IsRih' },
  '중2-1 0103.거듭제곱과 지수법칙(1)(B)': { id: '1iymgw10BA8yPzts7a2FqXkr0mx70YPy5', sol: '1BB9KH-rb9SfsitxIEhUvDjR9-9ljmero' },
  '중2-1 0103.거듭제곱과 지수법칙(2)(B)': { id: '1_yzHSxuZgufTAoYKX7GHau-U_E5Ad0eO', sol: '1PspJYDljBpH8lWLkX_jqoyVvPWaL8OuI' },
  '중2-1 0103.거듭제곱과 지수법칙(3)(B)': { id: '1dIPEKd9ZCZTwzgR9Vt4vNfmLDJu1QVIi', sol: '1m2_Dw0BR-bEzY_7783dvmqiVkcqbPd45' },
  '중2-1 0104.단항식의 계산과 자릿수·도형 활용(1)(B)': { id: '1ZDmYM7u5-ThX0o3eO-V4uHSz6KlFLs-k', sol: '1RGQKW42Alud2b5NofmTmpBcV02MXJah-' },   // 드라이브 PDF 파일 이름: 중2-1 0104.단항식의 계산과 자릿수.도형 활용(1)
  '중2-1 0104.단항식의 계산과 자릿수·도형 활용(2)(B)': { id: '13Uj90eFFn3BpPVHhx5j1veq14kEEmE3d', sol: '1wqWNfyvQBMsSzC_jiXtxF3crmjfCKC7p' },   // 드라이브 PDF 파일 이름: 중2-1 0104.단항식의 계산과 자릿수.도형 활용(2)
  '중2-1 0105.다항식의 계산과 식의 변형(1)(B)': { id: '1JZmF37Z5PO30Sm2Au-79d4H2E7rd3TGz', sol: '1bWst-CvBfWLNNEGh0wZf1Ss3jqp9jo_4' },
  '중2-1 0105.다항식의 계산과 식의 변형(2)(B)': { id: '1W_GtBUIhL4WqQQllH0Yj6i_ROK2XFo58', sol: '1Iv89yVdUkJ6N0ATedCai3-_5L0nMt9rb' },
  '중2-1 0105.다항식의 계산과 식의 변형(3)(B)': { id: '1MWvkcDsFEAuaEEUkMCh1FeEvhwclljts', sol: '1_htrI8HX26l4lTNy06_q2MWm7Sgc6OEA' },
  '중2-1 0105.다항식의 계산과 식의 변형(4)(B)': { id: '1pADL-B4o4OV2UC8u8GPHvnP35t7Avopk', sol: '1R0Kp_AQUMsjNnMqcIj5-_hdMuaW8wQyb' },
  '중2-1 0201.부등식의 성질과 일차부등식의 풀이(1)(B)': { id: '1bJf069IF2UHy-47LIQrNys1kmHMwmSOY', sol: '1QrzXhWhRs8jCl6SKLwC1P2R0BTl-HgS6' },
  '중2-1 0201.부등식의 성질과 일차부등식의 풀이(2)(B)': { id: '16aq5GM6FNNfe-dYx8HWF2mbV_juW7sk4', sol: '1_x5jMGqtZ7KY6VeJDo8Hf3qEzX2Vmrkl' },
  '중2-1 0202.일차부등식의 해 조건과 사칙연산 범위 심화(1)(B)': { id: '1fs-5NVEmeEtdyhVeDkBIJ_f6WUmryg8x', sol: '1OzFcAeHe5ZZ4R0ZTEv-_LmLKj2ABEUWC' },
  '중2-1 0202.일차부등식의 해 조건과 사칙연산 범위 심화(2)(B)': { id: '1BiQBS8ePVQILEKgiHSklY_64Y_gHHmw2', sol: '1Cm86i5lMaCDuAhZ0J85iphIRQmxV-E7B' },
  '중2-1 0203.일차부등식 활용(1) 수·개수·금액·비율·평균(1)(B)': { id: '1qXCP5iERlqQvaaRGDeDwjeAy0a0t5vKs', sol: '198hajc32ThQ1v3jthL5MmURC0Dn7PEk6' },   // 드라이브 PDF 파일 이름: 중2-1 0203.일차부등식 활용(1) 수.개수.금액.비율.평균(1)
  '중2-1 0203.일차부등식 활용(1) 수·개수·금액·비율·평균(2)(B)': { id: '1zO1AE23Q7sx4Ny1ztPGim7YJFRwOTTXu', sol: '1y51ksIDrvmP3KwxLl6u9A2GrcP3DQ48v' },   // 드라이브 PDF 파일 이름: 중2-1 0203.일차부등식 활용(1) 수.개수.금액.비율.평균(2)
  '중2-1 0204.일차부등식 활용(2) 거속시·농도·도형(1)(B)': { id: '1KdT7oUSsUPUd4ihZw7At6OVUNdE-Otaf', sol: '1DQdq7aE4hOhK5msd2CiGZXyAzhD-iTeB' },   // 드라이브 PDF 파일 이름: 중2-1 0204.일차부등식의 활용(2) 거속시.농도.도형(1)
  '중2-1 0204.일차부등식 활용(2) 거속시·농도·도형(2)(B)': { id: '1Wi76Zdsi-8q71jbrx17tzXFQoMzisXc5', sol: '1el4nrhceJs_9y4Sam0RMWxzZknv7NauO' },   // 드라이브 PDF 파일 이름: 중2-1 0204.일차부등식의 활용(2) 거속시.농도.도형(2)
  '중2-1 0301.미지수가 2개인 일차방정식과 연립방정식의 뜻(1)(B)': { id: '10VqKQLkXMUSGG3WGYiU6DXWV3l2cPYkO', sol: '1dDddurU7zDRaizMFkoWKW9ZSMctK1TD-' },   // 드라이브 PDF 파일 이름: 중2-1 0301.미지수가 2개인 일차방정식과 연립방정식의 뜻(1)(B)
  '중2-1 0301.미지수가 2개인 일차방정식과 연립방정식의 뜻(2)(B)': { id: '1zbq4BuCEkTpmXFZz0BDcAXeKY9JsPfu2', sol: '1q14K-6t9ga9W56I8S-FS4y9vtpxw7tAz' },   // 드라이브 PDF 파일 이름: 중2-1 0301.미지수가 2개인 일차방정식과 연립방정식의 뜻(2)(B)
  '중2-1 0302.연립일차방정식의 풀이 (대입법·가감법)(1)(B)': { id: '1vrrcYrKYVusRgCPqSDRGe_ELpXQTSraR', sol: '1ONVirOEA_eXJEnv5S6BOUCvjs1cVrdyC' },   // 드라이브 PDF 파일 이름: 중2-1 0302.연립일차방정식의 풀이(대입법·가감법)(1)(B)
  '중2-1 0302.연립일차방정식의 풀이 (대입법·가감법)(2)(B)': { id: '1rL7x67waD7BIjdlKmALPxtoMlbd8KCTr', sol: '1Jmy1TOHwcI51srOo2EMnypxeMxqBeAJ3' },   // 드라이브 PDF 파일 이름: 중2-1 0302.연립일차방정식의 풀이(대입법·가감법)(2)(B)
  '중2-1 0303.복잡한 연립방정식과 특수한 해(1)(B)': { id: '1bkIx3fR3F4XDLvZvKBYaA_xHJdSL7YIX', sol: '1j57JfU92BEw29F4_cmUhTH_XaQi3m94m' },   // 드라이브 PDF 파일 이름: 중2-1 0303.복잡한 연립방정식과 특수한 해(1)(B)
  '중2-1 0303.복잡한 연립방정식과 특수한 해(2)(B)': { id: '1nVoXw5lIOa5i4apmam-HrjdDp2mthpFQ', sol: '1ktyJi47IsDeDCFee9UTpbWF0OmbTqjIs' },   // 드라이브 PDF 파일 이름: 중2-1 0303.복잡한 연립방정식과 특수한 해(2)(B)
  '중2-1 0304.연립일차방정식의 활용(1)(B)': { id: '1C6pG-dnrGmb0jCRljzd8w4r19L_jeoun', sol: '1Ep5b2TJEna2a0njBU-WfFw0hOYiM87-8' },   // 드라이브 PDF 파일 이름: 중2-1 0304.연립일차방정식의 활용(1)(B)
  '중2-1 0304.연립일차방정식의 활용(2)(B)': { id: '1OegaCujgXADk5oDf5Q62XgXWeF--aM2y', sol: '1u2FMK2KB9kpQorkiSlPuc1Hmwmx-Os8d' },   // 드라이브 PDF 파일 이름: 중2-1 0304.연립일차방정식의 활용(2)(B)
  '중2-1 0304.연립일차방정식의 활용(3)(B)': { id: '1wxMdoejKK6cA_i9L5NkwFLeDHTFop8Ko', sol: '1w5aOTLSPFRcoqkO64v9OeCZ_r3aBspMM' },   // 드라이브 PDF 파일 이름: 중2-1 0304.연립일차방정식의 활용(3)(B)
  '중2-1 0401.함수와 일차함수의 뜻과 그래프(1)(B)': { id: '19DoEZD6UrHBGBQ3Hk50uhLWj0vZxUUt2', sol: '1NbCpZCzl-ZLfszvPtlCRT5ejbilfnb9A' },   // 드라이브 PDF 파일 이름: 중2-1 0401.함수와 일차함수의 뜻과 그래프(1)(B)
  '중2-1 0401.함수와 일차함수의 뜻과 그래프(2)(B)': { id: '19e2XfqVX5tzQ_iEYxb9mACCzr4wacsWv', sol: '1zEj_EaimmQKFPuSrj5ioL3Ku2Is2jOOY' },   // 드라이브 PDF 파일 이름: 중2-1 0401.함수와 일차함수의 뜻과 그래프(2)(B)
  '중2-1 0402.일차함수의 기울기·절편과 그래프의 성질(1)(B)': { id: '1aoqPv7lLqyTwIr-WvQzjFYTMoavYHPyw', sol: '16A000Vc3yB6bIC5bioNdTFGqlqgJjMuf' },   // 드라이브 PDF 파일 이름: 중2-1 0402.일차함수의 기울기·절편과 그래프의 성질(1)(B)
  '중2-1 0402.일차함수의 기울기·절편과 그래프의 성질(2)(B)': { id: '13YZOXllvhPNGRqXGuRy8F6XmIyYYG7pK', sol: '1dKv8uct2b5ZZmTpclokNvdg9fBAvZ6lJ' },   // 드라이브 PDF 파일 이름: 중2-1 0402.일차함수의 기울기·절편과 그래프의 성질(2)(B)
  '중2-1 0403.일차함수의 식 구하기와 활용(1)(B)': { id: '1fb_PkvEAQThH9bsuWMtM79DOigtmrqCh', sol: '1alWdTB08CVL6Kq9JdLcpAX5UIhbd-7U6' },   // 드라이브 PDF 파일 이름: 중2-1 0403.일차함수의 식 구하기와 활용(1)(B)
  '중2-1 0403.일차함수의 식 구하기와 활용(2)(B)': { id: '1K4XBXP-2c5qKnnJomST2nvKV6zxxgDRb', sol: '15ZMykmwkemI3_boE70dsQUsBpiKn-gB1' },   // 드라이브 PDF 파일 이름: 중2-1 0403.일차함수의 식 구하기와 활용(2)(B)
  '중2-1 0404.일차함수와 일차방정식의 관계(1)(B)': { id: '1-SJ7rUFXypa-VjumDzod9bd6qyNZMyeA', sol: '1rJT9ntBfp9P_xOAm8ndd5zDEgVKCscRt' },   // 드라이브 PDF 파일 이름: 중2-1 0404.일차함수와 일차방정식의 관계(1)(B)
  '중2-1 0404.일차함수와 일차방정식의 관계(2)(B)': { id: '1i6o6GsOAHwG2CQcAkeyqCv8nsymufNbA', sol: '1tajxX5w-4z0wR9B54Q7Dcwp759N91V7-' },   // 드라이브 PDF 파일 이름: 중2-1 0404.일차함수와 일차방정식의 관계(2)(B)
  '중2-1 0405.연립일차방정식의 해와 두 직선의 위치 관계(1)(B)': { id: '1F0zXEcRF-s6lEKZh968wUlAnuQEiQynq', sol: '1Kju9VUlgLiygVHvbHT1Usy7cZdSux23Z' },   // 드라이브 PDF 파일 이름: 중2-1 0405.연립일차방정식의 해와 두 직선의 위치 관계(1)(B)
  '중2-1 0405.연립일차방정식의 해와 두 직선의 위치 관계(2)(B)': { id: '1sIqmyqJevImoWEm0uHRKOBPjY-L2iLeq', sol: '1Vnf-A7kh7xbeAI9i0b6Quknb5MGT4-c7' },   // 드라이브 PDF 파일 이름: 중2-1 0405.연립일차방정식의 해와 두 직선의 위치 관계(2)(B)
  '공통수학1 0101.다항식의 계산(1)(B)': { id: '1aFzo0a-rw9xutP46RmLlHyHk25zaL1Be', sol: '19xZGifvXu3DFUi4SdqWKnSm_xRi5cLjl' },
  '공통수학1 0101.다항식의 계산(2)(B)': { id: '1iZPZZyCee-EDrolLNeBpyAXJPtTLTBxV', sol: '1T1dmT7WE48YcdNcBGDLxMIP0bYRdueVx' },
  '공통수학1 0102.다항식의 나눗셈(1)(B)': { id: '1pN0msDd2AvZUMCnO033n59_CwL--RS4G', sol: '1kwKKpue3-DwQNz87Gg5OVZ9ncFthRBIC' },
  '공통수학1 0102.다항식의 나눗셈(2)(B)': { id: '1bKpwO5ZpTTkcZArk0Y3e3-gIB4W3Zckb', sol: '1__XrD0qLFAk0nJFW1z10v6EdWRgaLZ8P' },
  '공통수학1 0103.항등식(1)(B)': { id: '1SL8KtaPcyjW5UQvLA-E0fw-yyFP0ZwLy', sol: '1vPvcUHf6B9clXdVK4HUzM7TiWuJjJJn7' },
  '공통수학1 0103.항등식(2)(B)': { id: '1d5WCgQhl0C3Ongd0ifQHBBTkYXDjWJmp', sol: '1yIAoDrIndOATM1HqdaWH02Ot9hfrIY6p' },
  '공통수학1 0103.항등식(3)(B)': { id: '1kocXJS5wXWChkDCNXC1FrJF96C7nl21f', sol: '1c0rhzPwjuTbBD-Mp1pKDsuyH0OcJr4aC' },
  '공통수학1 0104.나머지정리와 인수정리(1)(B)': { id: '1HoPKendJ9UPdyM73GM4lmKqDYzuUqbN0', sol: '1zltlT_mwXKH1_KIIBprlLnlioOrv7zcD' },   // 드라이브 파일 이름: 공통수학1 0104.나머지정리와인수정리(1)(B)
  '공통수학1 0104.나머지정리와 인수정리(2)(B)': { id: '1sy0JD-gRZQsJAqdKyiCj8mYId3NeDYCU', sol: '19Qu_lk7OEYQjNxlwx0-dt17qnxrMA6XB' },   // 드라이브 파일 이름: 공통수학1 0104.나머지정리와인수정리(2)(B)
  '공통수학1 0104.나머지정리와 인수정리(3)(B)': { id: '1VmeSNt6VlhjtmSVF1_ScZrSI8wtdwFR0', sol: '1oukpwLOKSPYJcezrerx15apr_cJ9B1H5' },   // 드라이브 파일 이름: 공통수학1 0104.나머지정리와인수정리(3)(B)
  '공통수학1 0104.나머지정리와 인수정리(4)(B)': { id: '12VSWG_LTr52pQW_5tYGiC0Cwvx9BgxXl', sol: '1RJ9w8j484j3kMH_CrxqVYmR61poYxnhX' },   // 드라이브 파일 이름: 공통수학1 0104.나머지정리와인수정리(4)(B)
  '공통수학1 0105.인수분해(1)(B)': { id: '131hoolQ-oWyVuhOfT73Qot7fueXua8oU', sol: '1zRi_rfzWN_gsXKknwWyEEGUhu5reNAZ6' },
  '공통수학1 0105.인수분해(2)(B)': { id: '1qUnNwzzFd1y402jM8YeEJSzLeqK6BU7I', sol: '1AUqhHgI_nuNZAR0IGqsJlyNjA5MegOfI' },
  '공통수학1 0105.인수분해(3)(B)': { id: '1I7nFdnmgc16vt0X9lhXqxpu7kLkl0HEz', sol: '1kNNTf2-gA2Vw2mC-7YTQEG3JSFEV3hjy' },
  '공통수학1 0201.복소수(1)(B)': { id: '1cc2hdqHSjQljx0WXcqJ-0oOe3IiJcGRp', sol: '1XIcFPqDRtK8o4b1NQ_A1PsUpFImdnNxg' },
  '공통수학1 0201.복소수(2)(B)': { id: '1YbBIlFtGLiAvb-ovlOBVjlSAlg74Kggz', sol: '155_acrYOLhGBCoTSpseEL5oWa1v0fzg1' },
  '공통수학1 0201.복소수(3)(B)': { id: '1MG0hz1EuQEp_WaNytUTJdgfboq9eSqxy', sol: '1O1s4KbhoyMf7mYxhh684lsbbiO_kcRwC' },
  '공통수학1 0201.복소수(4)(B)': { id: '1fvCqxTha3xahgkKPhW0eKnNY4DVTKyNJ', sol: '1Q3C2aMTsPcWP0Pf4lzsTfpoEKe9bKcNp' },
  '공통수학1 0202.이차방정식의 풀이(1)(B)': { id: '1zR3VDrBTCeffAnyOhVX4tl_nk0we02SQ', sol: '18bbsv32r-tfwMW84eB478G2jwFCsiakB' },   // 드라이브 파일 이름: 공통수학1 0202.이차방정식의풀이(1)(B)
  '공통수학1 0202.이차방정식의 풀이(2)(B)': { id: '1DOGhnL2gVLeRL2qpLgeepNtgh7S9IoWA', sol: '1wEnFrXvIT9-4ogPRFs1vEMATKEZUWJIe' },   // 드라이브 파일 이름: 공통수학1 0202.이차방정식의풀이(2)(B)
  '공통수학1 0203.이차방정식의 활용(1)(B)': { id: '1yf-7IX-e1nJqZ2rG2ka_JoxjfeU0nKG9', sol: '1Ra5_jG4EEPCkzqH2UhZ4e0LjOcGtUMik' },   // 드라이브 파일 이름: 공통수학1 0203.이차방정식의활용(1)(B)
  '공통수학1 0203.이차방정식의 활용(2)(B)': { id: '14dPH5CfJo6yajfQS2fBQne4pyA-6j1f8', sol: '1Vy9UBAFqf5Ix6Z680rTYO0j17Qfnfii8' },   // 드라이브 파일 이름: 공통수학1 0203.이차방정식의활용(2)(B)
  '공통수학1 0204.이차방정식과 이차함수(1)(B)': { id: '1_mL7sCbh-vdbFmX8H0L7aerOUsc0WeAx', sol: '1EaJ1bKijEY4FBqXUlVvkNObYOpnx-cbC' },   // 드라이브 파일 이름: 공통수학1 0204.이차방정식과이차함수(1)(B)
  '공통수학1 0204.이차방정식과 이차함수(2)(B)': { id: '1uQdGsEONhDZbKbh8nIa8MLT3ni72ZY31', sol: '1pCZtwyP4crvz7aTz4M-WAnUUlFANf8je' },   // 드라이브 파일 이름: 공통수학1 0204.이차방정식과이차함수(2)(B)
  '공통수학1 0205.이차함수의 최대·최소(1)(B)': { id: '1XNn9M3-oPUq77qXYDdFkRgo4aNvX04p4', sol: '14lRRkOyPJuHdyIuPKNuANp_Bhnz5GOyW' },   // 드라이브 파일 이름: 공통수학1 0205.이차함수의최대최소(1)(B)
  '공통수학1 0205.이차함수의 최대·최소(2)(B)': { id: '1JDmzNPjX-zqVV0g6Mf_nTzgYVoQe_B7V', sol: '1QvkNSHMd8gWOnp6yzurEZ1yCRoSgO5DG' },   // 드라이브 파일 이름: 공통수학1 0205.이차함수의최대최소(2)(B)
  '공통수학1 0206.고차방정식(1)(B)': { id: '14jJidUr87UuOaLdmCJPr0t3tAqUmD9CQ', sol: '1aFRoUUeO9AzaLTDV9FqQ8UOl7dqDmZtg' },
  '공통수학1 0206.고차방정식(2)(B)': { id: '1Gl1jwN4Jm3-u7_Ns16a1SxtLWxgozUZR', sol: '1UCJCszdzXOb0rVp52vjL4C1ESdAP6sf6' },
  '공통수학1 0207.고차방정식의 활용(1)(B)': { id: '1oPan658SCIScG84gK2g6lnPNm0r467s3', sol: '1BXWdo_yKay7MXSYIrwbMiW6HiXzPFTjv' },   // 드라이브 파일 이름: 공통수학1 0207.고차방정식의활용(1)(B)
  '공통수학1 0207.고차방정식의 활용(2)(B)': { id: '1f7vMea4ROMHXCon_n_SWPkNh7CT7OnOy', sol: '1T75UoQ11wOFu-AO-vktPrRXWw5OqqH59' },   // 드라이브 파일 이름: 공통수학1 0207.고차방정식의활용(2)(B)
  '공통수학1 0208.연립이차방정식(1)(B)': { id: '1zKJJ2ljJhIlkg-UTThKvyHs3ipZFmLL1', sol: '1ImGn4jlKaq6cUq9W3RXyanx_bt9ci1f7' },
  '공통수학1 0208.연립이차방정식(2)(B)': { id: '1wc0672RaxLi0AawhhbONRhHZakUrUoF4', sol: '1TeAWWWfTAguva2lMN5cXSRUZUKVcJd71' },
  '공통수학1 0209.일차부등식(B)': { id: '1xIaV9PCXmhxm0ek_DzzpOrHLVeVHhwrf', sol: '1XMxtGdVtPLDR3_jwBPoKfJWN7XOc77OK' },
  '공통수학1 0209.일차부등식(2)(B)': { id: '1Ej641zwfrK8DJ6umNSSS2SVt_2551HLD', sol: '1SENiFJX_Fk2hP60-UOAOqQn454P8gcd_' },
  '공통수학1 0210.이차부등식(1)(B)': { id: '1aHmV7Gbn-HnSidwryH8mi_0yZ5o2B9_e', sol: '1ssk5VZj_FdJ2huPXX8deL0kQMKaiCuER' },
  '공통수학1 0210.이차부등식(2)(B)': { id: '1oPWphdyI-2HWlyglROLnT89zP7CNNb1G', sol: '1SksJlx_dyPUX0MqV8TlBg8MgdHaiCsVP' },
  '공통수학1 0211.연립이차부등식(B)': { id: '1VY4YF2Z5EZo8fK1hHQxFVnO3qhn1U81z', sol: '10-M7rFYP-5dL511-ciIYzEDLeZud2xzu' },
  '공통수학1 0211.연립이차부등식(2)(B)': { id: '1WIlBK7wvshZ1Nw9A2-4hrOecSawdv-F3', sol: '1xvFE1hGvh54KrUp1sIroYaSKe6VC6kuk' },
  '공통수학1 0301.경우의 수(1)(B)': { id: '1KLgulYjI7gvudptZcnXUrAWQby178JrT', sol: '1ALJ39IgXJoKqtFYJwOf88-50OhT3V5vx' },   // 드라이브 파일 이름: 공통수학1 0301.경우의수(1)(B)
  '공통수학1 0301.경우의 수(2)(B)': { id: '1WbKP8nvbVCK2OAod7pZJz01kLhnHtNlp', sol: '1DhFqFV8fZ0qSjeNG9AhA3CCIQcFbOpmk' },   // 드라이브 파일 이름: 공통수학1 0301.경우의수(2)(B)
  '공통수학1 0302.순열(1)(B)': { id: '1_--r3X-cqP8qPs-FdwB45oSc-kRhpZ37', sol: '1WTRQbsBOrHhDvDQFreQfTwF6i44jlYmH' },
  '공통수학1 0302.순열(2)(B)': { id: '1iVoUHrO9OukUtLDNmEpOZlzEK6f1JnTl', sol: '1JBAV4oLoyMIxQCNxaQdIuunA8wn_UQ_t' },
  '공통수학1 0303.조합(1)(B)': { id: '1IAYIXnUCV10lreCQed-E03yivLUpEvWx', sol: '1g5NUXlQdH8lRXif0VrprFzFRVFzS3Q4A' },
  '공통수학1 0303.조합(2)(B)': { id: '11WwrhE543tNs_IAZkwmslNE7o2c0EEuJ', sol: '1sdLCBK_az_cJwN5_Nk6V3vBG0Laj8ssX' },
  '공통수학1 0401.행렬의 뜻(1)(B)': { id: '1FM4AoLIST2GwidMo9MwXWNI5rSjaEjAD', sol: '1IYE2BGBGrUeUN_1CnE2DYegzv59Rbn8_' },   // 드라이브 파일 이름: 공통수학1 0401.행렬의뜻(1)(B)
  '공통수학1 0401.행렬의 뜻(2)(B)': { id: '1ZOY7sN1ZW1QZDynskCMyhXlEaMKSEl2m', sol: '1WtFBLT55WdSpyx7GjJuHFBu3koDR5mda' },   // 드라이브 파일 이름: 공통수학1 0401.행렬의뜻(2)(B)
  '공통수학1 0402.행렬의 덧셈과 뺄셈, 실수배(1)(B)': { id: '1GyBzfT3HZ5nOEMfDX1R7AEhh_9yZwms4', sol: '1mss0eS12wpYyTaf9W1OGVC7JkdRy0pnr' },   // 드라이브 파일 이름: 공통수학1 0402.행렬의덧셈과뺄셈,실수배(1)(B)
  '공통수학1 0402.행렬의 덧셈과 뺄셈, 실수배(2)(B)': { id: '17YfuGMtPWkw8YU-MNRMY55CuspoLbD22', sol: '1uOSrD2iZUcBHncGUKdYa7DpQRe11lKEF' },   // 드라이브 파일 이름: 공통수학1 0402.행렬의덧셈과뺄셈,실수배(2)(B)
  '공통수학1 0403.행렬의 곱셈(1)(B)': { id: '11bB7jlyJmeuLegSUTAGAwIUR64h_AAFK', sol: '10ZgPeuvysVrbdJnPDKnish4aJ9oABKq2' },   // 드라이브 파일 이름: 공통수학1 0403.행렬의곱셈(1)(B)
  '공통수학1 0403.행렬의 곱셈(2)(B)': { id: '1q44gEdtvRMYawH5t7CUNCVyrugFxAXjF', sol: '1xrrzFLNVwLMI2F1zYwAuLp8cbifkP_ob' },   // 드라이브 파일 이름: 공통수학1 0403.행렬의곱셈(2)(B)
  '중2-2 0101.이등변삼각형의 성질과 조건(1)(B)': { id: '1HEKhONcb3MDigXIda8VeH1iA0ypY-caX', sol: '11fvBrTOnGtaaU_O2J0qPaxviqj1tqpM0' },
  '중2-2 0101.이등변삼각형의 성질과 조건(2)(B)': { id: '1_p7xaMVnIrD6U4Sz5WhWkF6KHalhGKIp', sol: '1skds27zD4A01MgzpfQrx5E6YQ60lURA3' },
  '중2-2 0102.직각삼각형의 합동 조건과 각의 이등분선(1)(B)': { id: '1xZjQJfgrGcBR_sbApQkjFe5TOfzVpSrH', sol: '1b_evNiqy60s6b3aKF87rLUjhSP7hv1tQ' },
  '중2-2 0102.직각삼각형의 합동 조건과 각의 이등분선(2)(B)': { id: '1znYN9EgeBUbeD57r8auxNBfIir8mlvey', sol: '1Uov8_v_NxBwC2ledksmUq5df8o3dmkZo' },
  '중2-2 0103.삼각형의 외심(1)(B)': { id: '1zuH4DjWMZ0BBUZE4RrTgH3taLHayLBaH', sol: '1oBvUN84tYpEuuizGnKwj9Ysth7Ug2zaB' },
  '중2-2 0103.삼각형의 외심(2)(B)': { id: '1Wy-n5qDlMmSZv0r4JNk-POSDQnI-JDyf', sol: '1m-VtZSiUnSZIXoKEwX0BHDhRBcH-6e25' },
  '중2-2 0104.삼각형의 내심(1)(B)': { id: '1Y_0Mu4Dm-EbAzf_ijQwDePsX8ko-ty15', sol: '1YiDPKDsniNx-SiSo05-fc_7reQxiloOn' },
  '중2-2 0104.삼각형의 내심(2)(B)': { id: '1G0GXNrc3clxcYCtD3wR9hNgYNO2kg3Gm', sol: '1xDwPYdyjW17SwQFx0wCzkWsMZLX08cI8' },
  '중2-2 0201.평행사변형의 뜻과 성질(1)(B)': { id: '1dflbuf4hZzPIMEYJ5lp-OllZp4vg5oZv', sol: '1Q5KIqn30oPh2CgqqbpA3hOA0eamhQrnn' },
  '중2-2 0201.평행사변형의 뜻과 성질(2)(B)': { id: '1u2LLwact8WwFsbs_ZTUMWcKq_81KC4g8', sol: '1QwhqwupKFoV-x84KA6UnsbVQHeh04Z4P' },
  '중2-2 0202.평행사변형이 되는 조건과 넓이(1)(B)': { id: '1RTjZoOPTHwvg97gppM4A1YwNckpujLHv', sol: '1SHGWi5TJFbquwK3bCGr2DXicgBwaKdkC' },
  '중2-2 0202.평행사변형이 되는 조건과 넓이(2)(B)': { id: '1lEJcgnn0S26oeymNIgCScjIW86B_HqVM', sol: '1IdgDspMT-mKXvUzH_Zgi8sGz2Z_znPR8' },
  '중2-2 0203.여러 가지 사각형(1)(B)': { id: '1V9O2ElFXN2-qaVVInKro7I1s5VtASwnm', sol: '1pi9LAshztprV4REIhkD4rSLuYXytnwET' },
  '중2-2 0203.여러 가지 사각형(2)(B)': { id: '1G3yDRC1IC6xH03FEVzAB6NI-HFF5FQBU', sol: '1FR2WFbl2el0EaDnnFOmq0oaqYzxOX0br' },
  '중2-2 0204.여러 가지 사각형의 관계와 평행선과 넓이(1)(B)': { id: '1VAXwpB3YVglS8KZVG50IsQUDh9s3kqiU', sol: '13-xPh5jL6Vc-cD8G0pIWlyacqYCuAhN8' },
  '중2-2 0204.여러 가지 사각형의 관계와 평행선과 넓이(2)(B)': { id: '1GUWx8BYvdOPxdyDV4HAWKxv6Fgy25MBa', sol: '1JjQCtVT_6y7RULy8SplySzFZLzsqk3Yw' },
  '중2-2 0301.도형의 닮음과 삼각형의 닮음 조건(1)(B)': { id: '1bxJAxKw_RfLh4U1-I0CQRrfOkpCbl0N1', sol: '1PQAhH5KbU22hX0UGcObRvpgoxXuvWmMs' },
  '중2-2 0301.도형의 닮음과 삼각형의 닮음 조건(2)(B)': { id: '13PYLJHMJucFYno_X8zO1yC9GI6BAU3-t', sol: '1QKPqpUD3QfoNzQXzNJgNH0AD3CHE4flD' },
  '중2-2 0302.평행선과 선분의 길이의 비(1)(B)': { id: '1j6pFgoDFXUdjbyZJy-Xg479e8kfcVjlo', sol: '13l_wShJCeoEJKxpJPi0uFlVUiChZ1bKu' },
  '중2-2 0302.평행선과 선분의 길이의 비(2)(B)': { id: '1hcZ0l5O8EsqBNsOnXi3BH80OF76j3XHR', sol: '1xaCxFkmSrrKeWbKs1f1AdtALUeMuqlFv' },
  '중2-2 0303.삼각형의 중점연결정리와 무게중심(1)(B)': { id: '1ICjxTmxfgqpVrz0fZJo1K33NuzIAD4rp', sol: '1izidUpmPmuYm20otGYgoNE56njXAKTcQ' },
  '중2-2 0303.삼각형의 중점연결정리와 무게중심(2)(B)': { id: '1fjZgi2Jk77d3mlhEfQsWgOj6O_qGUMUn', sol: '1zrqwae4ksYNNgJTbTx03fAKtgB55u-jB' },
  '중2-2 0304.닮은 도형의 넓이와 부피의 비(1)(B)': { id: '1L11eHlCjAJ5LpCYUT69DmeOzSIadseZj', sol: '1FwEXKxvapfwDlgdgBnoUhIJCpUQoyYwD' },
  '중2-2 0304.닮은 도형의 넓이와 부피의 비(2)(B)': { id: '1S4iafB8o9iMgnwRvn8hx6ESe38UW9uSm', sol: '1FP0OHO0hosgpi7okMHm12tHEp6F-C-kJ' },
  '중2-2 0401.피타고라스 정리와 증명(1)(B)': { id: '1YoD--Iou3Z3KY4EOWS3xSaeC4W8f5jh9', sol: '1WGLmBrBcX5o72jg-Y9LSESRrfoki8ssr' },
  '중2-2 0401.피타고라스 정리와 증명(2)(B)': { id: '1CjkhSV3K7qpQtg5O8bV75p7L9b_g6RsO', sol: '1oX5odzz9fkgYRJKk_Xc6k03Fz-NEtWAI' },
  '중2-2 0402.피타고라스 정리의 활용(1)(B)': { id: '11HODBco04rBOGb_YvWx1oMPxhzuMW6m6', sol: '1e0UonbvCJGM17x8AF1PLhmNYY7yY934v' },
  '중2-2 0402.피타고라스 정리의 활용(2)(B)': { id: '1MfO1_fgT4kBD8VJMP59L3PTc5Mzwm1uQ', sol: '1eUHCsdUrEkEyScDiY9UnQFjAch1yJO-o' },
  '중2-2 0501.경우의 수(1)(B)': { id: '1mLDOmV01nEHddSROFt1C5yK1RVqCZHTE', sol: '1KgcikaHrSkyBL5NEOHlPW7gub1u_jZC6' },
  '중2-2 0501.경우의 수(2)(B)': { id: '1kWxe-FhwDXLl4e9tp8U2PnYX453H07Yj', sol: '1HY-MmMUNlOt3fsCHBTw8VzV43BnT387i' },
  '중2-2 0501.경우의 수(3)(B)': { id: '1SYBe0md401V8ZrIwxLl24FUAwqyl8QOa', sol: '1dtovtXeC4Ie9zcAzLhsAC2aTi_-kW-Np' },
  '중2-2 0502.확률(1)(B)': { id: '1NurrbLNwgU16KTMOH-cL8hsv_3QtkNQy', sol: '1AIVmfqD4FDFKc3vey60Lh6KQ1eh-puAg' },
  '중2-2 0502.확률(2)(B)': { id: '18m_qPveTFXt2KXqKrbri-lu6q3QeufXQ', sol: '1NdG7Y963EhPNh6-9k_hFMqWHt1cbLXZd' },
  '미적분1 0101.함수의 극한(1)(B)': { id: '1J7jh0K3FxzzZxbbwyMzxoCQWSEXHTfOy', sol: '1P9sWsMY9TI21QBC6bD2MafTNAuVM8VV0' },   // 드라이브 파일 이름: 미적분1 0101.함수의극한(1)(B)
  '미적분1 0101.함수의 극한(2)(B)': { id: '1h6vZIComyD0YqZckLUavoXkqmzEJuYgf', sol: '1Hnf-4tpTuntNdD94hUdBIpVAR-f4clID' },   // 드라이브 파일 이름: 미적분1 0101.함수의극한(2)(B)
  '미적분1 0102.함수의 극한의 성질(1)(B)': { id: '1yiTVbvWWqvP-b8T0l1YT-fPpcJfL_36O', sol: '1-ykWz0bEGacbmEgWpaIVtkfb-ibSpxe1' },   // 드라이브 파일 이름: 미적분1 0102.함수의극한의성질(1)(B)
  '미적분1 0102.함수의 극한의 성질(2)(B)': { id: '1LCA9SyN0b5w7UcQRPcV7oJd63cU6vJrA', sol: '1MayxR4D2849icOpakJ5ODiOQSOzP9rFr' },   // 드라이브 파일 이름: 미적분1 0102.함수의극한의성질(2)(B)
  '미적분1 0103.부정형의 극한의 계산(1)(B)': { id: '1Hp_ma4GOFRQeGtlJ8T5vwcAhI7zxRe7w', sol: '1jktkTm2cjbHuGnIgZ2_LKmy084dxbJZL' },   // 드라이브 파일 이름: 미적분1 0103.부정형의극한의계산(1)(B)
  '미적분1 0103.부정형의 극한의 계산(2)(B)': { id: '14zEMiPpZRTOtjf6HYzJ8DeM9lc8LhNeI', sol: '12op82_PC0nIT9k_zEYgbWMzY_5IyJQtf' },   // 드라이브 파일 이름: 미적분1 0103.부정형의극한의계산(2)(B)
  '미적분1 0104.함수의 연속(1)(B)': { id: '170Mt0-YpUhweiQPYOH7QHXEePC7NTDnr', sol: '1tdCzl7iLwV0rrF9dVkvkLjtm9OiM-k1e' },   // 드라이브 파일 이름: 미적분1 0104.함수의연속(1)(B)
  '미적분1 0104.함수의 연속(2)(B)': { id: '1AuQ_TnVk1WRcIHHV81ZSs3OA3Td0cl6E', sol: '1aXwnaqCWWWhQsWng0e8KRZkQ_bB7OjQD' },   // 드라이브 파일 이름: 미적분1 0104.함수의연속(2)(B)
  '미적분1 0105.연속함수의 성질(1)(B)': { id: '13Egp6EVE2QiBehD2ERGL5jHv4ZxJJn2r', sol: '1wpxvETBA0ltVS4ik79ZgwfwZ1-g9NmQH' },   // 드라이브 파일 이름: 미적분1 0105.연속함수의성질(1)(B)
  '미적분1 0105.연속함수의 성질(2)(B)': { id: '1AH1o0HtQXZGhO1IQk-vRgpLc_KiP7AlK', sol: '1r7vJq8MVh599YagIi2DStKI8Cg3wOF1T' },   // 드라이브 파일 이름: 미적분1 0105.연속함수의성질(2)(B)
  '미적분1 0201.미분계수(1)(B)': { id: '1W-uyu8aTKecSlW9B8xPO01NZrs8Q6I6N', sol: '1ao6Pb3HZPMa1_G7jcUVdeK_Bx0JltxO6' },
  '미적분1 0201.미분계수(2)(B)': { id: '1zuC4xDszvBP3VJePnzSP9Znfcpst2Zh1', sol: '1JJC1eecUOdHQ6kIgHFFCI758VlqOYKnV' },
  '미적분1 0202.미분가능과 연속(1)(B)': { id: '1Hb2v8pT4o06hrKzRiukjWgdt-P6GOu5B', sol: '1v2i03AlP7qiWPNrTUWgQfW_egmVyOVqt' },   // 드라이브 파일 이름: 미적분1 0202.미분가능과연속(1)(B)
  '미적분1 0202.미분가능과 연속(2)(B)': { id: '1BZDmZo0-zGxZDsdHWIw4GqmSf00Rmci_', sol: '1Nm9fYO6KmOYsD8XctM4uaRqhSnKOkBMR' },   // 드라이브 파일 이름: 미적분1 0202.미분가능과연속(2)(B)
  '미적분1 0203.도함수(1)(B)': { id: '1pm_nlB_S6qzOtLH4Rrdy_QKOAbjw35IG', sol: '1ne1Schie2rOmUFUNU0Wtwj86_HhVlryo' },
  '미적분1 0203.도함수(2)(B)': { id: '1FfkTT2HYgZy8hH9AaSdb5YmnmLhdqXJC', sol: '1UXlQ8HBz7ZIAJo1AcmD7HQ2dsj1cKbkb' },
  '미적분1 0204.접선의 방정식(1)(B)': { id: '1VfFyc4_8svyiLveLs0sk_Bjqxv4tUCOg', sol: '1mxZa1rQ-7iJcCGKaZEe1fZnd7BrRAd3o' },   // 드라이브 파일 이름: 미적분1 0204.접선의방정식(1)(B)
  '미적분1 0204.접선의 방정식(2)(B)': { id: '13qwZBIHKhMBqOFKua9kYrJ749avBdKio', sol: '19nOiJT1a__ZfSWeGcM9nGp0GE9NDMEQq' },   // 드라이브 파일 이름: 미적분1 0204.접선의방정식(2)(B)
  '미적분1 0205.극대와 극소(1)(B)': { id: '1gdM9U2K3KlO9r4QRExkUmzKf6QNUjS7T', sol: '1REGYdaZn6jwQDGHDWyiPSROtqehz8zUZ' },   // 드라이브 파일 이름: 미적분1 0205.극대와극소(1)(B)
  '미적분1 0205.극대와 극소(2)(B)': { id: '1GCcj8SnE-wV4xwpuTqArq-1Mj4xfNxxm', sol: '1tRH-GQeyNlduF9e7Ms6LYmjP3hnPyCJu' },   // 드라이브 파일 이름: 미적분1 0205.극대와극소(2)(B)
  '미적분1 0206.다항함수의 그래프(1)(B)': { id: '1nUpdoGKxgHipJc2jS_TfPn9eNLbTx-DO', sol: '1IbmCPa-xFMYuVBUmZnKsqdJct7hCMGMw' },   // 드라이브 파일 이름: 미적분1 0206.다항함수의그래프(1)(B)
  '미적분1 0206.다항함수의 그래프(2)(B)': { id: '1W80NNhObR1_b-uyIpa8H5KdGjF4_IYyu', sol: '1phA4nz-ViGrLKv3WKwADF1ZSTvuFHuB9' },   // 드라이브 파일 이름: 미적분1 0206.다항함수의그래프(2)(B)
  '미적분1 0207.삼차함수의 그래프(1)(B)': { id: '14sPQp_OfhI1AgNuaVFdAivM3KcLgCrQW', sol: '1APzAaXZc7VSjAm2x_T3v4kIwtTKJiYzm' },   // 드라이브 파일 이름: 미적분1 0207.삼차함수의그래프(1)(B)
  '미적분1 0207.삼차함수의 그래프(2)(B)': { id: '1YrcL2w3DlT8fv2ubx1g2fDsfTMm0fML7', sol: '14Xh86FI7eIZFnCa-KMcnQPvNoucUUCBc' },   // 드라이브 파일 이름: 미적분1 0207.삼차함수의그래프(2)(B)
  '미적분1 0208.사차함수의 그래프(1)(B)': { id: '1bWe448R1BiKC-KeabqHMT5jzn8ax5Iv3', sol: '1nLYp08NWBUQ7TdRo1TKzJG6pUXJ9XU4Z' },   // 드라이브 파일 이름: 미적분1 0208.사차함수의그래프(1)(B)
  '미적분1 0208.사차함수의 그래프(2)(B)': { id: '1u5ge3Y9wKxhik3VTxs2-RWqRhPvdGZ5U', sol: '1E0rfXnVIkmdrqYiaZaqbo21NkQvz-u0U' },   // 드라이브 파일 이름: 미적분1 0208.사차함수의그래프(2)(B)
  '미적분1 0209.도함수의 활용(1)(B)': { id: '1hQ2B5MNKR9xaV_ON0B8e4jBEgpEGyrgB', sol: '1YHXQ9u5IW4PhllMP8JLG4kEMUmXUt1Tv' },   // 드라이브 파일 이름: 미적분1 0209.도함수의활용(1)(B)
  '미적분1 0209.도함수의 활용(2)(B)': { id: '1Fx3B7XmsowPgLyl9SmFGuTxihWkj_mC5', sol: '1b8UfsW9maJu2kbzZN5jntYkftu0EEq-A' },   // 드라이브 파일 이름: 미적분1 0209.도함수의활용(2)(B)
  '미적분1 0210.절댓값 그래프와 속도와 가속도(1)(B)': { id: '1fiCw_cDxjiiKHyvA1OfSdTv_R4BOLnBh', sol: '1UkeazY01HYxvNWkBfs5rhDzMxSOMW_0a' },   // 드라이브 파일 이름: 미적분1 0210.속도와가속도(1)(B)
  '미적분1 0210.절댓값 그래프와 속도와 가속도(2)(B)': { id: '1DWiNDEp-VjYGsLhvj4gGTZjAfnQx7nop', sol: '1-G5vVU8CwavoOlvvNWPW6vimu71Z4GY0' },   // 드라이브 파일 이름: 미적분1 0210.속도와가속도(2)(B)
  '미적분1 0301.부정적분(1)(B)': { id: '1oeL1YYAWyo5e8ERsQMSMl6gC3-kCqSTD', sol: '1QCXjR85pndx-8QI8mfjHMUgjiKAdFMRI' },
  '미적분1 0301.부정적분(2)(B)': { id: '1W2c6WqHYwPL4RX8vl3t4CZvVa-8zxs9c', sol: '1SZPhDbBOxR1I2MWrv9xn6zap-Mz0LqvR' },
  '미적분1 0302.정적분(1)(1)(B)': { id: '1OOsO2tU7ZYsgr_KrNk0pM2sGFqYpdEcH', sol: '15WMqR0l4EduJpaJ1dRJp3UTv6gBy99Gh' },
  '미적분1 0302.정적분(1)(2)(B)': { id: '1300CcmLI6J6XDeEQIN9H4f9QrbCrn-MN', sol: '1PgpggrFmvHufwpKrqmAbMN53uKdy-K8j' },
  '미적분1 0303.정적분(2)(1)(B)': { id: '1U5bEyuyOI2b5BHngED9WeSp167A2ysMA', sol: '1ms1Sdb6oZ1d9jpCR7KJDyCX0XS-TrHJ6' },
  '미적분1 0303.정적분(2)(2)(B)': { id: '1d3bOyu4Eym87wRMM0LlnjiFn5n6A_7Sz', sol: '1W4R1VVAHNNQNp4mfr8_tlMTw9Yizziy_' },
  '미적분1 0304.정적분으로 정의된 함수(1)(B)': { id: '13jvAhftY_R_waIazO8r7k4qjoStYW9bV', sol: '1TZs18DQa7HIPRmAHQvqta1_W2NEXhhL8' },   // 드라이브 파일 이름: 미적분1 0304.정적분으로정의된함수(1)(B)
  '미적분1 0304.정적분으로 정의된 함수(2)(B)': { id: '1fM9yIIr8k6o-m5xvMOiChefKDxChELyI', sol: '1-wtJgTh4cPXxFeqoFgWKkWFc-PR2HSpx' },   // 드라이브 파일 이름: 미적분1 0304.정적분으로정의된함수(2)(B)
  '미적분1 0305.넓이(1)(B)': { id: '1IjkRhpyA_sbOHR2b43uJv3_KSK4mXaGN', sol: '1fU3jj0NXtfOITYF6Zl1OwAogTdmlBXGN' },
  '미적분1 0305.넓이(2)(B)': { id: '1d1nVpyj2joPiyLIwHT3T1WWfVCeSktQp', sol: '1MN2uK6v9JpRanmHsOnQIehroVH1w66vB' },
  '미적분1 0306.넓이 공식(1)(B)': { id: '1SKSO4Vr4RIPPZBIpF2nMB5SJxe55AaJH', sol: '1wQjLlT5PE-Slj07e2CYVu72AxE4O6UJ5' },   // 드라이브 파일 이름: 미적분1 0306.넓이공식(1)(B)
  '미적분1 0306.넓이 공식(2)(B)': { id: '1seNUiBQPp_iQYREOlkv9sso0Q4Ni626s', sol: '1y7QEfMIv_EhTRt3g8m06kzIUVleZvPVc' },   // 드라이브 파일 이름: 미적분1 0306.넓이공식(2)(B)
  '미적분1 0307.속도와 거리(1)(B)': { id: '1K8-KClkhOVZoRsTecYL7vsHLlsTJyXig', sol: '1TWtfEkSXY2dXYXZDqx4Cxal7zT5O30kp' },   // 드라이브 파일 이름: 미적분1 0307.속도와거리(1)(B)
  '미적분1 0307.속도와 거리(2)(B)': { id: '1aIXloKj2_S4MhVU_i7kS0m_gLktpq3J3', sol: '1HFNMOqbAfwZt-wzFU2ZLUUgephjIC7Ih' },   // 드라이브 파일 이름: 미적분1 0307.속도와거리(2)(B)
  '확률과통계 0101.중복순열(1)(B)': { id: '1yU7ukFUyebrB1Nd2eDktObKExZ0Xre99', sol: '1bqse8G5wahKHvJA9hFXP7-sI4j8jiWRX' },
  '확률과통계 0101.중복순열(2)(B)': { id: '1LCUgFBkhDSQuA409YfoOdVGtYlXf36sO', sol: '1qf77Ovsk1EcgWyAZQ_G3kvKwyqlIZ8Ds' },
  '확률과통계 0102.같은 것이 있는 순열(1)(B)': { id: '1pK0yuOxQVIRue1v9jszPyzWC0fusFhOo', sol: '1awei1IEZBslV31khRtUxUhVc7PQErdtd' },   // 드라이브 파일 이름: 확률과통계 0102.같은것이있는순열(1)(B)
  '확률과통계 0102.같은 것이 있는 순열(2)(B)': { id: '1KFfA9NhgS_fEujJPdq3fWhVWXlBABUU6', sol: '1YvQePbNdeKNjo1Xn-u3Q3K4ws37KdJhG' },   // 드라이브 파일 이름: 확률과통계 0102.같은것이있는순열(2)(B)
  '확률과통계 0103.중복조합(1)(B)': { id: '1ckD7C9NmA-K-3GzXUsGmEa9M65OgL8iB', sol: '15RIqoOaHTgfvLZ6SEayu_u1AIhTNnPI_' },
  '확률과통계 0103.중복조합(2)(B)': { id: '1DaVNRmHhtZYyruPH0OGpOC-bbbsIgije', sol: '13DcJH2y7Kkez13AFpFzSVCvea5dOsdDU' },
  '확률과통계 0104.이항정리(1)(B)': { id: '1A8Nu93IcUts7dq9YDqaTWiZ7K3f-hkuM', sol: '1PaVZeTxCQGEGyrkrAhCzZJ5jKFLcJefC' },
  '확률과통계 0104.이항정리(2)(B)': { id: '1Ti5ed_poWnDveR1rRiy8Nn34UKwV5c-5', sol: '1fAC5L6D1mFSVWRlX83RdQL7kdO02YO26' },
  '확률과통계 0105.이항계수의 성질(1)(B)': { id: '1phbFzYv_DhgiUePK9QKcbSbbyrR8DBPZ', sol: '1So8RYOaKgPZXlbcdjC-zX9qUGKxMkdRS' },   // 드라이브 파일 이름: 확률과통계 0105.이항계수의성질(1)(B)
  '확률과통계 0105.이항계수의 성질(2)(B)': { id: '1Tew9DYhOAxs2yPFeK-sDRy3m-SXImZLd', sol: '1j14EcapmICGRGoxWFTtwge_Y49EkLRlN' },   // 드라이브 파일 이름: 확률과통계 0105.이항계수의성질(2)(B)
  '확률과통계 0201.시행과 사건 · 확률의 뜻(1)(B)': { id: '1TNlxaQmjD7F6ZAmfIjxlULMNPiGEBEn7', sol: '1be8SExgndv16Tkj6aUdBNDmoCHpXDCEG' },   // 드라이브 파일 이름: 확률과통계 0201.시행과사건·확률의뜻(1)(B)
  '확률과통계 0201.시행과 사건 · 확률의 뜻(2)(B)': { id: '1SNDgm-Z1B_OBoWUm6NqZBD2l05kDiqhW', sol: '1sEmVt4Ofk6k9ucW1q3g0dumeYE-fGS_K' },   // 드라이브 파일 이름: 확률과통계 0201.시행과사건·확률의뜻(2)(B)
  '확률과통계 0202.확률의 덧셈정리(1)(B)': { id: '19Mym_nfNJMnMuUMrAm-_N2hUhK_QVf8Q', sol: '1RqRr4OioQgmP8eYTjjqCZyZU8671720D' },   // 드라이브 파일 이름: 확률과통계 0202.확률의덧셈정리(1)(B)
  '확률과통계 0202.확률의 덧셈정리(2)(B)': { id: '13_rPYyMRKFpMKEamSw2Ir-w-TKEQiEoV', sol: '1B2kiwDL-LQ4pSGRLZ25xEcHNW_0cZxt6' },   // 드라이브 파일 이름: 확률과통계 0202.확률의덧셈정리(2)(B)
  '확률과통계 0203.조건부확률(1)(B)': { id: '1t4L4Zs0IRRNQSi33zz1PQ-a7U6sDHDOM', sol: '17dDeVfjSEip6G9uic-h1A8_04Y2bpSCM' },
  '확률과통계 0203.조건부확률(2)(B)': { id: '15ORVWOBwW9T9N4AGhrg6netCJRRvf8f9', sol: '1aWaGvAGLeKCR340cfIBh4xoxbVggoYlw' },
  '확률과통계 0204.사건의 독립과 종속(1)(B)': { id: '12Z6MaHNFjMHT3ViJFt5-fHzr0Y92sdKu', sol: '1AsTM7_rREbfV08lWu4MfdQCePXF5xf_8' },   // 드라이브 파일 이름: 확률과통계 0204.사건의독립과종속(1)(B)
  '확률과통계 0204.사건의 독립과 종속(2)(B)': { id: '1V-XithXXfeffqZM_BYZv-u6sou4S0z_9', sol: '1Qz_FKqQb3Zq88nqRspVy_FIcDR6Qjxxi' },   // 드라이브 파일 이름: 확률과통계 0204.사건의독립과종속(2)(B)
  '확률과통계 0205.독립시행의 확률(1)(B)': { id: '1pjSVkQ4ZtF5-ziHeuA7_mVAcr5-IljyZ', sol: '1GciOMVoJOGejJ-l7-KCxYB3QEaq1rIN5' },   // 드라이브 파일 이름: 확률과통계 0205.독립시행의확률(1)(B)
  '확률과통계 0205.독립시행의 확률(2)(B)': { id: '11BX8FkyHZoGpGYt0GaVontxi42AKLst6', sol: '1VV8QZr2C0eNpCbExSGxCj9-bhI-RIKBp' },   // 드라이브 파일 이름: 확률과통계 0205.독립시행의확률(2)(B)
  '확률과통계 0301.이산확률변수의 확률분포(1)(B)': { id: '1KJeWhfOrNNkp2hlaB__aVoFo-FPfPHVX', sol: '10uP4-zFVuTupSb3kOwlCZ1SXR_Euox8r' },   // 드라이브 파일 이름: 확률과통계 0301.이산확률변수의확률분포(1)(B)
  '확률과통계 0301.이산확률변수의 확률분포(2)(B)': { id: '1I2ruDPYJlaeel1FHV40AewZRXQHuEuD0', sol: '1FQ-K19ljTDpwtNSUeXaC0OaY39QwASVM' },   // 드라이브 파일 이름: 확률과통계 0301.이산확률변수의확률분포(2)(B)
  '확률과통계 0302.이항분포(1)(B)': { id: '1wb1fyKKiZJnBSpdCmj8Y7_2a9Vp3N7gf', sol: '11_qAXAaMrCzsF4mWCdiGmKXn77h02UJK' },
  '확률과통계 0302.이항분포(2)(B)': { id: '1Vtwhf4xzVLcLysXWBZiLvynnR40wKfFA', sol: '1vYqyEN2UwznaGFnQeJl7OQ7dLTxDnfmy' },
  '확률과통계 0303.연속확률변수와 정규분포(1)(B)': { id: '1sucFSBI24BSA1uY-BMigfp8KHiDFKlWO', sol: '1DUWGPJzoMk3DDp5-0crTNlPPWQPjxlre' },   // 드라이브 파일 이름: 확률과통계 0303.연속확률변수와정규분포(1)(B)
  '확률과통계 0303.연속확률변수와 정규분포(2)(B)': { id: '1KZ1hkvbBF88rh6LNdlvAiDwRW_Oc_59i', sol: '1Es8IAWGCWDUMAgWzMrxxNXMuJih3YohD' },   // 드라이브 파일 이름: 확률과통계 0303.연속확률변수와정규분포(2)(B)
  '확률과통계 0304.이항분포와 정규분포의 관계(1)(B)': { id: '1FNionzD9YJOjQlE7VtKhvgIypAh9KjgF', sol: '1yhC5WUhJ3GKDAw9SPWfUz_g_nkwaioTJ' },   // 드라이브 파일 이름: 확률과통계 0304.이항분포와정규분포의관계(1)(B)
  '확률과통계 0304.이항분포와 정규분포의 관계(2)(B)': { id: '1JYoO9Yew5XJ3eY1AGkETvPzG6z_pL4t_', sol: '1xpd8K4V8r0AOncXz6SqhilEwK4vvsb2E' },   // 드라이브 파일 이름: 확률과통계 0304.이항분포와정규분포의관계(2)(B)
  '확률과통계 0305.모집단과 표본(1)(B)': { id: '1gFcDkySORkko9JaHN9oz3ayHb5xcT88N', sol: '1_SBtY6w-5nFtl5K9GiLOJ0PHfkOUA_cc' },   // 드라이브 파일 이름: 확률과통계 0305.모집단과표본(1)(B)
  '확률과통계 0305.모집단과 표본(2)(B)': { id: '1q_G9p0kSRb5IeDmsSidXCT9X52CtTzWN', sol: '1m-j2a75oUnw6C96czfii9aCm8_tiLzSx' },   // 드라이브 파일 이름: 확률과통계 0305.모집단과표본(2)(B)  (v139 시험지 ID 교체)
  '확률과통계 0306.모평균과 모비율의 추정(1)(B)': { id: '1oTwBBSGSHIyKcVzAutVjZEWHXFc3L7n8', sol: '1J_xBVme_R8f7990uMryVrvDAhCZJtUzy' },   // 드라이브 파일 이름: 확률과통계 0306.모평균과모비율의추정(1)(B)
  '확률과통계 0306.모평균과 모비율의 추정(2)(B)': { id: '1nGKqAIWabfvWtXXKHYw1cVFdBd64SS0g', sol: '1_-F-kViTPO5-NN4kE4gCka2tsiQHtNXj' },   // 드라이브 파일 이름: 확률과통계 0306.모평균과모비율의추정(2)(B)
  '기하 0101.포물선(1)(B)': { id: '16hYtBqsRavv_5tl8TrIiOATblGVKrlHb', sol: '1uJI7IJ9LLUD-qsRLkhaB1pL6Z0BYsbPk' },
  '기하 0101.포물선(2)(B)': { id: '18PzKhVRaFDcgMvXpaecTVlxU5QUvabQt', sol: '1z1Z4YOhw52cYVj-hl2FAV_KB1tN6gXOQ' },
  '기하 0102.타원(1)(B)': { id: '1CW9e-1D6bwuQmzdFP7QJalR2oBeAl8pR', sol: '1dO_fnQUWmAazqNeLCvqX2bLa3-hu2vpJ' },
  '기하 0102.타원(2)(B)': { id: '13gbM4eNi3WHhopxv-I9ayt8Q4bDJiRDt', sol: '1cNyecRIkkvbH6ysmRPpwdO-EslhrjFok' },
  '기하 0103.쌍곡선(1)(B)': { id: '1s3oHsBx7ZRUFR4wY932M3nA_xOqs_ord', sol: '1lunoOtri1QjhA2DIYHfjWkoad0hqy9zU' },
  '기하 0103.쌍곡선(2)(B)': { id: '1MUxOp-J0rJ-sRvKldBQjzLLrs24nkcEJ', sol: '1eAA4k73roS-3BxVfPnXDKoStYaFcJEbj' },
  '기하 0104.이차곡선의 접선의 방정식(1)(B)': { id: '16io3Cw2BQHULh3568Hpsqxryj9INhZt6', sol: '1Vjju6DAR0v8pt6Vb-5X_6kU2iXvHr4D6' },   // 드라이브 파일 이름: 기하 0104.이차곡선의접선의방정식(1)(B)
  '기하 0104.이차곡선의 접선의 방정식(2)(B)': { id: '1Hp-wSFs9iEdQ1ofWlXf_AlCX2JgtuX_M', sol: '1eKUTbWPd-JDNY6eqC5MRGo4uOZwSkbSF' },   // 드라이브 파일 이름: 기하 0104.이차곡선의접선의방정식(2)(B)
  '기하 0201.직선과 평면의 위치관계(1)(B)': { id: '1b8z1dNRI7q97vnPuGPgDHVOergulhFSO', sol: '11q9NGl-ZLv1juOGEdz1Io6IA820QmaqS' },   // 드라이브 파일 이름: 기하 0201.직선과평면의위치관계(1)(B)
  '기하 0201.직선과 평면의 위치관계(2)(B)': { id: '1FwKuQAKaczJCmTOfFAWK_6B9XnX2X8HE', sol: '176-TqowFKDLW4ZwNk5mhrqWPx0bRzTQL' },   // 드라이브 파일 이름: 기하 0201.직선과평면의위치관계(2)(B)
  '기하 0202.직선과 평면이 이루는 각(1)(B)': { id: '1MzsB5dsrhuu08AdFBMLTaClxQMbP2wn7', sol: '13WtjwYe_wFlMJigZH1x48BY2P8rU_eKm' },   // 드라이브 파일 이름: 기하 0202.직선과평면이이루는각(1)(B)
  '기하 0202.직선과 평면이 이루는 각(2)(B)': { id: '1oodsDjjPESFmHsqpoadYqjtcuYLw0MA3', sol: '1Cls95m85LL_TkbjEocO6h9x344YnTlq5' },   // 드라이브 파일 이름: 기하 0202.직선과평면이이루는각(2)(B)
  '기하 0203.삼수선정리(1)(B)': { id: '1VWN3dK5rOEYQnW1fIRlU_xztvWWm3AY-', sol: '14wCAr-6JA4aLlXGxpCNM7KhyzF8YTtri' },
  '기하 0203.삼수선정리(2)(B)': { id: '1bO22DYFDCLOUoaNG6xnnRACDax26skRT', sol: '1dvwp8Vtmh9JGyKJ-SKh1Hb9CrH9AnKJp' },
  '기하 0204.정사영(1)(B)': { id: '1yYrKoVN_CNJm0WFhFRRYEy0rSXYvuXbY', sol: '1m128n3HooSE0R5nQABxdVXz0Hm2-EhdJ' },
  '기하 0204.정사영(2)(B)': { id: '1tvQ90QGpP4c9iFZyA4Jo66ciswUVG4Xb', sol: '1p5tRgewsI3SKXdSNkGRnYBAegy1FGWAF' },
  '기하 0205.공간좌표(1)(B)': { id: '16hggKyNHbqbVgU2e2Bhc-wDUbwWbLfsS', sol: '105GzjRcQSMcw6Tr8QoDrDDx9kKoalOrU' },
  '기하 0205.공간좌표(2)(B)': { id: '1UC3fdAdrYMwImcv-QMXPNUT8--a3effw', sol: '1lSIsnPl7N0xIBdSO_oKwNNl2NHCm_Irt' },
  '기하 0206.구의 방정식(1)(B)': { id: '1sCyiMy0_L_t6fZ8YIuCJ_bNy1vHjFhPY', sol: '1w2gSX6pWQlVOkNvwZjDw0xcNwuApB-M_' },   // 드라이브 파일 이름: 기하 0206.구의방정식(1)(B)
  '기하 0206.구의 방정식(2)(B)': { id: '1nGr_Ocw5AfW2WE25VOy93DyvlTIsMuTY', sol: '1FAF-oMJUSBsqE06xp2BXBPDR1OL8dL9l' },   // 드라이브 파일 이름: 기하 0206.구의방정식(2)(B)
  '기하 0301.벡터의 뜻(1)(B)': { id: '1CLM9eXmgzKR9Jn9nDV-23XqxEabVJkn4', sol: '14hwCE2YAF0Yiqj4asqStebEv7cQhEqOW' },   // 드라이브 파일 이름: 기하 0301.벡터의뜻(1)(B)
  '기하 0301.벡터의 뜻(2)(B)': { id: '1lELsEzxpay9xzPN0juMUb16wMLpbd3w9', sol: '1CqbAI9jm9339cDlY1IbM2U7eYosshUYn' },   // 드라이브 파일 이름: 기하 0301.벡터의뜻(2)(B)
  '기하 0302.벡터의 실수배(1)(B)': { id: '1xuE6R1v9_iCYgCqtkkRqqCcEJZvrEcQx', sol: '1tHf72TFCC3NZGJyoX9oJDvSUqdx5buZ7' },   // 드라이브 파일 이름: 기하 0302.벡터의실수배(1)(B)
  '기하 0302.벡터의 실수배(2)(B)': { id: '1XULmfaEfMn611pNtkXbQkyayJgIqE89N', sol: '1jXxieFx7P75hJgQC1qLdqiBM0Tk4tX2Y' },   // 드라이브 파일 이름: 기하 0302.벡터의실수배(2)(B)
  '기하 0303.위치벡터(1)(B)': { id: '1NlJakqkKvgXZM93iQG7LMmkGgvuOjhDZ', sol: '15mAAWn1lJgkRGU8-A8oSYwiWIa_uVavA' },
  '기하 0303.위치벡터(2)(B)': { id: '1Gy9M-FkbKzNK7eynLUbEA-h6XGHYxcDR', sol: '1Tyh7yfVlrv89qOA7y0oAmc5NuEiGITsN' },
  '기하 0304.벡터의 성분(1)(B)': { id: '1j9aQ3a6JoqMMukEV0qxp8hW3mcoiuML3', sol: '1WX-80G28mdY-MkG3PE0ytmlr6CXVgs4V' },   // 드라이브 파일 이름: 기하 0304.벡터의성분(1)(B)
  '기하 0304.벡터의 성분(2)(B)': { id: '1BDiAGmTKFig4qOZoSXccJuLMkMKn9MvV', sol: '1Lhzj0uGeOkzHjg5CHyZBuYV47JIHJ1gd' },   // 드라이브 파일 이름: 기하 0304.벡터의성분(2)(B)
  '기하 0305.벡터의 내적(1)(B)': { id: '1d6u9fUREZP5EKKzFIfLAEThs1BLQAeDh', sol: '1Zph_dwGVssg5jfwCVzg7uOu3NgABj8Is' },   // 드라이브 파일 이름: 기하 0305.벡터의내적(1)(B)
  '기하 0305.벡터의 내적(2)(B)': { id: '1j1Svh4x4TZaISayIHSSvu_4hKcEYrB5Z', sol: '1LZVOp2M0DCUEaYroDqV1I4RN4tHOO-0S' },   // 드라이브 파일 이름: 기하 0305.벡터의내적(2)(B)
  '기하 0306.공간벡터의 내적(1)(B)': { id: '1eLIphQ-RyvaI3a8oGBu045ct5jd-12PW', sol: '1uUHay3fSyFIKD-gIsq8-LAux7FaNVZPf' },   // 드라이브 파일 이름: 기하 0306.공간벡터의내적(1)(B)
  '기하 0306.공간벡터의 내적(2)(B)': { id: '1HAgXUu9lGYYd3R23FoLNLXjV0gzdADKP', sol: '1HjlaDPwoD8qsBP8fCyOvItU399qQFrEV' },   // 드라이브 파일 이름: 기하 0306.공간벡터의내적(2)(B)
  '기하 0307.직선의 방정식(1)(B)': { id: '1o6y7P_7hcUJjwJXD3O-mT__Z97h0SfTZ', sol: '1dLz62I9MTCfD_tAJyXDchggK3PfbDOhF' },   // 드라이브 파일 이름: 기하 0307.직선의방정식(1)(B)
  '기하 0307.직선의 방정식(2)(B)': { id: '1fMf_U7iJIirBxKlBPHTq0LrB_NiimKjc', sol: '1E-czt_TBRjl07HFhPuvCsCtJmGIaZjif' },   // 드라이브 파일 이름: 기하 0307.직선의방정식(2)(B)
  '기하 0308.평면과 구의 방정식(1)(B)': { id: '1jnHatyu6tNpnKnL5lOCkX6POgWfNO-LW', sol: '1DEqyErjyJnklXoM-jT-BRt4OplB8UGkY' },   // 드라이브 파일 이름: 기하 0308.평면과구의방정식(1)(B)
  '기하 0308.평면과 구의 방정식(2)(B)': { id: '1G51icplIrt7dHf2L-pljUGodBwDnOsUq', sol: '1nvW8zgB_NnGRJBW6dCD7eiZFOXcD_o1p' },   // 드라이브 파일 이름: 기하 0308.평면과구의방정식(2)(B)
  /* v153 — 공통수학1 (C) 40쌍(80개) — 20단원 × 2회 (1)(C) · (2)(C) · 0401·0402 없음 · 11과목 401쌍 */
  '공통수학1 0101.다항식의 계산(1)(C)': { id: '1i7FcYmNPEWpCkv35nJXIJ26h305buuAG', sol: '1sm7K-M_D-sZAeUbrJTcYcgJzmyVErrZy' },   // 드라이브 파일 이름: 공통수학1 0101.다항식의연산(1)(C)
  '공통수학1 0101.다항식의 계산(2)(C)': { id: '15Cmr_VL8A5K5DJcoOa3789gbTmqQyd9g', sol: '1adz42tGhX83163G0giGKFMFxm3RFb-ze' },   // 드라이브 파일 이름: 공통수학1 0101.다항식의연산(2)(C)
  '공통수학1 0102.다항식의 나눗셈(1)(C)': { id: '1GoKKwjy3rFA9d6NefB9ape-J6ZigLEOk', sol: '1bjN3TDGDR8sZzU7AKxNE1PQtXqCPJjO3' },   // 드라이브 파일 이름: 공통수학1 0102.다항식의나눗셈(1)(C)
  '공통수학1 0102.다항식의 나눗셈(2)(C)': { id: '1sCmKCXu0GtBtOl2wxjMU4focsjjI-A-W', sol: '1G-HPR4R28NmBfrouxNlW-NZujUgK0Mji' },   // 드라이브 파일 이름: 공통수학1 0102.다항식의나눗셈(2)(C)
  '공통수학1 0103.항등식(1)(C)': { id: '1o2EI9DlvW9733UMYRXicHN5c6vQgJ52c', sol: '1gbPI7Df65bY9FwPYbsENdC_WxqZrh23Y' },
  '공통수학1 0103.항등식(2)(C)': { id: '1LllJcH01fERMkUsi7vPCJHDNtPNsWBE0', sol: '1toBjfqI91wgKL_NlBSQX5Q1gsLARjOMq' },
  '공통수학1 0104.나머지정리와 인수정리(1)(C)': { id: '1tcaZ7r0sxB0MVybFOy-BR7vuvKbdoes7', sol: '14Qm8gXwQxTX7R_q79qNnM1aReH7zZx81' },   // 드라이브 파일 이름: 공통수학1 0104.나머지정리와인수정리(1)(C)
  '공통수학1 0104.나머지정리와 인수정리(2)(C)': { id: '1zNVPOfJYcTrjCu8mSsv4emGo0rbDeOHN', sol: '1rliq0dxBwuOgd0VDy4KbyNxz_T8MpneM' },   // 드라이브 파일 이름: 공통수학1 0104.나머지정리와인수정리(2)(C)
  '공통수학1 0105.인수분해(1)(C)': { id: '1vcb97diYQfuDPkIoZ_axe_cFzTfulpiF', sol: '1HzM0eJyC-0cZl0dVARuUylxMQG-lMgZ-' },
  '공통수학1 0105.인수분해(2)(C)': { id: '15AaqarMlrSB3B0u_W5_jFVPUpNGUyvyS', sol: '1N6ddBUDOwLUb6wqJ5TcKQIn0Pztl8vEP' },
  '공통수학1 0201.복소수(1)(C)': { id: '1hn7JXLDgu89zb6ISGvhXhrt9YjML5JPJ', sol: '1Wq--GX_c8GGWq49B8D82tZR-ULLAVnRM' },
  '공통수학1 0201.복소수(2)(C)': { id: '1AHP5Z7haQacZNOqSjWH2a7eQ-sT-gWRA', sol: '1TjpwYA74KsvFJvNkg5ef6X9lpdELD_ud' },
  '공통수학1 0202.이차방정식의 풀이(1)(C)': { id: '11lr9wPbcHIQ-3Bn1cihy8slEVJs0o5Yg', sol: '1KU2eBSnHK-UTXwGOieyepdiVphKtw5on' },   // 드라이브 파일 이름: 공통수학1 0202.이차방정식의풀이(1)(C)
  '공통수학1 0202.이차방정식의 풀이(2)(C)': { id: '1HJ1qyyN6wcy_p4Srm06jC7Pl3qwceZJR', sol: '1hho1GXU4_4Tt5jLJE2sFhsKgQG1lhz5g' },   // 드라이브 파일 이름: 공통수학1 0202.이차방정식의풀이(2)(C)
  '공통수학1 0203.이차방정식의 활용(1)(C)': { id: '11WVN4_cOMTymNBbsD_SapHHNcBpx0gm7', sol: '1M4mXm8Pgl9p1r4DhuY8j-UqZGJlAHGN_' },   // 드라이브 파일 이름: 공통수학1 0203.이차방정식의활용(1)(C)
  '공통수학1 0203.이차방정식의 활용(2)(C)': { id: '1mcX2_2kiZj4Fw6fHDGuFE_HE4ZbFx7Iu', sol: '1fHs7E7Xt6-SIaUwPASRSxo_xamF97ASL' },   // 드라이브 파일 이름: 공통수학1 0203.이차방정식의활용(2)(C)
  '공통수학1 0204.이차방정식과 이차함수(1)(C)': { id: '1aAdJmpYirtgsNaAR8CDw8lt7YD4NXNvX', sol: '1Si3rTCOYW5Y1mTdbD1Wy-VuW7H7nOXJf' },   // 드라이브 파일 이름: 공통수학1 0204.이차방정식과이차함수(1)(C)
  '공통수학1 0204.이차방정식과 이차함수(2)(C)': { id: '1OEIy2L26m_eYSUiHhQbCRgr0t77S5WMW', sol: '1s2eYinsqxKnVAltpq6vxZIgWDOadAeG9' },   // 드라이브 파일 이름: 공통수학1 0204.이차방정식과이차함수(2)(C)
  '공통수학1 0205.이차함수의 최대·최소(1)(C)': { id: '12YDSbsZpGQbTzc3HimO_sxGCdddudja2', sol: '17Sqavqqy8XPZ6-L152zqjCNeFB81QSrE' },   // 드라이브 파일 이름: 공통수학1 0205.이차함수의최대최소(1)(C)
  '공통수학1 0205.이차함수의 최대·최소(2)(C)': { id: '1_OCocQpT2EpFj1ZRsNCkf0yASz89nC6B', sol: '1AQF-y1UsZZYaKvrYeMFPcrra7zC6ZXyh' },   // 드라이브 파일 이름: 공통수학1 0205.이차함수의최대최소(2)(C)
  '공통수학1 0206.고차방정식(1)(C)': { id: '1sXqW1NUZQA0PRgBk6H95LdHM0z8V8X8E', sol: '18lj92ZRjcFZwvf5gWKJ7S83aYJQerg3A' },
  '공통수학1 0206.고차방정식(2)(C)': { id: '1vqaXk05tdLVDynAkiH9X-SpF_xAY0ITB', sol: '1Po9_HKNXSarI1VNSz10RVkAWQfWPtJn2' },
  '공통수학1 0207.고차방정식의 활용(1)(C)': { id: '1sy2rU5oTMahsFKpmO9t-u3Ae7fVSdGPi', sol: '1PRJU92nqWcAT-vhOryzC0C07kqUmeipZ' },   // 드라이브 파일 이름: 공통수학1 0207.고차방정식의활용(1)(C)
  '공통수학1 0207.고차방정식의 활용(2)(C)': { id: '1CBz0-Py8PJuQx86dOA1yGbM69tWnICpN', sol: '1kxnnyOPNqoZnhvSm1aXX76_CxaRuGrmD' },   // 드라이브 파일 이름: 공통수학1 0207.고차방정식의활용(2)(C)
  '공통수학1 0208.연립이차방정식(1)(C)': { id: '1iW6O0bxxcMCYvbNmAfQ2ILbE_wQDDzvj', sol: '1QsS47S8vAUOpRVATEJ4DJS2fLH8AD8dz' },
  '공통수학1 0208.연립이차방정식(2)(C)': { id: '1Ak2q2ga2zLXzvBoAv03RU0K0RhG9Rzsy', sol: '1Lr3KI3X7_xD-dpr2oLwa0BlM_ftHLNeW' },
  '공통수학1 0209.일차부등식(1)(C)': { id: '13flFISHkW0o4FPpM4H9xgyFyOJ5y5zzb', sol: '1jWV7tB-HljO2-ABlq86cpCLJubK627K-' },
  '공통수학1 0209.일차부등식(2)(C)': { id: '1Ove1mJO-xolLxaaKTLwq5-UQXA5g7fEb', sol: '1fG1Ixbr4FSHfqF-1DVi8GYYI1zANHyVH' },
  '공통수학1 0210.이차부등식(1)(C)': { id: '1cftPhCiwN5siu56bPm3ClYvcd6dv7nXl', sol: '1XOBn8AC7FWBx36Yp_OEXaowPBubsNiIe' },
  '공통수학1 0210.이차부등식(2)(C)': { id: '1xtLLeSPV-j_-aTfIaxEHsCIxfhhXx49M', sol: '1XwalWbQx-emQOut6y-mIUmQWiQxkzUGb' },
  '공통수학1 0211.연립이차부등식(1)(C)': { id: '1i7GX_CsMEpyfAwAbUiC50dCsisWMOD7h', sol: '1De_IJ1Y7KhPA42n7Mspq9OJDARanRZfn' },
  '공통수학1 0211.연립이차부등식(2)(C)': { id: '1GoRB4_SayuLmZ6lH5386pPn0tpCtBlPV', sol: '1559Zdtjq3joD-f_DRXEnzI74G2UUZFnN' },
  '공통수학1 0301.경우의 수(1)(C)': { id: '1QVi_vNbhLVJU5Y31D-p65xIgUycX79Br', sol: '16r-ATDn_DO7D0UQafZtFVsWvRiTyftEC' },   // 드라이브 파일 이름: 공통수학1 0301.경우의수(1)(C)
  '공통수학1 0301.경우의 수(2)(C)': { id: '1Diajkh0F12i_LgT38UiGOLZSrhXo2lXm', sol: '1IreKRjRjREB3UJDKd7mqJZ8kLZPalYOA' },   // 드라이브 파일 이름: 공통수학1 0301.경우의수(2)(C)
  '공통수학1 0302.순열(1)(C)': { id: '1z3Ws-aW2RS1Xvf1eERtzDqzGBCZnK--Z', sol: '17whpLjkXKYLrGD2GV6fm4KRVZCMYiX_i' },
  '공통수학1 0302.순열(2)(C)': { id: '1cOrfD-cc7B7-vx_cbmhBJF39cQZlAgCV', sol: '15RjyqZH-HKzce-1edgb2pztH1it6bKbp' },
  '공통수학1 0303.조합(1)(C)': { id: '1qT0aqKJ0_f1OnqGkrz5oKXS_OlnhYUfz', sol: '1f7x8s9YtJb0tDvRZhnDscmRxTIg5BRfa' },
  '공통수학1 0303.조합(2)(C)': { id: '1aXGDaPjNw1wDjG8XZNyvdjo8wnDE4fo1', sol: '1Z58DHlubgBfGw8gFfna9nLGcIG_ofuBb' },
  '공통수학1 0403.행렬의 곱셈(1)(C)': { id: '1YBO9hs_YuM5WN8tPUEEGPXbe2x0RNjnC', sol: '1O1W92mVO1Ov25qrYC4QN17G0lTRjSjil' },   // 드라이브 파일 이름: 공통수학1 0403.행렬의곱셈(1)(C)
  '공통수학1 0403.행렬의 곱셈(2)(C)': { id: '1yhBYThFFsm7DA6tgbwrtFA7TjYGyQcyS', sol: '1RjLxSF19Cz9UcXnbfjlco8TPI_Yugut4' },   // 드라이브 파일 이름: 공통수학1 0403.행렬의곱셈(2)(C)
};

/* 회차 수 — 기본 2회 · 값이 2보다 크면 그만큼, 1이면 1회차가 회차 번호 없는 `(B)`(v132 → v137 · v138 · v139 · v146). 실제 드라이브 PDF 파일 기준(v146):
 *   · 공통수학2 0203 집합의 연산 (3)(B) 3종
 *   · 중3-2 0101 삼각비 (3)(B) 3종
 *   · 중3-1 0201 다항식의 곱셈 (3)(B) 3종  ← v128: (3)(B) PDF 가 올라와 3회차로 복귀
 *   · 중2-1 0101 유리수와 소수의 분류 4종 · 0102 순환소수의 분수 변환과 계산 3종 · 0103 거듭제곱과 지수법칙 3종
 *   · 중2-1 0105 다항식의 계산과 식의 변형 4종 · 0304 연립일차방정식의 활용 3종
 *   · 공통수학1 0103 항등식 3종 · 0104 나머지정리와 인수정리 4종 · 0105 인수분해 3종 · 0201 복소수 4종  ← v132
 *   · 공통수학1 0209 일차부등식 2종 · 0211 연립이차부등식 2종  ← v137: `(B)` · `(2)(B)` 2쌍 (v132 에서 값 1 시작)
 *     → 값 1 은 「1회차 이름이 `(B)`」 표시(그대로) — 1회차 시험지 이름은 회차 번호 없이 `과목 코드.단원(B)` (dailyTestName · dailyRoundBare)
 *       · 회차 수는 맵의 `(2)(B)` PDF 를 dailyRoundsFor 가 보고 2 로 늘립니다(값 1 에서 시작해 높은 회차를 찾음 · 회차 버튼 `(B)` · `(2)(B)` 는 dailyRoundLabel).
 *   · 중2-2 0501 경우의 수 3종  ← v133: (1)(B)~(3)(B) 3쌍 · 나머지 중2-2 15단원은 2회씩
 *   · 미적분1 22단원 모두 2회씩  ← v136: 추가 없음(기본 2회 그대로)
 *   · 확률과통계 16단원 모두 2회씩  ← v138: 추가 없음(기본 2회 그대로)
 *   · 기하 18단원 모두 2회씩  ← v146: 추가 없음(기본 2회 그대로)
 *   · 공통수학1 (C) 20단원 모두 2회씩((1)(C) · (2)(C))  ← v153: EXTRA_ROUNDS 는 (B) 전용 — (C) 회차는 dailyRoundsFor(…, 'C') 가 맵의 (C) 키에서 셉니다.
 * v126 에서 2회차로 되돌렸던 중3-1 0201 은 v128 에서 (3)(B) PDF 가 드라이브에 올라와(2026-12-28 14:01 KST)
 * 다시 3회차가 되었습니다(ClassIQ 27종 = 27쌍 완주).
 * 나중에 다른 단원도 (3)(B) PDF 가 생기면 DAILY_TEST_PDF_MAP 에 ID 를 넣거나
 * 여기에 `'과목 코드': N` 한 줄을 더하면 회차 버튼이 늘어납니다. */
var DAILY_TEST_EXTRA_ROUNDS = { '공통수학2 0203': 3, '중3-2 0101': 3, '중3-1 0201': 3,
  '중2-1 0101': 4, '중2-1 0102': 3, '중2-1 0103': 3, '중2-1 0105': 4, '중2-1 0304': 3,
  '공통수학1 0103': 3, '공통수학1 0104': 4, '공통수학1 0105': 3, '공통수학1 0201': 4,
  '공통수학1 0209': 1, '공통수학1 0211': 1,
  '중2-2 0501': 3 };
var DAILY_TEST_ROUND_MAX = 5;

var DAILY_KEY_LAST = 'mj_daily_last_v1';   // 기기에 마지막으로 고른 과목·단원·회차
var DAILY_KEY_SEL = 'mj_daily_sel_v1';     // 선생님|학생 → 최근 선택 · 출력 체크 (이 기기에만)

/* 모달 상태 — open · 이름 · 줄 종류(특강 등) · 과목 · 단원 코드 · 회차(1~) · 오답번호 입력(wrong · wrongTn)
 * v142 — prev(직전 시험지 기록) · prevNav(직전 시험지의 과목·단원·회차 이동 정보)
 * v143 — major(선택된 대단원 탭 키 '01'·'02'… 또는 'all') · query(단원 검색어)
 * v153 — type(시험지 유형 'B' 베이직 | 'C' 상위 난이도 · 기본 'B' · kind 는 줄 종류(특강 등) 그대로) */
var DAILY = { open: false, name: '', kind: '', type: 'B', subj: '', code: '', round: 1, wrong: '', wrongTn: '', prev: null, prevNav: null, major: '', query: '' };

/* ───────────── 시험지 이름 · PDF 맵 도우미 (검사하기 쉬운 순수 함수) ───────────── */

/** 1회차가 회차 번호 없는 `(B)` 로 쓰는 단원인가 — DAILY_TEST_EXTRA_ROUNDS 값 1 (v132 · v137: 공통수학1 0209 일차부등식 · 0211 연립이차부등식) */
function dailyRoundBare(subj, code){
  var k = String(subj == null ? '' : subj).trim() + ' ' + String(code == null ? '' : code).trim();
  if (typeof DAILY_TEST_EXTRA_ROUNDS === 'undefined' || !DAILY_TEST_EXTRA_ROUNDS) return false;
  return Object.prototype.hasOwnProperty.call(DAILY_TEST_EXTRA_ROUNDS, k) &&
    parseInt(DAILY_TEST_EXTRA_ROUNDS[k], 10) === 1;
}

/** v153 — 시험지 유형 `(B)` 베이직 · `(C)` 상위 난이도(10문항). 기본 'B' */
var DAILY_TEST_KINDS = ['B', 'C'];
function dailyKindNorm(kind){
  var k = String(kind == null ? '' : kind).trim().toUpperCase();
  return k === 'C' ? 'C' : 'B';
}
/** 그 단원에 (C) 시험지 PDF 가 있는가 — DAILY_TEST_PDF_MAP 에 그 단원의 `…(n)(C)` 키가 하나라도 있으면 true (v153) */
function dailyUnitHasC(subj, code){
  var mid = dailyUnitMid(subj, code);
  if (!subj || !code || !mid) return false;
  for (var r = 1; r <= DAILY_TEST_ROUND_MAX; r++) if (dailyPdfId(dailyTestName(subj, code, mid, r, 'C'))) return true;
  return false;
}
/** 그 과목에 (C) 시험지 PDF 가 한 단원이라도 있는가 — ① 시험지 선택의 `유형` 줄(#dailyKinds)을 보여 줄지 (v153 · 지금은 공통수학1 만 true) */
function dailySubjectHasC(subj){
  var units = dailyUnitList(subj), i;
  for (i = 0; i < units.length; i++) if (dailyUnitHasC(subj, units[i].code)) return true;
  return false;
}

/** 회차 버튼 글자 — 1회차가 `(B)` 인 단원(v132 · v137)은 1회차 `(B)` · 다음은 `(2)(B)` · 나머지는 `(1)(B)` · `(2)(B)` …
 *  v153 — 유형이 (C) 면 회차 번호 있는 `(1)(C)` · `(2)(C)` … (0209·0211 도 (C) 는 `(1)(C)`) */
function dailyRoundLabel(subj, code, i, rn, kind){
  if (dailyKindNorm(kind) === 'C') return '(' + i + ')(C)';
  return (i === 1 && dailyRoundBare(subj, code)) ? '(B)' : ('(' + i + ')(B)');
}

/** 시험지 이름 — `과목 코드.단원(회차)(B)` (예: `공통수학2 0101.두 점 사이의 거리(1)(B)`)
 *  v132 · v137 — 1회차가 회차 번호 없는 단원(DAILY_TEST_EXTRA_ROUNDS 값 1 · 공통수학1 0209·0211 · dailyRoundBare)은 1회차 `과목 코드.단원(B)`
 *  (예: `공통수학1 0209.일차부등식(B)` · 드라이브 파일 이름과 같음). 회차 2 이상은 그대로 `(2)(B)`.
 *  v153 — 유형이 (C) 면 `과목 코드.단원(회차)(C)` (예: `공통수학1 0101.다항식의 계산(1)(C)`) — 회차 번호는 항상 붙습니다. */
function dailyTestName(subj, code, mid, round, kind){
  var s = String(subj == null ? '' : subj).trim();
  var c = String(code == null ? '' : code).trim();
  var m = String(mid == null ? '' : mid).trim();
  var r = Math.max(1, parseInt(round, 10) || 1);
  if (!s || !c || !m) return '';
  if (dailyKindNorm(kind) === 'C') return s + ' ' + c + '.' + m + '(' + r + ')(C)';
  if (r === 1 && dailyRoundBare(s, c)){
    return s + ' ' + c + '.' + m + '(B)';
  }
  return s + ' ' + c + '.' + m + '(' + r + ')(B)';
}

/** DAILY_TEST_PDF_MAP 에서 시험지 이름의 Drive File ID — 없으면 '' */
function dailyPdfId(testName){
  var map = (typeof DAILY_TEST_PDF_MAP !== 'undefined' && DAILY_TEST_PDF_MAP) ? DAILY_TEST_PDF_MAP : null;
  if (!map) return '';
  var k = String(testName == null ? '' : testName).trim();
  if (!k) return '';
  if (!Object.prototype.hasOwnProperty.call(map, k)) return '';
  var v = map[k];
  if (v && typeof v === 'object') v = v.id || '';       // { id: '…' } 모양도 받습니다
  return String(v == null ? '' : v).trim();
}

/** Drive PDF 주소 — mode 'view'(새 탭 보기) · 'preview'(Drive 미리보기 · 도구 모음의 인쇄) */
function dailyPdfUrl(testName, mode){
  var id = dailyPdfId(testName);
  if (!id) return '';
  return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/' + (mode === 'preview' ? 'preview' : 'view');
}

/** DAILY_TEST_PDF_MAP 에서 그 시험지의 해설지(_해설지.pdf) Drive File ID — 없으면 ''
 *  (맵 값이 { id, sol } 객체일 때만 sol 을 읽습니다. 문자열 값은 시험지 ID 하나뿐입니다) */
function dailySolId(testName){
  var map = (typeof DAILY_TEST_PDF_MAP !== 'undefined' && DAILY_TEST_PDF_MAP) ? DAILY_TEST_PDF_MAP : null;
  if (!map) return '';
  var k = String(testName == null ? '' : testName).trim();
  if (!k) return '';
  if (!Object.prototype.hasOwnProperty.call(map, k)) return '';
  var v = map[k];
  if (!v || typeof v !== 'object') return '';
  return String(v.sol || v.solution || '').trim();
}

/** 해설지 Drive 주소 — mode 'view'(새 탭 보기) · 'preview' */
function dailySolUrl(testName, mode){
  var id = dailySolId(testName);
  if (!id) return '';
  return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/' + (mode === 'preview' ? 'preview' : 'view');
}

/** 과목의 단원 목록 — [{code:'0101', mid:'두 점 사이의 거리', no, major}] (교재목차 그대로 · noteUnitCodes) */
function dailyUnitList(subj){
  if (typeof noteUnits !== 'function' || typeof noteUnitCodes !== 'function') return [];
  var units = noteUnits(subj), codes = noteUnitCodes(subj), out = [], i;
  for (i = 0; i < units.length; i++){
    out.push({ code: String(codes[i] || ''), mid: String(units[i].mid == null ? '' : units[i].mid),
      no: units[i].no, major: units[i].major });
  }
  return out;
}

/** 과목·단원 코드의 중단원 이름 — 없으면 '' */
function dailyUnitMid(subj, code){
  var units = dailyUnitList(subj);
  for (var i = 0; i < units.length; i++) if (units[i].code === String(code)) return units[i].mid;
  return '';
}

/* ───────────── v143 — 대단원 탭 묶기 · 단원 검색(초성) · 직전 시험지 다음 회차/다음 단원 ───────────── */

/** 단원 코드의 대단원 키 — 앞 2자리 ('0301' → '03') · 4자리 숫자가 아니면 '' */
function dailyMajorKey(code){
  var c = String(code == null ? '' : code).replace(/\s+/g, '');
  return /^\d{4}$/.test(c) ? c.slice(0, 2) : '';
}

/** 대단원 이름 정리 — 'Ⅰ. 도형의 방정식' → '도형의 방정식' (로마숫자·번호 접두어를 뗍니다) */
function dailyMajorName(raw){
  var s = String(raw == null ? '' : raw).trim();
  if (!s) return '';
  s = s.replace(/^[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ]+\s*[.．·:]?\s*/, '');
  s = s.replace(/^(?:[IVXLC]+|\d+)\s*[.．)）:]\s*/i, '');
  return s.trim();
}

/** 과목의 대단원 목록 — 단원 코드 앞 2자리 기준 자동 묶기 (교재목차 순서대로)
 *  [{ key:'01', no:1, name:'도형의 방정식', label:'1단원 도형의 방정식', units:[단원…] }, …] */
function dailyMajorList(subj){
  var units = dailyUnitList(subj), out = [], map = {}, i;
  for (i = 0; i < units.length; i++){
    var u = units[i], key = dailyMajorKey(u.code) || ('g' + i);
    var g = map[key];
    if (!g){
      var num = parseInt(key, 10);
      g = map[key] = { key: key, no: (num > 0) ? num : (out.length + 1), name: '', units: [] };
      out.push(g);
    }
    if (!g.name) g.name = dailyMajorName(u.major);
    g.units.push(u);
  }
  for (i = 0; i < out.length; i++) out[i].label = out[i].no + '단원' + (out[i].name ? ' ' + out[i].name : '');
  return out;
}

/** 지금 과목에서 켜져 있는 대단원 탭 키 — 'all' · '01' … (대단원이 1개뿐이거나 없으면 'all') */
function dailyMajorCur(){
  var list = dailyMajorList(DAILY.subj);
  if (list.length <= 1) return 'all';
  var m = String(DAILY.major == null ? '' : DAILY.major);
  if (m === 'all') return 'all';
  for (var i = 0; i < list.length; i++) if (list[i].key === m) return m;
  return 'all';
}

/** 그 과목·대단원 키에 속한 단원만 — 'all' 이면 전체 */
function dailyUnitsInMajor(subj, majorKey){
  var units = dailyUnitList(subj), k = String(majorKey == null ? '' : majorKey);
  if (!k || k === 'all') return units;
  var out = [];
  for (var i = 0; i < units.length; i++) if (dailyMajorKey(units[i].code) === k) out.push(units[i]);
  return out;
}

/** 그 과목 단원 목록의 바로 다음 단원 — 없으면 null (▶ 다음 단원) */
function dailyNextUnit(subj, code){
  var units = dailyUnitList(subj), c = String(code == null ? '' : code);
  for (var i = 0; i < units.length; i++){
    if (units[i].code === c){
      if (i + 1 >= units.length) return null;
      var n = units[i + 1];
      return { code: n.code, mid: n.mid, major: n.major, majorKey: dailyMajorKey(n.code) };
    }
  }
  return null;
}

/** 검색어 정리 — 모든 공백 제거 · 소문자 */
function dailySearchNorm(q){ return String(q == null ? '' : q).replace(/\s+/g, '').toLowerCase(); }

/** 한글 → 초성 (기존 choOf 재사용 · 없으면 빈 값) */
function dailyCho(s){ return (typeof choOf === 'function') ? String(choOf(String(s == null ? '' : s)) || '') : ''; }

/** 단원이 검색어에 맞는가 — 단원 코드(0301) · 키워드(함수) · 초성(ㅎㅅ) · 대단원 이름 · 과목 이름 */
function dailySearchHit(subj, u, q){
  var s = dailySearchNorm(q);
  if (!s) return false;
  var code = String(u && u.code != null ? u.code : '');
  if (code.indexOf(s) >= 0) return true;
  var mid = String(u && u.mid != null ? u.mid : '');
  var maj = (u && u.majorName != null) ? String(u.majorName) : dailyMajorName(u && u.major);
  var mn = dailySearchNorm(mid), jn = dailySearchNorm(maj), sn = dailySearchNorm(subj);
  if (mn && mn.indexOf(s) >= 0) return true;
  if (jn && jn.indexOf(s) >= 0) return true;
  if (mid && dailyCho(mid).toLowerCase().indexOf(s) >= 0) return true;
  if (maj && dailyCho(maj).toLowerCase().indexOf(s) >= 0) return true;
  if (sn && sn.indexOf(s) >= 0) return true;
  return false;
}

/** 전체 과목 단원 검색 — 현재 과목 먼저, 그다음 교재목차 과목 순서
 *  [{ subj, code, mid, major, majorKey, majorName, majorNo }] */
function dailySearchUnits(q){
  var s = dailySearchNorm(q);
  if (!s) return [];
  var subs = (typeof noteSubjects === 'function') ? noteSubjects() : [], order = [], i, k;
  if (DAILY.subj && subs.indexOf(DAILY.subj) >= 0) order.push(DAILY.subj);
  for (i = 0; i < subs.length; i++) if (subs[i] !== DAILY.subj) order.push(subs[i]);
  var out = [];
  for (k = 0; k < order.length; k++){
    var subj = order[k], units = dailyUnitList(subj);
    for (i = 0; i < units.length; i++){
      var u = units[i], majName = dailyMajorName(u.major);
      if (!dailySearchHit(subj, { code: u.code, mid: u.mid, major: u.major, majorName: majName }, s)) continue;
      out.push({ subj: subj, code: String(u.code || ''), mid: String(u.mid == null ? '' : u.mid),
        major: String(u.major == null ? '' : u.major), majorKey: dailyMajorKey(u.code), majorName: majName,
        majorNo: parseInt(dailyMajorKey(u.code), 10) || 0, hasC: dailyUnitHasC(subj, String(u.code || '')) });
    }
  }
  return out;
}

/** 검색어 비우기 — DAILY.query 와 입력칸(#dailySearch) 값 모두 */
function dailyClearQuery(){
  DAILY.query = '';
  var inp = $('#dailySearch'); if (inp) inp.value = '';
}

/** 검색어 바꾸기 — 입력칸 값과 맞춰 저장하고 다시 그립니다 */
function dailySearchSet(q){
  if (!DAILY.open) return;
  DAILY.query = String(q == null ? '' : q);
  var inp = $('#dailySearch'); if (inp && inp.value !== DAILY.query) inp.value = DAILY.query;
  dailyRender();
}

/** 검색어 지우기 — × 버튼 (입력칸으로 돌아갑니다) */
function dailySearchClear(){
  if (!DAILY.open) return;
  dailyClearQuery();
  dailyRender();
  var inp = $('#dailySearch'); try { if (inp && inp.focus) inp.focus(); } catch(e){}
}

/** 검색 결과 클릭 — 그 과목 · 대단원 탭 · 단원 1회차로 즉시 이동하고 검색어를 비웁니다 */
function dailySearchPick(subj, code){
  if (!DAILY.open) return;
  var s = String(subj == null ? '' : subj), c = String(code == null ? '' : code);
  var subs = (typeof noteSubjects === 'function') ? noteSubjects() : [];
  if (subs.indexOf(s) < 0) return;
  var units = dailyUnitList(s), ok = false;
  for (var i = 0; i < units.length; i++) if (units[i].code === c){ ok = true; break; }
  if (!ok) return;
  DAILY.subj = s;
  DAILY.code = c;
  DAILY.round = 1;
  DAILY.type = (dailyKindNorm(DAILY.type) === 'C' && dailyUnitHasC(s, c)) ? 'C' : 'B';   // v153 — (C) 를 보던 중 그 단원에 (C) 가 있으면 (C) 유지
  DAILY.major = dailyMajorKey(c) || 'all';
  dailyClearQuery();
  dailyRemember();
  dailyRender();
  var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
  toast('단원 선택 — ' + dailyCurrentName());
}

/** 그 단원의 회차 수 — 기본 2 · DAILY_TEST_EXTRA_ROUNDS(공통수학2 0203 · 중3-2 0101 → 3 · 중2-1 0101·0105 → 4 등) · PDF 맵에 더 높은 회차가 있으면 그 회차까지
 *  v132 — EXTRA_ROUNDS 값이 1 이면 1회차 이름이 회차 번호 없는 `(B)`(공통수학1 0209 일차부등식 · 0211 연립이차부등식) — 1 에서 시작합니다.
 *  v137 — 공통수학1 0209·0211 도 맵에 `(2)(B)` PDF 가 있어 아래 for 문이 2 를 찾아 두 단원 모두 2회((B) · (2)(B))입니다.
 *  v153 — kind 'C' 면 맵의 `…(n)(C)` 키에서 회차 수를 셉니다(EXTRA_ROUNDS 는 (B) 전용 · (C) 가 없으면 0). */
function dailyRoundsFor(subj, code, mid, kind){
  if (dailyKindNorm(kind) === 'C'){
    if (!subj || !code || !mid) return 0;
    var nc = 0;
    for (var rc = 1; rc <= DAILY_TEST_ROUND_MAX; rc++){
      if (dailyPdfId(dailyTestName(subj, code, mid, rc, 'C'))) nc = rc;
    }
    return nc;
  }
  var n = 2;
  if (!subj || !code || !mid) return n;
  var key = String(subj) + ' ' + String(code);
  var exTab = (typeof DAILY_TEST_EXTRA_ROUNDS !== 'undefined' && DAILY_TEST_EXTRA_ROUNDS) ? DAILY_TEST_EXTRA_ROUNDS : null;
  if (exTab && Object.prototype.hasOwnProperty.call(exTab, key)){
    var ex = parseInt(exTab[key], 10) || 0;
    if (ex >= 1) n = ex;
  }
  for (var r = n + 1; r <= DAILY_TEST_ROUND_MAX; r++){
    if (dailyPdfId(dailyTestName(subj, code, mid, r))) n = r;
  }
  return n;
}

/* ───────────── 기기 저장 (localStorage — 이 기기에만) ───────────── */

function dailyLastLoad(){
  var o = null;
  try { o = JSON.parse(localStorage.getItem(DAILY_KEY_LAST) || 'null'); } catch(e){ o = null; }
  if (!o || typeof o !== 'object') o = {};
  if (!o.units || typeof o.units !== 'object') o.units = {};
  return o;
}
function dailyLastSave(o){
  try { localStorage.setItem(DAILY_KEY_LAST, JSON.stringify(o || {})); } catch(e){}
}
function dailySelLoad(){
  var o = null;
  try { o = JSON.parse(localStorage.getItem(DAILY_KEY_SEL) || 'null'); } catch(e){ o = null; }
  if (!o || typeof o !== 'object') o = {};
  return o;
}
function dailySelSave(o){
  try { localStorage.setItem(DAILY_KEY_SEL, JSON.stringify(o || {})); } catch(e){}
}
function dailySelKey(name){ return String(S.t || '') + '|' + String(name == null ? '' : name); }
/** 그 학생의 최근 선택 · 출력 체크 기록 — 없으면 null */
function dailyRecOf(name){
  var k = dailySelKey(name), o = dailySelLoad(), r = o[k];
  if (!r || typeof r !== 'object' || !r.name) return null;
  return r;
}
/** 그 학생의 기록을 저장합니다(선생님|학생 마다 1건) */
function dailyRecSet(name, rec){
  var k = dailySelKey(name), o = dailySelLoad();
  if (!rec || !rec.name) delete o[k]; else o[k] = rec;
  dailySelSave(o);
}
function dailyTodayStr(){ return String(todayYmd ? todayYmd() : '').replace(/-/g, '.'); }

/** 지금 고른 과목·단원·회차·유형의 시험지 이름 */
function dailyCurrentName(){
  if (!DAILY.subj || !DAILY.code) return '';
  return dailyTestName(DAILY.subj, DAILY.code, dailyUnitMid(DAILY.subj, DAILY.code), DAILY.round, DAILY.type);
}
/** 지금 상태를 기기에 기억(과목별 마지막 단원·회차·유형) */
function dailyRemember(){
  if (!DAILY.subj) return;
  var o = dailyLastLoad();
  o.subj = DAILY.subj;
  if (DAILY.code) o.units[DAILY.subj] = { code: DAILY.code, round: DAILY.round, type: dailyKindNorm(DAILY.type) };
  dailyLastSave(o);
}

/* ───────────── v142 — 직전 시험지 (누적기록 G열) · 시험명 칸 상태 ───────────── */

/** 이 학생의 누적기록에서 현재 날짜(beforeDate · 기본 S.date)보다 이전에 본 가장 최근 일일테스트(G열) — 없으면 null
 *  · S.idx[name](지금 선생님 기록 · 날짜 내림차순)과 S.byT(모든 선생님)를 합쳐 이름이 같은 기록만 봅니다.
 *  · G열 값은 `시험명 | 점수` → testSplit 으로 { name, score } 로 나눕니다(점수 없으면 '').
 *  · 같은 날짜(현재 날짜 포함)와 그 뒤 날짜는 제외 — 「바로 이전에 본」 시험지만 고릅니다.
 *  반환: { date:'YYYY-MM-DD', test:'시험명 | 점수', name:'시험명', score:'점수', raw: 기록 } 또는 null */
function dailyPrevTest(name, beforeDate){
  var nm = String(name == null ? '' : name).trim();
  if (!nm) return null;
  var cur = String(beforeDate == null ? (S.date || '') : beforeDate).trim();
  var cand = [], seen = {}, seq = 0;
  function pushList(arr){
    if (!arr || !arr.length) return;
    for (var i = 0; i < arr.length; i++){
      var r = arr[i];
      if (!r || String(r.name == null ? '' : r.name).trim() !== nm) continue;
      var t = String(r.test == null ? '' : r.test).trim();
      if (!t) continue;
      var d = String(r.date == null ? '' : r.date).trim();
      if (!d) continue;
      if (cur && d >= cur) continue;                      // 오늘(현재 날짜)과 그 뒤는 제외
      var key = d + '|' + String(r.kind || '') + '|' + t;
      if (seen[key]) continue;
      seen[key] = 1;
      var p;
      if (typeof testSplit === 'function') p = testSplit(t);
      else {
        var cut = t.indexOf('|');
        p = (cut < 0) ? { name: t, score: '' } : { name: t.slice(0, cut).trim(), score: t.slice(cut + 1).trim() };
      }
      cand.push({ date: d, test: t, name: String(p.name || t), score: String(p.score || ''), raw: r, ord: seq++ });
    }
  }
  pushList(S.idx && S.idx[nm]);
  if (S.byT){
    var ts = Object.keys(S.byT);
    for (var k = 0; k < ts.length; k++) pushList(S.byT[ts[k]]);
  }
  if (!cand.length) return null;
  cand.sort(function(a, b){ return a.date < b.date ? 1 : (a.date > b.date ? -1 : (a.ord - b.ord)); });
  return cand[0];
}

/** 시험지 이름(`과목 코드.단원(회차)(B)` · (C))을 지금 교재목차 기준으로 풀어 봅니다 — { subj, code, round, rounds, kind } 또는 null
 *  · round 0 = 이름은 조금 달라도 과목·단원 코드는 찾음(그 단원 1회차로 이동).
 *  · v153 — 이름이 `(C)` 로 끝나면 kind 'C' 로 그 (C) 회차 수에서 찾습니다. */
function dailyParseTestName(testName){
  var s = String(testName == null ? '' : testName).trim();
  if (!s) return null;
  var subs = (typeof noteSubjects === 'function') ? noteSubjects() : [], i, subj = '';
  for (i = 0; i < subs.length; i++){
    if (s.indexOf(subs[i] + ' ') === 0 && subs[i].length > subj.length) subj = subs[i];
  }
  if (!subj) return null;
  var rest = s.slice(subj.length + 1);
  var m = rest.match(/^(\d{4})\./);
  if (!m) return null;
  var code = m[1], units = dailyUnitList(subj), ok = false;
  for (i = 0; i < units.length; i++) if (units[i].code === code){ ok = true; break; }
  if (!ok) return null;
  var kind = /\(C\)$/.test(s) ? 'C' : 'B';
  var mid = dailyUnitMid(subj, code), rn = dailyRoundsFor(subj, code, mid, kind), round = 0;
  for (var r = 1; r <= rn; r++) if (dailyTestName(subj, code, mid, r, kind) === s){ round = r; break; }
  return { subj: subj, code: code, round: round, rounds: rn, type: kind };
}

/** 맨 위 #dailyPrev — 직전 시험지 표시. DAILY.prev · DAILY.prevNav 도 여기서 갱신합니다 */
function dailyPrevPaint(){
  var prev = dailyPrevTest(DAILY.name, S.date || '');
  var nav = prev ? dailyParseTestName(prev.name) : null;
  DAILY.prev = prev;
  DAILY.prevNav = nav;
  var box = $('#dailyPrev');
  if (!box) return;
  if (!prev){
    box.className = 'dprev none';
    box.innerHTML = '<span class="dprevl">직전 시험지</span>' +
      '<span class="dprevnone">직전 시험지 기록 없음</span><span class="dprevh">누적기록 G열 기준</span>';
    return;
  }
  var dt = String(prev.date || '').replace(/-/g, '.');
  var nm = prev.name || prev.test || '';
  var sc = String(prev.score || '').trim();
  var inner = '<span class="dprevdate">' + esc(dt) + '</span>' +
    '<span class="dprevsep">·</span><span class="dprevn">' + esc(nm) + '</span>' +
    (sc ? '<span class="dprevsc">' + esc(sc) + '</span>' : '');
  if (nav){
    var hasNext = (nav.round >= 1 && nav.round < nav.rounds);
    var hint = hasNext ? '누르면 다음 회차로 이동' : '누르면 이 단원으로 이동';
    /* v143 — ▶ 다음 회차(다음 회차가 있으면) · ▶ 다음 단원(그 과목의 바로 다음 단원이 있으면) 1클릭 버튼 */
    var nxtU = dailyNextUnit(nav.subj, nav.code);
    var go = '';
    if (hasNext) go += '<button type="button" class="dprevgo nr" data-dprev-next="round" title="' + esc('▶ 다음 회차 — ' + dailyTestName(nav.subj, nav.code, dailyUnitMid(nav.subj, nav.code), nav.round + 1, nav.type)) + '">▶ 다음 회차</button>';
    if (nxtU) go += '<button type="button" class="dprevgo nu" data-dprev-next="unit" title="' + esc('▶ 다음 단원 — ' + nxtU.code + '. ' + nxtU.mid) + '">▶ 다음 단원</button>';
    box.className = 'dprev on nav';
    box.innerHTML = '<span class="dprevl">직전 시험지</span>' +
      '<button type="button" class="dprevb" data-dprev="1" title="' + esc('직전 시험지 — ' + hint) + '">' + inner + '</button>' +
      '<span class="dprevh">' + esc(hint) + '</span>' +
      (go ? '<span class="dprevnav">' + go + '</span>' : '');
  } else {
    box.className = 'dprev on';
    box.innerHTML = '<span class="dprevl">직전 시험지</span>' +
      '<span class="dprevb static">' + inner + '</span><span class="dprevh">누적기록 G열 기준</span>';
  }
}

/** 직전 시험지 버튼 클릭 — 그 과목·단원으로 이동하고, 다음 회차가 있으면 다음 회차로 */
function dailyPrevPick(){
  if (!DAILY.open) return;
  var nav = DAILY.prevNav;
  if (!nav) return;
  var subs = (typeof noteSubjects === 'function') ? noteSubjects() : [];
  if (subs.indexOf(nav.subj) < 0) return;
  var units = dailyUnitList(nav.subj), ok = false;
  for (var i = 0; i < units.length; i++) if (units[i].code === nav.code){ ok = true; break; }
  if (!ok) return;
  var kd = (nav.type === 'C' && dailyUnitHasC(nav.subj, nav.code)) ? 'C' : 'B';
  var rn = dailyRoundsFor(nav.subj, nav.code, dailyUnitMid(nav.subj, nav.code), kd);
  var r = (nav.round >= 1 && nav.round < rn) ? (nav.round + 1) : (nav.round >= 1 ? nav.round : 1);
  DAILY.subj = nav.subj;
  DAILY.code = nav.code;
  DAILY.type = kd;
  DAILY.round = Math.min(Math.max(1, r), rn || 1);
  DAILY.major = dailyMajorKey(nav.code) || 'all';   // v143 — 그 단원이 속한 대단원 탭으로
  dailyClearQuery();
  dailyRemember();
  dailyRender();
  var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
  toast('직전 시험지 기준 — ' + dailyCurrentName());
}

/** v143 — 직전 시험지 ▶ 다음 회차 — 그 과목·단원의 다음 회차로 1클릭 이동 */
function dailyPrevNextRound(){
  if (!DAILY.open) return;
  var nav = DAILY.prevNav;
  if (!nav) return;
  var kd = (nav.type === 'C' && dailyUnitHasC(nav.subj, nav.code)) ? 'C' : 'B';
  var rn = dailyRoundsFor(nav.subj, nav.code, dailyUnitMid(nav.subj, nav.code), kd);
  if (!(nav.round >= 1 && nav.round < rn)) return;
  DAILY.subj = nav.subj;
  DAILY.code = nav.code;
  DAILY.type = kd;
  DAILY.round = Math.min(nav.round + 1, rn);
  DAILY.major = dailyMajorKey(nav.code) || 'all';
  dailyClearQuery();
  dailyRemember();
  dailyRender();
  var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
  toast('▶ 다음 회차 — ' + dailyCurrentName());
}

/** v143 — 직전 시험지 ▶ 다음 단원 — 그 과목의 바로 다음 단원 1회차로 1클릭 이동 */
function dailyPrevNextUnit(){
  if (!DAILY.open) return;
  var nav = DAILY.prevNav;
  if (!nav) return;
  var nu = dailyNextUnit(nav.subj, nav.code);
  if (!nu) return;
  var kdN = (nav.type === 'C' && dailyUnitHasC(nav.subj, nu.code)) ? 'C' : 'B';
  DAILY.subj = nav.subj;
  DAILY.code = nu.code;
  DAILY.type = kdN;
  DAILY.round = 1;
  DAILY.major = dailyMajorKey(nu.code) || 'all';
  dailyClearQuery();
  dailyRemember();
  dailyRender();
  var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
  toast('▶ 다음 단원 — ' + dailyCurrentName() + (nav.type === 'C' && kdN === 'B' ? ' ((C) 시험지가 없어 (B)로)' : ''));
}

/** 오늘 줄의 「일일테스트」 시험명 칸(.tp-n) 지금 값 — 줄이나 칸이 없으면 null */
function dailyPutCur(){
  var nm = DAILY.name, tr = null;
  if (nm && typeof rowByName === 'function'){ tr = rowByName(nm, DAILY.kind || ''); if (!tr) tr = rowByName(nm); }
  if (!tr) return null;
  var inp = tr.querySelector('td.test .tp-n');
  return inp ? String(inp.value == null ? '' : inp.value) : null;
}

/** ② 시험명 칸에 넣기 상태 — 버튼(.done) · 옆 배지(#dailyPutState)를 지금 시험명 칸 값으로 맞춥니다 */
function dailyPutPaint(tn){
  var cur = dailyPutCur();
  var st = $('#dailyPutState');
  var ok = !!(tn && cur !== null && String(cur).trim() === tn);
  if (st){
    if (cur === null){ st.className = 'dputst none'; st.textContent = '오늘 줄을 찾지 못했습니다'; }
    else if (!tn){ st.className = 'dputst none'; st.textContent = '시험지를 먼저 골라 주세요'; }
    else if (ok){ st.className = 'dputst ok'; st.textContent = '✓ 시험명 칸에 넣었습니다'; }
    else if (String(cur).trim()){ st.className = 'dputst other'; st.textContent = '칸에 다른 시험명이 들어 있음 — 눌러서 바꾸기'; }
    else { st.className = 'dputst none'; st.textContent = '아직 시험명 칸에 넣지 않았습니다'; }
  }
  var b = $('#dailyPut');
  if (b){
    b.className = 'btn primary mini dput' + (ok ? ' done' : '');
    b.setAttribute('aria-pressed', ok ? 'true' : 'false');
  }
  return ok;
}

/* ───────────── 모달 열기 · 닫기 ───────────── */

/** 학생 줄 `📝 일일테스트` 버튼 → 이 학생의 일일테스트 선택 칸을 엽니다 */
function dailyOpen(student, kind){
  var nm = String(student == null ? '' : student).trim();
  if (!nm) return;
  /* 교재목차(개념노트 지연 묶음)가 아직 없으면 먼저 받아 온 뒤 엽니다 */
  if (typeof nlazyReady === 'function' && !nlazyReady()){
    if (S.noteLazy !== 'busy') toast('일일테스트 목차를 불러오는 중입니다…');
    if (typeof nlazyEnsure === 'function'){
      nlazyEnsure(function(ok){ if (ok) dailyOpen(nm, kind); else toast('교재목차를 불러오지 못했습니다.', true); });
    }
    return;
  }
  var subs = (typeof noteSubjects === 'function') ? noteSubjects() : [];
  if (!subs.length){ toast('교재목차 시트에 과목·단원이 없습니다.', true); return; }

  DAILY.open = true;
  DAILY.name = nm;
  DAILY.kind = kind || '';

  var rec = dailyRecOf(nm);
  var last = dailyLastLoad();
  var subj = '';
  if (rec && rec.subj && subs.indexOf(rec.subj) >= 0) subj = rec.subj;      // ① 이 학생 최근 선택
  if (!subj){
    var cur = '';
    try { cur = noteRateSubject(nm) || ''; } catch(e){}
    if (cur && subs.indexOf(cur) >= 0) subj = cur;                          // ② 개념노트 진행 중 과목
  }
  if (!subj){
    if (last.subj && subs.indexOf(last.subj) >= 0) subj = last.subj;       // ③ 지난번에 고른 과목
    else subj = subs[0] || '';
  }
  DAILY.subj = subj;

  var units = dailyUnitList(subj), code = '', i;
  var want = (rec && rec.subj === subj && rec.code) ? rec.code
    : ((last.units && last.units[subj]) ? last.units[subj].code : '');
  for (i = 0; i < units.length; i++) if (units[i].code === want) code = want;
  if (!code) code = units.length ? units[0].code : '';
  DAILY.code = code;

  var kind0 = 'B';                                                      // v153 — 이 학생 최근 선택 → 지난번 유형 → 기본 (B)
  if (rec && rec.subj === subj && rec.code === code){
    kind0 = rec.type ? dailyKindNorm(rec.type) : (/\(C\)$/.test(String(rec.name || '')) ? 'C' : 'B');
  } else if (last.units && last.units[subj] && last.units[subj].type){
    kind0 = dailyKindNorm(last.units[subj].type);
  }
  if (kind0 === 'C' && !dailyUnitHasC(subj, code)) kind0 = 'B';
  DAILY.type = kind0;
  var n = dailyRoundsFor(subj, code, dailyUnitMid(subj, code), DAILY.type);
  var wr = (rec && rec.subj === subj && rec.code === code) ? rec.round
    : ((last.units && last.units[subj]) ? last.units[subj].round : 1);
  DAILY.round = (wr >= 1 && wr <= n) ? Number(wr) : 1;
  DAILY.wrong = '';      // v121 — 열 때마다 그 시험지의 오늘 기록(또는 빈칸)으로 다시 채웁니다
  DAILY.wrongTn = '';
  DAILY.major = dailyMajorKey(code) || 'all';   // v143 — 지금 단원이 속한 대단원 탭을 기본 활성화
  DAILY.query = '';                             // v143 — 열 때마다 검색어 초기화
  var dsrch = $('#dailySearch'); if (dsrch) dsrch.value = '';

  dailyRemember();
  var box = $('#dailyModal');
  if (box) box.classList.remove('hidden');
  var who = $('#dailyWho'); if (who) who.textContent = nm;
  dailyRender();
  var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
  var db = $('#dailyBody'); if (db) db.scrollTop = 0;   // v142 — 열 때마다 맨 위(직전 시험지 · ① 시험지 선택)부터
}

/** 모달 닫기 (✕ · 바깥 클릭 · Esc) */
function dailyClose(){
  if (!DAILY.open) return;
  dailyPrintStop();          // v140 — 진행 중이던 원클릭 인쇄 요청·타이머 취소
  dailyPrintPaint();
  DAILY.open = false;
  var box = $('#dailyModal');
  if (box) box.classList.add('hidden');
}

/* ───────────── 고르기 (과목 · 단원 · 회차) ───────────── */

function dailyPick(what, val){
  if (!DAILY.open) return;
  if (what === 'subj'){
    var s = String(val == null ? '' : val);
    if (noteSubjects().indexOf(s) < 0 || s === DAILY.subj) return;
    DAILY.subj = s;
    var units = dailyUnitList(s), last = dailyLastLoad(), code = '', i;
    var want = (last.units && last.units[s]) ? last.units[s].code : '';
    for (i = 0; i < units.length; i++) if (units[i].code === want) code = want;
    if (!code) code = units.length ? units[0].code : '';
    DAILY.code = code;
    DAILY.major = dailyMajorKey(code) || 'all';   // v143 — 그 단원이 속한 대단원 탭
    var kindS = (last.units && last.units[s] && last.units[s].type) ? dailyKindNorm(last.units[s].type) : 'B';
    if (kindS === 'C' && !dailyUnitHasC(s, code)) kindS = 'B';
    DAILY.type = kindS;                            // v153 — 지난번 유형 (없거나 (C) 없는 단원이면 B)
    var n = dailyRoundsFor(s, code, dailyUnitMid(s, code), DAILY.type);
    var wr = (last.units && last.units[s]) ? last.units[s].round : 1;
    DAILY.round = (wr >= 1 && wr <= n) ? Number(wr) : 1;
    dailyRemember();
    dailyRender();
    var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
    return;
  }
  if (what === 'unit'){
    var c = String(val == null ? '' : val), uu = dailyUnitList(DAILY.subj);
    for (var j = 0; j < uu.length; j++){
      if (uu[j].code === c){
        if (c === DAILY.code) return;
        var wasC = (dailyKindNorm(DAILY.type) === 'C');
        DAILY.code = c;
        DAILY.round = 1;
        DAILY.major = dailyMajorKey(c) || 'all';   // v143 — 고른 단원의 대단원 탭으로
        if (!dailyUnitHasC(DAILY.subj, c)) DAILY.type = 'B';   // v153 — (C) 가 없는 단원이면 (B) 로
        dailyRemember();
        dailyRender();
        if (wasC && dailyKindNorm(DAILY.type) === 'B') toast(c + '.' + uu[j].mid + ' — (C) 시험지가 없어 (B)로 보여 줍니다.');
        return;
      }
    }
    return;
  }
  if (what === 'major'){
    /* v143 — 대단원 탭 클릭 — 그 대단원(01xx · 02xx …)의 소단원만 보이게 (선택한 시험지는 그대로 · 전체 탭 포함) */
    var mk = String(val == null ? '' : val), mlist = dailyMajorList(DAILY.subj);
    if (mlist.length <= 1) return;
    if (mk !== 'all'){
      var mok = false;
      for (var mj = 0; mj < mlist.length; mj++) if (mlist[mj].key === mk){ mok = true; break; }
      if (!mok) return;
    }
    var curM = dailyMajorCur();
    DAILY.major = mk;
    if (curM === mk) return;
    dailyRender();
    var umb = $('#dailyUnits'); if (umb) umb.scrollTop = 0;
    return;
  }
  if (what === 'kind'){
    /* v153 — 유형 (B)/(C) 칩 클릭 — (C) 가 없는 단원에서는 안내만 */
    var kd = dailyKindNorm(val);
    if (kd === 'C' && !dailyUnitHasC(DAILY.subj, DAILY.code)){
      toast('이 단원은 (C) 시험지가 없습니다 — (B)만 있습니다.', true);
      return;
    }
    if (kd === dailyKindNorm(DAILY.type)) return;
    DAILY.type = kd;
    var rnk = dailyRoundsFor(DAILY.subj, DAILY.code, dailyUnitMid(DAILY.subj, DAILY.code), kd);
    if (DAILY.round > rnk) DAILY.round = 1;   // (B) 3·4회차 → (C) 는 2회차까지라 1회차부터
    dailyRemember();
    dailyRender();
    return;
  }
  if (what === 'round'){
    var r = parseInt(val, 10) || 1;
    var rn = dailyRoundsFor(DAILY.subj, DAILY.code, dailyUnitMid(DAILY.subj, DAILY.code), DAILY.type);
    r = Math.min(Math.max(1, r), rn || 1);
    if (r === DAILY.round) return;
    DAILY.round = r;
    dailyRemember();
    dailyRender();
  }
}

/** `최근 선택` 칩 클릭 — 그 학생이 마지막으로 고른 시험지로 돌아갑니다 */
function dailyPickLast(){
  if (!DAILY.open || !DAILY.name) return;
  var rec = dailyRecOf(DAILY.name);
  if (!rec || !rec.subj) return;
  var subs = noteSubjects();
  if (subs.indexOf(rec.subj) < 0) return;
  var units = dailyUnitList(rec.subj), code = '', i;
  for (i = 0; i < units.length; i++) if (units[i].code === rec.code) code = rec.code;
  if (!code) return;
  var kdL = rec.type ? dailyKindNorm(rec.type) : (/\(C\)$/.test(String(rec.name || '')) ? 'C' : 'B');
  if (kdL === 'C' && !dailyUnitHasC(rec.subj, code)) kdL = 'B';
  var n = dailyRoundsFor(rec.subj, code, dailyUnitMid(rec.subj, code), kdL);
  DAILY.subj = rec.subj;
  DAILY.code = code;
  DAILY.type = kdL;
  DAILY.round = (rec.round >= 1 && rec.round <= n) ? Number(rec.round) : 1;
  DAILY.major = dailyMajorKey(code) || 'all';   // v143 — 그 단원이 속한 대단원 탭으로
  dailyClearQuery();
  dailyRemember();
  dailyRender();
  var ub = $('#dailyUnits'); if (ub) ub.scrollTop = 0;
}

/* ───────────── 1탭 반영 — 시험명 칸에 넣기 · 출력 체크 ───────────── */

/** 고른 시험지 이름을 그 학생 오늘 줄 「일일테스트」 시험명 칸에 넣습니다 (저장은 줄의 저장 버튼) */
function dailyPut(){
  var tn = dailyCurrentName();
  var nm = DAILY.name;
  if (!DAILY.open || !tn || !nm) return;
  var tr = null;
  if (typeof rowByName === 'function'){
    tr = rowByName(nm, DAILY.kind || '');
    if (!tr) tr = rowByName(nm);
  }
  if (!tr){ toast('오늘 줄을 찾지 못했습니다. 오늘의 수업 입력에서 다시 열어 주세요.', true); return; }
  var inp = tr.querySelector('td.test .tp-n');
  if (!inp){ toast('일일테스트 시험명 칸을 찾지 못했습니다.', true); return; }
  var rec = dailyRecOf(nm) || {};
  dailyRecSet(nm, { name: tn, subj: DAILY.subj, code: DAILY.code, round: DAILY.round, type: DAILY.type,
    at: dailyTodayStr(), printed: (rec.name === tn && !!rec.printed) });
  /* v142 — 이미 같은 시험명이 들어 있으면 다시 쓰지 않고 안내만 · 모달은 열린 채 */
  if (String(inp.value == null ? '' : inp.value).trim() === tn){
    dailyRender();
    toast('✓ 이미 시험명 칸에 들어 있습니다 — ' + tn);
    return;
  }
  inp.value = tn;
  var fired = false;
  try {
    if (typeof Event === 'function' && inp.dispatchEvent){
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      fired = true;
    }
  } catch(e){ fired = false; }
  if (!fired){
    /* 검사 환경처럼 이벤트가 없으면 초안을 직접 만듭니다 (화면의 input 처리와 같은 모양) */
    try {
      var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea'), me = tr.querySelector('td.memo textarea');
      S.drafts[k2(S.date, tr.dataset.name)] = { content: ta ? ta.value : '', note: ni ? ni.value : '',
        test: testOf(tr), memo: me ? me.value : '' };
    } catch(e2){}
  }
  /* v142 — 모달을 닫지 않고 유지(현님 요청) · 배지 「✓ 시험명 칸에 넣었습니다」 즉시 반영 → 곧바로 ③ 인쇄 클릭 */
  dailyRender();
  toast('✓ 시험명 칸에 넣었습니다 — ' + nm + ' 님 · ' + tn);
}

/** 이 학생·이 시험지의 출력 체크를 켜고 끕니다 (이 기기에만 저장) */
function dailyCheck(){
  var tn = dailyCurrentName();
  var nm = DAILY.name;
  if (!DAILY.open || !tn || !nm) return;
  var rec = dailyRecOf(nm) || {};
  var checked = !!(rec.name === tn && rec.printed);
  if (checked){
    dailyRecSet(nm, { name: tn, subj: DAILY.subj, code: DAILY.code, round: DAILY.round, type: DAILY.type,
      at: rec.at || dailyTodayStr(), printed: false });
    toast('🖨️ 출력 체크를 해제했습니다 — ' + nm);
  } else {
    dailyRecSet(nm, { name: tn, subj: DAILY.subj, code: DAILY.code, round: DAILY.round, type: DAILY.type,
      at: dailyTodayStr(), printed: true });
    toast('🖨️ 출력 체크 — ' + nm + ' · ' + tn);
  }
  dailyRender();
}

/* ───────────── v121 — 클큐 오답번호 (틀린 번호 · 1~12번 빠른 토글 · 교사 메모 태그) ─────────────
 *  · 오늘 줄의 🔒 교사 메모(누적기록 F열 · 학부모에게 보내지 않는 메모)에 표준 태그로 기록합니다.
 *      [클큐오답: 공통수학1 0202.이차방정식의풀이(1)(B) | 3, 7, 11]   (다 맞으면 | 만점)
 *  · 같은 시험지의 태그가 이미 있으면 새로 덧붙이지 않고 교체(덮어쓰기)합니다.
 *  · 교사 메모는 학부모 문자(60-lookup.js buildMsgAt)에 들어가지 않습니다.
 *    진도·과제·일일테스트 칸에 [클큐오답: …] 가 섞여도 clqStrip 으로 지웁니다.
 */

/** 입력한 틀린 번호에서 숫자만 — 중복 제거 · 오름차순 (예: '11, 3, 7' → [3, 7, 11] · 전각 숫자 허용) */
function dailyWrongNums(v){
  var s = String(v == null ? '' : v).replace(/[０-９]/g, function(ch){ return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); });
  var m = s.match(/\d+/g) || [], out = [], seen = {}, i, n;
  for (i = 0; i < m.length; i++){
    n = parseInt(m[i], 10);
    if (!(n > 0) || seen[n]) continue;
    seen[n] = 1; out.push(n);
  }
  out.sort(function(a, b){ return a - b; });
  return out;
}
/** 저장할 오답 표기 — 숫자·쉼표·공백만 있으면 '3, 7, 11' 로 정리 · 비면 '만점' · 그 밖의 글은 그대로 */
function dailyWrongCanon(v){
  var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  if (!s) return '만점';
  if (/^(만점|0)$/.test(s)) return '만점';
  if (/^[0-9０-９\s,，、;；\/·~\-–]+$/.test(s)){
    var nums = dailyWrongNums(s);
    return nums.length ? nums.join(', ') : '만점';
  }
  return s;
}
/** 표준 태그 — [클큐오답: 시험지 | 3, 7, 11] · 다 맞으면 | 만점 · 시험지가 없으면 '' */
function dailyWrongTag(test, wrong){
  var t = String(test == null ? '' : test).trim();
  if (!t) return '';
  return '[클큐오답: ' + t + ' | ' + dailyWrongCanon(wrong) + ']';
}
/** 메모 글에서 [클큐오답: …] 태그 모두 — [{test, wrong, raw, index}] */
function dailyWrongTags(text){
  var s = String(text == null ? '' : text), out = [], re = /\[클큐오답:\s*([^|\]]+?)\s*\|\s*([^\]]*?)\s*\]/g, m;
  while ((m = re.exec(s))){
    out.push({ test: String(m[1]).trim(), wrong: String(m[2]).trim() || '만점', raw: m[0], index: m.index });
  }
  return out;
}
/** 그 시험지의 마지막(최근) 태그 — 없으면 null */
function dailyWrongFor(text, test){
  var tags = dailyWrongTags(text), t = String(test == null ? '' : test).trim(), hit = null;
  for (var i = 0; i < tags.length; i++) if (tags[i].test === t) hit = tags[i];
  return hit;
}
/** 메모에서 가장 최근 태그 — 없으면 null */
function dailyWrongLatest(text){
  var tags = dailyWrongTags(text);
  return tags.length ? tags[tags.length - 1] : null;
}
/** 미리보기 글 — '오답: 3, 7, 11' · 만점이면 '만점' */
function dailyWrongLabel(wrong){
  var w = String(wrong == null ? '' : wrong).trim() || '만점';
  return w === '만점' ? '만점' : ('오답: ' + w);
}
/** 메모 글에 태그를 반영 — 같은 시험지 태그가 있으면 그 자리를 바꿔치기(중복은 하나로) · 없으면 끝에 새 줄로 */
function dailyWrongApplyMemo(memo, test, tag){
  var s = String(memo == null ? '' : memo);
  var t = String(test == null ? '' : test).trim();
  if (!t || !tag) return s;
  var re = /\[클큐오답:\s*([^|\]]+?)\s*\|\s*([^\]]*?)\s*\]/g, m, out = '', last = 0, placed = false, dropped = false;
  while ((m = re.exec(s))){
    out += s.slice(last, m.index);
    if (String(m[1]).trim() === t){
      if (!placed){ out += tag; placed = true; }     // v121 — 덮어쓰기(교체)
      else dropped = true;                            // 같은 시험지 중복 태그는 하나로
    } else {
      out += m[0];
    }
    last = m.index + m[0].length;
  }
  out += s.slice(last);
  if (placed){
    if (dropped) out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  } else {
    out = String(out).trim() ? (String(out).replace(/\s+$/, '') + '\n' + tag) : tag;
  }
  return out;
}
/** v129 — 메모에서 그 시험지의 [클큐오답: 시험지 | …] 태그만 깔끔하게 뺍니다
 *  · 다른 메모 줄 · 다른 시험지의 [클큐오답] 태그 · [과제: …] 태그는 글자 그대로 둡니다.
 *  · 태그가 자기 줄에만 있었으면 그 줄(줄바꿈)까지, 글 사이에 있었으면 남는 빈 칸만 정리합니다. */
function dailyWrongMemoWithout(memo, test){
  var s = String(memo == null ? '' : memo);
  var t = String(test == null ? '' : test).trim();
  if (!t || s.indexOf('[클큐오답') < 0) return s;
  var lines = s.split('\n'), out = [], changed = false;
  for (var i = 0; i < lines.length; i++){
    var line = lines[i], hit = false;
    var next = line.replace(/\[클큐오답:\s*([^|\]]+?)\s*\|\s*([^\]]*?)\s*\]/g, function(all, tt){
      if (String(tt).trim() === t){ hit = true; return '\u0001'; }
      return all;
    });
    if (!hit){ out.push(line); continue; }
    changed = true;
    next = next.replace(/\u0001/g, '').replace(/[ \t]{2,}/g, ' ').replace(/^\s+|\s+$/g, '');
    if (next) out.push(next);     // 태그만 있던 줄은 통째로 빠짐
  }
  if (!changed) return s;
  return out.join('\n').replace(/\n{2,}/g, '\n').trim();
}
/** 학부모 문자용 — [클큐오답: …] · v123 [과제: …] · v130 [오답노트: …] 내부 태그를 지웁니다
 *  (교사 메모는 문자에 쓰지 않지만 진도·과제·시험 칸에 섞여도 안전하게) */
function clqStrip(v){
  var s = String(v == null ? '' : v), had = false;
  if (s.indexOf('[클큐오답') >= 0){ s = s.replace(/[ \t]*\[클큐오답:[^\]]*\][ \t]*/g, ' '); had = true; }
  if (s.indexOf('[과제:') >= 0){ s = s.replace(/[ \t]*\[과제:[^\]]*\][ \t]*/g, ' '); had = true; }
  if (s.indexOf('[오답노트') >= 0){ s = s.replace(/[ \t]*\[오답노트:[^\]]*\][ \t]*/g, ' '); had = true; }   // v130 — 오답노트 링크 태그
  if (!had) return s.trim();
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
}

/** 오늘 줄의 교사 메모 글 — 줄이 있으면 그 칸의 값(초안 포함), 없으면 저장된 기록의 메모
 *  v134 — textarea 에는 순수 메모만 보이므로 시스템 태그까지 합친 전체 메모(rowMemoFull)를 돌려줍니다. */
function dailyMemoOf(name, kind){
  var tr = null;
  if (typeof rowByName === 'function'){ tr = rowByName(name, kind || ''); if (!tr) tr = rowByName(name); }
  if (tr){ var ta = tr.querySelector('td.memo textarea'); if (ta) return rowMemoFull(tr); }
  var rec = (typeof recOn === 'function') ? recOn(name, S.date, kind || '') : null;
  return rec ? String(rec.memo || '') : '';
}

/** 모달의 오답번호 미리보기 · 1~12번 칩 상태를 지금 입력값으로 다시 그립니다 */
function dailyWrongPaint(){
  var wi = $('#dailyWrongInput');
  var nums = dailyWrongNums(wi ? wi.value : (DAILY.wrong || ''));
  var ch = $('#dailyWrongChips');
  if (ch){
    var h = '';
    for (var i = 1; i <= 12; i++){
      var on = nums.indexOf(i) >= 0;
      h += '<button type="button" class="dwq' + (on ? ' on' : '') + '" data-dwq="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + i + '번 ' + (on ? '빼기' : '넣기') + '">' + i + '</button>';
    }
    ch.innerHTML = h;
  }
  var pv = $('#dailyWrongPrev');
  if (pv){
    var tn = dailyCurrentName();
    var tag = tn ? dailyWrongFor(dailyMemoOf(DAILY.name, DAILY.kind), tn) : null;
    if (tag){
      pv.className = 'dwprev on';
      pv.innerHTML = '<span class="dwprevl">오늘 기록됨</span> <b class="dwprevv">' + esc(dailyWrongLabel(tag.wrong)) + '</b>';
    } else {
      pv.className = 'dwprev none';
      pv.textContent = '오늘 기록 없음';
    }
  }
  if (typeof dailyNotePaint === 'function') dailyNotePaint();   // v130 — 고른 시험지의 오답노트 열기·출력 버튼
}

/** 입력칸에 직접 쓴 글 — 상태에 기억하고 칩·미리보기만 맞춥니다 (입력칸 값은 건드리지 않음) */
function dailyWrongInput(v){
  DAILY.wrong = String(v == null ? '' : v);
  dailyWrongPaint();
}

/** 1~12번 칩 토글 — 입력칸에 번호를 넣거나 빼고 오름차순 '3, 7, 11' 로 정리 (13번 이상은 직접 입력) */
function dailyWrongToggle(n){
  if (!DAILY.open) return;
  n = parseInt(n, 10) || 0;
  if (!(n >= 1 && n <= 12)) return;
  var wi = $('#dailyWrongInput');
  var nums = dailyWrongNums(wi ? wi.value : DAILY.wrong);
  var at = nums.indexOf(n);
  if (at >= 0) nums.splice(at, 1); else nums.push(n);
  nums.sort(function(a, b){ return a - b; });
  var next = nums.length ? nums.join(', ') : '';
  if (wi) wi.value = next;
  DAILY.wrong = next;
  dailyWrongPaint();
}

/** 📝 오답번호 기록하기 — 오늘 줄 교사 메모에 [클큐오답: 시험지 | 번호] 태그를 넣고,
 *  v131 — 그 줄을 시트에 바로 저장합니다 (v129 초기화와 같은 줄 저장 그대로 — saveRows → apiSave).
 *  · 태그가 이미 같은 내용으로 저장돼 있으면 시트를 다시 저장하지 않습니다.
 *  · 줄·메모 칸을 찾지 못하면 기존처럼 안내 토스트만 띄우고 모달을 열린 채로 둡니다. */
function dailyWrongRecord(){
  var tn = dailyCurrentName();
  var nm = DAILY.name;
  if (!DAILY.open || !tn || !nm) return;
  var wi = $('#dailyWrongInput');
  var wrong = dailyWrongCanon(wi ? wi.value : DAILY.wrong);
  var tag = dailyWrongTag(tn, wrong);
  var tr = null;
  if (typeof rowByName === 'function'){ tr = rowByName(nm, DAILY.kind || ''); if (!tr) tr = rowByName(nm); }
  if (!tr){ toast('오늘 줄을 찾지 못했습니다. 오늘의 수업 입력에서 다시 열어 주세요.', true); return; }
  var memoEl = tr.querySelector('td.memo textarea');
  if (!memoEl){ toast('교사 메모 칸을 찾지 못했습니다.', true); return; }
  var before = rowMemoFull(tr);        // v134 — 순수 메모 + 보관 중인 시스템 태그(전체 메모)
  var kind = (tr.dataset && tr.dataset.kind === '특강') ? '특강' : (DAILY.kind || '');
  var rec = (typeof recOn === 'function') ? recOn(nm, S.date, kind) : null;
  var savedMemo = rec ? String(rec.memo || '') : '';
  var next = dailyWrongApplyMemo(before, tn, tag);
  rowMemoSet(tr, next);               // textarea 에는 순수 메모만 · [클큐오답] 태그는 _memoTags 로
  var fired = false;
  try {
    if (typeof Event === 'function' && memoEl.dispatchEvent){
      memoEl.dispatchEvent(new Event('input', { bubbles: true }));
      fired = true;
    }
  } catch(e){ fired = false; }
  if (!fired){
    /* 검사 환경처럼 이벤트가 없으면 초안을 직접 만듭니다 (화면의 input 처리와 같은 모양) */
    try {
      var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea');
      S.drafts[k2(S.date, tr.dataset.name)] = { content: ta ? ta.value : '', note: ni ? ni.value : '', test: testOf(tr), memo: next };
    } catch(e2){}
  }
  DAILY.wrong = (wrong === '만점') ? '' : wrong;
  try { if (typeof patchRow === 'function') patchRow(tr); } catch(e3){}
  dailyWrongPaint();      // 배지 · 「오늘 기록됨」 즉시 갱신
  /* v131 — 시트에 바로 저장 (바뀐 메모가 있을 때만) */
  var changed = (next.trim() !== savedMemo.trim());
  var didSave = false;
  if (changed && typeof saveRows === 'function'){
    try { saveRows([tr], '이 학생'); didSave = true; } catch(e4){ didSave = false; }
  }
  var wlab = (wrong === '만점') ? '만점' : wrong;
  dailyClose();
  if (didSave){
    toast('📝 ' + nm + ' 님 「' + tn + '」 오답(' + wlab + ')을 기록하고 시트에 저장했습니다.');
  } else if (changed){
    toast('📝 ' + nm + ' 님 「' + tn + '」 오답(' + wlab + ')을 기록했습니다 — 저장을 눌러 주세요.');
  } else {
    toast('📝 ' + nm + ' 님 「' + tn + '」 오답(' + wlab + ')은 이미 기록되어 있습니다.');
  }
  try { if (tr.scrollIntoView) tr.scrollIntoView({ block: 'center' }); } catch(e5){}
  var sv = tr.querySelector('td.act .btnrow');
  try { if (sv && sv.focus) sv.focus(); } catch(e6){}
}

/** v129 — 🧹 초기화 — 입력칸·1~12번 칩을 비우고, 오늘 줄 교사 메모에 저장된 이 시험지의 [클큐오답] 태그가 있으면
 *  그 태그만 지워 시트에 저장합니다(다른 메모 · 다른 시험지 태그 · [과제: …] 태그는 그대로).
 *  · 저장된 태그가 있으면 confirm() 확인 → 취소하면 아무것도 바꾸지 않음.
 *  · 미저장 입력·초안만 있을 때는 바로 비웁니다. */
function dailyWrongReset(){
  if (!DAILY.open) return;
  var nm = DAILY.name, tn = dailyCurrentName();
  var wi = $('#dailyWrongInput');
  var typed = (wi ? String(wi.value || '') : String(DAILY.wrong || ''));
  var hadInput = !!typed.replace(/\s+/g, '');
  var tr = null;
  if (typeof rowByName === 'function'){ tr = rowByName(nm, DAILY.kind || ''); if (!tr) tr = rowByName(nm); }
  if (!tr){
    if (wi) wi.value = '';
    DAILY.wrong = '';
    dailyWrongPaint();
    toast('오늘 줄을 찾지 못했습니다. 오늘의 수업 입력에서 다시 열어 주세요.', true);
    return;
  }
  var memoEl = tr.querySelector('td.memo textarea');
  if (!memoEl){
    if (wi) wi.value = '';
    DAILY.wrong = '';
    dailyWrongPaint();
    toast('교사 메모 칸을 찾지 못했습니다.', true);
    return;
  }
  var kind = (tr.dataset && tr.dataset.kind === '특강') ? '특강' : (DAILY.kind || '');
  var rec = (typeof recOn === 'function') ? recOn(nm, S.date, kind) : null;
  var savedMemo = rec ? String(rec.memo || '') : '';
  var curMemo = rowMemoFull(tr);        // v134 — 순수 메모 + 보관 중인 시스템 태그(전체 메모)
  var tagSaved = tn ? dailyWrongFor(savedMemo, tn) : null;
  var tagCur = tn ? dailyWrongFor(curMemo, tn) : null;
  /* 저장된 태그가 있을 때만 확인 — 미저장 입력만 비울 때는 바로 */
  if (tagSaved){
    var q = '「' + tn + '」 오답 기록을 지울까요?\n오늘 줄의 🔒 교사 메모에서 이 시험지의 [클큐오답] 태그만 지우고 시트에 저장합니다.';
    if (typeof confirm === 'function' && !confirm(q)) return;
  }
  if (!hadInput && !tagSaved && !tagCur){
    if (wi) wi.value = '';
    DAILY.wrong = '';
    dailyWrongPaint();
    toast('비울 오답번호가 없습니다.');
    return;
  }
  /* 1) 입력칸 · 1~12번 칩 상태 비우기 */
  if (wi) wi.value = '';
  DAILY.wrong = '';
  /* 2) 오늘 줄 교사 메모에서 이 시험지의 태그만 제거 (있을 때만) */
  var nextMemo = (tn && tagCur) ? dailyWrongMemoWithout(curMemo, tn) : curMemo;
  if (nextMemo !== curMemo){
    rowMemoSet(tr, nextMemo);           // textarea 에는 순수 메모만 · 남은 시스템 태그는 _memoTags 로
    try {
      if (typeof Event === 'function' && memoEl.dispatchEvent) memoEl.dispatchEvent(new Event('input', { bubbles: true }));
    } catch(e0){}
    /* 입력 이벤트가 없거나(listener 를 돌지 않는 검사 환경)에도 초안을 같은 모양으로 맞춥니다 */
    try {
      var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea');
      var dk = k2(S.date, tr.dataset.name), dr = S.drafts[dk];
      if (dr){ dr.memo = nextMemo; dr.test = testOf(tr); }
      else S.drafts[dk] = { content: ta ? ta.value : '', note: ni ? ni.value : '', test: testOf(tr), memo: nextMemo };
    } catch(e1){}
  }
  /* 3) 저장된 태그가 있었으면 지금 오늘 줄을 시트에 저장 (기존 줄 저장 그대로 — apiSave) */
  var didSave = false;
  if (tagSaved && typeof saveRows === 'function'){
    try { saveRows([tr], '이 학생'); didSave = true; } catch(e2){}
  }
  if (didSave){
    toast('🧹 ' + nm + ' 님 「' + tn + '」 오답 기록을 지웠습니다 — 시트에 저장했습니다.');
  } else if (tagCur || tagSaved){
    toast('🧹 ' + nm + ' 님 「' + tn + '」 오답 기록을 지웠습니다.');
  } else {
    toast('🧹 오답번호 입력을 비웠습니다.');
  }
  try { if (typeof patchRow === 'function') patchRow(tr); } catch(e3){}
  dailyWrongPaint();
}

/* ───────────── v130 — 📄 오답노트 열기·출력 버튼 ([오답노트: 시험지 | URL] · [오답노트: URL]) ─────────────
 *  · 오늘 줄 🔒 교사 메모(F열 · 학부모 비공개)에 비공개 태그로 오답노트 링크를 적습니다:
 *      [오답노트: 공통수학2 0203.집합의 연산(3)(B) | https://drive.google.com/file/d/FILE_ID/view]
 *      [오답노트: https://drive.google.com/file/d/FILE_ID/view]          (시험지 이름 생략 — 어느 시험지에서나)
 *  · #dailyModal 클큐 오답번호 아래 — 고른 시험지의 오답노트 링크가 있으면 `📄 오답노트 열기` · `🖨️ 오답노트 출력` 버튼,
 *    없으면 작은 안내 문구만. 학생 줄 .dtbar — 오답노트가 있는 줄만 `오답노트` 배지(새 탭으로 열기).
 *  · URL 은 https:// 만 허용(javascript: · data: · http: 차단). Google Drive 파일 주소(/file/d/<ID>/… · open?id=<ID>)면
 *    열기 = /file/d/<ID>/view · 출력 = /file/d/<ID>/preview (Drive 미리보기의 🖨️ 인쇄). 그 밖의 https 주소는 그대로.
 *  · 학부모 문자·진도 링크 미노출 — clqStrip 이 [오답노트: …] 태그도 [클큐오답]·[과제] 태그와 함께 지웁니다.
 *  · 화면 전용(v130) — 서버(gs/) 변경 0 · 시트 변경 0.
 */

/** 안전한 오답노트 URL — https:// 주소만 통과 · 그 밖(빈 값 · javascript: · data: · http:)은 '' */
function dailyNoteSafeUrl(u){
  var s = String(u == null ? '' : u).trim();
  if (!/^https:\/\//i.test(s)) return '';
  if (/[\s<>"']/.test(s)) return '';
  if (s.length > 2000) return '';
  return s;
}
/** Google Drive 파일 ID — /file/d/<ID>/… · /open?id=<ID> · /uc?id=<ID> 에서 · 아니면 '' */
function dailyNoteDriveId(u){
  var s = String(u == null ? '' : u).trim();
  var m = s.match(/^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
  if (m) return m[1];
  m = s.match(/^https:\/\/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([A-Za-z0-9_-]+)/i);
  if (m) return m[1];
  return '';
}
/** 새 탭에서 열 주소 — Drive 파일이면 /file/d/<ID>/view · 아니면 안전한 주소 그대로 · 안전하지 않으면 '' */
function dailyNoteViewUrl(u){
  var s = dailyNoteSafeUrl(u);
  if (!s) return '';
  var id = dailyNoteDriveId(s);
  if (id) return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
  return s;
}
/** 출력용 주소 — Drive 파일이면 /file/d/<ID>/preview(Drive 미리보기의 🖨️ 인쇄) · 아니면 열기 주소 그대로 */
function dailyNotePrintUrl(u){
  var s = dailyNoteSafeUrl(u);
  if (!s) return '';
  var id = dailyNoteDriveId(s);
  if (id) return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview';
  return dailyNoteViewUrl(s);
}
/** v131 — 바로 다운로드 주소 — Drive 파일이면 uc?export=download&id=<ID> · 아니면 '' */
function dailyNoteDownloadUrl(u){
  var s = dailyNoteSafeUrl(u);
  if (!s) return '';
  var id = dailyNoteDriveId(s);
  if (!id) return '';
  return 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id);
}
/** 메모 글에서 [오답노트: …] 태그 모두 — [{test, url, safe, view, print, dl, raw, index}] */
function dailyNoteTags(text){
  var s = String(text == null ? '' : text), out = [], re = /\[오답노트:\s*([^\]]*?)\s*\]/g, m;
  while ((m = re.exec(s))){
    var body = String(m[1] == null ? '' : m[1]).trim(), test = '', url = body, cut = body.indexOf('|');
    if (cut >= 0){ test = body.slice(0, cut).trim(); url = body.slice(cut + 1).trim(); }
    var view = dailyNoteViewUrl(url), safe = !!view;
    out.push({ test: test, url: url, safe: safe, view: view, print: safe ? dailyNotePrintUrl(url) : '', dl: safe ? dailyNoteDownloadUrl(url) : '', raw: m[0], index: m.index });
  }
  return out;
}
/** 메모에서 가장 최근의 안전한 오답노트 태그 — 없으면 null */
function dailyNoteLatest(text){
  var tags = dailyNoteTags(text), hit = null;
  for (var i = 0; i < tags.length; i++) if (tags[i].safe) hit = tags[i];
  return hit;
}
/** 그 시험지의 오답노트 태그(가장 최근) — 시험지 이름이 같은 태그 우선 · 없으면 이름 없는 태그 · 없으면 null */
function dailyNoteFor(text, test){
  var t = String(test == null ? '' : test).trim();
  if (!t) return dailyNoteLatest(text);
  var tags = dailyNoteTags(text), hit = null, anon = null;
  for (var i = 0; i < tags.length; i++){
    if (!tags[i].safe) continue;
    if (tags[i].test === t) hit = tags[i];
    if (!tags[i].test) anon = tags[i];
  }
  return hit || anon || null;
}
/** 오늘 줄의 교사 메모 글(저장분·초안 포함) — 없으면 '' · v134 textarea 에는 순수 메모만 보이므로 전체 메모(rowMemoFull)를 돌려줍니다 */
function dailyNoteMemo(){
  var tr = null, nm = DAILY.name;
  if (nm && typeof rowByName === 'function'){ tr = rowByName(nm, DAILY.kind || ''); if (!tr) tr = rowByName(nm); }
  if (tr){ var ta = tr.querySelector('td.memo textarea'); if (ta) return rowMemoFull(tr); }
  var rec = (nm && typeof recOn === 'function') ? recOn(nm, S.date, DAILY.kind || '') : null;
  return rec ? String(rec.memo || '') : '';
}
/** 모달 `오답노트` 줄(#dailyNote) — 고른 시험지의 오답노트 링크가 있으면 열기·출력 버튼, 없으면 안내 문구 */
function dailyNotePaint(){
  var box = $('#dailyNote');
  if (!box) return;
  var tn = dailyCurrentName();
  var note = dailyNoteFor(dailyNoteMemo(), tn);
  if (!note){
    box.className = 'dwnote none';
    box.innerHTML = '<span class="dnotenone">아직 생성된 오답노트가 없습니다 — 오답 입력 후 자동 생성됩니다</span>';
    return;
  }
  var isDrive = !!dailyNoteDriveId(note.url);
  var dl = isDrive ? (note.dl || dailyNoteDownloadUrl(note.url)) : '';
  var who = note.test ? (' · ' + note.test) : '';
  var tipOpen = dl ? ('오답노트' + who + ' — Google Drive에서 바로 다운로드(PC 다운로드 폴더에 저장)')
    : ('오답노트' + who + ' — 새 탭에서 엽니다');
  var tipPrint = isDrive ? ('오답노트' + who + ' — Drive 미리보기를 새 탭으로 열고 도구 모음의 🖨️ 인쇄를 누르세요')
    : ('오답노트' + who + ' — 새 탭에서 열어 브라우저의 인쇄를 누르세요');
  box.className = 'dwnote on';
  box.innerHTML =
    '<span class="dwnotel">오답노트</span>' +
    (dl
      ? '<a class="btn primary mini dnoteopen" id="dailyNoteOpen" data-note-open href="' + esc(dl) + '" download rel="noopener" title="' + esc(tipOpen) + '">📥 바로 다운로드</a>'
      : '<a class="btn primary mini dnoteopen" id="dailyNoteOpen" data-note-open target="_blank" rel="noopener" href="' + esc(note.view) + '" title="' + esc(tipOpen) + '">📄 오답노트 열기</a>') +
    '<a class="btn ghost mini dnoteprint" id="dailyNotePrint" data-note-print target="_blank" rel="noopener" href="' + esc(note.print) + '" title="' + esc(tipPrint) + '">🖨️ 오답노트 출력</a>' +
    '<span class="dwnoteh">' + esc(isDrive ? 'Drive 미리보기에서 🖨️ 인쇄' : '새 탭에서 인쇄') + '</span>';
}

/* ───────────── v131 — 🔍 학생별 진도 조회 「오답노트 모음」 섹션 ─────────────
 *  · 그 학생의 누적기록(S.idx[name]) 전체에서 교사 메모의 [오답노트: 시험지 | URL] 태그를 모두 모아 최신 날짜순으로
 *    날짜 · 시험지명 · 📥 다운로드(Drive 파일 ID 있으면 uc?export=download&id=… · 아니면 📄 열기) · 🖨️ 출력(Drive preview) 카드로 보여 줍니다.
 *  · 학부모 문자·진도 링크에는 나가지 않습니다(clqStrip 그대로). */
function dailyNoteVaultList(name){
  var list = (S.idx && S.idx[name]) || [], out = [];
  for (var i = 0; i < list.length; i++){
    var r = list[i];
    if (!r || !r.memo) continue;
    var tags = dailyNoteTags(r.memo);
    for (var j = 0; j < tags.length; j++){
      var g = tags[j];
      if (!g || !g.safe) continue;
      out.push({ date: String(r.date || ''), test: g.test || '', view: g.view, print: g.print, dl: g.dl || '', url: g.url || '', raw: g.raw });
    }
  }
  out.sort(function(a, b){ return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
  return out;
}
function dailyNoteVaultHtml(name){
  var items = dailyNoteVaultList(name);
  if (!items.length) return '';
  var h = '<div class="lkvault" id="lkVault">' +
    '<div class="lkvh"><span class="lkvlbl">📄 오답노트 모음</span><span class="lkvc">' + items.length + '건</span>' +
      '<span class="lkvhint">누적기록의 [오답노트: 시험지 | 링크] 태그를 최신순으로 모았습니다</span></div>' +
    '<div class="lkvlist">';
  for (var i = 0; i < items.length; i++){
    var x = items[i], dt = x.date ? x.date.replace(/-/g, '.') : '';
    var nm = x.test || '오답노트';
    var isDrive = !!x.dl;
    h += '<div class="lkvrow">' +
      '<span class="lkvdate">' + esc(dt) + '</span>' +
      '<span class="lkvtest">' + esc(nm) + '</span>' +
      '<span class="lkvacts">' +
        (isDrive
          ? '<a class="lkva dl" href="' + esc(x.dl) + '" download rel="noopener" title="' + esc(nm + ' — Google Drive에서 바로 다운로드') + '">📥 다운로드</a>'
          : '<a class="lkva open" target="_blank" rel="noopener" href="' + esc(x.view) + '" title="' + esc(nm + ' — 새 탭에서 엽니다') + '">📄 열기</a>') +
        '<a class="lkva print" target="_blank" rel="noopener" href="' + esc(x.print) + '" title="' + esc(nm + (isDrive ? ' — Drive 미리보기에서 🖨️ 인쇄' : ' — 새 탭에서 인쇄')) + '">🖨️ 출력</a>' +
      '</span></div>';
  }
  h += '</div></div>';
  return h;
}

/* ───────────── 그리기 ───────────── */

function dailyRender(){
  if (!DAILY.open) return;
  var subs = noteSubjects(), i;

  /* v153 — 유형 (B)/(C) — 고른 단원에 (C) 가 없는데 (C) 로 남아 있으면 (B) 로 되돌립니다 */
  var kind = dailyKindNorm(DAILY.type);
  if (kind === 'C' && !dailyUnitHasC(DAILY.subj, DAILY.code)) kind = 'B';
  DAILY.type = kind;
  var hasCcur = dailyUnitHasC(DAILY.subj, DAILY.code);

  /* v142 — 맨 위 「직전 시험지」 (누적기록 G열 · 현재 날짜 이전의 가장 최근 일일테스트) */
  dailyPrevPaint();

  /* 과목 칩 — 교재목차 13과목 그대로 */
  var sh = '';
  for (i = 0; i < subs.length; i++){
    var s = subs[i], on = (s === DAILY.subj);
    sh += '<button type="button" class="dsub' + (on ? ' on' : '') + '" data-dsubj="' + esc(s) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(s) + '</button>';
  }
  var sb = $('#dailySubj'); if (sb) sb.innerHTML = sh;

  /* v143 — 대단원 탭 (단원 코드 앞 2자리 묶음 · 과목 아래 · 단원 목록 위). 대단원이 1개뿐이면 탭 줄을 숨깁니다 */
  var majors = dailyMajorList(DAILY.subj), mcur = dailyMajorCur(), many = (majors.length > 1), mh = '';
  for (i = 0; many && i < majors.length; i++){
    var mj1 = majors[i], mjon = (mj1.key === mcur);
    mh += '<button type="button" class="dmaj' + (mjon ? ' on' : '') + '" data-dmaj="' + esc(mj1.key) + '" aria-pressed="' + (mjon ? 'true' : 'false') + '" title="' + esc(mj1.label + ' · ' + mj1.units.length + '단원') + '">' +
      '<span class="dmno">' + esc(mj1.no + '단원') + '</span>' + (mj1.name ? ' <span class="dmnm">' + esc(mj1.name) + '</span>' : '') + '</button>';
  }
  var mb = $('#dailyMajor');
  if (mb){
    if (!many){ mb.className = 'dmajor hidden'; mb.innerHTML = ''; }
    else {
      mb.className = 'dmajor';
      mb.innerHTML = '<button type="button" class="dmaj' + (mcur === 'all' ? ' on' : '') + '" data-dmaj="all" aria-pressed="' + (mcur === 'all' ? 'true' : 'false') + '" title="이 과목의 모든 단원">전체</button>' + mh;
    }
  }

  /* 단원 목록 — 0101 ~ 끝 · 오늘 진도와 무관하게 자유 선택 · v143 대단원 탭에 속하지 않는 단원은 .off 로 숨김(전체 탭이면 모두 보임) */
  var units = dailyUnitList(DAILY.subj), uh = '';
  for (i = 0; i < units.length; i++){
    var u = units[i], uon = (u.code === DAILY.code);
    var uoff = (many && mcur !== 'all' && dailyMajorKey(u.code) !== mcur);
    var uC = dailyUnitHasC(DAILY.subj, u.code);   // v153 — 이 단원에 (C) 시험지가 있는가
    uh += '<button type="button" class="dunit' + (uon ? ' on' : '') + (uoff ? ' off' : '') + (uC ? ' hasc' : '') + ((kind === 'C' && !uC) ? ' noc' : '') + '" data-dcode="' + esc(u.code) + '" aria-pressed="' + (uon ? 'true' : 'false') + '" title="' + esc(u.code + '. ' + u.mid + (uC ? ' · (C) 시험지 있음' : '')) + '">' +
      '<span class="dc">' + esc(u.code) + '</span><span class="dt">' + esc(u.mid) + '</span>' + (uC ? '<span class="dcc" title="(C) 시험지 있음">C</span>' : '') + '</button>';
  }
  var ub = $('#dailyUnits');
  if (ub){
    var ust = ub.scrollTop;
    ub.innerHTML = uh || '<div class="dphempty">교재목차에 이 과목 단원이 없습니다.</div>';
    ub.scrollTop = ust;
  }

  /* v143 — 단원 검색창 상태 · 검색 결과 (검색어가 있으면 과목·대단원·단원 대신 전체 과목 결과 목록) */
  var qtxt = String(DAILY.query == null ? '' : DAILY.query).trim();
  var step1 = $('#dailyStep1');
  if (step1){ if (qtxt) step1.classList.add('searching'); else step1.classList.remove('searching'); }
  var xbtn = $('#dailySearchClear');
  if (xbtn){ if (qtxt) xbtn.classList.remove('hidden'); else xbtn.classList.add('hidden'); }
  var sres = $('#dailySearchRes');
  if (sres){
    if (qtxt){
      var hits = dailySearchUnits(qtxt), hh = '';
      hh += '<div class="dsearchh"><span class="dsecl">검색 결과</span><span class="dsech">' +
        (hits.length ? esc('\'' + qtxt + '\' · ' + hits.length + '개 — 전체 과목 · 현재 과목 먼저') : esc('\'' + qtxt + '\' · 일치하는 단원이 없습니다')) + '</span></div>';
      if (hits.length){
        hh += '<div class="dreslist">';
        for (i = 0; i < hits.length; i++){
          var h = hits[i], hcur = (h.subj === DAILY.subj && h.code === DAILY.code);
          hh += '<button type="button" class="dres' + (hcur ? ' cur' : '') + '" data-dres-subj="' + esc(h.subj) + '" data-dres-code="' + esc(h.code) + '" title="' + esc(h.subj + ' ' + h.code + '. ' + h.mid + (h.majorName ? ' — ' + h.majorNo + '단원 ' + h.majorName : '')) + '">' +
            '<span class="dressub">' + esc(h.subj) + '</span>' +
            '<span class="drescode">' + esc(h.code) + '</span>' +
            '<span class="drest">' + esc(h.mid) + '</span>' +
            (h.hasC ? '<span class="dresc" title="(C) 시험지 있음">C</span>' : '') +
            (h.majorName ? '<span class="dresmaj">' + esc(h.majorNo + '단원 ' + h.majorName) + '</span>' : '') +
            '</button>';
        }
        hh += '</div>';
      } else {
        hh += '<div class="dsearchnone">단원 이름 · 초성(ㅎㅅ) · 단원 코드(0301)로 다시 찾아보세요</div>';
      }
      sres.className = 'dsearchres';
      sres.innerHTML = hh;
    } else {
      sres.className = 'dsearchres hidden';
      sres.innerHTML = '';
    }
  }

  /* v153 — 유형 줄 (B)/(C) — (C) PDF 가 있는 과목(공통수학1)에서만 보임 · 고른 단원에 (C) 가 없으면 (C) 칩 잠금 */
  var hasCsubj = dailySubjectHasC(DAILY.subj);
  var kb = $('#dailyKinds');
  if (kb){
    if (!hasCsubj){ kb.className = 'dkind hidden'; kb.innerHTML = ''; }
    else {
      var khtml = '<span class="dkl">유형</span>';
      for (i = 0; i < DAILY_TEST_KINDS.length; i++){
        var kk = DAILY_TEST_KINDS[i], kon = (kk === kind), kok = (kk === 'C') ? hasCcur : true;
        khtml += '<button type="button" class="dk ' + (kk === 'C' ? 'c' : 'b') + (kon ? ' on' : '') + (kok ? '' : ' off') + '" data-dkind="' + kk + '" aria-pressed="' + (kon ? 'true' : 'false') + '"' + (kok ? '' : ' aria-disabled="true"') +
          ' title="' + esc(kk === 'C' ? ('(C) 시험지 — 상위 난이도 · 10문항' + (hasCcur ? '' : ' · 이 단원은 (C) 없음')) : '(B) 시험지 — 베이직 · 12문항') + '">' +
          '<b>(' + kk + ')</b><span class="dkd">' + (kk === 'C' ? '상위' : '베이직') + '</span></button>';
      }
      kb.className = 'dkind';
      kb.innerHTML = khtml;
    }
  }
  var rhint = $('#dailyRoundHint');
  if (rhint) rhint.textContent = (kind === 'C') ? '회차를 고르세요 — (C) 상위 난이도 · 10문항' : '회차를 고르세요 — 유형이 많은 단원은 (3)(B) 까지';

  /* 회차 — (1)(B) · (2)(B) [· (3)(B)] · 1회차가 (B) 인 단원(v132 · v137 공통수학1 0209·0211)은 (B) · (2)(B)
     v153 — 유형이 (C) 면 (1)(C) · (2)(C) (주황 톤 .drd.ctype) */
  var mid = dailyUnitMid(DAILY.subj, DAILY.code);
  var rn = dailyRoundsFor(DAILY.subj, DAILY.code, mid, kind);
  if (DAILY.round > rn) DAILY.round = 1;
  var rh = '';
  for (i = 1; i <= rn; i++){
    var ron = (i === DAILY.round);
    var rtxt = dailyRoundLabel(DAILY.subj, DAILY.code, i, rn, kind);
    rh += '<button type="button" class="drd' + (kind === 'C' ? ' ctype' : '') + (ron ? ' on' : '') + '" data-dround="' + i + '" aria-pressed="' + (ron ? 'true' : 'false') + '">' + rtxt + '</button>';
  }
  var rb = $('#dailyRounds'); if (rb) rb.innerHTML = rh;

  /* 고른 시험지 이름 — v153: (C) 가 있는 단원이면 유형 배지(B/C)를 이름 앞에 */
  var tn = dailyCurrentName();
  var nb = $('#dailyName');
  if (nb) nb.innerHTML = tn
    ? '<span class="dnl">선택한 시험지</span>' + (hasCcur ? '<span class="dnk ' + (kind === 'C' ? 'c' : 'b') + '" title="' + esc(kind === 'C' ? '(C) 상위 난이도' : '(B) 베이직') + '">' + kind + '</span>' : '') + '<b class="dnt">' + esc(tn) + '</b>'
    : '<span class="dnl">선택한 시험지</span><b class="dnt">단원을 골라 주세요</b>';

  /* PDF 상태 — 시험지·해설지 ID 가 있으면 바로 열기(📄 시험지 PDF · 📘 해설지 · 🖨️ 인쇄), 없으면 PDF 대기
     v140 — 🖨️ 인쇄 는 서버 apiDailyPdf 로 PDF 를 받아 숨은 iframe 으로 바로 인쇄(원클릭) · 불러오지 못하면 Drive 미리보기 새 탭 폴백 */
  if (DAILY_PRINT.busy && DAILY_PRINT.test !== tn){ dailyPrintStop(); dailyPrintRevoke(); }
  var pid = dailyPdfId(tn);
  var sid = dailySolId(tn);
  var pb = $('#dailyPdf');
  if (pb){
    if (pid || sid){
      pb.className = 'dpdf ok';
      var ph = '';
      if (pid){
        ph += '<a class="btn primary mini dopen" target="_blank" rel="noopener" href="' + esc(dailyPdfUrl(tn, 'view')) + '" title="시험지 PDF — Google Drive 새 탭에서 엽니다">📄 시험지 PDF</a>';
      }
      if (sid){
        ph += '<a class="btn ghost mini dsol" target="_blank" rel="noopener" href="' + esc(dailySolUrl(tn, 'view')) + '" title="해설지 _해설지.pdf — Google Drive 새 탭에서 엽니다">📘 해설지</a>';
      }
      if (pid){
        ph += '<a class="btn ghost mini dprint" target="_blank" rel="noopener" data-dprint="1" href="' + esc(dailyPdfUrl(tn, 'preview')) + '" title="시험지를 바로 인쇄합니다 — 불러오지 못하면 Drive 미리보기를 새 탭으로 엽니다">🖨️ 인쇄</a>';
      }
      if (pid && !sid) ph += '<span class="dpdfn">해설지 대기</span>';
      pb.innerHTML = ph;
      dailyPrintPaint();
    } else {
      pb.className = 'dpdf wait';
      pb.innerHTML = '<span class="dpdfb wait">📄 PDF 대기</span><span class="dpdfn">한컴 PDF 업로드 후 연결됩니다</span>';
    }
  }
  dailyNamePrintPaint(!!pid);   // v150 — ☑ {학생} 이름 찍어 인쇄 (PDF 가 있는 시험지만 표시 · 기본 ON)

  /* v142 — ② 시험명 칸에 넣기 상태 배지 · 버튼(.done) — 지금 오늘 줄 시험명 칸 값과 비교해 즉시 반영 */
  dailyPutPaint(tn);

  /* ③ 시험지 열기 · 인쇄 — 출력 체크 (이 기기에만 · 시험명 칸에 넣기는 ② #dailyPut 으로 이동) */
  var rec = dailyRecOf(DAILY.name);
  var checked = !!(rec && rec.name === tn && rec.printed);
  var ab = $('#dailyActs');
  if (ab){
    ab.innerHTML =
      '<button type="button" class="btn ghost mini dchk' + (checked ? ' on' : '') + '" data-dact="check" aria-pressed="' + (checked ? 'true' : 'false') + '" title="' + esc('이 학생에게 이 일일테스트를 출력했는지 이 기기에 체크해 둡니다') + '">' + (checked ? '✓ 출력 체크됨' : '🖨️ 출력 체크') + '</button>';
  }

  /* v121 — 클큐 오답번호 — 선택한 시험지 이름 자동 표시 · 시험지가 바뀌면 그 시험지의 기록(또는 빈칸)으로 */
  var wt = $('#dailyWrongTest');
  if (wt) wt.innerHTML = tn
    ? '<span class="dwtestl">시험지</span><b class="dwtestn">' + esc(tn) + '</b>'
    : '<span class="dwtestl">시험지</span><b class="dwtestn">단원을 골라 주세요</b>';
  if (DAILY.wrongTn !== tn){
    DAILY.wrongTn = tn;
    var wtag0 = tn ? dailyWrongFor(dailyMemoOf(DAILY.name, DAILY.kind), tn) : null;
    DAILY.wrong = (wtag0 && wtag0.wrong !== '만점') ? wtag0.wrong : '';
    var wi0 = $('#dailyWrongInput'); if (wi0) wi0.value = DAILY.wrong;
  }
  dailyWrongPaint();

  /* 이 기기 최근 선택 · 출력 체크 기록 (이 학생 · localStorage) — v142: 누적기록의 「직전 시험지」와 구분해 이름표를 바꿈 */
  var lb = $('#dailyLast');
  if (lb){
    if (rec && rec.name){
      var same = (rec.name === tn);
      lb.innerHTML = '<span class="dlastl">이 기기 최근 선택</span>' +
        '<button type="button" class="dlastb' + (same ? ' same' : '') + '" data-dlast="1" title="이 기기에 저장된 최근 선택 — 눌러서 이 시험지로 돌아갑니다">' +
        esc(rec.name) + ' · ' + esc(rec.at || '') + (rec.printed ? ' · ✓ 출력' : '') + '</button>';
    } else {
      lb.innerHTML = '<span class="dlastl">이 기기 최근 선택</span><span class="dlastnone">아직 없음</span>';
    }
  }
}


/* ═══════════════════════════════════════════════════════════════════════════
 * v140 — 🖨️ 일일테스트 원클릭 인쇄 (apiDailyPdf → Blob URL → 숨은 iframe print)
 *   · #dailyModal `🖨️ 인쇄` 버튼(anchor.dprint · data-dprint)을 누르면 시험지 PDF File ID 를
 *     서버 apiDailyPdf(fileId) 로 받아(base64) Blob URL 로 만들고 숨은 iframe(#dailyPrintFrame)에서
 *     바로 인쇄 창을 엽니다 — 「수업준비 3종 세트」(notePrepPrint)와 같은 방식입니다.
 *     (Drive 직접 fetch 는 CORS 로 막혀 브라우저에서 PDF 바이트를 받을 수 없습니다 — 서버가 대신 읽습니다.)
 *   · 누르는 동안 버튼은 `⏳ 불러오는 중…` 으로 잠기고 중복 클릭을 막습니다(dailyPrintPaint).
 *   · 실패 · 20초 타임아웃 · 아이패드/아이폰 Safari 는 기존 Drive /preview 새 탭 폴백 + 안내 토스트(dailyPrintFallback).
 *   · `📄 시험지 PDF` · `📘 해설지` 버튼은 그대로 Drive 보기 링크입니다.
 *   · 화면 전용(v140) — 서버 apiDailyPdf(v140) 배포가 함께 필요합니다.
 * ═══════════════════════════════════════════════════════════════════════════ */

var DAILY_PRINT = { seq: 0, busy: false, test: '', id: '', timer: 0, blobUrl: '', loader: null, printed: 0,
  name: '', stamped: 0, stampErr: '', stampInfo: null, date: '', dateStamped: 0, dateErr: '' };   // v150 — 이번 인쇄에 찍은 이름·성공 여부·실측 상자 · v154 — 날짜(YYYY-MM-DD) · 날짜 찍힘 1/0 · 날짜 실패 사유
var DAILY_PRINT_TIMEOUT = 20000;
var DAILY_PRINT_MSG_FAIL = '시험지를 바로 불러오지 못해 Drive 미리보기로 엽니다. 도구 모음의 🖨️ 인쇄를 눌러 주세요.';
var DAILY_PRINT_MSG_IOS = '아이패드·아이폰은 Drive 미리보기로 엽니다. 도구 모음의 🖨️ 인쇄를 눌러 주세요.';
var DAILY_PRINT_MSG_TIME = '시험지를 불러오는 시간이 길어 Drive 미리보기로 엽니다. 도구 모음의 🖨️ 인쇄를 눌러 주세요.';

/** 아이패드·아이폰 Safari 인지 — 이 기기는 숨은 iframe 인쇄 대신 Drive 미리보기로 엽니다 */
function dailyPrintIsIOS(){
  try {
    var ua = String((typeof navigator !== 'undefined' && navigator.userAgent) || '');
    var pf = String((typeof navigator !== 'undefined' && navigator.platform) || '');
    var mt = (typeof navigator !== 'undefined') ? (Number(navigator.maxTouchPoints) || 0) : 0;
    return /iPad|iPhone|iPod/.test(ua) || (pf === 'MacIntel' && mt > 1);
  } catch(e){ return false; }
}
function dailyPrintClearTimer(){
  if (DAILY_PRINT.timer){ try { clearTimeout(DAILY_PRINT.timer); } catch(e){} DAILY_PRINT.timer = 0; }
}
/** 진행 중이던 인쇄 요청·타이머를 취소합니다(모달 닫힘 · 시험지 변경 · 새 인쇄) */
function dailyPrintStop(){
  dailyPrintClearTimer();
  DAILY_PRINT.seq = (DAILY_PRINT.seq || 0) + 1;
  DAILY_PRINT.busy = false;
  DAILY_PRINT.test = '';
  DAILY_PRINT.id = '';
  DAILY_PRINT.loader = null;
}
function dailyPrintRevoke(){
  if (DAILY_PRINT.blobUrl){
    try { if (typeof URL !== 'undefined' && URL.revokeObjectURL) URL.revokeObjectURL(DAILY_PRINT.blobUrl); } catch(e){}
    DAILY_PRINT.blobUrl = '';
  }
}
/** #dailyPdf 안 `🖨️ 인쇄` 버튼 — 없으면 null */
function dailyPrintBtn(){
  var pb = $('#dailyPdf');
  return pb ? pb.querySelector('[data-dprint]') : null;
}
/** 버튼 상태 — 불러오는 동안 `⏳ 불러오는 중…` · aria-disabled */
function dailyPrintPaint(){
  var b = dailyPrintBtn();
  if (!b) return;
  if (DAILY_PRINT.busy){
    b.className = 'btn ghost mini dprint busy';
    b.setAttribute('aria-disabled', 'true');
    b.setAttribute('aria-busy', 'true');
    b.textContent = '⏳ 불러오는 중…';
  } else {
    b.className = 'btn ghost mini dprint';
    b.removeAttribute('aria-disabled');
    b.removeAttribute('aria-busy');
    b.textContent = '🖨️ 인쇄';
  }
}
/** base64 → Uint8Array (PDF 바이트) */
function dailyPrintBytes(b64){
  var bin = atob(String(b64 || ''));
  var n = bin.length, out = new Uint8Array(n), i;
  for (i = 0; i < n; i++) out[i] = bin.charCodeAt(i);
  return out;
}
/** 폴백 — 기존 Drive /preview 를 새 탭으로 엽니다(팝업이 막히면 같은 탭). 안내 토스트를 남깁니다 */
function dailyPrintFallback(url, msg){
  if (msg) toast(msg, true);
  if (!url) return;
  var w = null;
  try { w = window.open(url, '_blank'); } catch(e){ w = null; }
  if (w){
    try { w.opener = null; } catch(e1){}
  } else if (typeof window !== 'undefined' && window.location){
    try { window.location.href = url; } catch(e2){}
  }
}
/** 숨은 iframe 으로 PDF 인쇄 창을 엽니다(수업준비 3종 세트 notePrepPrint 와 같은 방식 · 한 번만) */
function dailyPrintFrame(blobUrl){
  try {
    var fr = (document.getElementById ? document.getElementById('dailyPrintFrame') : null);
    if (!fr){
      fr = document.createElement('iframe');
      fr.id = 'dailyPrintFrame';
      fr.setAttribute('aria-hidden', 'true');
      fr.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;border:0;';
      document.body.appendChild(fr);
    }
    if (DAILY_PRINT.loader && fr.removeEventListener){ try { fr.removeEventListener('load', DAILY_PRINT.loader); } catch(e0){} }
    var fired = false;
    var go = function(){
      if (fired) return; fired = true;
      if (fr.removeEventListener){ try { fr.removeEventListener('load', go); } catch(e1){} }
      dailyPrintClearTimer();
      try { if (fr.contentWindow){ fr.contentWindow.focus(); fr.contentWindow.print(); DAILY_PRINT.printed = 1; } } catch(e2){}
    };
    DAILY_PRINT.loader = go;
    fr.src = blobUrl;
    if (fr.addEventListener) fr.addEventListener('load', go);
    if (typeof setTimeout === 'function'){ DAILY_PRINT.timer = setTimeout(go, 900); }
  } catch(e){ toast('인쇄 창을 열지 못했습니다. Drive 미리보기로 열어 주세요.', true); }
}
/** `🖨️ 인쇄` 클릭 — 서버에서 시험지 PDF 를 받아 바로 인쇄 창을 엽니다. 실패하면 Drive /preview 폴백 */
function dailyPrintClick(e, el){
  if (e && e.preventDefault) e.preventDefault();      // anchor 기본(새 탭) 대신 원클릭 인쇄
  if (DAILY_PRINT.busy) return;                        // 중복 클릭 막기
  if (!DAILY.open) return;
  var b = el || dailyPrintBtn();
  var tn = dailyCurrentName(), id = dailyPdfId(tn);
  if (!tn || !id) return;
  var url = dailyPdfUrl(tn, 'preview') || (b ? (b.getAttribute('href') || '') : '');
  if (dailyPrintIsIOS()){                              // 아이패드·아이폰 Safari — Drive 미리보기 폴백
    dailyPrintFallback(url, DAILY_PRINT_MSG_IOS);
    return;
  }
  dailyPrintClearTimer();
  dailyPrintRevoke();
  var seq = (DAILY_PRINT.seq || 0) + 1;
  DAILY_PRINT.seq = seq;
  DAILY_PRINT.busy = true;
  DAILY_PRINT.test = tn;
  DAILY_PRINT.id = id;
  DAILY_PRINT.printed = 0;
  DAILY_PRINT.loader = null;
  DAILY_PRINT.timer = setTimeout(function(){
    if (DAILY_PRINT.seq !== seq) return;
    DAILY_PRINT.timer = 0;
    DAILY_PRINT.seq = seq + 1;                         // 이 뒤에 늦게 오는 응답은 무시
    DAILY_PRINT.busy = false;
    dailyPrintPaint();
    dailyPrintFallback(url, DAILY_PRINT_MSG_TIME);
  }, DAILY_PRINT_TIMEOUT);
  dailyPrintPaint();
  call('apiDailyPdf', [id], function(res){
    if (DAILY_PRINT.seq !== seq) return;               // 그동안 닫거나 시험지를 바꿨으면 무시
    var bytes0 = null;
    if (res && res.ok && res.b64){
      try { bytes0 = dailyPrintBytes(res.b64); } catch(e1){ bytes0 = null; }
    }
    if (!bytes0){
      dailyPrintClearTimer();
      DAILY_PRINT.busy = false;
      dailyPrintPaint();
      dailyPrintFallback(url, DAILY_PRINT_MSG_FAIL);
      return;
    }
    /* v150 — 1페이지 「이름」 칸에 이 학생 이름을 찍어 인쇄(메모리 안에서만). 끄면·실패하면 받은 PDF 그대로
       v154 — 같은 체크로 「날짜」 칸에 지금 화면의 수업 날짜(월 / 일)도 함께(S.date · 날짜가 없으면 이름만) */
    var nm = dailyNamePrintOn() ? String(DAILY.name == null ? '' : DAILY.name).replace(/^\s+|\s+$/g, '') : '';
    var dstr = (nm && dailyDateOf(typeof S !== 'undefined' && S ? S.date : '')) ? String(S.date) : '';
    DAILY_PRINT.name = nm;
    DAILY_PRINT.date = dstr;
    DAILY_PRINT.dateStamped = 0;
    DAILY_PRINT.dateErr = '';
    DAILY_PRINT.stamped = 0;
    DAILY_PRINT.stampErr = '';
    DAILY_PRINT.stampInfo = null;
    if (!nm){ dailyPrintGo(bytes0, seq, url, ''); return; }
    dailyNameStamp(bytes0, nm, function(sr){
      if (DAILY_PRINT.seq !== seq) return;             // 그동안 닫거나 시험지를 바꿨으면 무시
      if (sr && sr.ok && sr.bytes){
        var di = (sr.date && sr.date.ok) ? sr.date : null;
        DAILY_PRINT.stamped = 1;
        DAILY_PRINT.dateStamped = di ? 1 : 0;
        DAILY_PRINT.dateErr = (sr.date && !sr.date.ok) ? String(sr.date.err || 'date') : '';
        DAILY_PRINT.stampInfo = { fontPt: sr.fontPt, wPt: sr.wPt, hPt: sr.hPt, glyphW: sr.glyphW, glyphH: sr.glyphH,
          box: { xL: sr.box.xL, divX: sr.box.divX, yTop: sr.box.yTop, yMid: sr.box.yMid, centerX: sr.box.centerX, centerY: sr.box.centerY }, date: di };
        dailyPrintGo(sr.bytes, seq, url, nm, di);
      } else {
        DAILY_PRINT.stampErr = (sr && sr.err) ? String(sr.err) : 'stamp';
        dailyPrintGo(bytes0, seq, url, '');
      }
    }, dstr ? { date: dstr } : null);
  }, function(err){
    if (DAILY_PRINT.seq !== seq) return;
    dailyPrintClearTimer();
    DAILY_PRINT.busy = false;
    dailyPrintPaint();
    dailyPrintFallback(url, DAILY_PRINT_MSG_FAIL);
  });
}


/** PDF 바이트 → Blob URL → 숨은 iframe 인쇄 (v150 — 이름을 찍은 바이트면 stampedName 을 토스트에 · v154 — 날짜도 찍었으면 stampedDate.mdy 도) */
function dailyPrintGo(bytes, seq, fallbackUrl, stampedName, stampedDate){
  if (DAILY_PRINT.seq !== seq) return;
  dailyPrintClearTimer();
  var blobUrl = '';
  try {
    var blob = new Blob([bytes], { type: 'application/pdf' });
    blobUrl = URL.createObjectURL(blob);
  } catch(e1){ blobUrl = ''; }
  if (!blobUrl){
    DAILY_PRINT.busy = false;
    dailyPrintPaint();
    dailyPrintFallback(fallbackUrl, DAILY_PRINT_MSG_FAIL);
    return;
  }
  DAILY_PRINT.blobUrl = blobUrl;
  DAILY_PRINT.busy = false;
  dailyPrintPaint();
  dailyPrintFrame(blobUrl);
  var tmsg = '🖨️ 인쇄 창을 열었습니다.';
  if (stampedName && stampedDate && stampedDate.ok) tmsg = '🖨️ ' + stampedName + ' 이름·' + stampedDate.mdy + ' 날짜를 찍어 인쇄 창을 열었습니다.';
  else if (stampedName) tmsg = '🖨️ ' + stampedName + ' 이름을 찍어 인쇄 창을 열었습니다.';
  toast(tmsg);
}


/* ═══════════════════════════════════════════════════════════════════════════
 * v150 — 🖨️ 일일테스트 인쇄 1페이지 「이름」 칸에 학생 이름 자동으로 찍기
 *   · `🖨️ 인쇄` 를 누르는 순간 브라우저 메모리 안에서만(드라이브 원본 PDF 무변경)
 *     1페이지 「이름」 칸(이름 라벨 오른쪽 빈칸) 정중앙에 학생 이름을 찍어 인쇄합니다.
 *   · 좌표 — 과목·회차마다 조금씩 다른 ClassIQ 서식(공통수학2 · 대수 · 중3-1 0201(3) 등)에 맞춰
 *     PDF 1페이지 내용(content stream)의 벡터 선에서 머리표 테이블(가로 3줄 + 세로 구분선)을 찾아
 *     매번 실측합니다(dailyNameBox). 못 찾거나 변환이 실패하면 그냥 원본 PDF 를 인쇄합니다(안전 폴백).
 *   · 한글 — 오프스크린 canvas 에 시스템 한글 폰트로 그려 투명 PNG 로 만들어 pdf-lib(CDN · index.html 기존 로드)
 *     embedPng → page.drawImage (한글 폰트 파일 다운로드 0). 이름이 길면 글자 크기를 줄여 칸을 넘지 않습니다.
 *   · 해설지 · 원본 Drive PDF 는 그대로 · 모달 ③ 아래 `☑ {학생} 이름 찍어 인쇄` 체크박스(기본 ON · 이 기기에 기억).
 *   · 화면 전용(v150) — 서버(gs/) 변경 0 · 시트 변경 0.
 * ═══════════════════════════════════════════════════════════════════════════ */

var DAILY_NP_KEY = 'mj_daily_np_v150';     // '0' 이면 끔 (기본 켜짐)
var DAILY_NP_FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
var DAILY_NP_COLOR = '#1B365D';            // 시험지 머리표 남색(0.106,0.212,0.365)과 같은 톤
var DAILY_NP_FONTPX = 120;                 // canvas 에 그리는 기준 글자 크기(px) — 줄여서 찍으므로 고해상도
var DAILY_NP_WEIGHT = 700;

/** 이름 찍어 인쇄 설정 — 기본 켜짐(저장값 '0' 일 때만 끔) */
function dailyNamePrefGet(){
  try { return localStorage.getItem(DAILY_NP_KEY) !== '0'; } catch(e){ return true; }
}
function dailyNamePrefSet(on){
  try { localStorage.setItem(DAILY_NP_KEY, on ? '1' : '0'); } catch(e){}
}
/** 지금 `🖨️ 인쇄` 가 이름을 찍을지 — 설정 ON 이고 학생 이름이 있을 때만 */
function dailyNamePrintOn(){
  if (!dailyNamePrefGet()) return false;
  return !!String(DAILY.name == null ? '' : DAILY.name).replace(/^\s+|\s+$/g, '');
}
/** 모달 ③ 체크박스(#dailyNamePrint)와 이름표(#dailyNamePrintLbl)를 지금 학생·설정에 맞춥니다
 *  v154 — 수업 날짜(S.date)가 있으면 「{학생} 이름·1/1 날짜 찍어 인쇄」 · 날짜가 없으면 v150 그대로 「{학생} 이름 찍어 인쇄」 */
function dailyNamePrintPaint(hasPdf){
  var row = $('#dailyNameRow'), cb = $('#dailyNamePrint'), lb = $('#dailyNamePrintLbl');
  var on = dailyNamePrefGet();
  if (cb) cb.checked = on;
  if (lb){
    var nm = String(DAILY.name == null ? '' : DAILY.name).replace(/^\s+|\s+$/g, '');
    var dt = dailyDateOf(typeof S !== 'undefined' && S ? S.date : '');
    lb.textContent = (nm ? nm + ' ' : '') + (dt ? ('이름·' + dt.mdy + ' 날짜') : '이름') + ' 찍어 인쇄';
  }
  if (row){
    if (hasPdf !== undefined){ if (hasPdf) row.classList.remove('hidden'); else row.classList.add('hidden'); }
    row.classList.toggle('off', !on);
  }
}

/* ───────────── PDF 1페이지 내용(content stream) 토큰 · 벡터 선 ─────────────
 * pdf-lib 에는 글자 추출이 없으므로, 머리표 테이블의 선(가로 3줄 · 세로 구분선)을 직접 찾습니다.
 * 내용 스트림은 FlateDecode — 브라우저 기본 DecompressionStream('deflate') 로 풉니다. */
function dailyNameLex(src){
  var toks = [], i = 0, n = src.length, c, j, t, d, depth;
  function ws(k){ return k === 0 || k === 9 || k === 10 || k === 12 || k === 13 || k === 32; }
  function dl(k){ return k === 40 || k === 41 || k === 60 || k === 62 || k === 91 || k === 93 || k === 123 || k === 125 || k === 47 || k === 37; }
  while (i < n){
    c = src.charCodeAt(i);
    if (ws(c)){ i++; continue; }
    if (c === 37){ while (i < n && src.charCodeAt(i) !== 10 && src.charCodeAt(i) !== 13) i++; continue; }   // % 주석
    if (c === 40){                                   // (문자열)
      depth = 0; i++;
      while (i < n){
        d = src.charCodeAt(i);
        if (d === 92){ i += 2; continue; }           // \ 이스케이프
        if (d === 40) depth++;
        else if (d === 41){ if (!depth){ i++; break; } depth--; }
        i++;
      }
      continue;
    }
    if (c === 60){
      if (src.charCodeAt(i + 1) === 60){ i += 2; continue; }   // << 사전
      while (i < n && src.charCodeAt(i) !== 62) i++;           // <hex>
      i++; continue;
    }
    if (c === 62){ i += (src.charCodeAt(i + 1) === 62) ? 2 : 1; continue; }
    if (c === 91 || c === 93 || c === 123 || c === 125){ i++; continue; }
    if (c === 47){                                   // /이름
      j = i + 1;
      while (j < n && !ws(src.charCodeAt(j)) && !dl(src.charCodeAt(j))) j++;
      i = j; continue;
    }
    j = i;
    while (j < n && !ws(src.charCodeAt(j)) && !dl(src.charCodeAt(j))) j++;
    t = src.slice(i, j); i = j;
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) toks.push(parseFloat(t));
    else toks.push(t);
  }
  return toks;
}
function dailyNameMul(m1, m2){
  return [
    m1[0]*m2[0] + m1[1]*m2[2], m1[0]*m2[1] + m1[1]*m2[3],
    m1[2]*m2[0] + m1[3]*m2[2], m1[2]*m2[1] + m1[3]*m2[3],
    m1[4]*m2[0] + m1[5]*m2[2] + m2[4], m1[4]*m2[1] + m1[5]*m2[3] + m2[5]
  ];
}
function dailyNamePx(m, x, y){ return [m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]]; }
/** 내용 스트림 → 페이지 좌표(PDF 좌표 · 원점 왼쪽 아래)의 직선 조각 목록 [{x1,y1,x2,y2}] */
function dailyNameSegments(src){
  var toks = dailyNameLex(src), i, t, nums = [], ctm = [1,0,0,1,0,0], stack = [], segs = [], cur = null, sub = null, p, c1, c2, c3, c4;
  for (i = 0; i < toks.length; i++){
    t = toks[i];
    if (typeof t === 'number'){
      nums.push(t);
      if (nums.length > 12) nums.shift();
      continue;
    }
    if (t === 'q'){ stack.push(ctm.slice()); nums.length = 0; continue; }
    if (t === 'Q'){ ctm = stack.pop() || [1,0,0,1,0,0]; nums.length = 0; continue; }
    if (t === 'cm' && nums.length >= 6){ ctm = dailyNameMul(ctm, nums.slice(nums.length - 6)); nums.length = 0; continue; }
    if (t === 'm' && nums.length >= 2){
      cur = dailyNamePx(ctm, nums[nums.length - 2], nums[nums.length - 1]); sub = cur; nums.length = 0; continue;
    }
    if (t === 'l' && nums.length >= 2 && cur){
      p = dailyNamePx(ctm, nums[nums.length - 2], nums[nums.length - 1]);
      segs.push({ x1: cur[0], y1: cur[1], x2: p[0], y2: p[1] });
      cur = p; nums.length = 0; continue;
    }
    if ((t === 'c' || t === 'v' || t === 'y') && nums.length >= 2){
      cur = dailyNamePx(ctm, nums[nums.length - 2], nums[nums.length - 1]); nums.length = 0; continue;
    }
    if (t === 'h' && cur && sub){
      segs.push({ x1: cur[0], y1: cur[1], x2: sub[0], y2: sub[1] }); cur = sub; nums.length = 0; continue;
    }
    if (t === 're' && nums.length >= 4){
      var rx = nums[nums.length - 4], ry = nums[nums.length - 3], rw = nums[nums.length - 2], rh = nums[nums.length - 1];
      c1 = dailyNamePx(ctm, rx, ry); c2 = dailyNamePx(ctm, rx + rw, ry);
      c3 = dailyNamePx(ctm, rx + rw, ry + rh); c4 = dailyNamePx(ctm, rx, ry + rh);
      segs.push({ x1: c1[0], y1: c1[1], x2: c2[0], y2: c2[1] });
      segs.push({ x1: c2[0], y1: c2[1], x2: c3[0], y2: c3[1] });
      segs.push({ x1: c3[0], y1: c3[1], x2: c4[0], y2: c4[1] });
      segs.push({ x1: c4[0], y1: c4[1], x2: c1[0], y2: c1[1] });
      nums.length = 0; continue;
    }
    nums.length = 0;
  }
  return segs;
}
/** 벡터 선에서 1페이지 머리표의 「이름」 칸(왼쪽 위 칸)을 찾아 이름을 찍을 상자(중심·최대 크기)를 냅니다.
 *  · 표 = 페이지 위쪽·오른쪽에 있는 가로 긴 선 3줄(위 테두리 · 가운데 구분선 · 아래 테두리)
 *  · 세로 구분선(왼쪽 칸 ↔ 날짜 칸)을 찾아 왼쪽 칸 폭을 얻음
 *  · 「이름」 글자 라벨은 왼쪽 칸 폭의 앞 25~27% 를 차지하므로, 그 오른쪽 28.5%~구분선 앞 1.5pt 가 빈칸입니다.
 *  못 찾으면 { err } 를 돌려주고, 부르는 쪽에서 원본 PDF 를 그대로 인쇄합니다. */
function dailyNameBox(segs, W, H){
  var i, s, hs = [], vs = [], minX = W * 0.52, yLo = H - 170;
  if (!segs || !segs.length) return { err: 'no-seg' };
  for (i = 0; i < segs.length; i++){
    s = segs[i];
    if (Math.abs(s.y1 - s.y2) < 0.6){
      var len = Math.abs(s.x2 - s.x1), x0 = Math.min(s.x1, s.x2), x1 = Math.max(s.x1, s.x2), y = (s.y1 + s.y2) / 2;
      if (len >= 100 && x0 > minX && y > yLo) hs.push({ y: y, x0: x0, x1: x1 });
    } else if (Math.abs(s.x1 - s.x2) < 0.6){
      var vy0 = Math.min(s.y1, s.y2), vy1 = Math.max(s.y1, s.y2);
      if (vy1 - vy0 >= 6 && s.x1 > minX && vy1 > yLo) vs.push({ x: (s.x1 + s.x2) / 2, y0: vy0, y1: vy1 });
    }
  }
  if (hs.length < 3) return { err: 'h<3' };
  hs.sort(function(a, b){ return b.y - a.y; });
  var cl = [];
  for (i = 0; i < hs.length; i++){
    var last = cl[cl.length - 1];
    if (last && Math.abs(last.y - hs[i].y) < 1.0){
      last.x0 = Math.min(last.x0, hs[i].x0); last.x1 = Math.max(last.x1, hs[i].x1);
      last.y = (last.y * last.n + hs[i].y) / (last.n + 1); last.n++;
    } else cl.push({ y: hs[i].y, x0: hs[i].x0, x1: hs[i].x1, n: 1 });
  }
  if (cl.length < 3) return { err: 'cl<3' };
  var top = null, mid = null, bot = null, k, a, b, c;
  for (k = 0; k + 2 < cl.length; k++){
    a = cl[k]; b = cl[k + 1]; c = cl[k + 2];
    if (Math.min(a.x1, b.x1, c.x1) - Math.max(a.x0, b.x0, c.x0) > 100){ top = a; mid = b; bot = c; break; }
  }
  if (!top) return { err: 'no-table' };
  var xL = Math.min(top.x0, mid.x0, bot.x0), xR = Math.max(top.x1, mid.x1, bot.x1);
  var yTop = top.y, yMid = mid.y, yBot = bot.y, rowH = yTop - yMid;
  if (!(rowH > 8 && rowH < 40)) return { err: 'rowH' };
  for (i = 0; i < vs.length; i++){               // 왼쪽 바깥 테두리(둥근 모서리 때문에 가로선보다 2~3pt 밖) 보정
    if (vs[i].x >= xL - 5 && vs[i].x < xL && (Math.min(vs[i].y1, yTop) - Math.max(vs[i].y0, yMid)) >= rowH * 0.5){ xL = vs[i].x; break; }
  }
  var bestX = 0, bestCov = 0, ov;
  for (i = 0; i < vs.length; i++){
    if (vs[i].x <= xL + 5 || vs[i].x >= xR - 5) continue;
    ov = Math.min(vs[i].y1, yTop + 0.5) - Math.max(vs[i].y0, yMid - 0.5);
    if (ov > 0 && ov > bestCov && ov >= rowH * 0.7){ bestCov = ov; bestX = vs[i].x; }
  }
  if (!bestX) return { err: 'no-div' };
  var cellW = bestX - xL;
  var nameLeft = xL + cellW * 0.285, nameRight = bestX - 1.5;
  var maxW = nameRight - nameLeft, maxH = Math.min(12.5, rowH * 0.70);
  if (!(maxW > 20 && maxH > 5)) return { err: 'box-small' };
  return {
    xL: xL, xR: xR, divX: bestX, yTop: yTop, yMid: yMid, yBot: yBot, rowH: rowH, cellW: cellW,
    nameLeft: nameLeft, nameRight: nameRight, maxW: maxW, maxH: maxH,
    centerX: (nameLeft + nameRight) / 2, centerY: (yTop + yMid) / 2
  };
}

/** 바이트 → latin1 문자열 (내용 스트림은 PDF 연산자·숫자뿐이라 1바이트 = 1문자로 읽으면 됩니다) */
function dailyNameLatin1(u8){
  var out = '', i, n = u8.length, chunk = 8192;
  for (i = 0; i < n; i += chunk){
    var sub = (i + chunk >= n) ? u8.subarray(i) : u8.subarray(i, i + chunk);
    out += String.fromCharCode.apply(null, sub);
  }
  return out;
}
/** FlateDecode 내용 스트림을 풉니다(브라우저 기본 DecompressionStream · 없으면 null → 원본 인쇄 폴백) */
function dailyNameInflate(bytes){
  try {
    if (typeof DecompressionStream === 'function' && typeof Response === 'function' && typeof Blob === 'function'){
      var ds = new DecompressionStream('deflate');
      var st = new Blob([bytes]).stream().pipeThrough(ds);
      return new Response(st).arrayBuffer().then(function(ab){ return new Uint8Array(ab); }, function(){ return null; });
    }
  } catch(e){}
  return Promise.resolve(null);
}
/** pdf-lib 문서 → 1페이지 「이름」 칸 상자 (Promise · { err } 또는 상자) */
function dailyNameDetect(doc){
  var PL = (typeof window !== 'undefined' && window.PDFLib) ? window.PDFLib : null;
  return Promise.resolve().then(function(){
    if (!PL || !PL.PDFName) return { err: 'no-lib' };
    if (!doc || typeof doc.getPage !== 'function') return { err: 'no-doc' };
    var page = doc.getPage(0), sz = page.getSize();
    var c = page.node.Contents();
    var arr = (c && c.asArray) ? c.asArray() : [c];
    var chain = Promise.resolve('');
    for (var i = 0; i < arr.length; i++){
      (function(ref){
        chain = chain.then(function(src){
          if (src == null) return null;
          var st = doc.context.lookup(ref);
          var dict = st && st.dict, filter = dict && dict.lookup ? dict.lookup(PL.PDFName.of('Filter')) : null;
          var raw = st && st.contents;
          if (!raw || !raw.length) return src;
          if (!filter) return src + '\n' + dailyNameLatin1(raw);
          return dailyNameInflate(raw).then(function(d){
            if (!d) return null;
            return src + '\n' + dailyNameLatin1(d);
          });
        });
      })(arr[i]);
    }
    return chain.then(function(src){
      if (src == null) return { err: 'decode' };
      var segs = dailyNameSegments(src);
      var box = dailyNameBox(segs, sz.width, sz.height);
      box.size = sz; box.pageCount = doc.getPageCount();
      return box;
    });
  });
}
/** 학생 이름을 투명 배경 PNG(canvas)로 그리고, 칸에 맞는 크기(pt)를 계산합니다.
 *  글자 실측(actualBoundingBox)을 칸 최대 높이·폭에 맞춰 줄이므로 4~5자 이름도 칸을 넘지 않습니다. */
function dailyNameCanvas(name, box){
  if (typeof document === 'undefined' || !document.createElement) return null;
  var cv = document.createElement('canvas');
  if (!cv || !cv.getContext) return null;
  var ctx = cv.getContext('2d');
  if (!ctx) return null;
  var font = DAILY_NP_WEIGHT + ' ' + DAILY_NP_FONTPX + 'px ' + DAILY_NP_FONT;
  ctx.font = font;
  var m = ctx.measureText(name);
  var adv = (m && m.width) ? m.width : DAILY_NP_FONTPX * String(name).length * 0.9;
  var abL = (m && typeof m.actualBoundingBoxLeft === 'number' && isFinite(m.actualBoundingBoxLeft)) ? m.actualBoundingBoxLeft : 0;
  var abR = (m && typeof m.actualBoundingBoxRight === 'number' && isFinite(m.actualBoundingBoxRight)) ? m.actualBoundingBoxRight : adv;
  var asc = (m && m.actualBoundingBoxAscent > 0) ? m.actualBoundingBoxAscent : DAILY_NP_FONTPX * 0.8;
  var desc = (m && typeof m.actualBoundingBoxDescent === 'number' && isFinite(m.actualBoundingBoxDescent)) ? m.actualBoundingBoxDescent : DAILY_NP_FONTPX * 0.2;
  var pad = Math.max(4, Math.round(DAILY_NP_FONTPX * 0.05));
  var wPx = Math.ceil(abL + abR) + pad * 2, hPx = Math.ceil(asc + desc) + pad * 2;
  if (!(wPx > 4 && hPx > 4)) return null;
  cv.width = wPx; cv.height = hPx;
  ctx = cv.getContext('2d');
  if (!ctx) return null;
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = DAILY_NP_COLOR;
  ctx.fillText(name, pad + abL, pad + asc);
  var gW = Math.max(1, abL + abR), gH = Math.max(1, asc + desc);
  var sc = Math.min(box.maxH / gH, box.maxW / gW);
  if (!(sc > 0)) return null;
  return { canvas: cv, wPt: wPx * sc, hPt: hPx * sc, glyphW: gW * sc, glyphH: gH * sc, fontPt: DAILY_NP_FONTPX * sc };
}
/** 시험지 PDF 바이트 → 1페이지 「이름」 칸에 학생 이름을 찍은 새 PDF 바이트(메모리 안 · 원본 무변경).
 *  v154 — opts.date('YYYY-MM-DD') 가 있으면 「날짜」 칸에 월/일도 함께 찍습니다(실패해도 이름 스탬프는 그대로).
 *  cb({ ok, bytes, box, fontPt, wPt, hPt, glyphW, glyphH, date }) 또는 cb({ ok:false, err }) · 절대 throw 하지 않습니다. */
function dailyNameStamp(bytes, name, cb, opts){
  var done = false;
  function fin(r){ if (done) return; done = true; try { if (typeof cb === 'function') cb(r); } catch(e){} }
  try {
    var PL = (typeof window !== 'undefined' && window.PDFLib) ? window.PDFLib : null;
    if (!PL || !PL.PDFDocument){ fin({ ok: false, err: 'no-lib' }); return; }
    var nm = String(name == null ? '' : name).replace(/^\s+|\s+$/g, '');
    if (!nm || !bytes || !bytes.length){ fin({ ok: false, err: 'no-name' }); return; }
    if (typeof document === 'undefined'){ fin({ ok: false, err: 'no-dom' }); return; }
    PL.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function(doc){
      if (doc.getPageCount() < 1) return { ok: false, err: 'no-page' };
      return dailyNameDetect(doc).then(function(box){
        if (!box || box.err) return { ok: false, err: (box && box.err) || 'box' };
        var img = dailyNameCanvas(nm, box);
        if (!img) return { ok: false, err: 'canvas' };
        return doc.embedPng(img.canvas.toDataURL('image/png')).then(function(png){
          var page = doc.getPage(0);
          page.drawImage(png, { x: box.centerX - img.wPt / 2, y: box.centerY - img.hPt / 2, width: img.wPt, height: img.hPt });
          /* v154 — 「날짜」 칸에 월/일도 찍기(opts.date · 실패해도 이름만 찍고 저장 · 인쇄는 그대로) */
          var wantDate = !!(opts && opts.date);
          var pd = null;
          if (wantDate){
            try { pd = dailyDateStampPage(doc, page, box, opts.date); } catch(eD){ pd = Promise.resolve({ ok: false, err: String(eD) }); }
            pd = pd.then(null, function(eD){ return { ok: false, err: String(eD) }; });
          } else pd = Promise.resolve(null);
          return pd.then(function(dinfo){
            var di = null;
            if (wantDate) di = (dinfo && dinfo.ok) ? dinfo : { ok: false, err: (dinfo && dinfo.err) || 'date' };
            return doc.save().then(function(out){
              return { ok: true, bytes: out, box: box, fontPt: img.fontPt, wPt: img.wPt, hPt: img.hPt, glyphW: img.glyphW, glyphH: img.glyphH, date: di };
            });
          });
        });
      });
    }).then(function(r){ fin(r); }, function(e){ fin({ ok: false, err: String(e) }); });
  } catch(e){ fin({ ok: false, err: String(e) }); }
}
/* ═══════════════════════════════════════════════════════════════════════════
 * v154 — 🖨️ 일일테스트 인쇄 1페이지 「날짜」 칸에 수업 날짜(월 / 일)도 자동으로 찍기
 *   · v150 이름 스탬프와 같은 방법(브라우저 메모리 안 · 원본 PDF 무변경 · 폰트 파일 다운로드 0)으로,
 *     1페이지 머리표 오른쪽 위 「날짜」 칸에 지금 화면에서 고른 수업 날짜(S.date)를 `월 / 일` 로 나누어 찍습니다.
 *   · 날짜 기준 — 오늘의 수업 입력 화면에서 선택된 날짜(S.date · 'YYYY-MM-DD') · 날짜가 없거나 이상하면 이름만 찍습니다.
 *   · 칸 구조 — 머리표 벡터 선에서 실측한 표 상자(dailyNameBox)의 비율(nameW · dateW · rowH)을
 *     전 과목 401개 시험지 PDF(11과목 401쌍) 실측으로 확인한 4가지 ClassIQ 서식과 맞춰 보고(DAILY_DATE_TPL),
 *     그 서식에 인쇄된 `/` 글자와 「날짜」 라벨의 자리를 알아냅니다.
 *       표준 서식 321개(공통수학1 (B)·(C) · 기하 · 미적분1 · 중2-1 · 중2-2 · 중3-1 · 중3-2 · 확률과통계)
 *       공통수학2 45개 · 대수 34개 · 중3-1 0201(3) 1개
 *   · 배치 — `/` 를 덮지 않고 왼쪽 빈칸에 월(`M`), `/` 오른쪽에 일(`D`)을 넣습니다(예: `1 / 1` · `12 / 31`).
 *       날짜 오른쪽 여백이 좁은 서식(표준의 두 자리 일 · 대수)은 글자를 칸 높이에 맞춘 뒤 가로로만 살짝 줄여
 *       (0.78 → 0.62 → 0.52배 순으로 시도) `/` 와 테두리를 침범하지 않게 합니다 — 월·일은 같은 글자 크기입니다.
 *       서식을 모르거나 자리가 모자라면(안전 폴백) `M/D` 를 날짜 칸 빈칸 가운데에 찍습니다.
 *   · 실패해도 이름 스탬프·인쇄는 그대로 — 날짜 단계에서 오류가 나면 이름만 찍고 인쇄합니다.
 *   · 화면 전용(v154) — 서버(gs/) 변경 0 · 시트 변경 0 · 원본 Drive PDF 무변경.
 * ═══════════════════════════════════════════════════════════════════════════ */

/* ClassIQ 일일테스트 1페이지 머리표 날짜 칸 서식 — 2027-01-01 전 과목 401개 시험지 PDF 실측
 *   nameW = divX - xL(이름 칸 폭) · dateW = xR - divX(날짜 칸 폭) · rowH = 머리표 행 높이 — dailyNameBox 값과 ±0.3pt 안이면 같은 서식
 *   slL · slR = 인쇄된 `/` 글자 잉크의 왼쪽·오른쪽 끝 (xR 기준 거리, 음수) · lblR = 「날짜」 라벨 오른쪽 끝 (divX 기준 거리) */
var DAILY_DATE_TPL = [
  { k: 'std',   nameW: 90.70982, dateW: 83.62311, rowH: 15.59076, slL: -11.50198, slR: -7.77200, lblR: 21.27421 },   // 표준 — 321개 PDF
  { k: 'gong2', nameW: 96.37868, dateW: 82.77227, rowH: 22.67734, slL: -13.30601, slR: -9.76249, lblR: 25.52128 },   // 공통수학2 — 45개 PDF
  { k: 'daesu', nameW: 95.74981, dateW: 83.86300, rowH: 15.35020, slL: -8.52500,  slR: -4.98148, lblR: 19.35506 },   // 대수 — 34개 PDF
  { k: 'm31',   nameW: 80.18695, dateW: 88.69100, rowH: 19.14450, slL: -21.19475, slR: -17.55119, lblR: 20.42435 }   // 중3-1 0201(3) — 1개 PDF
];
var DAILY_DATE_FONTPT = 12;        // 날짜 숫자 글자 크기 상한(pt) — v150 이름 스탬프(12.01pt)와 같은 결
var DAILY_DATE_HCAP = 8.5;         // 숫자 잉크 높이 상한(pt)
var DAILY_DATE_GAPM = 1.8;         // 월 ↔ 인쇄된 `/` 왼쪽 간격(pt)
var DAILY_DATE_TIERS = [[0.78, 8.5], [0.62, 7.0], [0.52, 5.4]];   // [가로 압축 최소 비율, 이 단계에서 받아들이는 최소 글자 크기(pt)]

/** v154 — 'YYYY-MM-DD' → { y, m, d, ms, ds, mdy } (없거나 이상하면 null). ms·ds = 숫자 그대로('1'~'12' · '1'~'31') */
function dailyDateOf(s){
  var t = String(s == null ? '' : s).replace(/^\s+|\s+$/g, '');
  var m = t.match(/^(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/);
  if (!m) return null;
  var mm = parseInt(m[2], 10), dd = parseInt(m[3], 10);
  if (!(mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31)) return null;
  return { y: parseInt(m[1], 10), m: mm, d: dd, ms: String(mm), ds: String(dd), mdy: mm + '/' + dd };
}

/** v154 — 표 상자(dailyNameBox)의 서식 → 인쇄된 `/` 와 「날짜」 라벨의 자리. 모르는 서식이면 null */
function dailyDateTpl(box){
  if (!box || box.err || !(box.divX > 0) || !(box.xR > box.divX) || !(box.xL > 0)) return null;
  var nameW = box.divX - box.xL, dateW = box.xR - box.divX, rowH = box.rowH, i, t, best = null, bestD = 99;
  for (i = 0; i < DAILY_DATE_TPL.length; i++){
    t = DAILY_DATE_TPL[i];
    if (Math.abs(nameW - t.nameW) > 0.3 || Math.abs(dateW - t.dateW) > 0.3 || Math.abs(rowH - t.rowH) > 0.16) continue;
    var d = Math.abs(nameW - t.nameW) + Math.abs(dateW - t.dateW) + Math.abs(rowH - t.rowH);
    if (d < bestD){ bestD = d; best = t; }
  }
  if (!best) return null;
  return { k: best.k, slL: box.xR + best.slL, slR: box.xR + best.slR, lblR: box.divX + best.lblR };
}

/** v154 — 날짜 글자 배치 구역. 서식을 알면 `/` 왼쪽(월)·오른쪽(일) 나눠 찍기(split), 모르면 칸 가운데(center) 폴백 */
function dailyDateGeom(box, tpl){
  var rowC = (box.yTop + box.yMid) / 2;
  var maxH = Math.min(DAILY_DATE_HCAP, box.rowH * 0.60);
  if (!tpl){
    var pad0 = Math.min(4, Math.max(1, (box.xR - box.divX) * 0.08));
    var l0 = box.divX + pad0, r0 = box.xR - pad0;
    return { mode: 'center', tpl: '', rowC: rowC, maxH: maxH, left: l0, right: r0, cx: (l0 + r0) / 2, zoneW: r0 - l0 };
  }
  var raw = box.xR - tpl.slR;                                   // 인쇄된 `/` 오른쪽 끝 ~ 표 오른쪽 테두리 여유
  var gapD = Math.min(1.4, Math.max(0.6, raw * 0.14));         // `/` 오른쪽 끝 ↔ 일(D) 간격
  var padR = Math.min(1.0, Math.max(0.7, raw * 0.12));         // 일(D) ↔ 표 오른쪽 테두리 여백
  var l = tpl.lblR + 2, r = tpl.slL - 1.5;                      // 폴백(M/D) 자리 — 라벨과 `/` 사이 빈칸
  return {
    mode: 'split', tpl: tpl.k, rowC: rowC, maxH: maxH,
    slL: tpl.slL, slR: tpl.slR, lblR: tpl.lblR, gapM: DAILY_DATE_GAPM, gapD: gapD, padR: padR,
    WD: (box.xR - padR) - (tpl.slR + gapD),                    // `/` 오른쪽에 일(D)이 들어갈 폭
    WM: (tpl.slL - DAILY_DATE_GAPM) - (tpl.lblR + 2),          // 라벨 ~ `/` 왼쪽에 월(M)이 들어갈 폭
    left: l, right: r, cx: (l + r) / 2, zoneW: Math.max(1, r - l)
  };
}

/** v154 — 날짜 숫자의 글자 크기·가로 압축 비율 정하기.
 *  gW·gH = 120px 기준 잉크 폭·높이 · maxW = 자리 폭 · maxH = 잉크 높이 상한
 *  → { ok, sc, sx, fontPt, wPt, hPt } (sc = 120px → pt 배율) · 자리가 너무 좁으면 { ok:false } (부르는 쪽에서 폴백) */
function dailyDateFit(gW, gH, maxW, maxH){
  if (!(gW > 0 && gH > 0 && maxW > 0 && maxH > 0)) return { ok: false, err: 'fit-arg' };
  var scH = Math.min(maxH / gH, DAILY_DATE_FONTPT / DAILY_NP_FONTPX);
  for (var i = 0; i < DAILY_DATE_TIERS.length; i++){
    var sMin = DAILY_DATE_TIERS[i][0], fMin = DAILY_DATE_TIERS[i][1];
    var sc = Math.min(scH, maxW / (gW * sMin));
    if (sc * DAILY_NP_FONTPX < fMin - 0.001) continue;
    var sx = Math.min(1, maxW / (gW * sc));
    if (sx < sMin - 0.001) continue;
    return { ok: true, sc: sc, sx: sx, fontPt: sc * DAILY_NP_FONTPX, wPt: gW * sc * sx, hPt: gH * sc };
  }
  return { ok: false, err: 'too-tight' };
}

/** v154 — 날짜 글자 하나(월 · 일 · 폴백 M/D)를 120px 기준 투명 PNG 로 그립니다(v150 이름과 같은 글꼴·색·굵기).
 *  잉크 크기(gW·gH)와 여백(padPx)을 함께 돌려줍니다. canvas 를 못 쓰면 null */
function dailyDateCanvas(text){
  if (typeof document === 'undefined' || !document.createElement) return null;
  var cv = document.createElement('canvas');
  if (!cv || !cv.getContext) return null;
  var ctx = cv.getContext('2d');
  if (!ctx) return null;
  var font = DAILY_NP_WEIGHT + ' ' + DAILY_NP_FONTPX + 'px ' + DAILY_NP_FONT;
  ctx.font = font;
  var m = ctx.measureText(text);
  var adv = (m && m.width) ? m.width : DAILY_NP_FONTPX * String(text).length * 0.6;
  var abL = (m && typeof m.actualBoundingBoxLeft === 'number' && isFinite(m.actualBoundingBoxLeft)) ? m.actualBoundingBoxLeft : 0;
  var abR = (m && typeof m.actualBoundingBoxRight === 'number' && isFinite(m.actualBoundingBoxRight)) ? m.actualBoundingBoxRight : adv;
  var asc = (m && m.actualBoundingBoxAscent > 0) ? m.actualBoundingBoxAscent : DAILY_NP_FONTPX * 0.72;
  var desc = (m && typeof m.actualBoundingBoxDescent === 'number' && isFinite(m.actualBoundingBoxDescent)) ? m.actualBoundingBoxDescent : 0;
  var pad = Math.max(4, Math.round(DAILY_NP_FONTPX * 0.05));
  var wPx = Math.ceil(abL + abR) + pad * 2, hPx = Math.ceil(asc + desc) + pad * 2;
  if (!(wPx > 4 && hPx > 4)) return null;
  cv.width = wPx; cv.height = hPx;
  ctx = cv.getContext('2d');
  if (!ctx) return null;
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = DAILY_NP_COLOR;
  ctx.fillText(text, pad + abL, pad + asc);
  var gW = Math.max(1, abL + abR), gH = Math.max(1, asc + desc);
  return { canvas: cv, gW: gW, gH: gH, padPx: pad, wPx: wPx, hPx: hPx, text: text };
}

/** v154 — 날짜 글자 한 조각을 1페이지에 찍습니다. anchor = 'right'|'left'|'center' (잉크 상자 기준) · cy = 잉크 세로 가운데
 *  → Promise<{ x0, x1, y0, y1, wPt, hPt }> (찍은 잉크 상자 · PDF 좌표) */
function dailyDatePut(doc, page, part, fit, xAnchor, anchor, cy){
  return doc.embedPng(part.canvas.toDataURL('image/png')).then(function(png){
    var sc = fit.sc, sx = fit.sx;
    var inkW = part.gW * sc * sx, inkH = part.gH * sc;
    var ix = (anchor === 'right') ? (xAnchor - inkW) : (anchor === 'center' ? (xAnchor - inkW / 2) : xAnchor);
    var x = ix - part.padPx * sc * sx;
    var y = cy - inkH / 2 - part.padPx * sc;
    page.drawImage(png, { x: x, y: y, width: part.wPx * sc * sx, height: part.hPx * sc });
    return { x0: ix, x1: ix + inkW, y0: cy - inkH / 2, y1: cy + inkH / 2, wPt: inkW, hPt: inkH };
  });
}

/** v154 — 1페이지 「날짜」 칸에 월 / 일을 찍습니다(문서에 그림만 더하고 저장은 부르는 쪽에서).
 *  실패해도 reject 하지 않고 { ok:false, err } 를 돌려줍니다 — 이름 스탬프·인쇄는 그대로 이어집니다. */
function dailyDateStampPage(doc, page, box, dateStr){
  return Promise.resolve().then(function(){
    var dt = dailyDateOf(dateStr);
    if (!dt) return { ok: false, err: 'no-date' };
    if (!box || box.err) return { ok: false, err: 'no-box' };
    var tpl = dailyDateTpl(box);
    var g = dailyDateGeom(box, tpl);
    if (g.mode === 'split'){
      var cm = dailyDateCanvas(dt.ms), cd = dailyDateCanvas(dt.ds);
      if (!cm || !cd) return { ok: false, err: 'canvas' };
      var fitD = dailyDateFit(cd.gW, cd.gH, g.WD, g.maxH);
      if (fitD.ok && cm.gW * fitD.sc <= g.WM + 0.001){
        var info = { ok: true, mode: 'split', tpl: g.tpl, m: dt.m, d: dt.d, ms: dt.ms, ds: dt.ds, mdy: dt.mdy,
          fontPt: fitD.fontPt, sx: fitD.sx, WD: g.WD, slL: g.slL, slR: g.slR, lblR: g.lblR, gapM: g.gapM, gapD: g.gapD, padR: g.padR, rowC: g.rowC };
        return dailyDatePut(doc, page, cm, fitD, g.slL - g.gapM, 'right', g.rowC).then(function(im){
          info.mBox = im;
          return dailyDatePut(doc, page, cd, fitD, g.slR + g.gapD, 'left', g.rowC).then(function(id){
            info.dBox = id;
            return info;
          });
        });
      }
    }
    /* 안전 폴백 — 서식을 모르거나 자리가 모자라면 `M/D` 를 날짜 칸 빈칸 가운데에 */
    var fall = dailyDateCanvas(dt.ms + '/' + dt.ds);
    if (!fall) return { ok: false, err: 'canvas' };
    var fitC = dailyDateFit(fall.gW, fall.gH, g.zoneW, g.maxH);
    if (!fitC.ok) return { ok: false, err: 'no-room' };
    return dailyDatePut(doc, page, fall, fitC, g.cx, 'center', g.rowC).then(function(im){
      return { ok: true, mode: 'center', tpl: g.tpl || '', m: dt.m, d: dt.d, mdy: dt.mdy, fontPt: fitC.fontPt, sx: fitC.sx, cBox: im };
    });
  }).then(null, function(e){ return { ok: false, err: String(e) }; });
}

/* ═══════════════════════════════════════════════════════════════════════════
 * v123 — 📈 일일테스트 점수 구조화 · 과제 체크 · 과제 미완료 목록 (화면 전용 · 서버 변경 0 · 시트 변경 0)
 *
 * 1) 점수 호환 파싱 — testScoreParse(v) → { pct, hit, total, raw }
 *    '10/12' · '8/10' → 백분율 83.3% · '85점' · '74.9점' · '83%' · '85' · ClassIQ '시험명 | 58.4점' 모두 0~100 백분율.
 *    기존 자유입력은 절대 깨지지 않습니다 — 숫자를 읽을 수 없으면 pct:null (그래프에서만 빠지고 저장값은 그대로).
 * 2) 학생 줄 빠른 입력(.tsq) — 맞힌 개수 / 전체 개수(기본 12) · −/+ 스테퍼 · 직접 입력 → 점수 칸(.tp-s)에 `10/12` 로 기록 · % 자동 표시.
 * 3) 점수 추이 그래프 — testScoreTrendData(name) · testScoreTrendSvg(data) · testScoreTrendHtml(name)
 *    → 🔍 학생별 진도 조회 상단 SVG 꺾은선 + 평균·최근 요약 배지 (기본·브라운 테마 · 390px 가로 스크롤 0).
 * 4) 과제 선택형 3칩 — hwTag/hwTags/hwStatusOf/hwApplyMemo/hwChipsHtml/hwToggle
 *    → 🔒 교사 메모(F열 · 학부모 비공개)에 `[과제: 완료]` · `[과제: 부분]` · `[과제: 미완료]` 태그(다시 누르면 해제 · 중복 덮어쓰기).
 *    → buildMsgAt 은 교사 메모를 쓰지 않고, clqStrip 이 진도·과제·시험 칸의 [과제: …] 태그도 지웁니다 — 학부모 문자 미노출.
 * 5) 📋 과제 미완료 목록 — hwList() (학생별 가장 최근 [과제: …] 태그가 미완료·부분인 학생 · 날짜 최신순) · hwCount()
 *    → 오늘의 수업 입력 필터 바 `📋 과제 미완료 N` 칩(data-hwlist) → #hwModal (날짜·학생명·과제 내용 · 누르면 그 날짜 줄로 이동).
 * ═══════════════════════════════════════════════════════════════════════════ */

var TSQ_DEFAULT_TOTAL = 12;
var HW_STATUSES = ['완료', '부분', '미완료'];
var HWM = { open: false };   // 📋 과제 미완료 목록 모달 열림

/* ───────────── 1) 점수 호환 파싱 ───────────── */

function tsqFw(s){
  return String(s == null ? '' : s)
    .replace(/[０-９]/g, function(ch){ return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
    .replace(/／/g, '/').replace(/％/g, '%').replace(/÷/g, '/').replace(/．/g, '.');
}
function tsqClampPct(p){
  if (p == null || isNaN(p)) return null;
  if (p < 0) p = 0;
  if (p > 100) p = 100;
  return p;
}
/** 일일테스트 점수 호환 파싱 — 어떤 자유입력이든 0~100 백분율로. 숫자가 없으면 pct:null */
function testScoreParse(v){
  var raw = tsqFw(v).trim();
  if (!raw) return { pct: null, hit: null, total: null, raw: '' };
  var s = raw;
  if (s.indexOf('|') >= 0){                  // 저장형식 '시험명 | 점수' · ClassIQ '시험명 | 58.4점'
    var sp = testSplit(raw);
    s = String(sp.score || '').trim();
    if (!s) return { pct: null, hit: null, total: null, raw: raw };
  }
  if (s.indexOf('[클큐오답') >= 0 || s.indexOf('[과제:') >= 0 || s.indexOf('[오답노트') >= 0) s = clqStrip(s);
  if (s === '만점') return { pct: 100, hit: null, total: null, raw: raw };
  var m = s.match(/(\d+(?:\.\d+)?)\s*(?:개|문항|점)?\s*\/\s*(\d+(?:\.\d+)?)\s*(?:개|문항|점)?/);
  if (m){
    var hit = parseFloat(m[1]), tot = parseFloat(m[2]);
    if (tot > 0 && !isNaN(hit)){
      return { pct: tsqClampPct(hit / tot * 100), hit: hit, total: tot, raw: raw };
    }
  }
  m = s.match(/(\d+(?:\.\d+)?)\s*(?:%|퍼센트)/);
  if (m) return { pct: tsqClampPct(parseFloat(m[1])), hit: null, total: null, raw: raw };
  m = s.match(/(\d+(?:\.\d+)?)\s*점/);
  if (m) return { pct: tsqClampPct(parseFloat(m[1])), hit: null, total: null, raw: raw };
  m = s.match(/^\(?\s*(\d+(?:\.\d+)?)\s*\)?$/);
  if (m) return { pct: tsqClampPct(parseFloat(m[1])), hit: null, total: null, raw: raw };
  return { pct: null, hit: null, total: null, raw: raw };
}
/** 백분율 표시 — 소수 첫째 자리까지(뒤 .0 생략): 83.333 → '83.3%' · 80 → '80%' */
function testScorePctLabel(p){
  if (p == null || isNaN(p)) return '';
  var r = Math.round(p * 10) / 10;
  var s = (Math.round(r) === r) ? String(Math.round(r)) : r.toFixed(1);
  return s + '%';
}

/* ───────────── 2) 학생 줄 빠른 점수 입력 (.tsq) ───────────── */

function tsqBits(tr){
  if (!tr || !tr.querySelector) return {};
  return { score: tr.querySelector('td.test .tp-s'), hit: tr.querySelector('td.test .tsq-hit'),
    tot: tr.querySelector('td.test .tsq-tot'), pct: tr.querySelector('td.test .tsqp') };
}
function tsqParseInt(v, def){
  var n = parseInt(String(v == null ? '' : v).replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? def : n;
}
function tsqStoreDraft(tr){
  if (typeof S === 'undefined' || !S || !S.drafts || !tr) return;
  try {
    var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea'), me = tr.querySelector('td.memo textarea');
    S.drafts[k2(S.date, tr.dataset.name)] = { content: ta ? ta.value : '', note: ni ? ni.value : '',
      test: (typeof testOf === 'function' ? testOf(tr) : ''), memo: rowMemoFull(tr) };
  } catch(e){}
}
function tsqPaintPct(tr, pct, hit, total){
  var b = tsqBits(tr);
  if (!b.pct) return;
  var label = (pct != null) ? testScorePctLabel(pct) : '';
  b.pct.textContent = label || '—';
  b.pct.className = 'tsqp' + (label ? '' : ' none');
  b.pct.title = (hit != null && total != null && total > 0) ? (hit + '/' + total + ' → ' + label)
    : (label ? ('백분율 ' + label) : '맞힌 개수와 전체 개수를 넣으면 백분율이 자동 계산됩니다');
}
/** 점수 칸 값 하나로 .tsq 상태 — {hit, total, pct, label} */
function tsqStateOf(scoreText){
  var p = testScoreParse(scoreText);
  var total = (p.total != null && p.total > 0) ? p.total : TSQ_DEFAULT_TOTAL;
  return { hit: p.hit, total: total, pct: p.pct, label: p.pct != null ? testScorePctLabel(p.pct) : '' };
}
/** 학생 줄 빠른 점수 입력 HTML — 기본 전체 12 · 맞힌 개수가 비면 '–' · 10/12 → 83.3% */
function tsqHtml(scoreText){
  var st = tsqStateOf(scoreText);
  var hv = st.hit != null ? String(st.hit) : '';
  var tv = String(st.total);
  var lbl = st.label;
  return '<div class="tsq" data-tsq role="group" aria-label="일일테스트 빠른 점수 입력 — 맞힌 개수 / 전체 개수">' +
    '<button type="button" class="tsqb tsq-dec" data-tsq-act="dec" title="맞힌 개수 −1" aria-label="맞힌 개수 줄이기">−</button>' +
    '<input type="text" class="tsqi tsq-hit" data-tsq-hit inputmode="numeric" maxlength="3" autocomplete="off" placeholder="–" aria-label="맞힌 개수" title="맞힌 개수" value="' + esc(hv) + '">' +
    '<span class="tsqs">/</span>' +
    '<input type="text" class="tsqi tsq-tot" data-tsq-tot inputmode="numeric" maxlength="3" autocomplete="off" aria-label="전체 개수 (기본 12)" title="전체 개수 (기본 12)" value="' + esc(tv) + '">' +
    '<button type="button" class="tsqb tsq-inc" data-tsq-act="inc" title="맞힌 개수 +1" aria-label="맞힌 개수 늘리기">+</button>' +
    '<span class="tsqp' + (lbl ? '' : ' none') + '" data-tsqp title="' + esc(lbl ? ('백분율 ' + lbl) : '맞힌 개수와 전체 개수를 넣으면 백분율이 자동 계산됩니다') + '">' + (lbl ? esc(lbl) : '—') + '</span>' +
  '</div>';
}
/** 점수 칸(.tp-s)이 바뀌었을 때 — 자유입력(85점·10/12·시험명 | 58.4점…)을 읽어 빠른 입력칸·% 표시를 맞춥니다 */
function tsqSyncFromScore(tr){
  var b = tsqBits(tr);
  if (!b.score) return;
  var st = tsqStateOf(b.score.value);
  if (b.hit) b.hit.value = st.hit != null ? String(st.hit) : '';
  if (b.tot) b.tot.value = String(st.total);
  tsqPaintPct(tr, st.pct, st.hit, st.total);
}
/** 빠른 입력칸(맞힌·전체)에 직접 쓴 값 → 점수 칸에 `10/12` 로 기록 + % 자동 표시 (자유입력은 건드리지 않음) */
function tsqQuickInput(tr, which){
  var b = tsqBits(tr);
  if (!b.score) return;
  function digits(v){ return String(v == null ? '' : v).replace(/[^0-9]/g, '').slice(0, 3); }
  if (b.hit) b.hit.value = digits(b.hit.value);
  if (b.tot) b.tot.value = digits(b.tot.value);
  var hitTxt = b.hit ? b.hit.value : '';
  var tot = tsqParseInt(b.tot ? b.tot.value : '', 0);
  if (hitTxt === '' || !(tot > 0)){ tsqStoreDraft(tr); return; }
  var hit = tsqParseInt(hitTxt, 0);
  if (hit > tot){ hit = tot; if (b.hit) b.hit.value = String(hit); }
  var val = hit + '/' + tot;
  if (b.score.value !== val){
    b.score.value = val;
    try { if (typeof Event === 'function' && b.score.dispatchEvent) b.score.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){}
  }
  tsqPaintPct(tr, hit / tot * 100, hit, tot);
  tsqStoreDraft(tr);
}
/** −/+ 스테퍼 — 맞힌 개수 ±1 (빈 칸이면 지금 점수/백분율에서 출발 · 0~전체 안에서 고정) → 점수 칸 `10/12` */
function tsqStep(tr, delta){
  var b = tsqBits(tr);
  if (!b.score) return '';
  var tot = tsqParseInt(b.tot ? b.tot.value : '', 0);
  if (!(tot > 0)) tot = TSQ_DEFAULT_TOTAL;
  if (b.tot) b.tot.value = String(tot);
  var cur = b.hit ? String(b.hit.value || '').trim() : '';
  var st = testScoreParse(b.score.value);
  var hit;
  if (cur !== '') hit = tsqParseInt(cur, 0);
  else if (st.hit != null) hit = st.hit;
  else if (st.pct != null) hit = Math.round(st.pct / 100 * tot);
  else hit = 0;
  hit = Math.round(hit) + delta;
  if (hit < 0) hit = 0;
  if (hit > tot) hit = tot;
  if (b.hit) b.hit.value = String(hit);
  var val = hit + '/' + tot;
  b.score.value = val;
  try { if (typeof Event === 'function' && b.score.dispatchEvent) b.score.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){}
  tsqPaintPct(tr, hit / tot * 100, hit, tot);
  tsqStoreDraft(tr);
  return val;
}

/* ───────────── 3) 점수 추이 그래프 (🔍 학생별 진도 조회) ─────────────
 * v132 — 1안 개편: 과목 필터 칩(전체 + 기록에 실제로 있는 과목 · 판별 불가 기타) · 전체 모드 과목별 색 점 + 옅은 점선 + 범례 ·
 *   과목 선택 시 그 과목만 진한 실선 · 점 클릭/탭(PC hover) 상세 줄(날짜 · 과목 색점 · 시험지명 · 점수) · 그래프 아래 최신순 기록 목록.
 *   상태: SCT = { name: 학생, subj: '전체' | 과목, sel: 고른 점 index(오래된 순 · ''=최신) } — 학생이 바뀌면 전체로 초기화. */

var SCT = { name: '', subj: '전체', sel: '' };
/** 과목 칩 순서(표시용) — 교재목차 과목 + 기타 */
var SCT_SUBJECTS = ['중1', '중2-1', '중2-2', '중3-1', '중3-2', '공통수학1', '공통수학2', '대수', '대수(심화)', '미적분1', '미적분2', '기하', '확률과통계', '기타'];
/** 과목 판별용 — 긴 이름부터(대수(심화) → 대수, 공통수학1 → 공통수학) */
var SCT_MATCH = ['대수(심화)', '공통수학1', '공통수학2', '확률과통계', '미적분1', '미적분2', '중2-1', '중2-2', '중3-1', '중3-2', '중1', '대수', '기하'];
/** 과목 고유 색 — 전체 모드 점·범례·상세 줄·목록 색점 공통 */
var SCT_COLORS = { '중1': '#0d9488', '중2-1': '#2563eb', '중2-2': '#0284c7', '중3-1': '#7c3aed', '중3-2': '#c026d3',
  '공통수학1': '#dc2626', '공통수학2': '#ea580c', '대수': '#16a34a', '대수(심화)': '#0f766e',
  '미적분1': '#db2777', '미적분2': '#9f1239', '기하': '#475569', '확률과통계': '#4f46e5', '기타': '#64748b' };

/** 시험지 이름에서 과목 판별 — 앞이 과목(공통수학1 0209.… · 대수 0101.…), 아니면 이름 안에 포함, 그래도 없으면 '기타' */
function testScoreSubject(testName){
  var s = String(testName == null ? '' : testName).replace(/\s+/g, ' ').trim();
  if (!s) return '기타';
  var i, sub;
  for (i = 0; i < SCT_MATCH.length; i++){
    sub = SCT_MATCH[i];
    if (s === sub || s.indexOf(sub + ' ') === 0 || s.indexOf(sub + '(') === 0 || s.indexOf(sub + '.') === 0) return sub;
  }
  for (i = 0; i < SCT_MATCH.length; i++){
    sub = SCT_MATCH[i];
    if (s.indexOf(sub) >= 0) return sub;
  }
  return '기타';
}
/** 과목 색 — 모르는 과목은 기타 색 */
function testScoreSubjColor(subj){
  return SCT_COLORS[subj] || SCT_COLORS['기타'];
}
/** 과목 목록 정렬 — 과목 칩 순서(SCT_SUBJECTS)대로, 모르는 이름은 끝 */
function testScoreSubjSort(list){
  return list.slice().sort(function(a, b){
    var ia = SCT_SUBJECTS.indexOf(a), ib = SCT_SUBJECTS.indexOf(b);
    if (ia < 0) ia = 999; if (ib < 0) ib = 998;
    return ia - ib;
  });
}

/** 이 학생의 일일테스트 점수 기록 — 오래된 순(그래프용). 점수가 읽히는 기록만 · 과목 필터 · 최대 12점 표시
 *  subj 를 주면 그 과목만(없는 과목이면 전체) · 안 주면 SCT 상태(기본 전체). 평균·최근·개수 모두 필터된 기록 기준. */
function testScoreTrendData(name, subj){
  var nm = String(name == null ? '' : name);
  if (SCT.name !== nm){ SCT.name = nm; SCT.subj = '전체'; SCT.sel = ''; }
  var list = (typeof S !== 'undefined' && S && S.idx && S.idx[nm]) ? S.idx[nm] : [];
  var all = [], i, r, p, sp, rawScore, tn, sub, j;
  for (i = 0; i < list.length; i++){
    r = list[i];
    if (!r || !String(r.test || '').trim()) continue;
    p = testScoreParse(r.test);
    if (p.pct == null) continue;
    sp = testSplit(r.test);
    tn = String(sp.name || '').trim();
    rawScore = String(sp.score || String(r.test || '')).trim();
    if (typeof clqStrip === 'function'){ tn = clqStrip(tn); rawScore = clqStrip(rawScore); }
    sub = testScoreSubject(tn);
    all.push({ date: String(r.date || ''), pct: p.pct, hit: p.hit, total: p.total,
      label: testScorePctLabel(p.pct), testName: tn, scoreText: rawScore,
      subj: sub, color: testScoreSubjColor(sub), kind: r.kind || '' });
  }
  all.sort(function(a, b){ return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
  /* 과목 칩 — 이 학생 기록에 실제로 있는 과목만(과목 순서대로) */
  var present = [];
  for (i = 0; i < all.length; i++) if (present.indexOf(all[i].subj) < 0) present.push(all[i].subj);
  present = testScoreSubjSort(present);
  var want = (subj == null || subj === '') ? (SCT.name === nm ? SCT.subj : '전체') : String(subj);
  if (want !== '전체' && present.indexOf(want) < 0) want = '전체';
  var pts = [];
  for (i = 0; i < all.length; i++) if (want === '전체' || all[i].subj === want) pts.push(all[i]);
  var totalCount = pts.length;
  var shown = (totalCount > 12) ? pts.slice(totalCount - 12) : pts;
  var sum = 0;
  for (i = 0; i < pts.length; i++) sum += pts[i].pct;
  var avg = totalCount ? (sum / totalCount) : null;
  var last = totalCount ? pts[totalCount - 1] : null;
  return { name: nm, subj: want, subjects: present, pts: shown, totalCount: totalCount, truncated: totalCount > shown.length,
    avg: avg, avgLabel: avg != null ? testScorePctLabel(avg) : '',
    recent: last, recentLabel: last ? last.label : '', recentDate: last ? last.date : '' };
}

/** 점 상세 줄 내용 — 날짜 · 과목 색점 · 과목 · 시험지명 · 점수(백분율 + 원래 점수 글자) */
function sctDetailHtml(p){
  if (!p) return '<span class="sctdhint">점을 누르면 그 시험의 날짜 · 시험지명 · 점수를 여기에 보여 줍니다.</span>';
  var dt = String(p.date || '').replace(/-/g, '.');
  var raw = String(p.scoreText || '').trim();
  var showRaw = (raw && raw !== p.label) ? raw : '';
  return '<i class="sctsw" style="background:' + esc(p.color || testScoreSubjColor(p.subj)) + '" aria-hidden="true"></i>' +
    '<b class="sctdd">' + esc(dt || '날짜 없음') + '</b>' +
    '<span class="sctdsub">' + esc(p.subj || '기타') + '</span>' +
    '<span class="sctdname">' + esc(p.testName || '시험지 이름 없음') + '</span>' +
    '<b class="sctdscore">' + esc(p.label || '') + '</b>' +
    (showRaw ? '<span class="sctdraw">' + esc(showRaw) + '</span>' : '');
}

/** SVG 꺾은선 점수 추이 — viewBox 320×168 · 0/50/100 눈금 · 날짜 라벨 · 점·수치 라벨 · 고른 점 강조
 *  전체 모드: 과목별 색 점 + 옅은 회색 점선(sctall) · 과목 선택 모드: 그 과목 색 실선·면(sctone). */
function testScoreTrendSvg(data){
  var pts = (data && data.pts) || [];
  var allMode = !data || !data.subj || data.subj === '전체';
  var selIdx = (data && data.sel != null && data.sel !== '' && +data.sel >= 0) ? +data.sel : (pts.length ? pts.length - 1 : -1);
  var W = 320, H = 168, L = 30, R = 12, T = 18, B = 26;
  var pw = W - L - R, ph = H - T - B, n = pts.length;
  function xAt(i){ return n <= 1 ? (L + pw / 2) : (L + pw * i / (n - 1)); }
  function yAt(p){ if (p < 0) p = 0; if (p > 100) p = 100; return T + (100 - p) / 100 * ph; }
  var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="' + (allMode ? 'sctall' : 'sctone') + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' +
      esc('일일테스트 점수 추이 — 최근 ' + ((data && data.recentLabel) || '') + ' · 평균 ' + ((data && data.avgLabel) || '')) + '"' +
      ' data-pts="' + esc(pts.map(function(p){ return p.date + ':' + p.label; }).join(',')) + '"' +
      ' data-avg="' + esc((data && data.avgLabel) || '') + '" data-recent="' + esc((data && data.recentLabel) || '') + '"' +
      ' data-subj="' + esc((data && data.subj) || '전체') + '">';
  [0, 50, 100].forEach(function(v){
    var y = yAt(v);
    svg += '<line class="sctgrid" x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (W - R) + '" y2="' + y.toFixed(1) + '"></line>' +
      '<text class="sctylbl" x="' + (L - 5) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end">' + v + '</text>';
  });
  var coords = pts.map(function(p, i){ return { x: xAt(i), y: yAt(p.pct) }; });
  var oneColor = (!allMode && pts.length) ? (pts[0].color || testScoreSubjColor(pts[0].subj)) : '';
  if (n >= 2){
    if (!allMode){
      var area = 'M ' + coords[0].x.toFixed(1) + ' ' + (T + ph).toFixed(1) + ' ';
      coords.forEach(function(c){ area += 'L ' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' '; });
      area += 'L ' + coords[n - 1].x.toFixed(1) + ' ' + (T + ph).toFixed(1) + ' Z';
      svg += '<path class="sctarea" style="fill:' + esc(oneColor) + '" d="' + area + '"></path>';
    }
    svg += '<polyline class="sctline"' + (allMode ? '' : ' style="stroke:' + esc(oneColor) + '"') +
      ' points="' + coords.map(function(c){ return c.x.toFixed(1) + ',' + c.y.toFixed(1); }).join(' ') + '"></polyline>';
  }
  var showAllVal = n <= 7;
  var labelEvery = n > 6 ? Math.ceil(n / 4) : 1;
  pts.forEach(function(p, i){
    var c = coords[i], last = (i === n - 1), sel = (i === selIdx);
    var col = p.color || testScoreSubjColor(p.subj);
    var dotStyle = 'style="fill:var(--sct-dotbg,#fff);stroke:' + col + '"';
    svg += '<circle class="sctdot' + (sel ? ' sel' : '') + (last ? ' last' : '') + '" data-scti="' + i + '" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="' + (last ? 4 : 3.2) + '" ' + dotStyle + '></circle>' +
      '<circle class="scttap" data-sctdot="' + i + '" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="11" aria-label="' +
      esc('점 상세 — ' + (p.date || '') + ' ' + (p.testName || '') + ' ' + (p.label || '')) + '"></circle>';
    if (showAllVal || last){
      svg += '<text class="sctvlbl' + (last ? ' last' : '') + '" x="' + c.x.toFixed(1) + '" y="' + (c.y - 7).toFixed(1) + '" text-anchor="middle">' + esc(p.label) + '</text>';
    }
    if (i === 0 || i === n - 1 || (i % labelEvery === 0)){
      var md = String(p.date || '').slice(5).replace('-', '/');
      var anchor = (n > 1) ? (i === 0 ? 'start' : (last ? 'end' : 'middle')) : 'middle';
      svg += '<text class="sctxlbl" x="' + c.x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + anchor + '">' + esc(md) + '</text>';
    }
  });
  return svg + '</svg>';
}

/** 과목 필터 칩 HTML — 전체 + 이 학생 기록에 있는 과목(색점 포함) */
function sctChipsHtml(d){
  var h = '<button type="button" class="sctchip' + (d.subj === '전체' ? ' on' : '') + '" data-sctsubj="전체" aria-pressed="' + (d.subj === '전체' ? 'true' : 'false') + '">전체</button>';
  for (var i = 0; i < d.subjects.length; i++){
    var sub = d.subjects[i], on = (d.subj === sub);
    h += '<button type="button" class="sctchip' + (on ? ' on' : '') + '" data-sctsubj="' + esc(sub) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<i class="sctsw" style="background:' + esc(testScoreSubjColor(sub)) + '" aria-hidden="true"></i>' + esc(sub) + '</button>';
  }
  return h;
}
/** 전체 모드 범례 — 과목별 색점 + 이름 */
function sctLegendHtml(d){
  if (d.subj !== '전체' || !d.subjects.length) return '';
  var h = '';
  for (var i = 0; i < d.subjects.length; i++){
    var sub = d.subjects[i];
    h += '<span class="sctlg"><i class="sctsw" style="background:' + esc(testScoreSubjColor(sub)) + '" aria-hidden="true"></i>' + esc(sub) + '</span>';
  }
  return '<div class="sctlegend" aria-label="과목 색 범례">' + h + '</div>';
}
/** 그래프 아래 기록 목록 — 현재 필터의 기록을 최신순으로(날짜 · 과목 색점 · 시험지명 · 점수) · 누르면 그 점을 고름 */
function sctListHtml(d, selIdx){
  if (!d.pts.length) return '';
  var h = '<div class="sctlist" aria-label="일일테스트 기록 목록">';
  for (var k = d.pts.length - 1; k >= 0; k--){
    var p = d.pts[k], on = (k === selIdx);
    h += '<button type="button" class="sctrow' + (on ? ' on' : '') + '" data-sctdot="' + k + '" data-sctrow="1" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<span class="sctrd">' + esc(String(p.date || '').replace(/-/g, '.')) + '</span>' +
      '<i class="sctsw" style="background:' + esc(p.color || testScoreSubjColor(p.subj)) + '" aria-hidden="true"></i>' +
      '<span class="sctrname">' + esc(p.testName || '시험지 이름 없음') + '</span>' +
      '<b class="sctrscore">' + esc(p.label || '') + '</b></button>';
  }
  return h + '</div>';
}

/** 🔍 학생별 진도 조회 상단 — 일일테스트 점수 기록이 1건 이상일 때만 카드 + 과목 칩 + 상세 줄 + 그래프 + 범례 + 기록 목록 + 평균·최근 배지 */
function testScoreTrendHtml(name){
  var d = testScoreTrendData(name);
  if (!d || d.totalCount < 1) return '';
  var n = d.pts.length;
  var selIdx = (SCT.sel !== '' && +SCT.sel >= 0 && +SCT.sel < n) ? +SCT.sel : (n - 1);
  SCT.sel = String(selIdx);
  d.sel = selIdx;
  var rd = d.recentDate ? String(d.recentDate).replace(/-/g, '.') : '';
  var selP = d.pts[selIdx] || null;
  return '<section class="sctrend" id="scoreTrend" data-count="' + d.totalCount + '" data-avg="' + esc(d.avgLabel) + '" data-recent="' + esc(d.recentLabel) + '" data-subj="' + esc(d.subj) + '">' +
    '<div class="scthead">' +
      '<span class="sctt">📈 일일테스트 점수 추이</span>' +
      '<span class="sctn">' + (d.truncated ? ('최근 ' + d.pts.length + '회 / 전체 ' + d.totalCount + '회') : ('전체 ' + d.totalCount + '회')) + '</span>' +
      '<span class="sctb avg">평균 <b>' + esc(d.avgLabel || '—') + '</b></span>' +
      '<span class="sctb recent">최근 <b>' + esc(d.recentLabel || '—') + '</b></span>' +
    '</div>' +
    '<div class="sctchips" role="group" aria-label="과목 필터">' + sctChipsHtml(d) + '</div>' +
    '<div class="sctdetail" id="sctDetail" aria-live="polite">' + sctDetailHtml(selP) + '</div>' +
    '<div class="sctsvg" data-sctmode="' + (d.subj === '전체' ? 'all' : 'one') + '">' + testScoreTrendSvg(d) + '</div>' +
    sctLegendHtml(d) +
    sctListHtml(d, selIdx) +
    '<div class="sctfoot"><span>일일테스트 점수를 백분율(%)로 환산한 추이입니다 — 자유입력(8/12 · 85점 · 83%)도 함께 읽습니다.</span>' +
      (d.recent ? '<span>최근 ' + esc(rd) + (d.recent.testName ? ' · ' + esc(d.recent.testName) : '') + '</span>' : '') +
    '</div>' +
  '</section>';
}

/** 추이 카드 다시 그리기 — #scoreTrend 를 새 HTML 로 바꿉니다(과목 칩 · 점 고르기 뒤) */
function sctPaint(name){
  var nm = String(name == null ? '' : name) || (typeof S !== 'undefined' && S && S.current) || '';
  if (!nm) return;
  var html = testScoreTrendHtml(nm);
  if (!html) return;
  if (typeof document === 'undefined' || !document.getElementById) return;
  var sec = document.getElementById('scoreTrend');
  if (!sec) return;
  if (typeof sec.outerHTML === 'string' && sec.parentNode){
    sec.outerHTML = html;
  } else {
    var inner = html.replace(/^<section[^>]*>/, '').replace(/<\/section>$/, '');
    sec.innerHTML = inner;
  }
}
/** 과목 칩 클릭 — 그 학생의 필터 과목을 바꾸고 다시 그립니다(최신 점을 기본 선택) */
function sctSubjPick(name, subj){
  var nm = String(name == null ? '' : name) || (typeof S !== 'undefined' && S && S.current) || '';
  if (!nm) return;
  var v = String(subj == null ? '' : subj) || '전체';
  if (SCT.name !== nm){ SCT.name = nm; SCT.subj = '전체'; SCT.sel = ''; }
  if (SCT.subj === v) return;
  SCT.subj = v; SCT.sel = '';
  sctPaint(nm);
}
/** 점(또는 기록 목록 줄) 고르기 — 상세 줄 표시 · 다시 그립니다(이미 고른 점이면 그대로) */
function sctPointPick(name, idx){
  var nm = String(name == null ? '' : name) || (typeof S !== 'undefined' && S && S.current) || '';
  if (!nm) return;
  var d = testScoreTrendData(nm);
  if (!d || !d.totalCount) return;
  var i = parseInt(idx, 10);
  if (isNaN(i) || i < 0 || i >= d.pts.length) return;
  if (SCT.sel === String(i)) return;
  SCT.sel = String(i);
  sctPaint(nm);
}

/* ───────────── 4) 과제 선택형 3칩 — [과제: 완료] · [과제: 부분] · [과제: 미완료] ───────────── */

/** 표준 태그 — `[과제: 완료]` · 시험지 없음/이상한 값이면 '' */
function hwTag(status){
  var s = String(status == null ? '' : status).trim();
  return HW_STATUSES.indexOf(s) >= 0 ? ('[과제: ' + s + ']') : '';
}
/** 메모 글에서 [과제: …] 태그 모두 — [{status, raw, index}] */
function hwTags(text){
  var s = String(text == null ? '' : text), out = [], re = /\[과제:\s*(완료|부분|미완료)\s*\]/g, m;
  while ((m = re.exec(s))) out.push({ status: m[1], raw: m[0], index: m.index });
  return out;
}
/** 지금 과제 상태 — 태그가 없으면 '' · 여러 개면 마지막(최근) */
function hwStatusOf(text){
  var t = hwTags(text);
  return t.length ? t[t.length - 1].status : '';
}
/** 과제 태그를 메모에 반영 — 기존 [과제: …] 태그는 모두 지우고(중복 0) 새 태그를 첫 자리에 · 없던 태그면 끝에 새 줄 · status 빈 값이면 태그만 제거 */
function hwApplyMemo(memo, status){
  var s = String(memo == null ? '' : memo);
  var tag = hwTag(status);
  var re = /\[과제:\s*(?:완료|부분|미완료)\s*\]/g, m, out = '', last = 0, placed = false;
  while ((m = re.exec(s))){
    out += s.slice(last, m.index);
    if (!placed && tag){ out += tag; placed = true; }
    last = m.index + m[0].length;
  }
  out += s.slice(last);
  if (tag && !placed) out = String(out).trim() ? (String(out).replace(/\s+$/, '') + '\n' + tag) : tag;
  else out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  return out;
}
/** 학생 줄 과제 칸 위 선택형 3칩 HTML — 지금 메모의 [과제: …] 태그에 맞춰 on */
function hwChipsHtml(memo){
  var cur = hwStatusOf(memo || '');
  var h = '<div class="hwbar" role="group" aria-label="과제 체크 — 완료 / 부분 / 미완료 (교사 메모에 기록 · 학부모 문자 미노출)">';
  HW_STATUSES.forEach(function(s){
    var on = (cur === s);
    h += '<button type="button" class="hwc' + (on ? ' on' : '') + '" data-hw="' + s + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
      ' title="' + esc('과제 ' + s + ' — 🔒 교사 메모(F열)에 ' + hwTag(s) + ' 태그로 기록됩니다 (학부모 문자 미노출) · ' + (on ? '다시 누르면 해제' : '누르면 표시')) + '">' + s + '</button>';
  });
  return h + '</div>';
}
/** 학생 줄 3칩 상태를 지금 교사 메모로 다시 맞춥니다 — v134 전체 메모(순수 메모 + 시스템 태그) 기준 */
function hwPaintRow(tr){
  if (!tr || !tr.querySelectorAll) return;
  var cur = hwStatusOf(rowMemoFull(tr));
  var chips = tr.querySelectorAll('td.note .hwc');
  for (var i = 0; i < chips.length; i++){
    var on = (chips[i].dataset.hw === cur);
    if (chips[i].classList) chips[i].classList.toggle('on', on);
    if (chips[i].setAttribute) chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
}
/** 과제 칩 누름 — 같은 칩을 다시 누르면 해제 · 다른 칩이면 그 상태로 교체(중복 0) → 교사 메모(F열)에 태그
 *  v135 — 누르는 즉시 이 학생 1줄을 시트에 자동 저장(성공 응답 뒤에만 「저장됨」 · 실패 시 임시 큐에서 재시도) */
function hwToggle(tr, status){
  if (!tr || HW_STATUSES.indexOf(status) < 0) return '';
  var me = tr.querySelector('td.memo textarea');
  if (!me){ if (typeof toast === 'function') toast('교사 메모 칸을 찾지 못했습니다.', true); return ''; }
  var full = rowMemoFull(tr);          // v134 — 순수 메모 + 보관 중인 시스템 태그
  var cur = hwStatusOf(full);
  var next = (cur === status) ? '' : status;
  rowMemoSet(tr, hwApplyMemo(full, next));   // textarea 에는 순수 메모만 · [과제] 태그는 _memoTags 로
  try { if (typeof Event === 'function' && me.dispatchEvent) me.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){}
  /* 검사 환경처럼 input 이벤트가 전파되지 않으면 초안을 직접 맞춥니다 */
  try {
    if (typeof S !== 'undefined' && S && S.drafts){
      var ta = tr.querySelector('td.today textarea'), ni = tr.querySelector('td.note textarea');
      S.drafts[k2(S.date, tr.dataset.name)] = { content: ta ? ta.value : '', note: ni ? ni.value : '', test: testOf(tr), memo: rowMemoFull(tr) };
    }
  } catch(e2){}
  tr.classList.toggle('has-memo', !!String(me.value || '').trim());   // v134 — 직접 쓴 메모(순수 메모)가 있을 때만
  try { if (typeof patchRow === 'function') patchRow(tr); } catch(e3){}
  try { hwPaintRow(tr); } catch(e4){}
  /* v135 — 칩 누르는 즉시 이 학생 1줄을 시트에 자동 저장 (실패 시 임시 큐 · 성공 응답 뒤에만 「저장됨」) */
  try {
    if (typeof rowVerBump === 'function') rowVerBump(S.t, S.date, tr.dataset.name, tr.dataset.kind);
    if (typeof saveRows === 'function') saveRows([tr], '이 학생', { auto: true, quietEmpty: true, doneMsg: next ? ('과제 ' + next + ' 저장됨') : '과제 해제 저장됨' });
  } catch(e5){}
  return next;
}

/* ───────────── 5) 📋 과제 미완료 목록 ───────────── */

/** 학생별 가장 최근 [과제: …] 태그가 `미완료`·`부분`인 학생 목록 — 날짜 최신순 · [{name,date,kind,status,content,memoText,test}] */
function hwList(teacher){
  teacher = teacher || (typeof S !== 'undefined' ? S.t : '');
  var idx = null;
  if (typeof S !== 'undefined' && S){
    if (teacher === S.t) idx = S.idx || {};
    else {
      idx = {};
      var byT = (S.byT && S.byT[teacher]) || [];
      byT.forEach(function(r){ if (r && r.name) (idx[r.name] || (idx[r.name] = [])).push(r); });
      Object.keys(idx).forEach(function(n){ idx[n].sort(function(a, b){ return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); }); });
    }
  }
  idx = idx || {};
  var out = [];
  Object.keys(idx).forEach(function(name){
    var list = idx[name] || [], hit = null;
    for (var i = 0; i < list.length; i++){
      var r = list[i];
      if (!r) continue;
      var st = hwStatusOf(r.memo || '');
      if (st){ hit = { rec: r, status: st }; break; }   // 날짜 내림차순 — 가장 최근 태그
    }
    if (!hit || (hit.status !== '미완료' && hit.status !== '부분')) return;
    var r2 = hit.rec;
    out.push({ name: name, date: String(r2.date || ''), kind: r2.kind || '', status: hit.status,
      content: clqStrip(String(r2.note || '')), memoText: clqStrip(String(r2.memo || '')),
      test: clqStrip(String(r2.test || '')) });
  });
  out.sort(function(a, b){
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });
  return out;
}
function hwCount(){ return hwList().length; }
function hwDateLbl(date){
  var d = String(date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  var dow = DOW[new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).getDay()] || '';
  return d.slice(5, 7) + '.' + d.slice(8, 10) + (dow ? '(' + dow + ')' : '');
}
function hwSchoolTxt(name){
  try {
    var sc = ((S.schools || {})[S.t] || {})[name] || {}, a = [];
    if (sc.school) a.push(sc.school);
    if (sc.grade) a.push(/^\d+$/.test(String(sc.grade)) ? (sc.grade + '학년') : String(sc.grade));
    return a.join(' ');
  } catch(e){ return ''; }
}
function hwRowHtml(it){
  var sc = hwSchoolTxt(it.name);
  var badge = (it.status === '미완료') ? 'hw-miss' : 'hw-part';
  var note = it.content || it.memoText || '';
  return '<button type="button" class="hwrow" data-hwjump="' + esc(it.date + '|' + it.name + '|' + (it.kind || '')) + '"' +
      ' title="' + esc(hwDateLbl(it.date) + ' ' + it.name + ' — 누르면 그 날짜의 「오늘의 수업 입력」 줄로 이동합니다') + '">' +
    '<span class="hwrowd">' + esc(hwDateLbl(it.date)) + '</span>' +
    '<span class="hwrwho">' + esc(it.name) + (sc ? '<small>' + esc(sc) + '</small>' : '') + '</span>' +
    '<span class="hwrowb ' + badge + '">' + esc(it.status) + '</span>' +
    '<span class="hwrowc' + (note ? '' : ' none') + '">' + (it.kind === '특강' ? '<span class="hwrkind">특강</span>' : '') +
      (note ? esc(note) : '과제 내용이 적혀 있지 않습니다') + '</span>' +
  '</button>';
}
function hwRenderModal(){
  var list = hwList();
  var hint = $('#hwHint'); if (hint) hint.textContent = '최근 과제 체크가 미완료·부분인 학생 — 날짜 최신순';
  var cnt = $('#hwCount'); if (cnt) cnt.textContent = list.length ? (list.length + '명') : '0명';
  var body = $('#hwBody');
  if (!body) return list;
  if (!list.length){
    body.innerHTML = '<div class="hwlist-empty">최근 과제 체크가 <b>미완료</b>·<b>부분</b>인 학생이 없습니다.<br>학생 줄 과제 칸의 <b>완료 / 부분 / 미완료</b> 칩을 누르고 저장하면 여기에 모입니다.</div>';
  } else {
    body.innerHTML = list.map(hwRowHtml).join('');
  }
  return list;
}
function hwOpenModal(){
  HWM.open = true;
  hwRenderModal();
  var el = $('#hwModal'); if (el) el.classList.remove('hidden');
  try { paintSlotF(); } catch(e){}
  return true;
}
function hwCloseModal(){
  HWM.open = false;
  var el = $('#hwModal'); if (el) el.classList.add('hidden');
  try { paintSlotF(); } catch(e){}
  return false;
}
/** 목록 줄을 누르면 그 날짜의 「오늘의 수업 입력」 그 학생 줄로 이동 */
function hwJump(key){
  var p = String(key == null ? '' : key).split('|');
  var date = p[0] || '', name = p[1] || '';
  hwCloseModal();
  try { if (typeof showTab === 'function') showTab('input'); } catch(e){}
  if (date && date !== S.date){
    S.date = date; S.day = dayOfDate(date) || S.day;
    var di = $('#dateInput'); if (di) di.value = date;
    try { paintDaySeg(); } catch(e2){}
    S.slotF = 'all';
    try { var q = $('#q'); if (q) q.value = ''; } catch(e3){}
    try { renderRows(); } catch(e4){}
    try { ensureDay(date); } catch(e5){}
  }
  try { if (name) focusRow(name); } catch(e6){}
  return true;
}
