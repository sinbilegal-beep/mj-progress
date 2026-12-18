/* 엠앤제이 수업진도 관리 PWA — 앱 껍데기 캐시 (v78)
 * v72 부터 앱 화면(HTML·CSS·JS)이 이 저장소에서 바로 열립니다. 데이터만 Apps Script(JSON API)로 주고받습니다.
 * v73 — p.html 이 학부모 진도표를 직접 그립니다(apiParentReport JSON). p.html 은 캐시하지 않습니다(아래 참고).
 * v74 — 학부모 p.html 의 포커스 카드가 전 단원 완료 과목에서 「과정 완료」로 바뀝니다.
 * v75 — 학부모 링크(?p=) 속도 최적화: p.html preconnect + localStorage 즉시 렌더, index.html 머리 맨 앞 ?p= 리다이렉트.
 * v76 — 교사 메모(내부메모)·할일 제목/메모 칸이 날짜로 자동 변환되지 않게 서버에서 텍스트 서식('@')으로 저장합니다(화면 변화 없음).
 * v77 — 📁 학생 자료함(정현 클래스만): 진도 조회에서 학생을 고르면 Google Drive 파일 목록을 지연 로딩하고, 학부모 ?p= 링크에 공개 파일을 보여 줍니다.
 * v78 — 🔍 진도 조회 타임라인 가독성(📘 진도 · 📝 테스트 라벨 카드형) + index.html 에셋에 ?v=78 쿼리를 붙여 즉시 새 스타일이 받아지게 합니다.
 *  · 온라인이면 항상 새 파일을 먼저 받아 옵니다(수업 중 낡은 화면이 뜨지 않게).
 *  · 오프라인이면 마지막으로 받아 둔 껍데기를 보여 주고, 데이터 요청은 원래대로 실패합니다.
 *  · 학부모 진도표(p.html)는 네트워크로만 엽니다(토큰 주소를 캐시에 남기지 않습니다).
 */
const CACHE_NAME = 'mj-shell-v10';
const SHELL = [
  './',
  './index.html',
  './p.html',
  './css/app.css?v=78',
  './js/00-api.js?v=78',
  './js/10-core.js?v=78',
  './js/20-cache.js?v=78',
  './js/30-queue.js?v=78',
  './js/40-exams.js?v=78',
  './js/45-common.js?v=78',
  './js/50-input.js?v=78',
  './js/55-roster.js?v=78',
  './js/60-lookup.js?v=78',
  './js/65-files.js?v=78',
  './js/70-note.js?v=78',
  './js/80-todo.js?v=78',
  './js/90-events.js?v=78',
  './js/99-boot.js?v=78',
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
