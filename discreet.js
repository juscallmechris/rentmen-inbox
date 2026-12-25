// Discreet view for the main Rentmen site (rent.men, not the messenger).
// From the first moment a page loads, a plain blank sheet covers the whole site: no layout, names or photos.
// The small tab on the right edge slides the sheet away and brings it back.
// Once revealed, the site stays visible while you move between its pages in this tab. It's covered again
// when you tap the tab, switch apps or browser tabs, or lock the phone, and on every new visit.
(function () {
  "use strict";
  if (window.top !== window) return; // framed pages are covered by the page around them
  var KEY = "rmdRevealed", leaving = false, revealed = false;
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
    revealed = show;
    style.media = show ? "not all" : "all";
    if (sheetCopy) sheetCopy.disabled = show;
    blank.style.transition = show && slide ? "transform .2s ease-in" : "none";
    blank.style.transform = show ? "translateX(100%)" : "none";
    blank.style.pointerEvents = show ? "none" : "auto";
    bar.textContent = show ? "\u2039" : "\u203a";
    tab.setAttribute("aria-label", show ? "Hide page" : "Reveal page");
  }
  function cover() { remember(false); set(false); }

  function attach() {
    var root = document.documentElement;
    if (!root) return; // very early: the observer below calls again once the page has a root
    try {
      if (sheetCopy && document.adoptedStyleSheets.indexOf(sheetCopy) < 0) document.adoptedStyleSheets = [].concat(Array.from(document.adoptedStyleSheets), sheetCopy);
    } catch (e) { sheetCopy = null; }
    if (style.parentNode !== root) root.appendChild(style);
    if (host.parentNode !== root) root.appendChild(host);
  }

  set(remembered());
  attach();
  // Put everything back if the site rebuilds its page.
  var watcher = new MutationObserver(function () { watch(); attach(); });
  function watch() {
    watcher.observe(document, { childList: true });
    if (document.documentElement) watcher.observe(document.documentElement, { childList: true });
  }
  watch();

  tab.addEventListener("click", function () {
    if (revealed) return cover();
    remember(true);
    set(true, true);
  });
  // Moving to another page also counts as "hidden", but pagehide comes first then. Without it, you left the tab.
  window.addEventListener("pagehide", function () { leaving = true; });
  window.addEventListener("pageshow", function () { leaving = false; set(remembered()); });
  document.addEventListener("visibilitychange", function () { if (document.hidden && !leaving) cover(); });
})();
