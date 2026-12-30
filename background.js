importScripts("polish.js");
// Keeps a cache of each person's "Current Location" and premium tag from their Rentmen profile.
// Starts from the locations already collected, then looks up new people one per second.
var KEY = "rmiLocations", PKEY = "rmiPremium", PREM_TTL = 7 * 86400000;
var queue = [], running = false, cache = null, pcache = null;

function load() {
  if (cache && pcache) return Promise.resolve(cache);
  return chrome.storage.local.get([KEY, PKEY]).then(function (s) {
    pcache = s[PKEY] || {};
    if (s[KEY]) {
      cache = s[KEY];
      // One-time fix: earlier versions saved a blank city for good when a lookup hit an error or
      // non-profile page. Retry those.
      if (!s.rmiLocFix1) {
        Object.keys(cache).forEach(function (k) { if (cache[k] && !cache[k].loc) cache[k].at = 0; });
        chrome.storage.local.set({ [KEY]: cache, rmiLocFix1: 1 });
      }
      return cache;
    }
    return fetch(chrome.runtime.getURL("locations.json")).then(function (r) { return r.json(); }).then(function (seed) {
      cache = {};
      Object.keys(seed).forEach(function (k) { cache[k] = { loc: seed[k], at: 0 }; });
      return chrome.storage.local.set({ [KEY]: cache }).then(function () { return cache; });
    });
  });
}

// The person's city. Rentmen shows it under "Current Location"; the page title also carries it
// ("… in - City | Rent.Men" for clients, "… - City | Rent.Men" for advertisers).
function parse(html) {
  var m = /Current Location\s*<\/[a-z0-9]+>[\s\S]{0,400}?<(span|div|p|b|strong)\b[^>]*>\s*([^<]+?)\s*<\//i.exec(html);
  if (m) return m[2].trim();
  var title = (/<title[^>]*>([^<]*)<\/title>/i.exec(html) || [])[1] || "";
  var t = /in - (.+?) \| Rent\.Men/i.exec(title) || /- ([^-|]+?) \| Rent\.Men/i.exec(title);
  return t ? t[1].trim() : "";
}
// A real profile page (not an error, sign-in or "checking your browser" page).
function isProfile(html) { return /Current Location|\| Rent\.Men\s*<\/title>/i.test(html); }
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

// How city lookups are going, shown in the inbox when they fail (so problems can be seen without
// developer tools): found = cities read, blank = profiles with no city we could read, fail = no profile.
var LOOK = { found: 0, blank: 0, fail: 0, last: "" };
function lookNote(name, code, finalPath, html, loc, ok) {
  var title = ((/<title[^>]*>([^<]*)<\/title>/i.exec(html || "") || [])[1] || "").trim().slice(0, 60);
  if (ok && loc) { LOOK.found++; return; }
  if (ok) { LOOK.blank++; LOOK.last = name + ": profile opened but no city found (page title \u201c" + title + "\u201d)"; return; }
  LOOK.fail++;
  LOOK.last = name + ": " + (code === 0 ? "couldn't reach rent.men" : code && code !== 200 ? "rent.men answered " + code
    : finalPath ? "sent to " + finalPath + " instead of the profile" : "got \u201c" + title + "\u201d instead of a profile");
}

function work() {
  if (running || !queue.length) return;
  running = true;
  var name = queue.shift();
  fetch("https://rent.men/" + encodeURIComponent(name), { credentials: "omit" })
    .then(function (r) {
      var path = new URL(r.url).pathname, same = path.toLowerCase() === "/" + name.toLowerCase();
      return r.text().then(function (h) {
        var ok = r.status === 200 && same && isProfile(h), loc = ok ? parse(h) : "";
        lookNote(name, r.status, same ? "" : path, h, loc, ok);
        return ok ? { loc: loc, n: premCount(h) } : { loc: "", n: null };
      });
    })
    .catch(function () { lookNote(name, 0, "", "", "", false); return null; })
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
      if (v && v.loc) out[k] = v.loc;
      // A blank city is retried once a day, in case the lookup failed rather than the city being empty.
      if (v && !v.loc && Date.now() - (v.at || 0) > 86400000 && queue.indexOf(n) < 0) queue.push(n);
      if (p) prem[k] = p.n;
      if ((!v || !p || (p.n !== null && (typeof p.n !== "object" || p.n.v !== 2)) || Date.now() - p.at > PREM_TTL) && queue.indexOf(n) < 0) queue.push(n);
    });
    work();
    reply({ map: out, prem: prem, look: LOOK });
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
