# Release rules

- Every change bumps `version` in `manifest.json` and adds a `CHANGELOG.md` entry.
- Then run `python3 tools/build_userscript.py --dist` and commit `dist/rentmen-inbox.user.js` and `dist/rentmen-inbox.meta.js` with the change.
- Installed iPhone copies update from `main` via `@updateURL`/`@downloadURL`, and only when `@version` goes up.
- Never commit a real locations list or any contact data: the dist build always uses an empty one.
