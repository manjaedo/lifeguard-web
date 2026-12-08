// 웹판을 안드로이드 크롬에서 '앱 설치'할 수 있게 하는 도우미.
// 1.2.12: 늘 인터넷에서 새로 받고(웹판을 올리면 바로 반영), 받을 때마다 사본을 하나 둔다.
//         인터넷이 없을 때만 그 사본으로 연다 → 끊겨도 기록을 '보기만' 할 수 있다 (개인정보처리방침 2번과 같게).
//         우리 주소의 파일만 다룬다. 구글 로그인·DB 같은 다른 주소는 손대지 않는다.
const CACHE = 'lifeguard-shell-v2'; // 1.3.0: 파일 목록이 바뀌어 새 사본 칸
// 1.3.0: 스크립트를 js/ 폴더로 나눔 — 끊겨도 열리도록 나눈 파일도 모두 사본에 둔다 (js 파일을 더하면 여기에도)
const SHELL = ['./', './index.html', './css/lifeguard.css', './js/01-base.js', './js/02-peace.js', './js/03-home.js', './js/04-visit.js', './js/05-activity.js', './js/06-report.js', './js/07-share.js', './js/08-glyph.js', './js/09-sleep.js', './js/10-survey.js', './js/11-back.js', './js/12-cloud.js', './js/13-spectrum.js', './tailwindcss.min.js', './privacy.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // 1.3.1 (사용자 12.8 폰 사진 "하단 안보임"): 웹판을 올린 직후 새 index.html + 브라우저에 남은 예전 js가 섞여
  //   새 칸이 빈 채로 보였다 → js·css 같은 파일은 브라우저 저장본을 쓰기 전에 늘 서버에 새것인지 묻는다(no-cache).
  //   화면 이동(navigate) 요청은 새로 만들 수 없어서 그대로.
  const net = req.mode === 'navigate' ? fetch(req) : fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
  e.respondWith(
    net.then(res => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
      .then(r => r || Response.error()))
  );
});
