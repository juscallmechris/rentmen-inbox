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
      return cache;
    });
  }
  function save() { try { GM.setValue("rmiLocations", JSON.stringify(cache)); GM.setValue("rmiPremium", JSON.stringify(pcache)); } catch (e) {} }
  // How often each label word appears on the page. Every profile has the same baseline (menus,
  // links); a member's page has more of the word for their own label: PREMIUM (paying client),
  // GOLD or PLATINUM (advertiser tiers). "a" counts words only advertisers' pages use (incall/outcall).
  function premCount(html) {
    function n(re) { return (html.match(re) || []).length; }
    return { p: n(/premium/gi), g: n(/\bgold\b/gi), t: n(/\bplatinum\b/gi), a: n(/\b(incall|outcall)s?\b/gi) };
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
  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || e.data.rmi !== "loc-req") return;
    var names = e.data.names || [];
    load().then(function (c) {
      var out = {}, prem = {};
      names.forEach(function (n) {
        var k = String(n).toLowerCase(), p = pcache[k];
        if (k in c && c[k]) out[k] = c[k];
        if (p) prem[k] = p.n;
        if ((!(k in c) || !p || typeof p.n !== "object" || (p.n && p.n.a === undefined) || Date.now() - p.at > PREM_TTL) && queue.indexOf(n) < 0) queue.push(n);
      });
      window.postMessage({ rmi: "loc-res", map: out, prem: prem }, location.origin);
      work();
    });
  });
})();
