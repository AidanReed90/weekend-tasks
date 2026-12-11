/* Service worker for the StarWolf Tasks app (GitHub Pages friendly).
   All paths are relative to this file, so it works at the site root or under a
   repo subpath such as https://<user>.github.io/<repo>/.
   Strategy: network-first for everything (fresh version whenever online, bypassing
   the HTTP cache), falling back to the cached copy when offline.
   Bump CACHE on each release so installed copies pick the update up. */
var CACHE = "weekend-tasks-publish-v3.2.0";
var INDEX = "./index.html";
var ASSETS = ["./", INDEX, "./sw.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    // Cache each asset separately so one failure doesn't block installation.
    return Promise.all(ASSETS.map(function (u) { return c.add(new Request(u, { cache: "reload" })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("weekend-tasks-publish-") === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function cachedPage() {
  return caches.match(INDEX, { ignoreSearch: true }).then(function (hit) {
    return hit || caches.match("./", { ignoreSearch: true });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone(), copy2 = res.clone();
        caches.open(CACHE).then(function (c) { c.put(INDEX, copy); c.put("./", copy2); });
      }
      return res;
    }).catch(function () {
      return cachedPage().then(function (hit) { return hit || Response.error(); });
    }));
    return;
  }

  e.respondWith(fetch(req, { cache: "no-cache" }).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || Response.error(); });
  }));
});
