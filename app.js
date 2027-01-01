// Rentmen Inbox: a cleaner view over Rentmen's own messenger.
// Shows conversations active in the last 30 days, each person's city, and lets you reply.
// Everything goes through Rentmen's own chat requests under your login.
(function () {
  "use strict";
  if (window.__rmiLoaded) return;
  window.__rmiLoaded = true;

  var DAYS = 30, POLL_MS = 20000;
  var APP_VERSION = "1.18.1";  // keep in step with manifest.json (the build scripts check)
  var S = { convs: [], open: null, msgs: [], me: null, filter: "", city: "", unreadOnly: false, replyOnly: false, locs: {}, prem: {}, flags: {}, flagOnly: false, loading: false, olderPage: 0, hasOlder: false, sending: false };

  // ---------- style ----------
  var css = `
  #rmi{--bg:#f3f5f5;--panel:#fff;--rule:#dde3e3;--fg:#132022;--muted:#5d6b6d;--accent:#0f6b6b;--ink:#fff;--bub:#e7ecec;--warn:#b54708;
    position:fixed;inset:0;z-index:2147483000;display:grid;grid-template-columns:var(--sw,340px) minmax(0,1fr);background:var(--bg);color:var(--fg);
    font:14px/1.45 "Segoe UI",system-ui,-apple-system,sans-serif}
  @media (prefers-color-scheme:dark){#rmi{--bg:#0f1516;--panel:#162022;--rule:#29373a;--fg:#e3ebea;--muted:#93a3a4;--accent:#5cc4c0;--ink:#062223;--bub:#223032;--warn:#f0a35e;color-scheme:dark}}
  #rmi[hidden],#rmi-switch[hidden],#rmi [hidden]{display:none!important}
  #rmi *{box-sizing:border-box}
  #rmi button{font:inherit;cursor:pointer}
  #rmi .side{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--rule);background:var(--panel);position:relative}
  #rmi .grip{position:absolute;top:0;right:-4px;width:8px;height:100%;cursor:col-resize;z-index:2}
  #rmi .grip:hover,#rmi .grip.on{background:var(--accent);opacity:.35}
  @media (max-width:760px){#rmi .grip{display:none}}
  #rmi .rail{display:none}
  #rmi .brand .pin{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:999px;padding:3px 9px;font-size:12px}
  #rmi .brand .pin[aria-pressed=true]{background:var(--accent);color:var(--ink);border-color:var(--accent)}
  @media (max-width:760px){#rmi .brand .pin{display:none}}
  @media (min-width:761px){
    #rmi.drawer{grid-template-columns:18px minmax(0,1fr)}
    #rmi.drawer .main{grid-column:2}
    #rmi.drawer .side{position:absolute;top:0;bottom:0;left:0;width:var(--sw,340px);z-index:5;transform:translateX(-100%);transition:transform .28s ease,box-shadow .28s ease}
    #rmi.drawer.peek .side{transform:none;box-shadow:6px 0 28px rgba(0,0,0,.28)}
    #rmi.drawer .rail{display:flex;align-items:center;justify-content:center;position:absolute;top:0;bottom:0;left:0;width:18px;z-index:6;cursor:pointer;color:var(--ink);font-size:14px;font-weight:700;
      background:linear-gradient(180deg,var(--accent),color-mix(in srgb,var(--accent) 70%,#fff));box-shadow:0 0 14px 2px color-mix(in srgb,var(--accent) 60%,transparent);transition:opacity .2s;animation:rmiGlow 2.4s ease-in-out infinite}
    #rmi.drawer.peek .rail{opacity:0;pointer-events:none}
  }
  @keyframes rmiGlow{50%{box-shadow:0 0 22px 4px color-mix(in srgb,var(--accent) 75%,transparent)}}
  @media (prefers-reduced-motion:reduce){#rmi .side{transition:none!important}#rmi .rail{animation:none!important}}
  /* Grammar polish (✨ in the reply box) */
  #rmi form .polbar{flex-basis:100%;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;color:var(--muted)}
  #rmi form .polbar input{flex:1;min-width:180px;font-size:13px}
  #rmi form .polbar button{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:8px;padding:4px 10px;font-size:12.5px;font-weight:600}
  #rmi form .polbar button.go{background:var(--accent);color:var(--ink);border-color:var(--accent)}
  #rmi form .polbar button.lnk{border:0;background:none;color:var(--accent);padding:0;font-weight:400}
  #rmi form .polbar a{color:var(--accent)}
  #rmi form .polbar .perr{color:var(--warn)}
  #rmi form .polbtn.busy{animation:rmiPulse 1s ease-in-out infinite}
  @keyframes rmiPulse{50%{opacity:.35}}
  #rmi form .polbtn{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:10px;padding:0 12px;font-size:16px}
  #rmi .top{padding:14px 14px 10px;display:flex;flex-direction:column;gap:8px;border-bottom:1px solid var(--rule)}
  #rmi .brand{display:flex;align-items:center;justify-content:space-between;gap:8px}
  #rmi .brand b{font-size:16px}
  #rmi .brand small{color:var(--muted);font-size:12px}
  #rmi .row{display:flex;gap:6px}
  #rmi input,#rmi select,#rmi textarea{font:inherit;color:var(--fg);background:var(--bg);border:1px solid var(--rule);border-radius:8px;padding:7px 10px;min-width:0}
  #rmi .row{flex-wrap:wrap}
  #rmi .row input{flex:1 1 100%}
  #rmi .row .tog{flex:1}
  #rmi .tog{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:8px;padding:6px 10px;font-size:12.5px;white-space:nowrap}
  #rmi .tog[aria-pressed=true]{background:var(--accent);color:var(--ink);border-color:var(--accent)}
  #rmi .list{overflow-y:auto;min-height:0;flex:1}
  #rmi .c{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 8px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--rule);background:none;color:var(--fg);padding:10px 14px}
  #rmi .c:hover{background:var(--bg)}
  #rmi .c[aria-current=true]{background:var(--bub)}
  #rmi .c .n{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #rmi .c .t{font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums}
  #rmi .c .l{font-size:12px;color:var(--accent);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #rmi .c .p{grid-column:1/-1;font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #rmi .c .p.hit{color:var(--fg)}
  #rmi .c .p mark{background:color-mix(in srgb,var(--accent) 30%,transparent);color:inherit;border-radius:3px;padding:0 1px}
  #rmi .sstat{font-size:12px;color:var(--muted);padding:6px 14px;border-bottom:1px solid var(--rule)}
  #rmi .sstat .lnk{border:0;background:none;color:var(--accent);padding:0;font-size:12px;text-decoration:underline}
  #rmi .flagbar.arc input{flex:1;min-width:220px}
  #rmi .flagbar.arc button{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:8px;padding:5px 12px;font-size:13px}
  #rmi .flagbar.arc button.go{background:var(--accent);color:var(--ink);border-color:var(--accent);font-weight:600}
  #rmi .m .b.hit{outline:2px solid var(--accent);outline-offset:2px}
  #rmi .c .n{font-weight:500}
  #rmi .c.unread .n{font-weight:700}
  #rmi .c.unread .p{color:var(--fg);font-weight:600}
  #rmi .c:not(.unread) .n,#rmi .c:not(.unread) .p{opacity:.72}
  #rmi .c.unread{background:color-mix(in srgb,var(--accent) 11%,var(--panel));box-shadow:inset 4px 0 0 var(--accent)}
  #rmi .c.unread:hover{background:color-mix(in srgb,var(--accent) 17%,var(--panel))}
  #rmi .c .rt{display:inline-block;margin-left:8px;padding:0 7px;border-radius:999px;border:1px solid var(--accent);color:var(--accent);font-size:10.5px;font-weight:600;vertical-align:2px;opacity:1}
  #rmi .c.unread .n::after{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--accent);margin-left:6px;vertical-align:1px}
  #rmi .main{display:flex;flex-direction:column;min-height:0;min-width:0}
  #rmi .head{padding:14px 20px 10px;border-bottom:1px solid var(--rule);background:var(--panel);display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
  #rmi .head h2{margin:0;font-size:17px}
  #rmi .head .sub{color:var(--muted);font-size:13px}
  #rmi .head a{color:var(--accent);font-size:13px;margin-left:auto}
  #rmi .thread{flex:1;min-height:0;overflow-y:auto;padding:12px 20px 20px}
  #rmi .day{text-align:center;color:var(--muted);font-size:11.5px;margin:14px 0 6px}
  #rmi .m{display:flex;flex-direction:column;align-items:flex-start;margin:3px 0}
  #rmi .m.me{align-items:flex-end}
  #rmi .b{max-width:min(62ch,78%);padding:7px 12px;border-radius:14px;background:var(--bub);white-space:pre-wrap;overflow-wrap:anywhere}
  #rmi .m.me .b{background:var(--accent);color:var(--ink)}
  #rmi .b a.url{color:inherit;text-decoration:underline;text-underline-offset:2px;unicode-bidi:isolate}
  #rmi .m .tm{font-size:10.5px;color:var(--muted);margin:2px 6px 0;font-variant-numeric:tabular-nums}
  #rmi .older{display:block;margin:4px auto 10px;border:1px solid var(--rule);background:var(--panel);color:var(--fg);border-radius:8px;padding:6px 12px;font-size:12.5px}
  #rmi form{display:flex;gap:8px;padding:12px 20px 16px;border-top:1px solid var(--rule);background:var(--panel)}
  #rmi form textarea{flex:1;resize:none;max-height:140px;font-size:16px}
  #rmi form button{border:0;border-radius:10px;background:var(--accent);color:var(--ink);font-weight:600;padding:0 18px}
  #rmi form button:disabled{opacity:.45;cursor:default}
  #rmi .m .act{margin:3px 4px 0;border:1px solid var(--rule);background:var(--panel);color:var(--warn);border-radius:8px;padding:3px 10px;font-size:12px}
  #rmi .m.me .b{cursor:pointer}
  #rmi .ph{display:block;max-width:220px;max-height:300px;border-radius:12px;cursor:zoom-in}
  #rmi .m .b.pic{padding:4px;background:transparent}
  #rmi form{flex-wrap:wrap}
  #rmi form .emo{flex-basis:100%;display:flex;gap:2px;align-items:center;overflow-x:auto;scrollbar-width:none;margin:-4px 0 -2px}
  #rmi form .emo::-webkit-scrollbar{display:none}
  #rmi form .emo button,#rmi form .emod .g button{background:none;border:0;border-radius:8px;padding:2px 4px;font-size:21px;line-height:1.2;color:inherit;font-weight:400;flex:none;cursor:pointer}
  #rmi form .emo button:hover,#rmi form .emod .g button:hover{background:var(--bub)}
  #rmi form .emo .more{margin-left:auto;font-size:12.5px;font-weight:600;color:var(--accent);border:1px solid var(--rule);padding:4px 10px;position:sticky;right:0;background:var(--panel)}
  #rmi form .emod{flex-basis:100%;border:1px solid var(--rule);border-radius:12px;background:var(--bg);padding:8px;display:flex;flex-direction:column;gap:6px}
  #rmi form .emod .tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}
  #rmi form .emod .tabs button{background:none;border:1px solid transparent;border-radius:999px;color:var(--muted);font-size:12.5px;font-weight:600;padding:3px 10px;flex:none}
  #rmi form .emod .tabs button.on{border-color:var(--accent);color:var(--accent)}
  #rmi form .emod .g{display:flex;flex-wrap:wrap;gap:2px;max-height:190px;overflow-y:auto}
  #rmi form .emod .none{font-size:12.5px;color:var(--muted);padding:6px}
  #rmi form .att{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:10px;padding:0 12px;font-size:18px}
  /* City message: a saved message whose city and dates change as you travel */
  #rmi form .pre{flex-basis:100%;display:flex;gap:6px;min-width:0}
  #rmi form .pre button{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:999px;padding:5px 12px;font-size:12.5px;font-weight:600}
  #rmi form .pre .ld{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-color:var(--accent);color:var(--accent)}
  #rmi form .pre .ed{flex:none}
  #rmi .preed{border-bottom:0;border-top:1px solid var(--rule);max-height:75vh;overflow-y:auto;flex:none}
  #rmi .preed label{flex:1 1 130px;min-width:0;display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:var(--muted)}
  #rmi .preed label.w{flex-basis:100%}
  #rmi .flagbar.preed input{flex:none;width:100%}
  #rmi .preed:not([hidden])+form{display:none}
  #rmi .preed textarea{width:100%;resize:vertical;min-height:76px}
  #rmi .preed .pv{flex-basis:100%;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;border-left:3px solid var(--accent);padding-left:10px}
  #rmi .preed .tip{flex-basis:100%;font-size:12.5px;color:var(--warn)}
  #rmi .up{font-size:12.5px;color:var(--muted);padding:6px 20px 0}
  #rmi .empty{margin:auto;color:var(--muted);text-align:center;max-width:42ch;padding:30px}
  #rmi .err{color:var(--warn);font-size:12.5px;padding:6px 20px 0}
  #rmi .back{display:none;border:0;background:none;color:var(--accent);padding:0}
  #rmi .brand .sw{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:999px;padding:3px 10px;font-size:12px}
  #rmi .c .fl{grid-column:1/-1;font-size:12px;color:var(--accent);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #rmi .head .fb{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:999px;padding:3px 10px;font-size:12px}
  #rmi .head .fb.on{border-color:#d4a72c;color:var(--fg);background:color-mix(in srgb,#d4a72c 18%,var(--bg))}
  #rmi .head .fn{flex-basis:100%;color:var(--accent);font-size:12.5px}
  #rmi .flagbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px 20px;border-bottom:1px solid var(--rule);background:var(--panel)}
  #rmi .flagbar input{flex:1 1 150px}
  #rmi .flagbar .q{flex-basis:100%;font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #rmi .flagbar button{border:1px solid var(--rule);background:var(--bg);color:var(--fg);border-radius:8px;padding:6px 12px;font-size:12.5px}
  #rmi .flagbar button.go{background:var(--accent);color:var(--ink);border-color:var(--accent);font-weight:600}
  #rmi .m.flagged .b{outline:2px solid #d4a72c;outline-offset:2px}
  #rmi .m .act.fa{color:var(--accent)}
  #rmi .m .b{cursor:pointer}
  #rmi .pm{display:inline-block;margin-left:6px;padding:0 6px;border-radius:4px;background:#e0392b;color:#fff;font-size:10.5px;font-weight:700;vertical-align:2px}
  #rmi .nw{display:inline-block;margin-left:6px;padding:0 6px;border-radius:4px;border:1px solid var(--warn);color:var(--warn);font-size:10.5px;font-weight:600;vertical-align:2px}
  #rmi .c .cs{font-size:11px;color:var(--muted);text-align:right;white-space:nowrap}
  #rmi .head{row-gap:3px}
  #rmi .head .sg{flex-basis:100%;color:var(--muted);font-size:12.5px}
  #rmi .hist{max-height:55vh;overflow-y:auto}
  #rmi .hist select{flex:1 1 130px}
  #rmi .hist .prev{flex-basis:100%;display:flex;gap:8px;overflow-x:auto;padding-top:4px}
  #rmi .hist .prev img{height:220px;border:1px solid var(--rule);border-radius:6px;cursor:zoom-in}
  #rmi .hist .prev img.big{height:auto;width:100%;max-width:540px;cursor:zoom-out}
  #rmi .hist .prev:has(img.big){flex-wrap:wrap}
  #rmi .pl{cursor:pointer;text-decoration:underline;text-decoration-color:transparent;text-underline-offset:3px}
  #rmi .pl:hover{text-decoration-color:currentColor}
  #rmi .head .sp{margin-left:auto}
  #rmi .pm.gold{background:#d4a72c;color:#2b1d00}
  #rmi .pm.platinum{background:#b9c2cc;color:#1d2530}
  #rmi .pm.inactive{background:transparent;color:var(--muted);border:1px solid var(--muted)}
  #rmi .look{font-size:11.5px;color:var(--warn);line-height:1.35;overflow-wrap:anywhere}
  #rmi-switch{position:fixed;left:12px;bottom:12px;z-index:2147483001;border:0;border-radius:999px;padding:8px 14px;background:#0f6b6b;color:#fff;font:600 12.5px "Segoe UI",system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer}
  @media (max-width:760px){#rmi{grid-template-columns:minmax(0,1fr)}#rmi.reading .side{display:none}#rmi:not(.reading) .main{display:none}#rmi .back{display:inline}}
  `;
  var st = document.createElement("style"); st.textContent = css; document.documentElement.appendChild(st);

  // ---------- helpers ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function ts(t) { var n = Number(t); return isFinite(n) && n > 1e9 ? n * 1000 : Date.parse(t) || 0; }
  function ago(ms) {
    var d = (Date.now() - ms) / 1000;
    if (d < 60) return "now"; if (d < 3600) return Math.floor(d / 60) + "m"; if (d < 86400) return Math.floor(d / 3600) + "h";
    if (d < 7 * 86400) return Math.floor(d / 86400) + "d";
    return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  var ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
  function decode(s) {
    return String(s || "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (all, e) {
      if (e[0] === "#") { var n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return String.fromCodePoint(n); } catch (x) { return all; } }
      var v = ENT[e.toLowerCase()]; return v != null ? v : all;
    });
  }
  // A plain text message (not a call, photo, video, GIF or map pin).
  function isText(m) { return ["2", "3", "4", "5", "7"].indexOf(String(m.type_id)) < 0; }
  function text(m) {
    var t = String(m.type_id);
    if (t === "2") return "[Call]"; if (t === "3") return "[Photo]"; if (t === "4") return "[Video]"; if (t === "7") return "[GIF]";
    if (t === "5") return "[Map pin]";
    return decode(m.message).replace(/<br\s*\/?>[ \t]*(\r?\n)?/gi, "\n");
  }
  // ---------- links in messages ----------
  // Message text comes from strangers, so it is only ever added as text, never as HTML. A link is
  // made only for an http(s) address whose real destination is the one you can read: no
  // "google.com@other.site", no look-alike letters from other alphabets, no bare IP addresses.
  var URL_RE = /(https?:\/\/[^\s<>"\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ud800-\udfff]+)|(^|[^\w@.\/:\-\u00c0-\u024f\u0370-\u1fff])((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?::\d{1,5})?(?:[\/?#][^\s<>"\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ud800-\udfff]*)?)/gi;
  // Endings that count as an address without http:// or www. Others need a path (t.me/name), so "call.me" stays text.
  var URL_TLD = /\.(com|net|org|edu|gov|io|app|dev|men|gay|xxx|info|biz|tv|fm|shop|site|online|store|club|co\.uk|com\.au|com\.br|com\.mx)$/i;
  function trimUrl(u) {
    for (;;) {
      var c = u.slice(-1);
      if (/[.,!?;:'*_~\u2019\u201d\u2026]/.test(c) ||
          (c === ")" && u.split(")").length > u.split("(").length) || (c === "]" && u.split("]").length > u.split("[").length)) u = u.slice(0, -1);
      else return u;
    }
  }
  function safeUrl(shown, bare) {
    var u; try { u = new URL(bare ? "https://" + shown : shown); } catch (e) { return null; }
    if ((u.protocol !== "https:" && u.protocol !== "http:") || u.username || u.password) return null;
    if (!/\.[a-z]{2,24}$/.test(u.hostname) || /(^|\.)xn--/.test(u.hostname)) return null;
    if (bare && !/^www\./i.test(shown) && !URL_TLD.test(u.hostname) && !/^[^\/?#]+\/./.test(shown)) return null;
    return u.href;
  }
  function addLinked(node, s) {
    var at = 0, m; URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(s))) {
      var bare = !m[1], shown = trimUrl(m[1] || m[3]), from = m.index + (bare ? m[2].length : 0), end = from + shown.length;
      if (bare && /[@\w\-\u00c0-\u024f\u0370-\u1fff]/.test(s.charAt(end))) continue;
      var href = safeUrl(shown, bare); if (!href) continue;
      var a = el("a", "url", shown); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = href;
      node.append(s.slice(at, from), a); at = end;
    }
    node.append(s.slice(at));
  }
  function ready() { return window.__rmiHeaders && window.__rmiHeaders["rm-authentication"] && window.__rmiBase; }
  function api(path, params) {
    return fetch(window.__rmiBase + path, { method: "POST", headers: window.__rmiHeaders, body: new URLSearchParams(params).toString() })
      .then(function (r) { if (!r.ok) throw new Error("Rentmen answered " + r.status); return r.json(); });
  }
  // Same follow-up Rentmen's own messenger does after a send or unsend: tell its live chat
  // server (so the other person's screen updates) and, for new messages, trigger their push alert.
  function notify(action, tokens) {
    if (!tokens) return;
    try {
      var ws = window.__rmiWS;
      var room = tokens.room || S.room;
      if (ws && ws.readyState === 1 && room && tokens.message) ws.send(JSON.stringify({ action: action, room: room, token: tokens.message }));
    } catch (e) {}
    if ((action === "txt" || action === "photo") && tokens.push) {
      fetch(window.__rmiBase.replace(/chat\/$/, "") + "notifications/push/send", { method: "POST", headers: window.__rmiHeaders, body: new URLSearchParams({ pushToken: tokens.push }).toString() }).catch(function () {});
    }
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // ---------- locations (via the extension's background worker) ----------
  var lookAnswered = false, lookTimer = 0;
  function showLook(L) {
    if (!L) { lookBox.hidden = true; return; }
    var bad = (L.fail || 0) + (L.blank || 0);
    if (bad >= 3 && bad > (L.found || 0)) {
      lookBox.hidden = false;
      lookBox.textContent = "Cities: " + (L.found || 0) + " found, " + bad + " failed. Last: " + (L.last || "unknown");
    } else lookBox.hidden = true;
  }
  function wantLocations(names) {
    if (!lookTimer) lookTimer = setTimeout(function () {
      if (!lookAnswered) { lookBox.hidden = false; lookBox.textContent = "Cities: the city finder isn't answering. Refresh this page; if it stays, the add-on or Tampermonkey part isn't running."; }
    }, 20000);
    var need = names.filter(function (n) { var k = n.toLowerCase(); return !(k in S.locs) || !(k in S.prem) || (S.prem[k] !== null && (typeof S.prem[k] !== "object" || S.prem[k].v !== 2)); });
    if (need.length) window.postMessage({ rmi: "loc-req", names: need }, location.origin);
  }
  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || e.data.rmi !== "loc-res") return;
    Object.keys(e.data.map).forEach(function (k) { S.locs[k] = e.data.map[k]; });
    var pm = e.data.prem || {}; Object.keys(pm).forEach(function (k) { S.prem[k] = pm[k]; });
    lookAnswered = true; showLook(e.data.look);
    renderList(); renderHead();
  });
  // Profile pages are addressed by username. Rentmen sends each person's current username with
  // every inbox refresh, so this always uses the latest one, even if they've renamed.
  function openProfile(c) {
    var live = S.convs.filter(function (x) { return String(x.conversation_id) === String(c.conversation_id); })[0] || c;
    window.open("https://rent.men/" + encodeURIComponent(live.user.username), "_blank", "noopener");
  }
  function profileName(tag, cls, c) {
    var e = el(tag, cls); var t = el("span", "pl", c.user.username); t.title = "Open their profile";
    t.onclick = function (ev) { ev.stopPropagation(); ev.preventDefault(); openProfile(c); };
    e.append(t); return e;
  }
  function loc(n) { return S.locs[(n || "").toLowerCase()] || ""; }

  // ---------- paid members ----------
  // Read from each person's profile page: the page title says whether they advertise ("Male Escort")
  // or are a client ("Looking for…"), and a paid member's page has its tag on its own:
  // PREMIUM for clients, GOLD or PLATINUM for advertisers. Only tags found that way are shown.
  // An advertiser we've seen with Gold/Platinum before who has lost it is shown as Inactive.
  var TSEEN = (function () { try { return JSON.parse(localStorage.getItem("rmiTierSeen2") || "{}") || {}; } catch (e) { return {}; } })();
  function profileOf(u) { var v = S.prem[String(u && u.username || "").toLowerCase()]; return v && typeof v === "object" && v.v === 2 ? v : null; }
  function tier(u) {
    var v = profileOf(u); if (!v) return "";
    var k = String(u.user_id || u.username), was = TSEEN[k];
    if (v.label) { if (v.kind === "adv" && was !== v.label) { TSEEN[k] = v.label; lsW("rmiTierSeen2", TSEEN); } return v.label; }
    if (v.kind === "adv" && was) return "inactive";
    return "";
  }
  function premium(u) { return !!tier(u); }
  var TIERS = { premium: ["Premium", "Premium client"], gold: ["Gold", "Gold advertiser"], platinum: ["Platinum", "Platinum advertiser"], inactive: ["Inactive", "Advertiser, subscription lapsed"] };
  function pmBadge(u, long) { var t = tier(u), b = el("span", "pm " + t, TIERS[t][long ? 1 : 0]); b.title = TIERS[t][1] + " (from their profile)"; return b; }

  // ---------- seriousness signals (saved on this device) ----------
  function lsJ(k) { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; } }
  function lsW(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var DAY = 86400000;
  function dayStart(ms) { var d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function shortDate(ms) { return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: new Date(ms).getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); }

  // Online history. Rentmen only says when someone was last online, so every time the inbox
  // refreshes we note the day they were last online. Over time that shows how often they're on.
  var OKEY = "rmiOnline", ONL = lsJ(OKEY);
  function noteOnline(cs) {
    var now = Date.now(), changed = false;
    cs.forEach(function (c) {
      var u = c && c.user; if (!u || u.user_id == null) return;
      var id = String(u.user_id), rec = ONL[id];
      if (!rec) { rec = ONL[id] = { since: now, days: {} }; changed = true; }
      var t = +u.is_online === 1 ? now : ts(u.online);
      if (t && t > now - 60 * DAY) { var k = String(dayStart(t)); if (!rec.days[k]) { rec.days[k] = 1; changed = true; } }
      Object.keys(rec.days).forEach(function (k) { if (+k < now - 60 * DAY) { delete rec.days[k]; changed = true; } });
    });
    if (changed) lsW(OKEY, ONL);
  }
  function onlineText(u) {
    var parts = [], now = Date.now();
    var last = +u.is_online === 1 ? now : ts(u.online);
    if (last) { var la = ago(last); parts.push(+u.is_online === 1 ? "Online now" : la === "now" ? "Online just now" : "Last online " + la + (now - last < 7 * DAY ? " ago" : "")); }
    var rec = ONL[String(u.user_id)];
    if (rec) {
      var tracked = Math.min(30, Math.floor((now - rec.since) / DAY) + 1);
      if (tracked < 7) parts.push("online history from " + shortDate(rec.since));
      else {
        var from = dayStart(now) - (tracked - 1) * DAY;
        var n = Object.keys(rec.days).filter(function (k) { return +k >= from; }).length;
        parts.push("online " + n + " of the last " + tracked + " days");
      }
    }
    return parts.join(", ");
  }

  // Account age. Rentmen numbers accounts in the order they're made, and photo addresses
  // carry the time the photo was uploaded. So an account was made no later than the earliest
  // photo uploaded by anyone with the same or a higher account number.
  var JKEY = "rmiJoin", JOIN = lsJ(JKEY), joinMemo = null;
  function photoTime(u) {
    var m = /\/(\d+)_(\d{9,10})_/.exec(String(u && u.photo || ""));
    return m && m[1] === String(u.user_id) ? +m[2] * 1000 : 0;
  }
  function noteJoin(cs) {
    var changed = false;
    cs.forEach(function (c) {
      var t = photoTime(c && c.user); if (!t) return;
      var id = String(c.user.user_id);
      if (!JOIN[id] || t < JOIN[id]) { JOIN[id] = t; changed = true; }
    });
    if (changed) { lsW(JKEY, JOIN); joinMemo = null; }
  }
  function joinedBy(u) {
    if (!u || u.user_id == null) return 0;
    if (!joinMemo) {
      // Sorted newest account first, with a running minimum of photo times.
      var ids = Object.keys(JOIN).map(Number).sort(function (a, b) { return b - a; }), min = Infinity;
      joinMemo = ids.map(function (id) { min = Math.min(min, JOIN[id]); return [id, min]; });
    }
    if (joinMemo.length < 20) return 0;  // not enough people to compare yet
    var uid = +u.user_id, best = 0;
    for (var i = 0; i < joinMemo.length && joinMemo[i][0] >= uid; i++) best = joinMemo[i][1];
    return best;
  }
  function joinedExact(u) { var v = profileOf(u); return v && v.since ? v.since : 0; }
  function joined(u) { return joinedExact(u) || joinedBy(u); }
  function isNew(u) { var j = joined(u); return !!j && Date.now() - j < 30 * DAY; }

  // Chat length: how long you've been talking, and how many messages each side has sent.
  var CKEY = "rmiChats", CH = lsJ(CKEY);
  function chatOf(c) { return c ? CH[String(c.conversation_id)] || null : null; }
  function countChat(c) {
    var id = String(c.conversation_id), prev = CH[id], them = String(c.user.user_id);
    function tally(list, base) {
      var seen = {}, out = base ? { first: base.first, total: base.total, theirs: base.theirs, lastT: base.lastT, full: true } : { first: 0, total: 0, theirs: 0, lastT: 0, full: false };
      list.forEach(function (m) {
        if (seen[m.message_id]) return; seen[m.message_id] = 1;
        var t = ts(m.time); if (base && t <= base.lastT) return;
        out.total++; if (String(m.user_id) === them) out.theirs++;
        if (!out.first || t < out.first) out.first = t;
        if (t > out.lastT) out.lastT = t;
      });
      return out;
    }
    function save(st) { st.at = Date.now(); CH[id] = st; lsW(CKEY, CH); if (same(c)) renderHead(); renderList(); }
    // Already counted the whole chat before: just add what's new.
    if (prev && prev.full) { save(tally(S.msgs, prev)); return; }
    var msgs = S.msgs.slice(), more = S.hasOlder, p = S.olderPage;
    (function step() {
      if (!more || p >= 80) { var st = tally(msgs, null); st.full = !more; save(st); return; }
      p++;
      sleep(400).then(function () { return fetchPage(c, p); }).then(function (r) {
        msgs = (r.messages || []).concat(msgs); more = !!(r.pagination && r.pagination.next); step();
      }).catch(function () {});
    })();
  }
  function chatText(st) {
    if (!st || !st.total) return "";
    var weeks = Math.max(0, Math.round((Date.now() - st.first) / (7 * DAY)));
    var span = weeks < 1 ? "this week" : weeks < 9 ? weeks + " wk" + (weeks > 1 ? "s" : "") : Math.round(weeks / 4.35) + " months";
    return "Chatting since " + (st.full ? "" : "at least ") + shortDate(st.first) + " (" + span + "): " + st.total + " messages, " + st.theirs + " from them, " + (st.total - st.theirs) + " from you";
  }


  // ---------- saved for later (on this device only; called "flags" in the code) ----------
  // Saving marks a conversation (and the message you tapped) to follow up on later,
  // with the city you'll be in when you want to reply and an optional note.
  var FKEY = "rmiFlags";
  function loadFlags() { try { return JSON.parse(localStorage.getItem(FKEY) || "{}") || {}; } catch (e) { return {}; } }
  function saveFlags() { try { localStorage.setItem(FKEY, JSON.stringify(S.flags)); } catch (e) {} }
  S.flags = loadFlags();
  window.addEventListener("storage", function (e) { if (e.key === FKEY) { S.flags = loadFlags(); renderCities(); renderList(); renderHead(); } });
  function flagOf(c) { return c ? S.flags[String(c.conversation_id)] || null : null; }
  // Saved conversations, including ones older than the 30-day list.
  function flaggedConvs() {
    var by = {}; S.convs.forEach(function (c) { by[String(c.conversation_id)] = c; });
    return Object.keys(S.flags).map(function (id) {
      var f = S.flags[id];
      return by[id] || { conversation_id: f.cid, user: { username: f.name, user_id: f.uid }, time: Math.floor((f.mtime || f.at) / 1000), last_message: null, total_unread: 0 };
    }).sort(function (a, b) { return ts(b.time) - ts(a.time); });
  }

  // ---------- UI shell ----------
  var root = el("div"); root.id = "rmi";
  var side = el("aside", "side"), main = el("section", "main");
  var top = el("div", "top");
  var brand = el("div", "brand");
  var toSite = el("button", "sw", "Rentmen view"); toSite.type = "button"; toSite.title = "Show Rentmen's own messenger";
  var pin = el("button", "pin", "⇤ Auto-hide"); pin.type = "button";
  var ver = el("small", null, "Last " + DAYS + " days · v" + APP_VERSION); ver.title = "Rentmen Inbox version " + APP_VERSION;
  brand.append(el("b", null, "Inbox"), ver, pin, toSite);
  var row1 = el("div", "row");
  var q = el("input"); q.type = "search"; q.placeholder = "Search names, cities or messages"; q.setAttribute("aria-label", "Search names, cities or messages");
  var unread = el("button", "tog", "Unread"); unread.type = "button"; unread.setAttribute("aria-pressed", "false");
  var needs = el("button", "tog", "Needs reply"); needs.type = "button"; needs.setAttribute("aria-pressed", "false");
  needs.title = "Conversations where they messaged last";
  var flagged = el("button", "tog", "⭐ Saved"); flagged.type = "button"; flagged.setAttribute("aria-pressed", "false");
  flagged.title = "Conversations you saved to follow up on";
  row1.append(q, unread, needs, flagged);
  var city = el("select"); city.setAttribute("aria-label", "City");
  // Shown only when city lookups are failing, with the latest reason, so it can be reported.
  var lookBox = el("div", "look"); lookBox.hidden = true;
  top.append(brand, row1, city, lookBox);
  var list = el("div", "list");
  side.append(top, list);
  // Drag the edge of the inbox panel to make it wider or narrower (computers). Double-click resets it.
  var grip = el("div", "grip"); grip.title = "Drag to resize. Double-click to reset";
  side.append(grip);
  // Drawer (computers): once a conversation is open, the panel slides away to the left, leaving a
  // glowing bar. Hover (or click) the bar to slide it back. 📌 keeps the panel open instead.
  var rail = el("div", "rail", "›"); rail.title = "Show the inbox";
  // The panel stays open by default; "Auto-hide" is the opt-in. (Saved under a new name so the
  // earlier default, which was auto-hide, doesn't carry over.)
  var pinned = true; try { pinned = localStorage.getItem("rmiAutoHide") !== "1"; } catch (e) {}
  function setPin(v) {
    pinned = v; pin.setAttribute("aria-pressed", !v);
    pin.title = v ? "Let the panel slide away to the left when you open a chat" : "Auto-hide is on. Click to keep the panel open";
    try { localStorage.setItem("rmiAutoHide", v ? "0" : "1"); } catch (e) {}
    drawer();
  }
  function drawer() { root.classList.toggle("drawer", !!S.open && !pinned); if (pinned || !S.open) root.classList.remove("peek"); }
  var peekTimer = 0;
  function peek(on) { clearTimeout(peekTimer); if (on) root.classList.add("peek"); else peekTimer = setTimeout(function () { root.classList.remove("peek"); }, 350); }
  rail.addEventListener("mouseenter", function () { peek(true); });
  rail.addEventListener("click", function () { peek(true); });
  side.addEventListener("mouseenter", function () { if (root.classList.contains("peek")) peek(true); });
  side.addEventListener("mouseleave", function () { if (root.classList.contains("drawer") && !document.querySelector("#rmi .grip.on")) peek(false); });
  pin.onclick = function () { setPin(!pinned); };
  (function () {
    var saved = 0; try { saved = +localStorage.getItem("rmiSideW") || 0; } catch (e) {}
    function setW(w) { w = Math.max(260, Math.min(w, window.innerWidth - 360)); root.style.setProperty("--sw", w + "px"); return w; }
    if (saved) setW(saved);
    grip.addEventListener("pointerdown", function (e) {
      e.preventDefault(); grip.classList.add("on"); try { grip.setPointerCapture(e.pointerId); } catch (x) {}
      var w = side.getBoundingClientRect().width;
      function move(ev) { w = setW(ev.clientX - side.getBoundingClientRect().left); }
      function up() {
        grip.classList.remove("on"); grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up);
        try { localStorage.setItem("rmiSideW", String(Math.round(w))); } catch (e) {}
      }
      grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up);
    });
    grip.addEventListener("dblclick", function () { root.style.removeProperty("--sw"); try { localStorage.removeItem("rmiSideW"); } catch (e) {} });
  })();
  var flagbar = el("div", "flagbar"); flagbar.hidden = true;
  var histbar = el("div", "flagbar hist"); histbar.hidden = true;
  var arcbar = el("div", "flagbar arc"); arcbar.hidden = true;
  var head = el("div", "head"), thread = el("div", "thread"), err = el("div", "err");
  var form = el("form"), box = el("textarea"), send = el("button", null, "Send");
  box.rows = 2; box.placeholder = "Write a reply. Enter sends, Shift+Enter for a new line"; box.setAttribute("aria-label", "Reply");
  send.type = "submit";
  var att = el("button", "att", "📎"); att.type = "button"; att.title = "Send a photo"; att.setAttribute("aria-label", "Send a photo");
  var file = el("input"); file.type = "file"; file.accept = "image/jpeg,image/png"; file.hidden = true;
  att.onclick = function () { if (S.open && !S.sending) file.click(); };
  // ---------- emojis ----------
  // A quick row of favorites above the reply box, and a drawer with more to pick from.
  // Clicking one puts it where the cursor is; recently used ones are remembered on this device.
  var EMO_QUICK = "😏 😘 😍 🥵 🔥 😈 🍆 🍑 💦 👅 💋 😉 😜 👀 😂 👍 🙏 😊 ❤️".split(" ");
  var EMO_SETS = [
    ["Recent", null],
    ["Flirty", "😏 😘 😍 🥰 😻 🥵 🤤 😈 👿 🔥 💦 🍆 🍑 🍒 🍌 🌶️ 🥒 🌭 👅 💋 🫦 😉 😜 😛 🤭 🙈 🫣 👀 🤫 😳 🤩 💯 🛏️ 🚿 🛁 🧴 🍾 🥂 🍷 🎁 💸 💰 🔞 ⛓️ 👙 🩲 🍯 🌹"],
    ["Faces", "😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫡 🤭 🤫 🤥 😶 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈"],
    ["Hearts", "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❤️‍🔥 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 💌 💋 😍 🥰 😘 😻 🌹 💐"],
    ["Hands", "👍 👎 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👋 🤚 🖐️ ✋ 🖖 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💪 🦵 🦶 👂 👃 🫦 👅 👀 🍑"],
    ["Travel", "✈️ 🛫 🛬 🧳 🏨 🛎️ 🚕 🚗 🚆 🗺️ 📍 🌆 🌃 🏙️ 🌴 🏖️ ⛱️ 🌊 ☀️ 🌙 ⭐ 🌧️ ❄️ 🕐 ⏰ 📅 🏳️‍🌈"],
    ["Food", "☕ 🍵 🍺 🍻 🍷 🥂 🍾 🍸 🍹 🥃 🍕 🍔 🌮 🍣 🍝 🥗 🍰 🎂 🍫 🍓 🍒 🍑 🍆 🍌 🍉 🍋 🥑 🌶️"],
    ["Other", "✅ ❌ ❓ ❗ ‼️ ⚠️ 💯 🔥 ✨ 🎉 🎊 🎈 🎁 💤 💬 📱 📞 📸 💵 💸 💰 💳 🔒 🔑 🏠 🚪 🛏️ 🚿 🧼 💊 🏋️ 🧘 🎶 🎵 🎮 📺"]
  ];
  var EMO_KEY = "rmiEmojiRecent";
  function emoRecent() { try { return JSON.parse(localStorage.getItem(EMO_KEY)) || []; } catch (e) { return []; } }
  function emoInsert(ch) {
    var a = box.selectionStart, b = box.selectionEnd;
    if (a == null) { a = b = box.value.length; }
    box.setRangeText(ch, a, b, "end");
    box.dispatchEvent(new Event("input", { bubbles: true }));
    if (!phoneOnly) box.focus();
    var r = emoRecent().filter(function (x) { return x !== ch; }); r.unshift(ch);
    try { localStorage.setItem(EMO_KEY, JSON.stringify(r.slice(0, 32))); } catch (e) {}
  }
  function emoBtn(ch) {
    var b = el("button", null, ch); b.type = "button"; b.title = ch; b.setAttribute("aria-label", "Insert " + ch);
    // Keep the cursor in the reply box while clicking.
    b.addEventListener("mousedown", function (e) { e.preventDefault(); });
    b.onclick = function () { emoInsert(ch); };
    return b;
  }
  var emo = el("div", "emo"), emod = el("div", "emod"), emoTabs = el("div", "tabs"), emoGrid = el("div", "g");
  emo.setAttribute("aria-label", "Quick emojis");
  EMO_QUICK.forEach(function (ch) { emo.append(emoBtn(ch)); });
  var emoMore = el("button", "more", "😀 More"); emoMore.type = "button"; emoMore.title = "More emojis";
  emoMore.addEventListener("mousedown", function (e) { e.preventDefault(); });
  emo.append(emoMore);
  emod.hidden = true; emod.append(emoTabs, emoGrid);
  var emoTab = 1;
  function emoShow(i) {
    emoTab = i;
    Array.prototype.forEach.call(emoTabs.children, function (t, k) { t.className = k === i ? "on" : ""; });
    emoGrid.textContent = "";
    var list = EMO_SETS[i][1] ? EMO_SETS[i][1].split(" ") : emoRecent();
    if (!list.length) emoGrid.append(el("div", "none", "Emojis you use will show up here."));
    list.forEach(function (ch) { emoGrid.append(emoBtn(ch)); });
  }
  EMO_SETS.forEach(function (set, i) {
    var t = el("button", null, set[0]); t.type = "button";
    t.addEventListener("mousedown", function (e) { e.preventDefault(); });
    t.onclick = function () { emoShow(i); };
    emoTabs.append(t);
  });
  emoMore.onclick = function () {
    emod.hidden = !emod.hidden;
    emoMore.textContent = emod.hidden ? "😀 More" : "Close";
    if (!emod.hidden) emoShow(emoRecent().length ? 0 : emoTab);
  };
  box.addEventListener("keydown", function (e) { if (e.key === "Escape" && !emod.hidden) emoMore.click(); });
  var polbtn = el("button", "polbtn", "✨"); polbtn.type = "button"; polbtn.title = "Polish: fix typos and grammar in your reply (Ctrl+Enter)"; polbtn.setAttribute("aria-label", "Polish my reply");
  var polBar = el("div", "polbar"); polBar.hidden = true;
  var preRow = el("div", "pre"), preEd = el("div", "flagbar preed"); preEd.hidden = true;
  form.append(preRow, emo, emod, polBar, att, polbtn, box, send, file);
  var up = el("div", "up"); up.hidden = true;
  main.append(head, flagbar, histbar, arcbar, thread, err, up, preEd, form);
  // ---------- grammar polish ----------
  // ✨ next to the reply box sends what you wrote to Claude and puts back a cleaned-up version:
  // typos and grammar fixed, same meaning, casual voice with slang and AAVE kept. Undo puts your
  // original back. The API key lives in the add-on's own storage on this device; the page only
  // passes it along once when you save it.
  var polSeq = 0, polWait = {}, polBefore = null, polAfter = null;
  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || e.data.rmi !== "pol-res") return;
    var f = polWait[e.data.id]; if (f) { delete polWait[e.data.id]; f(e.data.res || {}); }
  });
  function polAsk(op, extra) {
    return new Promise(function (resolve) {
      var id = ++polSeq, msg = { rmi: "pol-req", id: id, op: op };
      Object.keys(extra || {}).forEach(function (k) { msg[k] = extra[k]; });
      var t = setTimeout(function () { delete polWait[id]; resolve({ ok: false, error: "No answer. Refresh the page and try again." }); }, 90000);
      polWait[id] = function (r) { clearTimeout(t); resolve(r); };
      window.postMessage(msg, location.origin);
    });
  }
  function polBtn(text, cls, fn) { var b = el("button", cls || null, text); b.type = "button"; b.addEventListener("mousedown", function (e) { e.preventDefault(); }); b.onclick = fn; return b; }
  function polHide() { polBar.hidden = true; polBar.textContent = ""; }
  function polMsg(text, isErr) {
    polBar.textContent = ""; polBar.hidden = false;
    var m = el("span", isErr ? "perr" : null, text); polBar.append(m);
    return polBar;
  }
  // Ask for the key (first time, or when it was rejected).
  function polKeyAsk(why) {
    polBar.textContent = ""; polBar.hidden = false;
    var t = el("span", why ? "perr" : null); 
    t.append((why ? why + " " : "") + "✨ Polish uses Claude with your own Anthropic API key. Make one at ");
    var a = el("a", null, "console.anthropic.com"); a.href = "https://console.anthropic.com/settings/keys"; a.target = "_blank"; a.rel = "noopener";
    t.append(a, ", paste it here and Save. It stays on this device.");
    var k = el("input"); k.type = "password"; k.placeholder = "sk-ant-api…"; k.autocomplete = "off"; k.setAttribute("aria-label", "Anthropic API key");
    var save = polBtn("Save", "go", function () {
      var v = k.value.trim(); if (!v) return k.focus();
      save.disabled = true;
      polAsk("polish-key", { key: v }).then(function (r) {
        k.value = "";
        if (r.has) { polMsg("Key saved. Press ✨ to polish your reply."); box.focus(); }
        else { save.disabled = false; polMsg(r.error || "Couldn't save the key.", true); }
      });
    });
    k.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); save.click(); } });
    polBar.append(t, k, save, polBtn("Cancel", "lnk", polHide));
    k.focus();
  }
  // The last few text messages of the open chat, so Claude knows what you're replying to.
  function polContext() {
    if (!S.open || !S.msgs) return [];
    return S.msgs.filter(function (m) { return isText(m); }).slice(-10).map(function (m) {
      return { me: S.me != null && String(m.user_id) === String(S.me), text: text(m).slice(0, 1000) };
    });
  }
  function polRun() {
    var t = box.value.trim();
    if (polbtn.disabled) return;
    if (!t) { polMsg("Type or paste your message in the reply box, then press ✨."); box.focus(); return; }
    polbtn.disabled = true; polbtn.classList.add("busy"); polMsg("Polishing…");
    polAsk("polish", { text: t, context: polContext() }).then(function (r) {
      polbtn.disabled = false; polbtn.classList.remove("busy");
      if (r.needKey || r.badKey) return polKeyAsk(r.badKey ? r.error : "");
      if (!r.ok) return polMsg(r.error || "Something went wrong.", true);
      polBefore = box.value; polAfter = r.text;
      box.value = r.text; box.dispatchEvent(new Event("input", { bubbles: true }));
      polMsg(r.text === t ? "✨ Looks good already, nothing to change." : "✨ Polished.");
      if (r.text !== t) polBar.append(polBtn("Undo", null, function () {
        box.value = polBefore; box.dispatchEvent(new Event("input", { bubbles: true })); polBefore = null; polMsg("Back to what you wrote."); box.focus();
      }));
      polBar.append(polBtn("Change API key", "lnk", function () { polKeyAsk(""); }));
      if (!phoneOnly) box.focus();
    });
  }
  polbtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
  polbtn.onclick = polRun;
  // Ctrl+Enter (⌘+Enter on Mac) polishes too.
  box.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); polRun(); } });
  // Once you edit the polished text yourself, the note goes away.
  box.addEventListener("input", function () { if (polAfter !== null && box.value !== polAfter && !polBar.querySelector("input")) { polAfter = null; polHide(); } });
  form.addEventListener("submit", function () { polAfter = null; if (!polBar.querySelector("input")) polHide(); });

  // ---------- city message ----------
  // One saved message with {city} and {dates} in it. Loading fills the reply box and never sends.
  // Moving to a new city means changing the city and dates, not the wording. Kept on this device.
  // The editor sits outside the reply form, so Enter in its fields can't send anything.
  var PRE_KEY = "rmiCityMsg", PRE_START = "Hey, I'll be in {city} {dates}. Are you around?";
  function preGet() {
    var p = lsJ(PRE_KEY);
    return { city: String(p.city || ""), dates: String(p.dates || ""), text: String(p.text || "") };
  }
  function preFill(p) {
    var t = p.text.split("{city}").join(p.city);
    // With no dates, also drop the space in front of them so no gap is left behind.
    t = p.dates ? t.split("{dates}").join(p.dates) : t.replace(/[ \t]*\{dates\}/g, "");
    return t.trim();
  }
  // A message typed with the real city (or dates) in it still follows the next change.
  function preToken(text, value, token) {
    if (value.length < 3 || text.indexOf(token) >= 0) return text;
    var re = new RegExp("(^|[^\\p{L}\\p{N}])" + value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])", "giu");
    return text.replace(re, function (all, before) { return before + token; });
  }
  function preReady(p) { return !!p.text && !(p.text.indexOf("{city}") >= 0 && !p.city); }
  function preShow() {
    var p = preGet(); preRow.textContent = "";
    if (!preReady(p)) { preRow.append(polBtn("📍 Set up a city message", "ld", function () { preEdit(); })); return; }
    var ld = polBtn("📍 Load: " + ([p.city, p.dates].filter(Boolean).join(", ") || "my message"), "ld", preLoad);
    ld.title = "Put this in the reply box (doesn't send):\n\n" + preFill(p);
    var ed = polBtn("Change city", "ed", preEdit);
    preRow.append(ld, ed);
  }
  function preLoad() {
    var p = preGet();
    if (S.sending) return;
    if (!preReady(p)) return preEdit();
    var was = box.value, t = preFill(p);
    function put(v) { box.value = v; box.dispatchEvent(new Event("input", { bubbles: true })); if (!phoneOnly) box.focus(); }
    polAfter = t; put(t);
    polMsg("Loaded. Look it over, then press Send.");
    if (was.trim() && was !== t) polBar.append(polBtn("Undo", null, function () { polAfter = null; put(was); polMsg("Back to what you wrote."); }));
  }
  function preEdit() {
    var p = preGet(); preEd.textContent = ""; preEd.hidden = false;
    function field(label, node, cls) { var l = el("label", cls || null, label); l.append(node); return l; }
    var c = el("input"), d = el("input"), t = el("textarea"), pv = el("div", "pv"), tip = el("div", "tip");
    c.value = p.city; c.placeholder = "Chicago"; c.autocomplete = "off";
    d.value = p.dates; d.placeholder = "Jan 5 to 8"; d.autocomplete = "off";
    t.value = p.text || PRE_START; t.rows = 3;
    function read() {
      var o = { city: c.value.trim(), dates: d.value.trim(), text: t.value.trim() };
      o.text = preToken(preToken(o.text, o.city, "{city}"), o.dates, "{dates}");
      return o;
    }
    function draw() {
      var o = read();
      pv.textContent = preFill({ city: o.city || "(city)", dates: o.dates, text: o.text }); pv.hidden = !o.text;
      tip.textContent = !o.text ? "" : o.text.indexOf("{city}") < 0 ? "Your message doesn't use the city. Tap + City to add it."
        : o.dates && o.text.indexOf("{dates}") < 0 ? "Your message doesn't use the dates. Tap + Dates to add them." : "";
      tip.hidden = !tip.textContent;
    }
    function add(token) { t.setRangeText(token, t.selectionStart, t.selectionEnd, "end"); t.focus(); draw(); }
    function save(load) {
      var o = read();
      if (!o.text) return t.focus();
      if (!preReady(o)) return c.focus();
      try { localStorage.setItem(PRE_KEY, JSON.stringify(o)); }
      catch (e) { tip.textContent = "Couldn't save on this device. Its storage may be full."; tip.hidden = false; return; }
      preEd.hidden = true; preShow();
      if (load) preLoad();
    }
    [c, d, t].forEach(function (n) {
      n.addEventListener("input", draw);
      n.addEventListener("keydown", function (e) {
        if (e.key === "Escape") preEd.hidden = true;
        else if (e.key === "Enter" && n !== t && !e.isComposing) { e.preventDefault(); save(false); }
      });
    });
    preEd.append(field("City", c), field("Dates (optional)", d), field("Message. {city} and {dates} fill in from above", t, "w"),
      polBtn("+ City", null, function () { add("{city}"); }), polBtn("+ Dates", null, function () { add("{dates}"); }), tip, pv,
      polBtn("Save and load", "go", function () { save(true); }), polBtn("Save", null, function () { save(false); }),
      polBtn("Cancel", null, function () { preEd.hidden = true; }));
    draw(); c.focus(); c.select();
  }
  window.addEventListener("storage", function (e) { if (e.key === PRE_KEY) preShow(); });
  preShow();

  root.append(side, main, rail);
  setPin(pinned);
  var sw = el("button", null, "Back to Inbox"); sw.id = "rmi-switch"; sw.type = "button"; sw.hidden = true;
  toSite.onclick = function () { root.hidden = true; sw.hidden = false; };
  sw.onclick = function () { root.hidden = false; sw.hidden = true; loadList(false).then(refreshOpen).catch(function () {}); };
  document.body.append(root, sw);
  form.hidden = true;
  thread.append(el("div", "empty", "Connecting to Rentmen…"));

  q.oninput = function () { S.filter = q.value.trim().toLowerCase(); renderList(); idxRun(); };
  city.onchange = function () { S.city = city.value; renderList(); };
  unread.onclick = function () { S.unreadOnly = !S.unreadOnly; unread.setAttribute("aria-pressed", S.unreadOnly); renderList(); };
  needs.onclick = function () { S.replyOnly = !S.replyOnly; needs.setAttribute("aria-pressed", S.replyOnly); renderList(); };
  flagged.onclick = function () { S.flagOnly = !S.flagOnly; flagged.setAttribute("aria-pressed", S.flagOnly); renderCities(); renderList(); };

  // ---------- conversation list ----------
  // full = walk back through every page with activity in the last 30 days (on start);
  // otherwise only the first two pages, merged into what's already loaded (the regular refresh).
  function loadList(full) {
    if (S.loading) return Promise.resolve();
    S.loading = true;
    var cutoff = Date.now() - DAYS * 86400000;
    var byId = {};
    S.convs.forEach(function (c) { byId[c.conversation_id] = c; });
    function publish() {
      S.convs = Object.keys(byId).map(function (k) { return byId[k]; })
        .filter(function (c) { return ts(c.time) >= cutoff; })
        .sort(function (a, b) { return ts(b.time) - ts(a.time); });
      if (S.open) { var cur = byId[S.open.conversation_id]; if (cur) { S.open = cur; if (!root.hidden && !document.hidden) markSeen(cur); } }
      wantLocations(S.convs.map(function (c) { return c.user && c.user.username; }).filter(Boolean));
      renderCities(); renderList();
    }
    function page(p) {
      return api("conversations/get", { page: String(p), searchKeyword: "", filters: "" }).then(function (r) {
        var cs = r.conversations || [], fresh = 0;
        noteOnline(cs); noteJoin(cs);
        cs.forEach(function (c) { if (ts(c.time) >= cutoff) { byId[c.conversation_id] = c; fresh++; } });
        if (full) publish();
        var more = r.pagination && r.pagination.next;
        var limit = full ? 60 : 2;
        if (more && (fresh > 0 || p === 1) && p < limit) return sleep(400).then(function () { return page(p + 1); });
      });
    }
    return page(1).then(function () {
      // First time on this device: count everything already here as seen, so only new messages light up.
      if (full && !SEEN.__init) { S.convs.forEach(function (c) { if (!(+c.total_unread > 0)) markSeen(c); }); SEEN.__init = 1; saveSeen(); }
      publish();
      if (!S.open) { thread.textContent = ""; thread.append(el("div", "empty", S.convs.length ? "Pick a conversation." : "No conversations in the last " + DAYS + " days.")); }
    }).finally(function () { S.loading = false; });
  }

  function renderCities() {
    var counts = {};
    (S.flagOnly ? flaggedConvs() : S.convs).forEach(function (c) {
      var f = flagOf(c), here = {};
      [loc(c.user.username), f && f.city].forEach(function (l) { if (l && !here[l]) { here[l] = 1; counts[l] = (counts[l] || 0) + 1; } });
    });
    var cur = city.value; city.textContent = "";
    var o = el("option", null, "All cities"); o.value = ""; city.append(o);
    Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).forEach(function (l) { var x = el("option", null, l + " (" + counts[l] + ")"); x.value = l; city.append(x); });
    city.value = cur;
    if (city.value !== cur) S.city = city.value;
    var nf = Object.keys(S.flags).length;
    flagged.textContent = "⭐ Saved" + (nf ? " (" + nf + ")" : "");
  }

  // Unread: Rentmen's own unread count, or (kept on this device) a message from them that arrived
  // after you last opened the conversation here. The second part catches chats Rentmen already
  // counts as read, e.g. because its own messenger in the background opened them.
  var SKEY = "rmiSeenMsg", SEEN = (function () { try { return JSON.parse(localStorage.getItem(SKEY) || "{}") || {}; } catch (e) { return {}; } })();
  function saveSeen() { try { localStorage.setItem(SKEY, JSON.stringify(SEEN)); } catch (e) {} }
  function markSeen(c) {
    var lm = c && c.last_message; if (!lm || lm.message_id == null) return;
    if (SEEN[String(c.conversation_id)] !== String(lm.message_id)) { SEEN[String(c.conversation_id)] = String(lm.message_id); saveSeen(); }
  }
  function isUnread(c) {
    if (+c.total_unread > 0) return true;
    if (!SEEN.__init || !theirsLast(c)) return false;
    var id = String(c.conversation_id);
    return SEEN[id] !== String(c.last_message.message_id);
  }
  // They sent the last message when its author is the other person in the conversation.
  function theirsLast(c) { var lm = c.last_message; return !!(lm && c.user && String(lm.user_id) === String(c.user.user_id)); }
  // ---------- Rentmen Archive ----------
  // The archive is the user's own claude.ai page with their whole message history. Its link is
  // private, so it's pasted once and kept on this device, never in this code.
  var AKEY_ARC = "rmiArchiveURL";
  function archiveURL() { try { return localStorage.getItem(AKEY_ARC) || ""; } catch (e) { return ""; } }
  function openArchive(hash) {
    var u = archiveURL();
    if (!u) return askArchive(hash);
    arcbar.hidden = true;
    var a = document.createElement("a"); a.href = u.replace(/#.*$/, "") + (hash || ""); a.target = "_blank"; a.rel = "noopener"; a.click();
  }
  function askArchive(hash) {
    arcbar.textContent = ""; arcbar.hidden = false;
    var inp = el("input"); inp.type = "url"; inp.placeholder = "https://claude.ai/artifact/…"; inp.setAttribute("aria-label", "Rentmen Archive link");
    inp.value = archiveURL();
    var save = el("button", "go", "Save and open"); save.type = "button";
    var cancel = el("button", null, "Cancel"); cancel.type = "button"; cancel.onclick = function () { arcbar.hidden = true; };
    save.onclick = function () {
      var v = inp.value.trim();
      if (!/^https:\/\/claude\.ai\/(artifact|public\/artifacts)\//.test(v)) { inp.focus(); inp.setCustomValidity("Paste the link to your Rentmen Archive on claude.ai"); inp.reportValidity(); return; }
      try { localStorage.setItem(AKEY_ARC, v.replace(/#.*$/, "")); } catch (e) {}
      openArchive(hash);
    };
    inp.addEventListener("input", function () { inp.setCustomValidity(""); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); save.click(); } });
    arcbar.append(el("span", null, "Paste the link to your Rentmen Archive once (it stays on this device):"), inp, save, cancel);
    inp.focus();
  }

  // ---------- message search ----------
  // The search box also looks through what was said. The first search loads each conversation
  // from the last DAYS days (one at a time, gently); after that only new messages are fetched.
  // The text is kept on this device only.
  var IKEY = "rmiMsgIndex", IDX = lsJ(IKEY), idxBusy = false, idxDone = 0, idxTotal = 0, idxSaveT = 0;
  function idxSave() { clearTimeout(idxSaveT); idxSaveT = setTimeout(function () { lsW(IKEY, IDX); }, 1500); }
  // Add messages to a conversation's index, keeping the last DAYS days.
  function idxAdd(c, msgs, lastId) {
    var id = String(c.conversation_id), e = IDX[id] || (IDX[id] = { m: {}, last: "" }), cut = Date.now() - DAYS * DAY;
    msgs.forEach(function (m) {
      var t = ts(m.time); if (t < cut) return;
      var tx = isText(m) ? text(m) : "";
      if (tx) e.m[m.message_id] = [t, tx];
    });
    Object.keys(e.m).forEach(function (k) { if (e.m[k][0] < cut) delete e.m[k]; });
    if (lastId != null) e.last = String(lastId);
    idxSave();
  }
  function idxFresh(c) { var e = IDX[String(c.conversation_id)], lm = c.last_message; return !!e && (!lm || e.last === String(lm.message_id)); }
  function idxLoad(c) {
    var lm = c.last_message || {}, cut = Date.now() - DAYS * DAY, known = IDX[String(c.conversation_id)];
    function page(p) {
      return fetchPage(c, p).then(function (r) {
        var ms = r.messages || [];
        idxAdd(c, ms, null);
        var oldest = ms.reduce(function (a, m) { return Math.min(a, ts(m.time)); }, Infinity);
        // Stop at messages older than DAYS days, at what's already indexed, or after 10 pages.
        var hasKnown = known && ms.some(function (m) { return known.m[m.message_id]; });
        if (r.pagination && r.pagination.next && oldest > cut && !hasKnown && p < 10) return sleep(350).then(function () { return page(p + 1); });
      });
    }
    return page(1).then(function () { idxAdd(c, [], lm.message_id); });
  }
  function idxRun() {
    if (idxBusy || !S.filter || S.filter.length < 2) return;
    var todo = S.convs.filter(function (c) { return !idxFresh(c); });
    if (!todo.length) return;
    idxBusy = true; idxDone = 0; idxTotal = todo.length; renderList();
    (function next() {
      if (!todo.length) { idxBusy = false; renderList(); return; }
      var c = todo.shift();
      idxLoad(c).catch(function () {}).then(function () { idxDone++; if (S.filter) renderList(); return sleep(300); }).then(next);
    })();
  }
  // The newest message in a conversation that contains the search text.
  function idxHit(c, q) {
    var e = IDX[String(c.conversation_id)]; if (!e || !q) return null;
    var best = null;
    Object.keys(e.m).forEach(function (k) { var v = e.m[k]; if (v[1].toLowerCase().indexOf(q) >= 0 && (!best || v[0] > best[0])) best = v; });
    return best;
  }
  function hitLine(tx, q) {
    var i = tx.toLowerCase().indexOf(q), start = Math.max(0, i - 30);
    var span = el("span", "p hit");
    span.append((start ? "…" : "") + tx.slice(start, i).replace(/\s+/g, " "));
    span.append(el("mark", null, tx.slice(i, i + q.length)));
    span.append(tx.slice(i + q.length, i + q.length + 80).replace(/\s+/g, " "));
    return span;
  }

  function renderList() {
    list.textContent = "";
    if (S.filter && S.filter.length >= 2) {
      var st = el("div", "sstat", idxBusy ? "Searching messages… " + idxDone + " of " + idxTotal + " chats checked. " : "Searched names, cities and messages from the last " + DAYS + " days. ");
      var older = el("button", "lnk", "Search older messages in the Archive"); older.type = "button"; older.onclick = function () { openArchive(""); };
      st.append(older); list.append(st);
    }
    var shown = (S.flagOnly ? flaggedConvs() : S.convs).filter(function (c) {
      var n = c.user.username, l = loc(n), f = flagOf(c);
      if (S.unreadOnly && !isUnread(c)) return false;
      if (S.replyOnly && !theirsLast(c)) return false;
      if (S.city && l !== S.city && !(f && f.city === S.city)) return false;
      if (S.filter && [n, l, f ? f.city : "", f ? f.note : ""].join("\n").toLowerCase().indexOf(S.filter) < 0 && !idxHit(c, S.filter)) return false;
      return true;
    });
    shown.forEach(function (c) {
      var b = el("button", "c" + (isUnread(c) ? " unread" : "")); b.type = "button";
      b.setAttribute("aria-current", S.open && S.open.conversation_id === c.conversation_id);
      var lm = c.last_message || {};
      var theirs = theirsLast(c);
      var who = lm.user_id != null && !theirs ? "You: " : "";
      var nm = profileName("span", "n", c);
      if (premium(c.user)) nm.append(pmBadge(c.user));
      if (isNew(c.user)) { var nw = el("span", "nw", "New acct"); nw.title = "Account looks less than a month old"; nm.append(nw); }
      if (theirs) nm.append(el("span", "rt", "Reply"));
      var stc = chatOf(c), cs = el("span", "cs", stc && stc.total ? stc.total + " msgs" : "");
      if (stc && stc.total) cs.title = chatText(stc);
      var hit = S.filter && S.filter.length >= 2 ? idxHit(c, S.filter) : null;
      b.append(nm, el("span", "t", ago(ts(c.time))), el("span", "l", loc(c.user.username) || " "), cs, hit ? hitLine(hit[1], S.filter) : el("span", "p", who + (text(lm) || "")));
      var f = flagOf(c);
      if (f) b.append(el("span", "fl", "⭐ " + ([f.city, f.note].filter(Boolean).join(" · ") || "Saved")));
      b.onclick = function () { openConv(c); };
      list.append(b);
    });
    if (!shown.length && S.flagOnly && !Object.keys(S.flags).length) list.append(el("div", "empty", "Nothing saved yet. Open a conversation, tap a message, and choose Save for later."));
    else if (!shown.length && (S.convs.length || S.flagOnly)) list.append(el("div", "empty", "No conversations match."));
  }

  // ---------- thread ----------
  function renderHead() {
    head.textContent = "";
    if (!S.open) return;
    var n = S.open.user.username;
    var back = el("button", "back", "← Inbox"); back.type = "button"; back.onclick = function () { root.classList.remove("reading"); };
    var f = flagOf(S.open);
    var fb = el("button", "fb" + (f ? " on" : ""), f ? "⭐ Saved" : "☆ Save"); fb.type = "button";
    fb.title = f ? "Edit or remove this save" : "Save this conversation to follow up later";
    fb.onclick = function () { if (flagbar.hidden) showFlagBar(null); else flagbar.hidden = true; };
    var h2 = profileName("h2", null, S.open); if (premium(S.open.user)) h2.append(pmBadge(S.open.user, true));
    if (isNew(S.open.user)) h2.append(el("span", "nw", "New acct"));
    var hb = el("button", "fb", "📜 History"); hb.type = "button"; hb.title = "Send them your old chat history as images";
    hb.onclick = function () { if (histbar.hidden) showHistory(); else histbar.hidden = true; };
    var spacer = el("span", "sp");
    var ab = el("button", "fb", "📚 Full history"); ab.type = "button"; ab.title = "Open this person in your Rentmen Archive (every message, not just 30 days)";
    var cid = S.open.conversation_id; ab.onclick = function () { openArchive("#c-" + cid); };
    head.append(back, h2, el("span", "sub", loc(n) || "No location listed"), spacer, fb, hb, ab);
    var sig = [], j = joined(S.open.user), exact = !!joinedExact(S.open.user), ot = onlineText(S.open.user), ct = chatText(chatOf(S.open));
    if (ot) sig.push(ot.charAt(0).toUpperCase() + ot.slice(1));
    if (j) sig.push(exact ? (isNew(S.open.user) ? "New account: member since " + shortDate(j) : "Member since " + shortDate(j))
      : (isNew(S.open.user) ? "New account: made in the last " + Math.max(1, Math.ceil((Date.now() - j) / DAY)) + " days" : "Account made by " + shortDate(j)) + " (estimate)");
    if (ct) sig.push(ct);
    sig.forEach(function (t) { head.append(el("span", "sg", t)); });
    if (f) head.append(el("span", "fn", "Follow up" + (f.city ? " in " + f.city : "") + (f.note ? " · " + f.note : "") + " · saved " + ago(f.at)));
  }

  // The flag editor under the header. m = the message you tapped (or null from the header button).
  function showFlagBar(m) {
    var c = S.open; if (!c) return;
    var id = String(c.conversation_id), f = S.flags[id];
    var snippet = m ? (String(m.type_id) === "3" ? "[Photo]" : text(m)) : (f ? f.msg : "");
    flagbar.textContent = ""; flagbar.hidden = false; histbar.hidden = true;
    if (snippet) flagbar.append(el("div", "q", "“" + snippet.replace(/\s+/g, " ").slice(0, 160) + "”"));
    var ci = el("input"); ci.placeholder = "City to follow up in"; ci.setAttribute("aria-label", "City to follow up in");
    ci.value = f ? f.city : loc(c.user.username);
    var no = el("input"); no.placeholder = "Note (optional)"; no.setAttribute("aria-label", "Note"); no.value = f ? f.note : "";
    var sv = el("button", "go", f ? "Update" : "Save for later"); sv.type = "button";
    var cx = el("button", null, "Cancel"); cx.type = "button";
    sv.onclick = function () {
      S.flags[id] = {
        cid: c.conversation_id, name: c.user.username, uid: c.user.user_id,
        city: ci.value.trim(), note: no.value.trim(),
        mid: m ? m.message_id : (f ? f.mid : null), msg: (snippet || "").slice(0, 300),
        mtime: m ? ts(m.time) : (f ? f.mtime : ts(c.time)), at: f && !m ? f.at : Date.now()
      };
      saveFlags(); flagbar.hidden = true; refreshFlags();
    };
    cx.onclick = function () { flagbar.hidden = true; };
    flagbar.append(ci, no, sv);
    if (f) {
      var rm = el("button", null, "Done · remove"); rm.type = "button";
      rm.onclick = function () { delete S.flags[id]; saveFlags(); flagbar.hidden = true; refreshFlags(); };
      flagbar.append(rm);
    }
    flagbar.append(cx);
    var inp = ci.value ? no : ci; if (!touch) inp.focus();
  }
  function refreshFlags() { renderHead(); renderCities(); renderList(); if (S.open) renderThread(false); }

  function same(c) { return !!S.open && S.open.conversation_id === c.conversation_id; }
  function fetchPage(c, p) {
    return api("conversations/open", { conversationID: String(c.conversation_id), page: String(p), searchKeyword: "" });
  }

  function openConv(c) {
    S.open = c; drawer(); clearTimeout(peekTimer); root.classList.remove("peek"); S.msgs = []; S.olderPage = 1; S.hasOlder = false; err.textContent = ""; flagbar.hidden = true; histbar.hidden = true; preEd.hidden = true;
    root.classList.add("reading"); renderHead(); renderList();
    thread.textContent = ""; thread.append(el("div", "empty", "Loading…"));
    form.hidden = false; box.focus();
    var cutoff = Date.now() - DAYS * 86400000;
    function more(p) {
      return fetchPage(c, p).then(function (r) {
        if (!same(c)) return;
        if (r.me != null) S.me = r.me;
        if (r.room) S.room = r.room;
        S.msgs = (r.messages || []).concat(S.msgs);
        S.olderPage = p;
        S.hasOlder = !!(r.pagination && r.pagination.next);
        var oldest = S.msgs.length ? ts(S.msgs[0].time) : 0;
        if (S.hasOlder && oldest > cutoff && p < 20) return sleep(300).then(function () { return more(p + 1); });
      });
    }
    more(1).then(function () {
      if (!same(c)) return;
      renderThread(true);
      countChat(c);
      markSeen(c);
      if (+c.total_unread > 0) {
        api("removeUnreadMessages", { conversationID: String(c.conversation_id) }).catch(function () {});
        c.total_unread = 0; renderList();
      }
    }).catch(function (e) { err.textContent = "Couldn't load this conversation: " + e.message; });
  }

  function renderThread(toEnd) {
    var keep = thread.scrollHeight - thread.scrollTop;
    thread.textContent = "";
    var seen = {}, msgs = S.msgs.filter(function (m) { if (seen[m.message_id]) return false; seen[m.message_id] = 1; return true; })
      .sort(function (a, b) { return ts(a.time) - ts(b.time); });
    if (S.open) idxAdd(S.open, msgs, null);
    S.msgs = msgs;
    if (S.hasOlder) {
      var ob = el("button", "older", "Load older messages"); ob.type = "button";
      ob.onclick = function () {
        ob.disabled = true;
        fetchPage(S.open, S.olderPage + 1).then(function (r) {
          S.msgs = (r.messages || []).concat(S.msgs); S.olderPage++; S.hasOlder = !!(r.pagination && r.pagination.next); renderThread(false);
        }).catch(function (e) { err.textContent = "Couldn't load older messages: " + e.message; ob.disabled = false; });
      };
      thread.append(ob);
    }
    var lastDay = "";
    msgs.forEach(function (m) {
      var d = new Date(ts(m.time)), day = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
      if (day !== lastDay) { thread.append(el("div", "day", day)); lastDay = day; }
      var mine = S.me != null && String(m.user_id) === String(S.me);
      var fl = flagOf(S.open), isFlag = !!(fl && fl.mid != null && String(fl.mid) === String(m.message_id));
      var w = el("div", "m" + (mine ? " me" : "") + (isFlag ? " flagged" : ""));
      var bub;
      var pj = String(m.type_id) === "3" ? (function () { try { return JSON.parse(m.message); } catch (e) { return null; } })() : null;
      if (pj && pj.folder_id != null && pj.name) {
        bub = el("div", "b pic");
        var base = "https://chatmedia.rent.men/public/chat/photos/";
        var link = el("a"); link.href = base + "original/" + encodeURIComponent(pj.folder_id) + "/" + encodeURIComponent(pj.name); link.target = "_blank"; link.rel = "noopener";
        var img = el("img", "ph"); img.loading = "lazy"; img.alt = "Photo"; img.src = base + "thumb/" + encodeURIComponent(pj.folder_id) + "/" + encodeURIComponent(pj.name);
        img.onerror = function () { bub.className = "b"; bub.textContent = "[Photo no longer available]"; };
        link.append(img); bub.append(link);
      } else {
        bub = el("div", "b");
        addLinked(bub, String(m.type_id) === "3" ? "[Photo no longer available]" : (text(m) || "[no text]"));
      }
      if (S.filter && S.filter.length >= 2 && bub.textContent.toLowerCase().indexOf(S.filter) >= 0) bub.classList.add("hit");
      w.append(bub, el("div", "tm", d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })));
      bub.title = "Tap for options";
      bub.onclick = function (e) {
        if (e.target.closest && e.target.closest("a")) return;
        var ex = w.querySelectorAll(".act"); if (ex.length) { ex.forEach(function (x) { x.remove(); }); return; }
        var fa = el("button", "act fa", isFlag ? "⭐ Edit saved" : "⭐ Save for later"); fa.type = "button";
        fa.onclick = function () { fa.remove(); w.querySelectorAll(".act").forEach(function (x) { x.remove(); }); showFlagBar(m); };
        w.append(fa);
        if (mine) {
          var u = el("button", "act", "Unsend"); u.type = "button";
          u.onclick = function () { unsend(m, u); };
          w.append(u);
        }
      };
      thread.append(w);
    });
    if (!msgs.length) thread.append(el("div", "empty", "No messages yet."));
    if (toEnd) thread.scrollTop = thread.scrollHeight; else thread.scrollTop = thread.scrollHeight - keep;
  }

  function refreshOpen() {
    var c = S.open; if (!c) return Promise.resolve();
    return fetchPage(c, 1).then(function (r) {
      if (!same(c)) return;
      var atEnd = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 80;
      var before = S.msgs.length;
      S.msgs = S.msgs.concat(r.messages || []);
      renderThread(false);
      if (atEnd || S.msgs.length !== before) thread.scrollTop = thread.scrollHeight;
    });
  }

  // ---------- unsend (deleting whole conversations is intentionally not offered) ----------
  function unsend(m, btn) {
    if (!S.open || !window.confirm("Unsend this message? It will be removed for both of you.")) return;
    var c = S.open; btn.disabled = true; err.textContent = "";
    api("messages/unsend", { conversationID: String(c.conversation_id), messageID: String(m.message_id), source: "1" })
      .then(function (r) {
        if (!r || +r.success !== 1) throw new Error("Rentmen didn't allow it");
        notify("unsend", r.tokens);
        S.msgs = S.msgs.filter(function (x) { return x.message_id !== m.message_id; });
        if (same(c)) renderThread(false);
        return loadList(false);
      })
      .catch(function (e) { err.textContent = "Couldn't unsend: " + e.message + "."; btn.disabled = false; });
  }
  // ---------- sending photos ----------
  // Same steps as Rentmen's own messenger: upload the image, then send it into the conversation.
  function shrink(f) {
    if (f.size <= 7.5 * 1024 * 1024) return Promise.resolve(f);
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
        var cv = document.createElement("canvas"); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        cv.toBlob(function (b) { b ? res(new File([b], "photo.jpg", { type: "image/jpeg" })) : rej(new Error("couldn't prepare the photo")); }, "image/jpeg", 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("that file isn't a photo Rentmen accepts (JPG or PNG)")); };
      img.src = url;
    });
  }
  // Upload one image and send it into conversation c. label is shown while it works.
  function sendPhoto(c, f, label) {
    up.hidden = false; up.textContent = "Uploading " + label + "…";
    return shrink(f).then(function (ff) {
      var fd = new FormData(); fd.append("imageFile", ff, /\.(jpe?g|png)$/i.test(ff.name) ? ff.name : "photo.jpg");
      return fetch(window.__rmiBase.replace(/chat\/$/, "") + "chat/photos/upload", { method: "POST", headers: { "rm-authentication": window.__rmiHeaders["rm-authentication"] }, body: fd })
        .then(function (r) { if (!r.ok) throw new Error("upload failed (" + r.status + ")"); return r.json(); });
    }).then(function (r) {
      if (!r || +r.success !== 1 || !r.photo_id) throw new Error((r && (r.message || r.code)) ? String(r.message || r.code) : "Rentmen didn't accept the photo");
      up.textContent = "Sending " + label + "…";
      return api("photos/send", { conversationID: String(c.conversation_id), source: "1", photoID: String(r.photo_id) });
    }).then(function (r) {
      if (r && r.success === 0) throw new Error(String(r.message || "Rentmen didn't send it"));
      notify("photo", r && r.tokens);
    });
  }
  file.onchange = function () {
    var f = file.files && file.files[0]; file.value = "";
    if (!f || !S.open || S.sending) return;
    var c = S.open;
    S.sending = true; send.disabled = true; att.disabled = true; err.textContent = "";
    sendPhoto(c, f, "photo").then(function () { return refreshOpen().then(function () { return loadList(false); }); })
      .catch(function (e) { err.textContent = "Photo not sent: " + e.message + "."; })
      .finally(function () { S.sending = false; send.disabled = false; att.disabled = false; up.hidden = true; });
  };

  // ---------- send chat history as images ----------
  // When Rentmen wipes the other person's copy of the chat (it does when you change your password),
  // this draws the whole conversation into readable images and, after you preview them, sends them as photos.
  function allMessages(c) {
    var msgs = S.msgs.slice(), more = S.hasOlder, p = S.olderPage;
    return (function step() {
      if (!more || p >= 150) return Promise.resolve(msgs);
      p++; up.hidden = false; up.textContent = "Loading older messages (page " + p + ")…";
      return sleep(350).then(function () { return fetchPage(c, p); }).then(function (r) {
        msgs = (r.messages || []).concat(msgs); more = !!(r.pagination && r.pagination.next); return step();
      });
    })().then(function (m) {
      up.hidden = true;
      var seen = {};
      return m.filter(function (x) { if (seen[x.message_id]) return false; seen[x.message_id] = 1; return true; })
        .sort(function (a, b) { return ts(a.time) - ts(b.time); });
    });
  }
  function drawHistory(msgs, name) {
    var W = 1080, PAD = 48, BW = 760, FS = 32, LH = 42, MAXH = 2400, pages = [];
    var font = '"Segoe UI",system-ui,-apple-system,sans-serif';
    var meas = document.createElement("canvas").getContext("2d"); meas.font = FS + "px " + font;
    function wrap(t) {
      var out = [];
      String(t).split("\n").forEach(function (para) {
        var line = "";
        para.split(/(\s+)/).forEach(function (w) {
          var test = line + w;
          if (meas.measureText(test).width > BW - 40 && line.trim()) { out.push(line.trim()); line = w.trimStart(); }
          else line = test;
          while (meas.measureText(line).width > BW - 40) { var k = line.length - 1; while (k > 1 && meas.measureText(line.slice(0, k)).width > BW - 40) k--; out.push(line.slice(0, k)); line = line.slice(k); }
        });
        out.push(line.trim());
      });
      return out;
    }
    // Lay out blocks first, then split them into pages.
    var blocks = [], lastDay = "";
    msgs.forEach(function (m) {
      var d = new Date(ts(m.time)), day = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
      if (day !== lastDay) { blocks.push({ day: day, h: 70 }); lastDay = day; }
      var mine = S.me != null && String(m.user_id) === String(S.me);
      var t = String(m.type_id) === "3" ? "[Photo]" : (text(m) || "");
      var lines = wrap(t);
      blocks.push({ mine: mine, lines: lines, time: d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }), h: lines.length * LH + 28 + 40 });
    });
    var first = msgs.length ? ts(msgs[0].time) : Date.now(), last = msgs.length ? ts(msgs[msgs.length - 1].time) : Date.now();
    var range = shortDate(first) + (dayStart(first) === dayStart(last) ? "" : " – " + shortDate(last));
    var cur = [], y = 190;
    blocks.forEach(function (b) { if (y + b.h > MAXH && cur.length) { pages.push(cur); cur = []; y = 120; } cur.push(b); y += b.h; });
    if (cur.length) pages.push(cur);
    return pages.map(function (pg, i) {
      var h = (i === 0 ? 190 : 120) + pg.reduce(function (a, b) { return a + b.h; }, 0) + 60;
      var cv = document.createElement("canvas"); cv.width = W; cv.height = h;
      var g = cv.getContext("2d");
      g.fillStyle = "#f3f5f5"; g.fillRect(0, 0, W, h);
      g.textBaseline = "top";
      var yy = 40;
      g.fillStyle = "#132022"; g.font = "600 38px " + font;
      g.fillText(i === 0 ? "Our chat history" : "Our chat history (continued)", PAD, yy);
      g.font = "26px " + font; g.fillStyle = "#5d6b6d";
      g.fillText("Page " + (i + 1) + " of " + pages.length + " · " + range, W - PAD - g.measureText("Page " + (i + 1) + " of " + pages.length + " · " + range).width, yy + 10);
      yy += 64;
      if (i === 0) { g.fillText("Gray on the left: your messages (" + name + ").  Teal on the right: mine.", PAD, yy); yy += 70; }
      else yy += 0;
      pg.forEach(function (b) {
        if (b.day) { g.font = "24px " + font; g.fillStyle = "#5d6b6d"; var tw = g.measureText(b.day).width; g.fillText(b.day, (W - tw) / 2, yy + 22); yy += b.h; return; }
        g.font = FS + "px " + font;
        var bw = Math.min(BW, Math.max.apply(null, b.lines.map(function (l) { return g.measureText(l).width; })) + 40);
        var bh = b.lines.length * LH + 28, x = b.mine ? W - PAD - bw : PAD;
        g.fillStyle = b.mine ? "#0f6b6b" : "#e1e7e7";
        g.beginPath(); if (g.roundRect) g.roundRect(x, yy, bw, bh, 24); else g.rect(x, yy, bw, bh); g.fill();
        g.fillStyle = b.mine ? "#ffffff" : "#132022";
        b.lines.forEach(function (l, k) { g.fillText(l, x + 20, yy + 14 + k * LH); });
        g.font = "22px " + font; g.fillStyle = "#5d6b6d";
        var tw2 = g.measureText(b.time).width; g.fillText(b.time, b.mine ? W - PAD - tw2 - 8 : PAD + 8, yy + bh + 6);
        yy += b.h;
      });
      return cv;
    });
  }
  function showHistory() {
    var c = S.open; if (!c || S.sending) return;
    histbar.textContent = ""; histbar.hidden = false; flagbar.hidden = true;
    histbar.append(el("div", "q", "Loading the whole conversation…"));
    allMessages(c).then(function (msgs) {
      if (!same(c)) return;
      histbar.textContent = "";
      if (!msgs.length) { histbar.append(el("div", "q", "No messages to send.")); return; }
      // Choose where the history starts (default: everything before today).
      var days = []; msgs.forEach(function (m) { var k = dayStart(ts(m.time)); if (days[days.length - 1] !== k) days.push(k); });
      var from = el("select"); from.setAttribute("aria-label", "Start from");
      days.forEach(function (k) { var o = el("option", null, "From " + shortDate(k)); o.value = k; from.append(o); });
      var to = el("select"); to.setAttribute("aria-label", "Up to");
      days.slice().reverse().forEach(function (k) { var o = el("option", null, "to " + shortDate(k)); o.value = k; to.append(o); });
      if (days.length > 1) to.selectedIndex = 1;
      var info = el("div", "q"), prev = el("div", "prev"), go = el("button", "go", "Send"), cx = el("button", null, "Cancel");
      go.type = "button"; cx.type = "button";
      var pages = [];
      function build() {
        var a = +from.value, b = +to.value + DAY;
        var pick = msgs.filter(function (m) { var t = ts(m.time); return t >= a && t < b; });
        pages = pick.length ? drawHistory(pick, c.user.username) : [];
        info.textContent = pick.length + " messages → " + pages.length + " image" + (pages.length === 1 ? "" : "s") + ". Check them below, then send.";
        prev.textContent = "";
        pages.forEach(function (cv) { var im = el("img"); im.src = cv.toDataURL("image/jpeg", 0.6); im.alt = "History page"; im.onclick = function () { im.classList.toggle("big"); }; prev.append(im); });
        go.textContent = pages.length ? "Send " + pages.length + " image" + (pages.length === 1 ? "" : "s") : "Send";
        go.disabled = !pages.length;
      }
      from.onchange = build; to.onchange = build;
      go.onclick = function () {
        if (!pages.length || S.sending || !same(c)) return;
        if (!window.confirm("Send " + pages.length + " image" + (pages.length === 1 ? "" : "s") + " of your chat history to " + c.user.username + "?")) return;
        S.sending = true; send.disabled = true; att.disabled = true; go.disabled = true; err.textContent = "";
        var list = pages.slice();
        list.reduce(function (pr, cv, i) {
          return pr.then(function () {
            return new Promise(function (res, rej) { cv.toBlob(function (bl) { bl ? res(new File([bl], "history-" + (i + 1) + ".jpg", { type: "image/jpeg" })) : rej(new Error("couldn't make the image")); }, "image/jpeg", 0.9); })
              .then(function (f) { return sendPhoto(c, f, "history image " + (i + 1) + " of " + list.length); })
              .then(function () { return sleep(800); });
          });
        }, Promise.resolve()).then(function () {
          histbar.hidden = true;
          return refreshOpen().then(function () { return loadList(false); });
        }).catch(function (e) { err.textContent = "History not fully sent: " + e.message + ". Check the conversation to see which images went through."; go.disabled = false; })
          .finally(function () { S.sending = false; send.disabled = false; att.disabled = false; up.hidden = true; });
      };
      cx.onclick = function () { histbar.hidden = true; };
      histbar.append(info, from, to, go, cx, prev);
      build();
    }).catch(function (e) { histbar.textContent = ""; histbar.append(el("div", "q", "Couldn't load the history: " + e.message)); up.hidden = true; });
  }

  // ---------- sending ----------
  // Text copied from Claude (and other Markdown apps) can carry hidden "\" before
  // punctuation, e.g. "was\." — strip those so they never reach the other person.
  function unescape(s) { return s.replace(/\\([\\`*_{}\[\]()#+\-.!>~|<"'])/g, "$1"); }
  // Let the box grow with what you write or paste (up to its max height), so pasted paragraphs stay visible.
  function grow() { box.style.height = "auto"; box.style.height = box.scrollHeight + 2 + "px"; }
  box.addEventListener("input", grow);
  box.addEventListener("paste", function () { setTimeout(function () { box.value = unescape(box.value); grow(); }, 0); });
  form.onsubmit = function (e) {
    e.preventDefault();
    // Line breaks pasted from Notes, Pages or Word can arrive as special
    // separator characters; turn them into ordinary breaks Rentmen keeps.
    var t = unescape(box.value).replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
    if (!t || !S.open || S.sending) return;
    S.sending = true; send.disabled = true; err.textContent = "";
    api("messages/send", { conversationID: String(S.open.conversation_id), message: t, type_id: "1", source: "1" })
      .then(function (r) {
        if (r && r.success === 0) throw new Error((r.message || r.error || "Rentmen didn't accept it").toString());
        notify("txt", r && r.tokens);
        box.value = ""; grow();
        return refreshOpen().then(function () { return loadList(false); });
      })
      .catch(function (e) { err.textContent = "Not sent: " + e.message + ". Your text is still in the box."; })
      .finally(function () { S.sending = false; send.disabled = false; box.focus(); });
  };
  // Enter sends and Shift+Enter adds a line everywhere except phones. Phones are picked out
  // by the browser itself (not by touchscreen checks, which Windows touchscreen laptops fail):
  // their on-screen keyboard has no Shift+Enter, so return adds a line and the Send button sends.
  var touch = false; try { touch = window.matchMedia("(pointer: coarse)").matches; } catch (e) {}
  var phoneOnly = false;
  try {
    var ua = navigator.userAgent || "";
    phoneOnly = (navigator.userAgentData && navigator.userAgentData.mobile === true) || /iPhone|iPod|Android.+Mobile|Windows Phone|Mobile.+Firefox/i.test(ua);
  } catch (e) {}
  box.placeholder = phoneOnly ? "Write a reply" : "Write a reply. Enter sends, Shift+Enter for a new line";
  box.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.keyCode === 13) && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !e.isComposing && e.keyCode !== 229) {
      // Phones: only a hardware keyboard's Enter sends; the on-screen return key keeps adding lines.
      if (phoneOnly) return;
      e.preventDefault(); form.requestSubmit();
    }
  });

  // ---------- phone alerts ----------
  // Runs only on the device where alerts were switched on (it stores a private ntfy topic).
  // Checks the newest conversations every 30 seconds, even when the tab is in the background,
  // and sends "New message · name · city" to that topic. Never sends message text.
  (function alerts() {
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    var me = Math.random().toString(36).slice(2);
    var seen = {}; try { seen = JSON.parse(lsGet("rmiAlertSeen") || "{}"); } catch (e) { seen = {}; }
    var primed = Object.keys(seen).length > 0, fails = 0, pausedSent = false, busy = false;
    function topic() { return (lsGet("rmiAlertTopic") || "").trim(); }
    function push(title, body, prio) {
      var t = topic(); if (!t) return Promise.resolve();
      return fetch("https://ntfy.sh/" + encodeURIComponent(t), {
        method: "POST", body: body,
        headers: { "Title": title, "Priority": String(prio || 4), "Click": "https://appwebchat.rent.men/", "Tags": "speech_balloon" }
      }).catch(function () {});
    }
    window.__rmiAlertTest = function () { return push("New message", "Test alert from your inbox · alerts are on", 4); };
    function haveLock() {
      var now = Date.now(), l = null; try { l = JSON.parse(lsGet("rmiAlertLock") || "null"); } catch (e) {}
      if (!l || l.id === me || now - l.t > 90000) { lsSet("rmiAlertLock", JSON.stringify({ id: me, t: now })); return true; }
      return false;
    }
    function check() {
      if (busy || !topic() || !ready() || !haveLock()) return;
      busy = true;
      api("conversations/get", { page: "1", searchKeyword: "", filters: "" }).then(function (r) {
        var cs = (r && r.conversations) || [];
        if (!r || !Array.isArray(r.conversations)) throw new Error("no data");
        noteOnline(cs); noteJoin(cs);
        fails = 0; pausedSent = false;
        var fresh = [];
        cs.forEach(function (c) {
          var lm = c.last_message; if (!lm || !c.user) return;
          var key = String(c.conversation_id), id = String(lm.message_id);
          var incoming = String(lm.user_id) === String(c.user.user_id);
          if (primed && incoming && seen[key] !== id) fresh.push(c);
          seen[key] = id;
        });
        primed = true;
        lsSet("rmiAlertSeen", JSON.stringify(seen));
        if (fresh.length > 4) return push("New messages", fresh.length + " new conversations: " + fresh.slice(0, 6).map(function (c) { return c.user.username; }).join(", "));
        return fresh.reduce(function (p, c) {
          var l = loc(c.user.username);
          return p.then(function () { return push("New message", c.user.username + (l ? " · " + l : "")); });
        }, Promise.resolve());
      }).catch(function () {
        fails++;
        if (fails >= 6 && !pausedSent) { pausedSent = true; push("Alerts paused", "Your inbox on the mini PC can't reach the site. Check it's on and logged in.", 3); }
      }).finally(function () { busy = false; });
    }
    var src = "setInterval(function(){postMessage(1)},30000)";
    try { var w = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" }))); w.onmessage = check; }
    catch (e) { setInterval(check, 30000); }
    setTimeout(check, 8000);
  })();

  // ---------- opening a conversation from a link ----------
  // The Rentmen Archive's "Message" button opens appwebchat.rent.men/#rmi-open=<conversation id>|<user id>|<username>.
  function openFromLink() {
    var m = /[#&]rmi-open=([^&]+)/.exec(location.hash || "");
    if (!m) return;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    var parts = decodeURIComponent(m[1]).split("|"), cid = parts[0], uid = parts[1] || "", name = parts.slice(2).join("|");
    if (!/^\d+$/.test(cid)) return;
    root.hidden = false; sw.hidden = true;
    var c = S.convs.filter(function (x) { return String(x.conversation_id) === cid; })[0] ||
      { conversation_id: +cid, user: { username: name || "Conversation", user_id: uid }, time: 0, last_message: null, total_unread: 0 };
    openConv(c);
  }
  window.addEventListener("hashchange", function () { if (ready()) openFromLink(); });

  // ---------- start ----------
  (function wait(n) {
    if (ready()) {
      openFromLink();
      loadList(true).catch(function (e) { thread.textContent = ""; thread.append(el("div", "empty", "Couldn't load your inbox: " + e.message)); });
      setInterval(function () { if (!root.hidden && !document.hidden) { loadList(false).then(refreshOpen).catch(function () {}); } }, POLL_MS);
      return;
    }
    if (n > 40) {
      thread.textContent = "";
      thread.append(el("div", "empty", "Couldn't connect to Rentmen. Make sure you're logged in, switch to the Rentmen view, open any conversation, then switch back."));
      var retry = setInterval(function () { if (ready()) { clearInterval(retry); wait(0); } }, 2000);
      return;
    }
    setTimeout(function () { wait(n + 1); }, 500);
  })(0);
})();
