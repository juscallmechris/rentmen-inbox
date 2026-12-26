// Discreet view for the main Rentmen site (rent.men, not the messenger).
// From the first moment a page loads, a plain blank sheet covers the whole site: no layout, names or photos.
// The small tab on the right edge slides the sheet away and brings it back.
// Once revealed, the site stays visible while you move between its pages in this tab. It's covered again
// when you tap the tab, switch apps or browser tabs, or lock the phone, and on every new visit.
// Your own pages are the exception: your profile, your photos and your settings show without revealing.
(function () {
  "use strict";
  if (window.top !== window) return; // framed pages are covered by the page around them
  var KEY = "rmdRevealed", leaving = false, revealed = null;
  var dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  var paper = dark ? "#1c1c1e" : "#ffffff";

  // The site itself is made invisible too, so nothing can show above or around the sheet.
  var css = "html{background:" + paper + "!important;overflow:hidden!important}" +
    "body,dialog,[popover]{opacity:0!important;pointer-events:none!important;transition:none!important}" +
    "::backdrop{display:none!important}";
  var style = document.createElement("style");
  style.textContent = css;
  // A site's security policy can block added <style> tags; it can't block this second copy.
  var sheetCopy = null;
  try { sheetCopy = new CSSStyleSheet(); sheetCopy.replaceSync(css); } catch (e) { sheetCopy = null; }

  var host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;overflow:hidden";
  var blank = document.createElement("div");
  blank.style.cssText = "position:absolute;inset:0;touch-action:none;background:" + paper;
  var tab = document.createElement("button");
  tab.type = "button";
  // 44px wide to tap; only the slim inner bar is visible.
  tab.style.cssText = "all:initial;position:absolute;right:0;top:50%;width:44px;height:88px;margin-top:-44px;" +
    "display:flex;justify-content:flex-end;align-items:center;pointer-events:auto;cursor:pointer;" +
    "-webkit-tap-highlight-color:transparent";
  var bar = document.createElement("span");
  bar.style.cssText = "display:flex;align-items:center;justify-content:center;width:22px;height:64px;" +
    "border-radius:11px 0 0 11px;background:#8e8e93;color:#fff;font:600 20px/1 -apple-system,system-ui,sans-serif;" +
    "box-shadow:0 0 6px rgba(0,0,0,.3)";
  tab.appendChild(bar);
  var shadow = host.attachShadow({ mode: "open" });
  shadow.appendChild(blank);
  shadow.appendChild(tab);

  function remembered() { try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function remember(on) { try { on ? sessionStorage.setItem(KEY, "1") : sessionStorage.removeItem(KEY); } catch (e) {} }

  // Revealing slides the sheet off to the right. Hiding is instant, for when someone walks up.
  function set(show, slide) {
    if (show === revealed && !slide) return;
    revealed = show;
    style.media = show ? "not all" : "all";
    if (sheetCopy) sheetCopy.disabled = show;
    blank.style.transition = show && slide ? "transform .2s ease-in" : "none";
    blank.style.transform = show ? "translateX(100%)" : "none";
    blank.style.pointerEvents = show ? "none" : "auto";
    bar.textContent = show ? "\u2039" : "\u203a";
    tab.setAttribute("aria-label", show ? "Hide page" : "Reveal page");
  }

  // Your own pages. Rentmen puts your username in the page's data when you're logged in; it's only read here.
  // These settings pages list other people, so they stay blank.
  var OTHERS = /^\/settings\/(blockedusers|buddylist|notification-center|notifications|recently-watched-videos|reviews|whosawme)(\/|$)/;
  var me = "", hiddenPath = "", seenPath = location.pathname;
  function findMe() {
    if (me) return;
    var data = document.getElementById("__NEXT_DATA__");
    if (!data) return;
    try {
      var user = JSON.parse(data.textContent).props.initialState.user;
      if (user.isLoggedIn && user.username) me = String(user.username).toLowerCase();
    } catch (e) {} // still loading, or the site changed: your profile then stays blank like the rest
  }
  function isMine(path) {
    path = path.toLowerCase();
    if (/^\/settings(\/|$)/.test(path)) return !OTHERS.test(path);
    try { path = decodeURIComponent(path); } catch (e) {}
    return !!me && path.replace(/\/$/, "") === "/" + me;
  }
  // Your page shows unless you hid it with the tab.
  function mineShows() { return isMine(location.pathname) && hiddenPath !== location.pathname; }
  function update() { set(remembered() || mineShows()); }

  function attach() {
    var root = document.documentElement;
    if (!root) return; // very early: the observer below calls again once the page has a root
    try {
      if (sheetCopy && document.adoptedStyleSheets.indexOf(sheetCopy) < 0) document.adoptedStyleSheets = [].concat(Array.from(document.adoptedStyleSheets), sheetCopy);
    } catch (e) { sheetCopy = null; }
    if (style.parentNode !== root) root.appendChild(style);
    if (host.parentNode !== root) root.appendChild(host);
  }

  update();
  attach();
  // Put everything back if the site rebuilds its page.
  var watcher = new MutationObserver(function () { watch(); attach(); });
  function watch() {
    watcher.observe(document, { childList: true });
    if (document.documentElement) watcher.observe(document.documentElement, { childList: true });
  }
  watch();

  tab.addEventListener("click", function () {
    var mine = isMine(location.pathname);
    if (revealed) {
      if (mine) hiddenPath = location.pathname;
      remember(false);
      set(false);
    } else {
      // Revealing your own page doesn't reveal everyone else's.
      if (mine) hiddenPath = ""; else remember(true);
      set(true, true);
    }
  });
  // Moving to another page also counts as "hidden", but pagehide comes first then. Without it, you left the tab.
  window.addEventListener("pagehide", function () { leaving = true; });
  window.addEventListener("pageshow", function () { leaving = false; findMe(); update(); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && !leaving) { remember(false); update(); }
  });

  // The site changes pages without a full load. This runs before the new page is painted, so going from
  // your page to someone else's never flashes it. Coming to yours waits until the old page is gone.
  function moved() {
    if (location.pathname === seenPath) return;
    seenPath = location.pathname;
    hiddenPath = "";
    if (!mineShows()) update(); else setTimeout(update, 400);
  }
  new MutationObserver(function () { if (!me && document.readyState === "loading") { findMe(); update(); } moved(); })
    .observe(document, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", function () { findMe(); update(); });
  window.addEventListener("popstate", moved);
  setInterval(moved, 150);
})();
