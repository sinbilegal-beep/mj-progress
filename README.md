# 엠앤제이 수업진도 관리 (홈 화면 앱 / PWA)

엠앤제이수학학원의 수업진도 관리 웹앱을 안드로이드·아이폰·PC에서 **앱처럼** 쓰기 위한 껍데기(PWA)입니다.
실제 데이터와 화면은 기존 Google Apps Script 웹앱이 그대로 담당하고, 이 페이지는 그 화면을 전체 화면으로 띄웁니다.

- 배포 주소: <https://sinbilegal-beep.github.io/mj-progress/>
- 원본 웹앱(Apps Script): <https://script.google.com/macros/s/AKfycbx7dLvOeYrwxLIjvsrAe-5Ow1-kMTfNtOb-Z0R6ZRcXO-gnjP28dOit0bxIKiVIefWyGg/exec>

## 왜 이렇게 했나

Google Apps Script 웹앱은 `script.google.com`에서 직접 열면 상단에
"이 애플리케이션은 Google Apps Script 사용자가 만들었습니다" 경고 배너가 붙습니다.
이 배너는 앱 코드로 없앨 수 없지만, **다른 사이트의 iframe 안에서 열면 표시되지 않습니다.**
(조건: Apps Script의 `doGet`이 `HtmlService.XFrameOptionsMode.ALLOWALL`을 반환해야 함 — 현재 배포본 v30에 적용되어 있음)

그래서 앱을 그대로 iframe으로 띄우는 정적 페이지를 GitHub Pages에 올리고, PWA 설정을 붙여
홈 화면에 추가했을 때 주소창·배너 없이 전체 화면으로 열리게 했습니다.

## 파일

| 파일 | 역할 |
|---|---|
| `index.html` | 전체 화면 iframe + PWA 메타 태그 + 서비스 워커 등록 + 홈 화면 추가 안내 |
| `manifest.json` | 앱 이름·아이콘·standalone 표시 설정 |
| `sw.js` | 껍데기(HTML·아이콘)만 캐시하는 최소 서비스 워커. Apps Script 응답은 캐시하지 않음 |
| `offline.html` | 오프라인일 때 안내 화면 |
| `icons/` | 192·512·maskable·apple-touch 아이콘 (다크 네이비 + 골드 M&J) |

## 웹앱을 새 버전으로 배포했을 때

`script.google.com/.../exec` 주소와 배포 ID가 그대로라면 **이 저장소는 손댈 필요가 없습니다.**
앱을 열면 항상 최신 배포본이 뜹니다.
(주소나 배포 ID가 바뀌면 `index.html`의 `iframe src`와 `APP_URL`을 함께 고치고 커밋·푸시)

## 홈 화면 추가

- **안드로이드(Chrome)**: 주소 접속 → 오른쪽 위 ⋮ → "앱 설치" / "홈 화면에 추가"
- **아이폰(Safari)**: 주소 접속 → 하단 공유 버튼 → "홈 화면에 추가"
