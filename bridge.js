// Relays location requests between the inbox (page) and the extension's background worker.
// After the add-on is reloaded, this old copy stays in already-open tabs but can no longer reach
// the extension ("Extension context invalidated"); it then answers with nothing until the tab is refreshed.
window.addEventListener("message", function (e) {
  if (e.source !== window || !e.data || e.data.rmi !== "loc-req") return;
  function answer(res) { window.postMessage({ rmi: "loc-res", map: (res && res.map) || {}, prem: (res && res.prem) || {} }, location.origin); }
  try {
    if (!chrome.runtime || !chrome.runtime.id) return answer(null);
    chrome.runtime.sendMessage({ type: "locations", names: e.data.names }, function (res) {
      void chrome.runtime.lastError;
      answer(res);
    });
  } catch (err) { answer(null); }
});
