// Relays location requests between the inbox (page) and the extension's background worker.
// After the add-on is reloaded, this old copy stays in already-open tabs but can no longer reach
// the extension ("Extension context invalidated"); it then answers with nothing until the tab is refreshed.
window.addEventListener("message", function (e) {
  if (e.source !== window || !e.data || e.data.rmi !== "loc-req") return;
  function answer(res) { window.postMessage({ rmi: "loc-res", map: (res && res.map) || {}, prem: (res && res.prem) || {}, look: res && res.look }, location.origin); }
  try {
    if (!chrome.runtime || !chrome.runtime.id) return answer(null);
    chrome.runtime.sendMessage({ type: "locations", names: e.data.names }, function (res) {
      void chrome.runtime.lastError;
      answer(res);
    });
  } catch (err) { answer(null); }
});

// Relays grammar-polish requests to the background worker, which holds the API key and calls Claude.
window.addEventListener("message", function (e) {
  if (e.source !== window || !e.data || e.data.rmi !== "pol-req") return;
  var d = e.data;
  function answer(res) { window.postMessage({ rmi: "pol-res", id: d.id, res: res || { ok: false, error: "The add-on was reloaded. Refresh this page." } }, location.origin); }
  try {
    if (!chrome.runtime || !chrome.runtime.id) return answer(null);
    chrome.runtime.sendMessage({ type: d.op, text: d.text, context: d.context, key: d.key }, function (res) { void chrome.runtime.lastError; answer(res); });
  } catch (err) { answer(null); }
});
