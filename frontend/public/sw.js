const version = "wordflow-BUILD_HASH";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("wordflow-") && k !== version) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  let u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    e.request.method !== "GET" ||
    u.pathname.startsWith("/api/")
  )
    return;
  e.respondWith(
    (async () => {
      let cache = await caches.open(
        u.pathname.startsWith("/audio/") || u.pathname === "/tts"
          ? "wf-audio"
          : version,
      );
      let r = await cache.match(e.request);
      if (r) return r;
      r = await fetch(e.request);
      if (
        r.status === 200 &&
        r.headers.get("Content-Type")?.startsWith("audio/")
      )
        await cache.put(e.request, r.clone());
      return r;
    })(),
  );
});
