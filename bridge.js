// Relays location requests between the inbox (page) and the extension's background worker.
window.addEventListener("message", function (e) {
  if (e.source !== window || !e.data || e.data.rmi !== "loc-req") return;
  chrome.runtime.sendMessage({ type: "locations", names: e.data.names }, function (res) {
    window.postMessage({ rmi: "loc-res", map: (res && res.map) || {}, prem: (res && res.prem) || {} }, location.origin);
  });
});
