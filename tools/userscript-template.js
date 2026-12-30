// ==UserScript==
// @name         Rentmen Inbox
// @description  A cleaner inbox for Rentmen messages: last 30 days, each person's city, quick replies.
// @version      VERSION
// @match        https://appwebchat.rent.men/*
// @run-at       document-start
// @inject-into  content
// @grant        GM.xmlHttpRequest
// @grant        GM.getValue
// @grant        GM.setValue
// @connect      rent.men
// @connect      api.anthropic.com
// @updateURL    https://raw.githubusercontent.com/juscallmechris/rentmen-inbox/main/dist/rentmen-inbox.meta.js
// @downloadURL  https://raw.githubusercontent.com/juscallmechris/rentmen-inbox/main/dist/rentmen-inbox.user.js
// ==/UserScript==

(function () {
  "use strict";
  // 1) Put the inbox into the page itself, so it can use Rentmen's own chat requests.
  var s = document.createElement("script");
  s.textContent = PAGE_CODE;
  (document.head || document.documentElement).appendChild(s);
  s.remove();

  // 2) Profile locations: start from the ones already collected, look up new people once a second.
  var SEED = SEED_JSON;
  var cache = null, pcache = null, queue = [], running = false, PREM_TTL = 7 * 86400000;
  function load() {
    if (cache && pcache) return Promise.resolve(cache);
    return Promise.all([GM.getValue("rmiLocations", null), GM.getValue("rmiPremium", null)]).then(function (vs) {
      var v = vs[0];
      if (v) { try { cache = JSON.parse(v); } catch (e) { cache = null; } }
      if (!cache) { cache = {}; Object.keys(SEED).forEach(function (k) { cache[k] = SEED[k]; }); }
      try { pcache = JSON.parse(vs[1] || "{}") || {}; } catch (e) { pcache = {}; }
      return GM.getValue("rmiLocFix1", 0).then(function (fixed) {
        // One-time fix: earlier versions saved a blank city for good when a lookup hit an error or
        // non-profile page. Retry those.
        if (!fixed) { Object.keys(cache).forEach(function (k) { if (!cache[k] && pcache[k]) pcache[k].at = 0; }); save(); GM.setValue("rmiLocFix1", 1); }
        return cache;
      });
    });
  }
  function save() { try { GM.setValue("rmiLocations", JSON.stringify(cache)); GM.setValue("rmiPremium", JSON.stringify(pcache)); } catch (e) {} }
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
    var done = function (loc, n) {
      if (loc !== null) {
        var k = name.toLowerCase(); cache[k] = loc; pcache[k] = { n: n, at: Date.now() }; save();
        var o = {}, p = {}; if (loc) o[k] = loc; p[k] = n;
        window.postMessage({ rmi: "loc-res", map: o, prem: p, look: LOOK }, location.origin);
      }
      setTimeout(function () { running = false; work(); }, 1000);
    };
    try {
      GM.xmlHttpRequest({
        method: "GET", url: "https://rent.men/" + encodeURIComponent(name), anonymous: true,
        onload: function (r) {
          var final = String(r.finalUrl || "");
          var same = !final || new URL(final).pathname.toLowerCase() === "/" + name.toLowerCase();
          var h = r.responseText || "", st = +r.status || 0;
          var ok = (st === 200 || st === 0) && same && isProfile(h), loc = ok ? parse(h) : "";
          lookNote(name, st || 200, same ? "" : (function () { try { return new URL(final).pathname; } catch (x) { return final; } })(), h, loc, ok);
          if (ok) done(loc, premCount(h)); else done("", null);
        },
        onerror: function () { lookNote(name, 0, "", "", "", false); done(null); }, ontimeout: function () { lookNote(name, 0, "", "", "", false); done(null); }
      });
    } catch (e) { done(null); }
  }
  // Messages are checked by origin, not `e.source !== window`: in Tampermonkey's sandbox `window` is a
  // stand-in, so that comparison never matches and every request was ignored.
  // Grammar polish. The key is kept only in this userscript's storage on this device.
  POLISH_JS
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data || e.data.rmi !== "pol-req") return;
    var d = e.data;
    function answer(res) { window.postMessage({ rmi: "pol-res", id: d.id, res: res }, location.origin); }
    if (d.op === "polish-key") {
      var k = String(d.key || "").trim();
      GM.setValue("rmiAnthropicKey", k).then(function () { answer({ has: !!k }); });
      return;
    }
    GM.getValue("rmiAnthropicKey", "").then(function (key) {
      if (d.op === "polish-has") return answer({ has: !!key });
      if (!key) return answer({ ok: false, error: "Add your API key first.", needKey: true });
      var r = RMI_POLISH.request(String(d.text || ""), d.context);
      try {
        GM.xmlHttpRequest({
          method: "POST", url: r.url, headers: RMI_POLISH.headers(key), data: r.body, anonymous: true,
          onload: function (x) { answer(RMI_POLISH.read(x.status, x.responseText || "")); },
          onerror: function () { answer({ ok: false, error: "Couldn't reach Claude. Check your connection." }); },
          ontimeout: function () { answer({ ok: false, error: "Claude took too long. Try again." }); }
        });
      } catch (err) { answer({ ok: false, error: "Couldn't reach Claude." }); }
    });
  });
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data || e.data.rmi !== "loc-req") return;
    var names = e.data.names || [];
    load().then(function (c) {
      var out = {}, prem = {};
      names.forEach(function (n) {
        var k = String(n).toLowerCase(), p = pcache[k];
        if (k in c && c[k]) out[k] = c[k];
        if (p) prem[k] = p.n;
        // A blank city is retried once a day, in case the lookup failed rather than the city being empty.
        if ((!(k in c) || (!c[k] && (!p || Date.now() - p.at > 86400000)) || !p || (p.n !== null && (typeof p.n !== "object" || p.n.v !== 2)) || Date.now() - p.at > PREM_TTL) && queue.indexOf(n) < 0) queue.push(n);
      });
      window.postMessage({ rmi: "loc-res", map: out, prem: prem, look: LOOK }, location.origin);
      work();
    });
  });
})();
