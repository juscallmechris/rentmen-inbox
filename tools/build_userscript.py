"""Build the iPhone Safari version (rentmen-inbox.user.js) from the Chrome add-on files.

Usage:  python3 tools/build_userscript.py --dist
        python3 tools/build_userscript.py VERSION [path/to/locations.json] > rentmen-inbox.user.js

--dist writes dist/rentmen-inbox.user.js and dist/rentmen-inbox.meta.js (header only) with the
version from manifest.json and an empty locations list. Those two files are committed: installed
iPhone copies check them for a higher @version and update themselves.

The real locations.json (your contacts' cities) is NOT kept in this repository.
Pass the path to your private copy; without it the script starts with an empty list
and looks cities up as people appear.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHONE_CSS = ('#rmi *{box-sizing:border-box}\n'
  '  #rmi{padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);overflow:hidden}\n'
  '  @media (max-width:760px){#rmi input,#rmi select,#rmi textarea{font-size:16px!important}#rmi .head{padding:12px 14px 8px}#rmi .thread{padding:10px 12px 16px}#rmi form{padding:10px 12px 12px}#rmi .b{max-width:86%}#rmi .ph{max-width:100%}#rmi .row{flex-wrap:wrap}#rmi .row input{flex-basis:100%}#rmi .row .tog{flex:1}#rmi-switch{bottom:calc(12px + env(safe-area-inset-bottom,0px))}}')

def build(version, seed_path=None):
    hook = open(os.path.join(ROOT, "hook.js"), encoding="utf-8").read()
    app = open(os.path.join(ROOT, "app.js"), encoding="utf-8").read()
    app = app.replace("#rmi *{box-sizing:border-box}", PHONE_CSS, 1)
    page = ("(function(){\n" + hook + "\nfunction __rmiStart(){\n" + app +
            "\n}\nif(document.body) __rmiStart(); else document.addEventListener('DOMContentLoaded', __rmiStart);\n})();")
    seed = open(seed_path, encoding="utf-8").read() if seed_path else "{}"
    t = open(os.path.join(ROOT, "tools", "userscript-template.js"), encoding="utf-8").read()
    polish = open(os.path.join(ROOT, "polish.js"), encoding="utf-8").read()
    out = t.replace("VERSION", version, 1).replace("PAGE_CODE", json.dumps(page), 1).replace("SEED_JSON", seed, 1)
    out = out.replace("POLISH_JS", polish.replace("\n", "\n  "), 1)
    discreet = open(os.path.join(ROOT, "discreet.js"), encoding="utf-8").read()
    out = out.replace("DISCREET_JS", discreet.replace("\n", "\n    "), 1)
    return out

def check_version(root, version):
    import re
    app = open(os.path.join(root, "app.js"), encoding="utf-8").read()
    m = re.search(r'var APP_VERSION = "([^"]+)"', app)
    if not m or m.group(1) != version:
        sys.exit("app.js APP_VERSION (%s) doesn't match manifest.json (%s)" % (m and m.group(1), version))

def main():
    if sys.argv[1:2] == ["--dist"]:
        version = json.load(open(os.path.join(ROOT, "manifest.json"), encoding="utf-8"))["version"]
        check_version(ROOT, version)
        out = build(version)
        dist = os.path.join(ROOT, "dist")
        os.makedirs(dist, exist_ok=True)
        open(os.path.join(dist, "rentmen-inbox.user.js"), "w", encoding="utf-8").write(out)
        meta = out[:out.index("// ==/UserScript==")] + "// ==/UserScript==\n"
        open(os.path.join(dist, "rentmen-inbox.meta.js"), "w", encoding="utf-8").write(meta)
        print("wrote dist/ for", version)
        return
    version = sys.argv[1] if len(sys.argv) > 1 else "dev"
    seed_path = sys.argv[2] if len(sys.argv) > 2 else None
    sys.stdout.write(build(version, seed_path))

if __name__ == "__main__":
    main()
