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
// How often each label word appears on the page. Every profile has the same baseline (menus,
// links); a member's page has more of the word for their own label: PREMIUM (paying client),
// GOLD or PLATINUM (advertiser tiers). "a" counts words only advertisers' pages use (incall/outcall).
function premCount(html) {
  function n(re) { return (html.match(re) || []).length; }
  return { p: n(/premium/gi), g: n(/\bgold\b/gi), t: n(/\bplatinum\b/gi), a: n(/\b(incall|outcall)s?\b/gi) };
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
      if ((!v || !p || typeof p.n !== "object" || (p.n && p.n.a === undefined) || Date.now() - p.at > PREM_TTL) && queue.indexOf(n) < 0) queue.push(n);
    });
    work();
    reply({ map: out, prem: prem });
  });
  return true;
});
