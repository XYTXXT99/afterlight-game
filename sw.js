const key = "afterlight-game-401f8fc07c"
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(key)
      await cache.addAll(["./", "./game.webmanifest", "./icon-192.png", "./icon-512.png", "./game.txt"])
      const page = await cache.match("./")
      if (!page || !(await page.clone().text()).includes("末日余生 · 潮汐纪")) throw Error("未取得完整游戏")
      if (page.redirected) await cache.put("./", new Response(page.body,{headers:page.headers}))
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (let k of await caches.keys()) if (k.startsWith("afterlight-game-") && k !== key) await caches.delete(k)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener("fetch", (e) => {
  let u = new URL(e.request.url)
  if (u.origin !== self.location.origin || e.request.method !== "GET") return
  e.respondWith(
    (async () => {
      let c = await caches.open(key)
      if (u.pathname.endsWith("/offline.html")) {
        const file=await c.match("./game.txt")
        if(file) return new Response(file.body,{headers:{"Content-Type":"text/html; charset=utf-8","Content-Disposition":"attachment; filename=Afterlight.html"}})
        return fetch(e.request)
      }
      if (e.request.mode === "navigate") return (await c.match("./")) || fetch(e.request)
      return (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request)
    })(),
  )
})
