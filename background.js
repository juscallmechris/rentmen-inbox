// Keeps a cache of each person's "Current Location" from their Rentmen profile.
// Starts from the locations already collected, then looks up new people one per second.
var KEY = "rmiLocations";
var queue = [], running = false, cache = null;

function load() {
  if (cache) return Promise.resolve(cache);
  return chrome.storage.local.get(KEY).then(function (s) {
    if (s[KEY]) { cache = s[KEY]; return cache; }
    return fetch(chrome.runtime.getURL("locations.json")).then(function (r) { return r.json(); }).then(function (seed) {
      cache = {};
      Object.keys(seed).forEach(function (k) { cache[k] = { loc: seed[k], at: 0 }; });
      return chrome.storage.local.set({ [KEY]: cache }).then(function () { return cache; });
    });
  });
}

function parse(html) {
  var m = /Current Location<\/div>[\s\S]{0,400}?<span[^>]*>([^<]+)<\/span>/i.exec(html);
  if (m) return m[1].trim();
  var t = /in - (.+?) \| Rent\.Men/.exec(html);
  return t ? t[1].trim() : "";
}

function work() {
  if (running || !queue.length) return;
  running = true;
  var name = queue.shift();
  fetch("https://rent.men/" + encodeURIComponent(name), { credentials: "omit" })
    .then(function (r) {
      var same = new URL(r.url).pathname.toLowerCase() === "/" + name.toLowerCase();
      return r.text().then(function (h) { return same ? parse(h) : ""; });
    })
    .catch(function () { return null; })
    .then(function (loc) {
      if (loc !== null) {
        cache[name.toLowerCase()] = { loc: loc, at: Date.now() };
        chrome.storage.local.set({ [KEY]: cache });
      }
      setTimeout(function () { running = false; work(); }, 1000);
    });
}

chrome.runtime.onMessage.addListener(function (msg, sender, reply) {
  if (!msg || msg.type !== "locations") return;
  load().then(function (c) {
    var out = {};
    (msg.names || []).forEach(function (n) {
      var k = String(n).toLowerCase(), v = c[k];
      if (v) out[k] = v.loc;
      else if (queue.indexOf(n) < 0) queue.push(n);
    });
    work();
    reply({ map: out });
  });
  return true;
});
