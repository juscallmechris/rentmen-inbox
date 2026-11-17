// Runs in the page before Rentmen's own code. Remembers the login header Rentmen's
// messenger sends with its chat requests, so the inbox can make the same requests.
// The header never leaves this page.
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
})();
