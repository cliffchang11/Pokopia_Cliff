const CACHE_NAME = 'pokopia-cache-v4.101.26';

const STATIC_ASSETS = [
  './',
  './index.html',
  './index.css?v=4.101.26',
  './data.js?v=4.101.26',
  './preferences_db.js?v=4.101.26',
  './autofarm_data.js?v=4.15.0',
  './region_data.js?v=4.101.21',
  './video_data.js?v=4.15.0',
  './habitat_5x5_data.js?v=4.101.1',
  './firebase.js?v=4.101.18',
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
  './voxel_editor.js?v=4.101.26',
  './app.js?v=4.101.26',
  './pokemon_runners.js?v=4.101.26',
  './assets/icons/venusaur_toggle_icon.webp',
  './assets/pkm_sprites/pkm_icon_0237.webp',
  './assets/pkm_sprites/pkm_icon_0010.webp',
  './assets/pkm_sprites/pkm_icon_0011.webp',
  './assets/pkm_sprites/pkm_icon_0012.webp',
  './assets/pkm_sprites/pkm_icon_0084.webp',
  './assets/pkm_sprites/pkm_icon_0085.webp',
  './assets/pkm_sprites/pkm_icon_0209.webp',
  './assets/pkm_sprites/pkm_icon_0210.webp',
  './assets/pkm_sprites/pkm_icon_0225.webp',
  './assets/pkm_sprites/pkm_icon_0300.webp',
  './assets/pkm_sprites/pkm_icon_0301.webp',
  './assets/pkm_sprites/pkm_icon_0387.webp',
  './assets/pkm_sprites/pkm_icon_0388.webp',
  './assets/pkm_sprites/pkm_icon_0389.webp',
  './assets/pkm_sprites/pkm_icon_0488.webp',
  './assets/pkm_sprites/pkm_icon_0548.webp',
  './assets/pkm_sprites/pkm_icon_0549.webp',
  './assets/pkm_sprites/pkm_icon_0653.webp',
  './assets/pkm_sprites/pkm_icon_0654.webp',
  './assets/pkm_sprites/pkm_icon_0655.webp',
  './assets/pkm_sprites/pkm_icon_0868.webp',
  './assets/pkm_sprites/pkm_icon_0869.webp',
  './assets/habitats/hab_d001.webp',
  './assets/habitats/hab_d002.webp',
  './assets/habitats/hab_d003.webp',
  './assets/habitats/hab_d004.webp',
  './assets/habitats/hab_d005.webp',
  './assets/habitats/hab_d006.webp',
  './assets/habitats/hab_d007.webp',
  './assets/habitats/hab_d008.webp',
  './assets/habitats/hab_d009.webp',
  './assets/habitats/hab_d010.webp',
  './assets/habitats/hab_d011.webp',
  './assets/habitats/hab_d012.webp',
  './assets/habitats/hab_d013.webp',
  './assets/habitats/hab_d014.webp',
  './assets/habitats/hab_d015.webp',
  './assets/habitats/hab_d016.webp',
  './assets/habitats/hab_d017.webp',
  './assets/habitats/hab_e013.webp',
  './assets/pkm_sprites/pkm_icon_0710.webp',
  './assets/pkm_sprites/pkm_icon_0711.webp',
  './assets/pkm_sprites/pkm_icon_0840.webp',
  './assets/pkm_sprites/pkm_icon_0841.webp',
  './assets/pkm_sprites/pkm_icon_0842.webp',
  './assets/pkm_sprites/pkm_icon_1011.webp',
  './assets/pkm_sprites/pkm_icon_1019.webp',
  './assets/habitats/hab_e008.webp',
  './assets/habitats/hab_e009.webp',
  './assets/habitats/hab_e010.webp',
  './assets/habitats/hab_e011.webp',
  './assets/habitats/hab_e012.webp',
  './assets/maps/map_bubbly_basin.jpg',
  './assets/pkm_pixel_sprites/pkm_pixel_0001.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0002.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0003.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0004.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0007.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0025.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0039.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0054.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0058.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0059.gif',
  './assets/pkm_pixel_sprites/pkm_pixel_0079.gif',
  './manifest.json',
  './assets/logo.png?v=4.80.0',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png'
];

// 支援即時接管
self.addEventListener('message', (event) => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});

// 安裝 Service Worker：預先快取核心資源
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// 啟動 Service Worker：清理過期舊版本快取
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// 攔截請求：網路優先 (Network-First)，離線時無縫回退至本地快取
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
