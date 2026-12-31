const CACHE_PREFIX = 'tps-glass-' + self.registration.scope + '|';
const CACHE_NAME = CACHE_PREFIX + 'school-hub-5.2.1';
const CORE_ASSETS = ['./hub5.js?v=521','./fonts.css', './', './index.html', './omr.js', './exam-studio.js', './manifest.json', './glass.css', './dock.js','./school.js','./school.css','./smart.css','./studio.css?v=521','./smart.js?v=521','./silver.js','./account.js?v=521','./registry.js', './icons/scan-180.png', './icons/scan-192.png', './icons/scan-512.png'];
const VENDOR_ASSETS = [
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
  'https://unpkg.com/jsqr@1.4.0/dist/jsQR.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(CORE_ASSETS.map(asset => cache.add(asset).catch(() => {})));
      await Promise.all(
        VENDOR_ASSETS.map((url) =>
          fetch(url, { mode: 'cors' })
            .then((res) => {
              if (res && (res.status === 200 || res.type === 'opaque')) {
                return cache.put(url, res);
              }
            })
            .catch(() => {})
        )
      );
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never cache Google Apps Script API calls!
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) {
    return;
  }

  const isSameOriginAppFile =
    url.origin === self.location.origin &&
    !url.pathname.endsWith('/fonts.css') &&
    (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('/'));

  // Network-first for app HTML & JS so GitHub Pages updates apply immediately when online
  if (isSameOriginAppFile) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(async () => (await lookupGlassAsset(req)) || (req.mode === 'navigate'
          ? (await lookupGlassAsset('./Index.html')) || (await lookupGlassAsset('./index.html')) || (await lookupGlassAsset('./'))
          : Response.error()))
    );
    return;
  }

  // Cache-first for static vendor assets (fonts, manifest, QR/OMR/PDF libraries)
  event.respondWith(
    lookupGlassAsset(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && (res.status === 200 || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});

async function lookupGlassAsset(request) { return (await caches.open(CACHE_NAME)).match(request); }
