# Rentmen Inbox

A cleaner personal interface for the Rentmen messenger. It runs on top of
`appwebchat.rent.men` in your own browser, under your own login, and uses Rentmen's
own requests to read and send messages.

- **Computers (Chrome or Edge):** load this folder at `chrome://extensions` → Developer mode → Load unpacked.
  `tools/build_chrome_zip.py` makes `Rentmen Inbox.zip`, which holds one `Rentmen Inbox` folder, so extracting it over the old one replaces it.
- **iPhone (Safari):** with the free Userscripts app turned on, open
  https://raw.githubusercontent.com/juscallmechris/rentmen-inbox/main/dist/rentmen-inbox.user.js
  in Safari and tap the install prompt. New versions then arrive on their own (the Userscripts popup lists them under updates).
  `python3 tools/build_userscript.py --dist` rebuilds `dist/` from these files.

## Features
- Last 30 days of conversations, newest first, with each person's profile city
- Search by name, city or anything said in the last 30 days of messages
- 📚 Full history opens a person in your Rentmen Archive (link pasted once, kept on your device), city filter, Unread and Needs reply filters
- Bold unread rows, "You:" for your last message, "Reply" tag when they messaged last
- Save messages for later with a follow-up city and note; ⭐ Saved filter (saves stay on each device)
- Premium badge, new-account tag, online history and chat length, to judge who's serious
- Read and reply (Enter sends and Shift+Enter adds a line on computers; return adds a line on phones)
- Web addresses in messages are links that open in a new tab
- Quick emoji row above the reply box, plus a drawer with more (😀 More)
- 📍 City message: one tap loads your saved message into the reply box; change the city and dates in one place as you travel (stays on each device)
- ✨ Polish: one click fixes typos and grammar in your reply with Claude (Undo to go back), keeping slang and AAVE (reads the last 10 messages of the chat for context; needs your own Anthropic API key, stored only on your device)
- Pasted text keeps its line and paragraph breaks, in the inbox and in Rentmen's own message box
- Send someone your old chat history as images (📜 History)
- View and send photos; unsend your own messages
- Opens straight to a conversation from a link (`#rmi-open=<conversation id>|<user id>|<username>`), used by the Rentmen Archive's Message button
- Replies alert the other person the same way Rentmen's own messenger does
- Optional phone alerts via ntfy, switched on only on the device that should send them

## Privacy
`locations.json` here is an empty placeholder. Your real contacts list (usernames and
cities) stays only on your own devices and is never committed.

See `CHANGELOG.md` for the version history.
