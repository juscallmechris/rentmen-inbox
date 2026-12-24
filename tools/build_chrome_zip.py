"""Build the Chrome add-on zip: "Rentmen Inbox.zip" with one top-level folder, "Rentmen Inbox",
so extracting it into your Userscripts folder replaces the existing add-on folder.

Usage:  python3 tools/build_chrome_zip.py OUTPUT_DIR
"""
import os, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["manifest.json", "app.js", "discreet.js", "hook.js", "bridge.js", "background.js", "polish.js", "locations.json"]

def check_version(root, version):
    import re
    app = open(os.path.join(root, "app.js"), encoding="utf-8").read()
    m = re.search(r'var APP_VERSION = "([^"]+)"', app)
    if not m or m.group(1) != version:
        sys.exit("app.js APP_VERSION (%s) doesn't match manifest.json (%s)" % (m and m.group(1), version))

def main():
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "."
    import json
    check_version(ROOT, json.load(open(os.path.join(ROOT, "manifest.json"), encoding="utf-8"))["version"])
    path = os.path.join(out_dir, "Rentmen Inbox.zip")
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for f in FILES:
            z.write(os.path.join(ROOT, f), "Rentmen Inbox/" + f)
    print(path)

if __name__ == "__main__":
    main()
