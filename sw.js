// 单文件本身就是可运行的完整版本。新缓存验证通过才替换旧缓存。
const release = "2d8e11c9de71",
  root = new URL("./", self.location.href)
const cacheName = "afterlight-game-" + release
const complete = (page) =>
  page.includes('content="tide-' + release + '"') && page.endsWith("<!-- TIDE-END -->")
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      let response = await fetch(root.href, { cache: "default" })
      if (!response.ok || !complete(await response.clone().text())) {
        response = await fetch(new URL("?edition=" + release, root), { cache: "reload" })
      }
      if (!response.ok || !complete(await response.clone().text())) throw Error("当前版本尚未完全发布")
      const store = await caches.open(cacheName)
      await store.put(
        root.href,
        new Response(response.body, { headers: { "Content-Type": "text/html; charset=utf-8" } }),
      )
      await store.addAll(["./game.webmanifest", "./icon-192.png", "./icon-512.png"])
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      await self.clients.claim()
      for (let key of await caches.keys())
        if (key.startsWith("afterlight-game-") && key !== cacheName) await caches.delete(key)
      for (let c of await self.clients.matchAll({ type: "window" }))
        if (c.url.startsWith(root.href)) c.postMessage({ edition: release })
    })(),
  ),
)
self.addEventListener("message", (e) => {
  if (e.data === "edition") e.source?.postMessage({ edition: release })
})
self.addEventListener("fetch", (e) => {
  const request = e.request,
    url = new URL(request.url)
  if (!url.href.startsWith(root.href) || request.method !== "GET") return
  let name = url.pathname.slice(root.pathname.length)
  if (
    ![
      "",
      "index.html",
      "game.txt",
      "offline.html",
      "icon-192.png",
      "icon-512.png",
      "game.webmanifest",
    ].includes(name)
  )
    return
  e.respondWith(
    (async () => {
      const store = await caches.open(cacheName)
      if (name === "" || name === "index.html") return (await store.match(root.href)) || fetch(request)
      if (name === "offline.html" || name === "game.txt") {
        const page = await store.match(root.href)
        if (!page) return fetch(request)
        const text = (await page.text()).replace('<link rel="manifest" href="./game.webmanifest">', "")
        return new Response(text, {
          headers: {
            "Content-Type":
              name === "offline.html" ? "text/html; charset=utf-8" : "text/plain; charset=utf-8",
            "Content-Disposition": "attachment; filename=Afterlight.html",
          },
        })
      }
      return (await store.match(request, { ignoreSearch: true })) || fetch(request)
    })(),
  )
})
