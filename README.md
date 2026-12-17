# 엠앤제이 수업진도 관리 (홈 화면 앱 / PWA)

엠앤제이수학학원 수업진도 관리 웹앱입니다. **v72(2026-12-17)부터 화면 전체가 이 저장소(GitHub Pages)에서 열리고,
데이터만 Google Apps Script 웹앱의 JSON API 로 주고받습니다.** v73 에서는 첫 화면에서 개념노트 묶음을 빼고(열 때 지연 로딩),
학부모 진도표(`p.html`)도 서버 화면을 띄우지 않고 JSON(`apiParentReport`)만 받아 직접 그립니다.

- 앱 주소: <https://sinbilegal-beep.github.io/mj-progress/>
- 데이터 API(Apps Script): `https://script.google.com/macros/s/AKfycbx7dLvOeYrwxLIjvsrAe-5Ow1-kMTfNtOb-Z0R6ZRcXO-gnjP28dOit0bxIKiVIefWyGg/exec`
- 학부모 전용 진도표: `…/mj-progress/?p=토큰` (→ `p.html` 이 `apiParentReport` JSON 으로 직접 그리는 읽기 전용 페이지입니다. 옛 `…/exec?p=토큰` 주소도 호환됩니다)

## 파일

| 파일 | 역할 |
|---|---|
| `index.html` | 앱 페이지 — 마크업 + CSS/JS 연결. `?p=` 로 들어오면 `p.html` 로 넘깁니다 |
| `css/app.css` | 앱 화면 전체 스타일 |
| `js/00-api.js` | 서버 통신 — `fetch(API, {POST, text/plain})` 로 `{fn, args}` 를 보내고 JSON 을 받습니다 |
| `js/10-core.js` ~ `js/90-events.js` | 화면별 코드 (상태·캐시·시간대 큐·학사일정·입력·명단·조회·개념노트·할일·이벤트) |
| `js/99-boot.js` | 앱 밖 동작 — 서비스 워커 등록·홈 화면 추가 안내 |
| `p.html` | 학부모 진도표 (JSON `apiParentReport` 만 받아 직접 그림 · v65~v72 와 같은 화면) |
| `manifest.json` · `sw.js` · `offline.html` | PWA 설정 · 껍데기 캐시(네트워크 우선) · 오프라인 안내 |
| `icons/` | 192·512·maskable·apple-touch 아이콘 |

## 왜 이렇게 했나 (v72)

예전에는 Apps Script 프로젝트 안에 화면(`Index.html`, 458KB)과 서버 코드(`Code.gs`)가 함께 있어,
편집기를 열고 저장할 때마다 650KB 를 통째로 올려야 했습니다(2026-12-17 저장이 반복해서 막힌 원인).
이제 화면은 이 저장소에 있고, Apps Script 에는 서버 코드만 남습니다.

- 데이터는 `doPost` 하나로만 오갑니다: 본문 `{"fn":"apiSave","args":[…토큰]}` → 같은 이름의 서버 함수 실행 → JSON 응답.
  `Content-Type: text/plain` 으로 보내 브라우저가 CORS 사전 요청(preflight)을 보내지 않습니다.
- 접속 잠금(4자리 PIN)·토큰·시트 구조·화면 기능은 v71 그대로입니다.
  (주소가 script.google.com 에서 이 저장소로 바뀌었으므로, 기기마다 비밀번호를 한 번 다시 넣습니다)

## v73 에서 달라진 것

- **첫 화면 가볍게**: `apiBootstrap` 응답에서 개념노트 묶음(교재목차·교재진도·수정일시·단원 날짜·학부모 진도표 링크 토큰, 약 36KB)을 뺐습니다.
  진도 조회·학부모 문자·시간표 전체 목록·명단 관리·개념노트 진도표를 열 때 `apiNoteLinksAll` 로 한 번만 받아
  메모리(`S`)와 `localStorage['mj_nlazy_v73']` 에 둡니다. 받는 동안에도 화면은 그대로 동작하고, 도착하면 그 자리에서 다시 그립니다.
- **학부모 진도표 직접 렌더링**: `p.html` 이 `apiParentReport(pToken)` 에서 그 학생 1명의 데이터만 받아 그립니다(iframe 없음).
  `?p=` 토큰 자체를 서버가 검증하며, 잘못된 토큰은 안내 화면만 보여 줍니다.
- 버전 `v73` · 서비스 워커 캐시 `mj-shell-v5`.

## 앱을 새 버전으로 올릴 때

1. 화면만 고쳤으면 이 저장소에 커밋·푸시하면 끝입니다(앱을 다시 열면 새 화면).
2. 서버(`Code.gs`)도 고쳤으면 Apps Script 에서 저장 → `배포 관리` → 활성 배포 `수정` → `새 버전` → `배포`.
   주소·배포 ID 가 그대로면 이 저장소는 손대지 않아도 됩니다.

## 홈 화면 추가

- **안드로이드(Chrome)**: 주소 접속 → 오른쪽 위 ⋮ → "앱 설치" / "홈 화면에 추가"
- **아이폰(Safari)**: 주소 접속 → 하단 공유 버튼 → "홈 화면에 추가"
