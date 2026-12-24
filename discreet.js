// Discreet view for the main Rentmen site (rent.men, not the messenger).
// Photos, videos and background pictures are covered with plain gray from the first moment a page loads.
// The button in the corner shows them for the page you're on. They're covered again when you go to
// another page, press Back, switch apps or tabs, or lock the phone.
(function () {
  "use strict";
  if (window.top !== window) return; // framed pages are covered by the page around them
  var shown = false, shownAt = "";
  var KEEP_FRAMES = ["captcha", "challenges.cloudflare.com", "appwebchat.rent.men"]
    .map(function (s) { return ':not([src*="' + s + '"])'; }).join("");

  var style = document.createElement("style");
  style.textContent =
    // Every pixel becomes the same gray, so a photo is a blank tile and an icon keeps its outline.
    "img,svg image,canvas{filter:brightness(0) invert(.5) opacity(.25)!important}" +
    "video,object,embed,iframe" + KEEP_FRAMES + "{opacity:0!important}" +
    "*,*::before,*::after{background-image:none!important}";

  // A site's security policy can block added <style> tags; it can't block this second copy.
  var sheet = null;
  try { sheet = new CSSStyleSheet(); sheet.replaceSync(style.textContent); } catch (e) { sheet = null; }

  var host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;z-index:2147483647;" +
    "left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(76px + env(safe-area-inset-bottom,0px))";
  var button = document.createElement("button");
  button.type = "button";
  button.style.cssText = "all:initial;box-sizing:border-box;min-height:44px;padding:0 16px;border-radius:22px;" +
    "background:#3a3f47;color:#fff;font:600 14px -apple-system,system-ui,sans-serif;cursor:pointer;" +
    "box-shadow:0 2px 8px rgba(0,0,0,.3)";
  host.attachShadow({ mode: "open" }).appendChild(button);

  function place() { return location.pathname + location.search; }
  function set(show) {
    shown = show;
    shownAt = place();
    style.media = show ? "not all" : "all";
    if (sheet) sheet.disabled = show;
    button.textContent = show ? "Hide photos" : "Show photos";
  }
  function cover() { if (shown) set(false); }
  function attach() {
    var root = document.documentElement;
    if (!root) return; // very early: the observer below calls again once the page has a root
    try {
      if (sheet && document.adoptedStyleSheets.indexOf(sheet) < 0) document.adoptedStyleSheets = [].concat(Array.from(document.adoptedStyleSheets), sheet);
    } catch (e) { sheet = null; }
    if (style.parentNode !== root) root.appendChild(style);
    if (host.parentNode !== root) root.appendChild(host);
  }

  set(false);
  attach();
  // Put both back if the site rebuilds its page.
  var watcher = new MutationObserver(function () { watch(); attach(); });
  function watch() {
    watcher.observe(document, { childList: true });
    if (document.documentElement) watcher.observe(document.documentElement, { childList: true });
  }
  watch();

  button.addEventListener("click", function () { set(!shown); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) cover(); });
  window.addEventListener("pagehide", cover);
  window.addEventListener("popstate", cover);
  // The site can change pages without a full load, so watch the address too.
  setInterval(function () { if (shown && place() !== shownAt) cover(); }, 150);
})();
