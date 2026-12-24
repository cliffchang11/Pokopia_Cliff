const CACHE_NAME = 'pokopia-cache-v4.101.40';
const ASSET_CACHE_NAME = 'pokopia-assets-v4.101.34';

// 精簡安裝期預快取：僅保留核心頁面、樣式、資料腳本與 App 圖示（圖片與動態像素 GIF 改採 Cache-First 按需快取）
const STATIC_ASSETS = [
  './',
  './index.html',
  './index.css?v=4.101.40',
  './data.js?v=4.101.40',
  './preferences_db.js?v=4.101.30',
  './autofarm_data.js?v=4.15.0',
  './region_data.js?v=4.101.21',
  './video_data.js?v=4.15.0',
  './habitat_5x5_data.js?v=4.101.29',
  './litter_data.js?v=4.101.31',
  './human_records_data.js?v=4.101.32',
  './matchmaker.js?v=4.101.40',
  './firebase.js?v=4.101.40',
  './buzz_voxel_data.js?v=4.101.1',
  './buzz_balloon_voxel_data.js?v=4.101.18',
  './bulbasaur_voxel_data.js?v=4.101.1',
  './bulbasaur28_v2_voxel_data.js?v=4.101.1',
  './bulbasaur28_voxel_data.js?v=4.101.1',
  './ivysaur_voxel_data.js?v=4.101.1',
  './ivysaur40_voxel_data.js?v=4.101.1',
  './venusaur80_voxel_data.js?v=4.101.1',
  './venusaur80_v2_voxel_data.js?v=4.101.1',
  './venusaur_voxel_data.js?v=4.101.1',
  './voxel_editor.js?v=4.101.27',
  './app.js?v=4.101.40',
  './pokemon_runners.js?v=4.101.27',
  './assets/icons/venusaur_toggle_icon.webp',
  './manifest.json',
  './assets/logo.png?v=4.80.0',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png'
];

const STATIC_IMAGE_EXT_RE = /\.(?:webp|png|jpe?g|gif|svg|ico)$/i;

// 支援即時接管
self.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});

// 安裝 Service Worker：僅預先快取精簡核心資源，避免升級時並發搶佔頻寬
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// 啟動 Service Worker：清理過期舊版本快取（保留當前核心與圖片快取）
self.addEventListener('activate', (event) => {
  const keepCaches = new Set([CACHE_NAME, ASSET_CACHE_NAME]);
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (!keepCaches.has(key)) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// 攔截請求：靜態圖片採 Cache-First 按需快取；核心網頁與腳本採 Network-First 離線回退
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // 僅處理 GET 請求
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 外部雲端 API 與動態串流（Firebase、Firestore、YouTube 等）走純網路
  if (
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('googleapis.com') && url.pathname.includes('firestore') ||
    url.hostname.includes('youtube.com') ||
    url.hostname.includes('youtube-nocookie.com')
  ) {
    return;
  }

  // 同源靜態圖片（圖鑑 WebP、棲息地縮圖、地圖、動態像素 GIF）：Cache-First 按需快取
  if (url.origin === self.location.origin && STATIC_IMAGE_EXT_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cachedRes) => {
        if (cachedRes) return cachedRes;
        return fetch(req).then((networkRes) => {
          if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
            const resClone = networkRes.clone();
            caches.open(ASSET_CACHE_NAME).then((cache) => {
              cache.put(req, resClone);
            });
          }
          return networkRes;
        }).catch(() => {
          return new Response('Offline image unavailable', {
            status: 503,
            statusText: 'Service Unavailable (Offline)'
          });
        });
      })
    );
    return;
  }

  // 核心 HTML / CSS / JS：網路優先 (Network-First)，離線時無縫回退至本地快取
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        // 成功連線：若為有效回應則同步更新進快取
        if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
          const resClone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(req, resClone);
          });
        }
        return networkRes;
      })
      .catch(async () => {
        // 網路中斷 (離線模式)：從本地快取讀取
        const cachedRes = await caches.match(req);
        if (cachedRes) return cachedRes;

        // 若為頁面導航且無個別快取，回傳首頁 index.html
        if (req.mode === 'navigate') {
          return caches.match('./index.html') || caches.match('./');
        }

        return new Response('Offline resource unavailable', {
          status: 503,
          statusText: 'Service Unavailable (Offline)'
        });
      })
  );
});
