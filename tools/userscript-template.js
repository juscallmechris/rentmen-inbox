// ==UserScript==
// @name         Rentmen Inbox
// @description  A cleaner inbox for Rentmen messages: last 30 days, each person's city, quick replies.
// @version      VERSION
// @match        https://appwebchat.rent.men/*
// @match        https://rent.men/*
// @match        https://*.rent.men/*
// @exclude      https://chatmedia.rent.men/*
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
  // The main site only gets the discreet view; everything below is for the messenger.
  if (location.hostname !== "appwebchat.rent.men") {
    DISCREET_JS
    return;
  }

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
      return cache;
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
    var done = function (loc, n) {
      if (loc !== null) {
        var k = name.toLowerCase(); cache[k] = loc; pcache[k] = { n: n, at: Date.now() }; save();
        var o = {}, p = {}; if (loc) o[k] = loc; p[k] = n;
        window.postMessage({ rmi: "loc-res", map: o, prem: p }, location.origin);
      }
      setTimeout(function () { running = false; work(); }, 1000);
    };
    try {
      GM.xmlHttpRequest({
        method: "GET", url: "https://rent.men/" + encodeURIComponent(name), anonymous: true,
        onload: function (r) {
          var final = String(r.finalUrl || "");
          var same = !final || new URL(final).pathname.toLowerCase() === "/" + name.toLowerCase();
          var h = r.responseText || "";
          if (same) done(parse(h), premCount(h)); else done("", null);
        },
        onerror: function () { done(null); }, ontimeout: function () { done(null); }
      });
    } catch (e) { done(null); }
  }
  // Grammar polish. The key is kept only in this userscript's storage on this device.
  POLISH_JS
  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || e.data.rmi !== "pol-req") return;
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
    if (e.source !== window || !e.data || e.data.rmi !== "loc-req") return;
    var names = e.data.names || [];
    load().then(function (c) {
      var out = {}, prem = {};
      names.forEach(function (n) {
        var k = String(n).toLowerCase(), p = pcache[k];
        if (k in c && c[k]) out[k] = c[k];
        if (p) prem[k] = p.n;
        if ((!(k in c) || !p || (p.n !== null && (typeof p.n !== "object" || p.n.v !== 2)) || Date.now() - p.at > PREM_TTL) && queue.indexOf(n) < 0) queue.push(n);
      });
      window.postMessage({ rmi: "loc-res", map: out, prem: prem }, location.origin);
      work();
    });
  });
})();
