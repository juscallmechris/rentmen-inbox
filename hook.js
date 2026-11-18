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
