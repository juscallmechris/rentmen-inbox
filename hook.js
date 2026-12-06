// Runs in the page before Rentmen's own code. Remembers the login header Rentmen's
// messenger sends with its chat requests, and the live chat connection it opens,
// so the inbox can send, notify and unsend the same way Rentmen does.
// Nothing here leaves the page.
(function () {
  var setH = XMLHttpRequest.prototype.setRequestHeader;
  var open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) { this.__rmiUrl = String(u || ""); return open.apply(this, arguments); };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
    try {
      if (/chat\.rent\.men\/chat\//.test(this.__rmiUrl)) {
        var h = window.__rmiHeaders || (window.__rmiHeaders = {});
        h[k] = v;
        if (!window.__rmiBase) window.__rmiBase = this.__rmiUrl.replace(/\/chat\/.*$/, "/chat/");
      }
    } catch (e) {}
    return setH.apply(this, arguments);
  };
  // Rentmen's own message box drops line breaks when you paste. Remember what was
  // pasted (with its breaks) and, when Rentmen sends a message containing the
  // flattened copy, put the original breaks back before it goes out.
  var pasted = [];
  function norm(t) { return String(t || "").replace(/\r\n?|[\u2028\u2029]/g, "\n"); }
  document.addEventListener("paste", function (e) {
    try {
      if (e.target && e.target.closest && e.target.closest("#rmi")) return;
      var t = norm(e.clipboardData && e.clipboardData.getData("text/plain"));
      if (t.indexOf("\n") < 0) return;
      pasted.unshift(t); pasted.length = Math.min(pasted.length, 5);
    } catch (x) {}
  }, true);
  function restore(msg) {
    msg = String(msg);
    for (var i = 0; i < pasted.length; i++) {
      var P = pasted[i].trim(), lines = P.split("\n");
      // Ways a one-line box can flatten it: breaks removed, or turned into spaces.
      var ways = [lines.join(""), lines.join(" "), P.replace(/\n+/g, " "), P.replace(/\s+/g, " ")];
      for (var j = 0; j < ways.length; j++) {
        var k = ways[j] ? msg.indexOf(ways[j]) : -1;
        if (k >= 0) return msg.slice(0, k) + P + msg.slice(k + ways[j].length);
      }
    }
    return msg;
  }
  var xsend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (body) {
    try {
      if (pasted.length && /chat\.rent\.men\/chat\/messages\/send/.test(this.__rmiUrl)) {
        if (typeof body === "string") {
          if (body.charAt(0) === "{") {
            var o = JSON.parse(body);
            if (o && typeof o.message === "string") { o.message = restore(o.message); body = JSON.stringify(o); }
          } else {
            var q = new URLSearchParams(body);
            if (q.has("message")) { q.set("message", restore(q.get("message"))); body = q.toString(); }
          }
        } else if (body instanceof FormData && typeof body.get("message") === "string") {
          body.set("message", restore(body.get("message")));
        } else if (body instanceof URLSearchParams && body.has("message")) {
          body.set("message", restore(body.get("message")));
        }
      }
    } catch (x) {}
    return xsend.call(this, body);
  };
  var WS = window.WebSocket;
  if (WS) {
    var Wrapped = function (url, protocols) {
      var ws = protocols === undefined ? new WS(url) : new WS(url, protocols);
      try { if (/chatsock\.rent\.men/.test(String(url))) window.__rmiWS = ws; } catch (e) {}
      return ws;
    };
    Wrapped.prototype = WS.prototype;
    ["CONNECTING", "OPEN", "CLOSING", "CLOSED"].forEach(function (k) { Wrapped[k] = WS[k]; });
    window.WebSocket = Wrapped;
  }
})();
