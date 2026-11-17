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
  var cache = null, queue = [], running = false;
  function load() {
    if (cache) return Promise.resolve(cache);
    return Promise.resolve(GM.getValue("rmiLocations", null)).then(function (v) {
      if (v) { try { cache = JSON.parse(v); } catch (e) { cache = null; } }
      if (!cache) { cache = {}; Object.keys(SEED).forEach(function (k) { cache[k] = SEED[k]; }); }
      return cache;
    });
  }
  function save() { try { GM.setValue("rmiLocations", JSON.stringify(cache)); } catch (e) {} }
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
    var done = function (loc) {
      if (loc !== null) { cache[name.toLowerCase()] = loc; save(); var o = {}; o[name.toLowerCase()] = loc; if (loc) window.postMessage({ rmi: "loc-res", map: o }, location.origin); }
      setTimeout(function () { running = false; work(); }, 1000);
    };
    try {
      GM.xmlHttpRequest({
        method: "GET", url: "https://rent.men/" + encodeURIComponent(name), anonymous: true,
        onload: function (r) {
          var final = String(r.finalUrl || "");
          var same = !final || new URL(final).pathname.toLowerCase() === "/" + name.toLowerCase();
          done(same ? parse(r.responseText || "") : "");
        },
        onerror: function () { done(null); }, ontimeout: function () { done(null); }
      });
    } catch (e) { done(null); }
  }
  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || e.data.rmi !== "loc-req") return;
    var names = e.data.names || [];
    load().then(function (c) {
      var out = {};
      names.forEach(function (n) { var k = String(n).toLowerCase(); if (k in c) { if (c[k]) out[k] = c[k]; } else if (queue.indexOf(n) < 0) queue.push(n); });
      window.postMessage({ rmi: "loc-res", map: out }, location.origin);
      work();
    });
  });
})();
