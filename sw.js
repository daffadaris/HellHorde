// Keeps the whole game on the device, so it opens and plays without a connection.
// shortcut: the network goes first, so a push needs no version number here; if slow connections hang at the start, serve saved copies first and number the versions.
const CACHE = 'hellhorde'; // other sites on this address have caches of their own: touch only this one
const FILES = [ // test/offline.test.js checks that nothing is missing
  './', 'index.html', 'manifest.webmanifest',
  'assets/annex-1.webp', 'assets/annex-2.webp', 'assets/annex-3.webp', 'assets/annex-4.webp', 'assets/annex-5.webp', 'assets/annex-6.webp',
  'assets/bangers.woff2', 'assets/glow-1.webp', 'assets/glow-2.webp', 'assets/glow-3.webp', 'assets/glow-4.webp', 'assets/glow-5.webp',
  'assets/glow-6.webp', 'assets/healed-1.webp', 'assets/healed-2.webp', 'assets/healed-3.webp', 'assets/healed-4.webp', 'assets/healed-5.webp',
  'assets/healed-6.webp', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/map-1.webp', 'assets/map-2.webp', 'assets/map-3.webp',
  'assets/map-4.webp', 'assets/map-5.webp', 'assets/map-6.webp', 'assets/title.webp', 'js/account.js', 'js/army.js', 'js/batch.js', 'js/bridge.js', 'js/bosses.js', 'js/camera.js', 'js/boats.js', 'js/campaign.js', 'js/cloud.js', 'js/craft.js', 'js/joinery.js', 'js/creatures.js', 'js/crowd.js',
  'js/data.js', 'js/folk.js', 'js/forms.js', 'js/forts.js', 'js/garrison.js', 'js/giants.js', 'js/icons.js', 'js/kingdom.js', 'js/land.js', 'js/landmarks.js', 'js/lava.js', 'js/life.js', 'js/magic.js', 'js/main.js', 'js/maps.js', 'js/mobs.js',
  'js/music.js', 'js/paint.js', 'js/progress.js', 'js/props.js', 'js/realm.js', 'js/relics.js', 'js/scenery.js', 'js/sim.js',
  'js/skin.js', 'js/skull.js', 'js/snapshot.js', 'js/solids.js', 'js/sound.js', 'js/taps.js', 'js/tech.js', 'js/tide.js', 'js/tiles.js', 'js/town.js', 'js/tree.js', 'js/village.js', 'js/walls.js', 'js/vfx.js', 'js/works.js', 'js/world.js', 'js/worldlife.js', 'js/seasights.js', 'js/worldview.js', 'js/zaratan.js',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })))));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  url.search = ''; // ?map=2 is the same page
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) e.waitUntil(cache.put(url.href, fresh.clone()).catch(() => {})); // a full disk must not stop the game
      return fresh;
    } catch {
      return await cache.match(url.href) ?? Response.error();
    }
  })());
});
