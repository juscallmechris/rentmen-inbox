"""Build the iPhone Safari version (rentmen-inbox.user.js) from the Chrome add-on files.

Usage:  python3 tools/build_userscript.py VERSION [path/to/locations.json] > rentmen-inbox.user.js

The real locations.json (your contacts' cities) is NOT kept in this repository.
Pass the path to your private copy; without it the script starts with an empty list
and looks cities up as people appear.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHONE_CSS = ('#rmi *{box-sizing:border-box}\n'
  '  #rmi{padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);overflow:hidden}\n'
  '  @media (max-width:760px){#rmi input,#rmi select,#rmi textarea{font-size:16px!important}#rmi .head{padding:12px 14px 8px}#rmi .thread{padding:10px 12px 16px}#rmi form{padding:10px 12px 12px}#rmi .b{max-width:86%}#rmi .ph{max-width:100%}#rmi .row{flex-wrap:wrap}#rmi .row input{flex-basis:100%}#rmi .row .tog{flex:1}#rmi-switch{bottom:calc(12px + env(safe-area-inset-bottom,0px))}}')

def main():
    version = sys.argv[1] if len(sys.argv) > 1 else "dev"
    seed_path = sys.argv[2] if len(sys.argv) > 2 else None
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
    sys.stdout.write(out)

if __name__ == "__main__":
    main()
