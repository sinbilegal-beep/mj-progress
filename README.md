# 엠앤제이 수업진도 관리 (홈 화면 앱 / PWA)

엠앤제이수학학원 수업진도 관리 웹앱입니다. **v72(2026-12-17)부터 화면 전체가 이 저장소(GitHub Pages)에서 열리고,
데이터만 Google Apps Script 웹앱의 JSON API 로 주고받습니다.**

- 앱 주소: <https://sinbilegal-beep.github.io/mj-progress/>
- 데이터 API(Apps Script): `https://script.google.com/macros/s/AKfycbx7dLvOeYrwxLIjvsrAe-5Ow1-kMTfNtOb-Z0R6ZRcXO-gnjP28dOit0bxIKiVIefWyGg/exec`
- 학부모 전용 진도표: `…/mj-progress/?p=토큰` (→ `p.html` 이 서버가 그리는 읽기 전용 페이지를 띄웁니다)

## 파일

| 파일 | 역할 |
|---|---|
| `index.html` | 앱 페이지 — 마크업 + CSS/JS 연결. `?p=` 로 들어오면 `p.html` 로 넘깁니다 |
| `css/app.css` | 앱 화면 전체 스타일 |
| `js/00-api.js` | 서버 통신 — `fetch(API, {POST, text/plain})` 로 `{fn, args}` 를 보내고 JSON 을 받습니다 |
| `js/10-core.js` ~ `js/90-events.js` | 화면별 코드 (상태·캐시·시간대 큐·학사일정·입력·명단·조회·개념노트·할일·이벤트) |
| `js/99-boot.js` | 앱 밖 동작 — 서비스 워커 등록·홈 화면 추가 안내 |
| `p.html` | 학부모 진도표 껍데기 (서버 페이지를 전체 화면으로 띄움) |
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

## 앱을 새 버전으로 올릴 때

1. 화면만 고쳤으면 이 저장소에 커밋·푸시하면 끝입니다(앱을 다시 열면 새 화면).
2. 서버(`Code.gs`)도 고쳤으면 Apps Script 에서 저장 → `배포 관리` → 활성 배포 `수정` → `새 버전` → `배포`.
   주소·배포 ID 가 그대로면 이 저장소는 손대지 않아도 됩니다.

## 홈 화면 추가

- **안드로이드(Chrome)**: 주소 접속 → 오른쪽 위 ⋮ → "앱 설치" / "홈 화면에 추가"
- **아이폰(Safari)**: 주소 접속 → 하단 공유 버튼 → "홈 화면에 추가"
