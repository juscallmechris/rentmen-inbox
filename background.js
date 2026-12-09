importScripts("polish.js");
// Keeps a cache of each person's "Current Location" and premium tag from their Rentmen profile.
// Starts from the locations already collected, then looks up new people one per second.
var KEY = "rmiLocations", PKEY = "rmiPremium", PREM_TTL = 7 * 86400000;
var queue = [], running = false, cache = null, pcache = null;

function load() {
  if (cache && pcache) return Promise.resolve(cache);
  return chrome.storage.local.get([KEY, PKEY]).then(function (s) {
    pcache = s[PKEY] || {};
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
// What kind of member this is, read from their profile page (version 2 of this check).
// kind: "adv" (the page title says Male Escort / massage) or "client" (title says "Looking for").
// label: only a tag that stands alone in its own element, e.g. <span>PLATINUM</span>; words in
// links, menus or descriptions don't count. since: the "Member Since" date clients' pages show.
function premCount(html) {
  var title = (/<title[^>]*>([^<]*)<\/title>/i.exec(html) || [])[1] || "";
  var kind = /looking for/i.test(title) ? "client" : /escort|massage/i.test(title) ? "adv" : "";
  var label = "", re = /<(span|div|p|b|strong|label|small|em|i)\b[^>]*>\s*(premium|gold|platinum)\s*<\/\1>/gi, m, found = {};
  while ((m = re.exec(html))) found[m[2].toLowerCase()] = 1;
  if (kind === "adv") label = found.platinum ? "platinum" : found.gold ? "gold" : "";
  else if (kind === "client") label = found.premium ? "premium" : "";
  var ms = /Member Since[\s\S]{0,300}?>\s*(\d{1,2} [A-Za-z]{3,9} \d{4})\s*</i.exec(html);
  var since = ms ? Date.parse(ms[1]) || 0 : 0;
  return { v: 2, kind: kind, label: label, since: since };
}

function work() {
  if (running || !queue.length) return;
  running = true;
  var name = queue.shift();
  fetch("https://rent.men/" + encodeURIComponent(name), { credentials: "omit" })
    .then(function (r) {
      var same = new URL(r.url).pathname.toLowerCase() === "/" + name.toLowerCase();
      return r.text().then(function (h) { return same ? { loc: parse(h), n: premCount(h) } : { loc: "", n: null }; });
    })
    .catch(function () { return null; })
    .then(function (res) {
      if (res !== null) {
        var k = name.toLowerCase();
        cache[k] = { loc: res.loc, at: Date.now() };
        pcache[k] = { n: res.n, at: Date.now() };
        chrome.storage.local.set({ [KEY]: cache, [PKEY]: pcache });
      }
      setTimeout(function () { running = false; work(); }, 1000);
    });
}

chrome.runtime.onMessage.addListener(function (msg, sender, reply) {
  if (!msg || msg.type !== "locations") return;
  load().then(function (c) {
    var out = {}, prem = {};
    (msg.names || []).forEach(function (n) {
      var k = String(n).toLowerCase(), v = c[k], p = pcache[k];
      if (v) out[k] = v.loc;
      if (p) prem[k] = p.n;
      if ((!v || !p || (p.n !== null && (typeof p.n !== "object" || p.n.v !== 2)) || Date.now() - p.at > PREM_TTL) && queue.indexOf(n) < 0) queue.push(n);
    });
    work();
    reply({ map: out, prem: prem });
  });
  return true;
});

// Grammar polish. The key is kept only in this add-on's storage on this computer.
var AKEY = "rmiAnthropicKey";
chrome.runtime.onMessage.addListener(function (msg, sender, reply) {
  if (!msg || !/^polish/.test(msg.type)) return;
  if (msg.type === "polish-key") {
    var k = String(msg.key || "").trim();
    (k ? chrome.storage.local.set({ [AKEY]: k }) : chrome.storage.local.remove(AKEY)).then(function () { reply({ has: !!k }); });
    return true;
  }
  chrome.storage.local.get(AKEY).then(function (s) {
    var key = s[AKEY];
    if (msg.type === "polish-has") return reply({ has: !!key });
    if (!key) return reply({ ok: false, error: "Add your API key first.", needKey: true });
    var r = RMI_POLISH.request(String(msg.text || ""), msg.context);
    fetch(r.url, { method: "POST", headers: RMI_POLISH.headers(key), body: r.body })
      .then(function (res) { return res.text().then(function (t) { return RMI_POLISH.read(res.status, t); }); })
      .catch(function () { return { ok: false, error: "Couldn't reach Claude. Check your connection." }; })
      .then(reply);
  });
  return true;
});
