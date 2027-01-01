# Changelog

Dates are when each version was made (US Central time). Versions before this
repository existed were rebuilt from the development record; four of them were
checked byte-for-byte against copies saved on devices at the time
(1.0.0, 1.0.1, 1.1.1, 1.3.0), and the iPhone build of 1.4.0 regenerates exactly.

## 1.18.1 (Jan 1, 2027)
- **Links in messages are clickable.** Web addresses in a conversation, with or without https://, are underlined and open in a new tab. Tapping the rest of the message still shows its options.
- Addresses that hide where they really go (like "google.com@other.site" or look-alike letters) stay plain text.

## 1.18.0 (Dec 31, 2026)
- **📍 City message.** A saved message you load into the reply box with one tap, above the emojis. It fills the box and never sends by itself. If you had already typed something, Undo brings it back.
- **Change city** updates the city and dates in one place, and the message follows. The wording can be edited there too, with a preview. It's kept on each device separately.

## 1.17.3 (Dec 30, 2026)
- **Cities and ✨ Polish work in Tampermonkey.** A safety check compared messages against `window`, which is a stand-in inside Tampermonkey, so every city lookup and Polish request was ignored. It now checks the page's address instead. The iPhone and the Chrome add-on weren't affected by this.

## 1.17.2 (Dec 30, 2026)
- When city lookups keep failing, a short orange note under the city picker says how many failed and why the last one did (for example "rent.men answered 403", or the title of the page that came back instead of a profile). If the city finder isn't answering at all, it says that instead.

## 1.17.1 (Dec 27, 2026)
- **Cities fill in again.** When a profile lookup hit an error page, a sign-in or "checking your browser" page, or a redirect, the inbox saved a blank city for that person and never looked again. Now only real profile pages are saved, blank cities are retried once a day, and all the blanks saved before are retried once.
- The city is read from the "Current Location" box in more layouts, and from the page title as a fallback (advertisers' titles too).

## 1.17.0 (Dec 27, 2026)
- **Removed the photo hiding** added in 1.15.0 and 1.16.0: the blank page and the side tab are gone, and rent.men looks normal again. The script runs only on the messenger, as before.

## 1.16.0 (Dec 25, 2026)
- **The main site opens as a blank page.** Nothing of rent.men shows, instead of its layout with gray tiles, which looked like photos failing to load.
- **A small tab on the right edge** slides the blank page away and brings it back. It replaces the Show photos button.
- Once revealed, the site stays visible as you move between its pages. It's blank again when you tap the tab, switch apps or browser tabs, or lock the phone, and on every new visit.
- **Your own pages still show:** your profile, your photos and your settings. Settings pages that list other people, like who saw you or your buddy list, stay blank.

## 1.15.0 (Dec 23, 2026)
- **Discreet main site.** On rent.men itself (the grid and profiles, not the messenger), photos and videos are plain gray tiles from the moment the page loads. Names and other text stay.
- A **Show photos** button in the bottom-left corner shows them for the page you're on. They're covered again when you go to another page, press Back, switch apps or tabs, or lock the phone.

## 1.14.0 (Dec 21, 2026)
- **Connected to your Rentmen Archive.** Each conversation has a **📚 Full history** button that opens the archive straight to that person, with every message, not just the last 30 days. While searching, "Search older messages in the Archive" opens it too.
- The first time, paste your archive's link once; it's kept on this device only and is never in this code.
- The search box now says "Search names, cities or messages".

## 1.13.4 (Dec 21, 2026)
- The version number shows at the top of the inbox, next to "Last 30 days" (for example "v1.13.4"), so you can tell which version is running.

## 1.13.3 (Dec 21, 2026)
- ✨ Polish keeps short replies short: it adds only the small missing words, like "at" or "the", instead of filling in a whole sentence. "Yeah, end of the week." becomes "Yeah, at the end of the week."

## 1.13.2 (Dec 21, 2026)
- ✨ Polish uses the chat to fill in clipped replies: answering "When are you coming back to Chicago??" with "Yeah, end of the week." becomes "Yeah, I'll be back at the end of the week."
- Fixed: Polish (and message search) only counted messages Rentmen marks as type 1 as text, so the recent chat could be left out. Now every message that isn't a call, photo, video, GIF or map pin counts.

## 1.13.1 (Dec 17, 2026)
- **Automatic updates on iPhone.** The userscript now has update links to this repository, so the Userscripts app (or Tampermonkey) picks up each new version without saving the file again. The published build has an empty locations list; your saved cities stay on your device.

## 1.13.0 (Dec 17, 2026)
- **Open a chat from the Rentmen Archive.** The archive's "Message" button opens Rentmen with the inbox already showing that person's conversation, ready to reply. Works for any past conversation, not just the last 30 days.

## 1.12.0 (Dec 9, 2026)
- **Search finds words in messages**, not just names and cities. Type at least 2 letters and the list shows every chat from the last 30 days where that word was said, with the matching line highlighted under the name. Opening the chat outlines the matching messages.
- The first search loads each conversation once (a line above the list shows the progress); after that only new messages are fetched, so later searches are instant. The message text is kept on this device only.

## 1.11.4 (Dec 9, 2026)
- ✨ Polish now reads the **last 10 text messages** of the open chat along with your draft, so it knows what you're replying to and can pick the right missing word or punctuation. Only your draft is changed. Those recent messages (yours and theirs) are sent to Claude with each polish; this is always on.

## 1.11.3 (Dec 9, 2026)
- ✨ Polish works out which missing word you meant from the rest of the message, instead of guessing. "Yea, but what you like." in a teasing message becomes "Yeah, but that's what you like.", not a question. It no longer turns statements into questions unless they clearly are.

## 1.11.2 (Dec 9, 2026)
- ✨ Polish is better at **filling in missing words** ("what you like." → "what do you like?") and fixing a question that ends in a period, while still keeping slang and AAVE like "tryna", "ain't", "lemme" and "I'ma".
- Polish takes a little more care per message (Claude's effort raised from low to medium), so it can take a second or two longer.

## 1.11.1 (Dec 9, 2026)
- **✨ now polishes right in the reply box.** Type or paste your message, press ✨ (or Ctrl+Enter), and the cleaned-up version replaces it. **Undo** puts your original back. The separate panel on the right is gone.
- The first time, a small bar above the reply box asks for your Anthropic API key. "Change API key" appears after each polish.

## 1.11.0 (Dec 9, 2026)
- **✨ Polish:** a panel on the right of the inbox (computers) cleans up a message before you send it. Paste or type your draft (or tap "Take from reply box"), press **Polish** (or Ctrl+Enter), then **Use this** to drop the result into the reply box, or **Copy**.
  - Fixes typos, spelling, grammar and punctuation, and changes as little as possible.
  - Keeps a casual voice with slang and AAVE ("finna", "tryna", habitual "be" and so on are kept, never turned into formal English), and keeps your emojis, line breaks and flirtiness.
- Uses Claude (Opus 5.5) with **your own Anthropic API key**, pasted once into the panel. The key is saved only in the add-on's storage on that device and is never in the repository.
- The ✨ button next to 📎 opens or closes the panel; on phones it slides up from the bottom. Open or closed is remembered.

## 1.10.6 (Dec 9, 2026)
- **Enter sends on every computer now, touchscreen laptops included.** 1.9.2 decided "computer or phone" from the touchscreen and mouse, and some Windows touchscreen laptops report themselves like a phone, so Enter kept adding a line there. Now only real phones (iPhone, Android phones) keep return-adds-a-line; everywhere else Enter sends and Shift+Enter adds a line.

## 1.10.5 (Dec 9, 2026)
- **Fixed false Platinum tags.** The old check compared how often words like "platinum" appeared across profile pages, and one unusual page made every profile look Platinum. Now:
  - Advertiser vs. client comes from the profile's page title ("Male Escort…" vs. "Looking for…").
  - A tag is shown only when the label sits on its own on the page (PREMIUM for clients, GOLD/PLATINUM for advertisers); words in menus, links or descriptions don't count.
  - "Inactive" only for advertisers this version has itself seen with Gold/Platinum before. The old tier history is discarded.
- Clients' **Member Since** date is used for account age when the profile shows it, instead of the estimate.

## 1.10.4 (Dec 9, 2026)
- No more "Extension context invalidated" error when the add-on is reloaded while a Rentmen tab is open. (Refresh the tab after reloading to get the new version running.)

## 1.10.3 (Dec 9, 2026)
- Computers: the inbox panel now **stays open by default**. The **⇤ Auto-hide** button at the top of the panel turns on the slide-away drawer (replaces the 📌 pin, which worked the other way around).

## 1.10.2 (Dec 9, 2026)
- **Unread chats stand out:** tinted background, a teal bar on the left, bold name and text, and a dot. Read chats are dimmer.
- Unread now also counts messages that arrived since you last opened the chat in this inbox, even when Rentmen already treats them as read (for example because its own messenger in the background opened them). The first time it runs, everything already there counts as read.

## 1.10.1 (Dec 9, 2026)
- "Flag" is now **Save**: ☆ Save / ⭐ Saved in the conversation header, "⭐ Save for later" when you tap a message, and a **⭐ Saved** filter in the list. Teal and gold instead of warning orange. Everything you flagged before is still there as saved.

## 1.10.0 (Dec 9, 2026)
- **Emojis:** a row of favorites (flirty ones plus the most common) sits just above the reply box. Click one to put it where your cursor is.
- **😀 More** opens an emoji drawer with Recent, Flirty, Faces, Hearts, Hands, Travel, Food and Other. Recent remembers the ones you use on this device. Esc or Close shuts it.

## 1.9.2 (Dec 9, 2026)
- **Enter sends, Shift+Enter adds a new line** on every computer, including touchscreen laptops and tablets with a mouse or trackpad (before, a touchscreen made Enter add a line instead).
- Phones with only the on-screen keyboard: return still adds a line and the Send button sends, since there's no Shift+Enter there.

## 1.9.1 (Dec 5, 2026)
- Gray **Inactive** tag for advertisers whose Gold/Platinum subscription has lapsed: anyone the inbox has seen with Gold or Platinum before, or whose profile has advertiser-only details (incall/outcall), but who has no tier now.

## 1.9.0 (Dec 5, 2026)
- **Line breaks survive pasting.** Rentmen's own message box flattens pasted text into one line. The add-on now remembers what you pasted there and puts the line and paragraph breaks back as the message is sent.
- Inbox reply box: breaks pasted from Notes, Pages or Word (which use special separator characters) are turned into ordinary line breaks, and the box grows as you type or paste so you can see the paragraphs.
- Bold, italics and other rich formatting still can't be sent; Rentmen only takes plain text.

## 1.8.1 (Dec 4, 2026)
- Paid-member tags now tell clients from advertisers: red **Premium** (paying client), gold **Gold** and silver **Platinum** (advertiser tiers), read from the label on each profile page. The conversation header spells it out ("Premium client", "Gold advertiser").
- Profiles already checked are rechecked once to pick up the new labels.

## 1.8.0 (Dec 4, 2026)
- Computers: the inbox panel works like a **drawer**. Opening a conversation slides it away to the left, leaving a glowing bar on the edge. Hover over (or click) the bar to slide it back; it closes again when you pick a chat or move the mouse away.
- **📌** at the top of the panel keeps it open instead. Remembered between visits.

## 1.7.2 (Dec 4, 2026)
- Computers: drag the right edge of the inbox panel to make it wider or narrower. The width is remembered; double-click the edge to reset.

## 1.7.1 (Dec 4, 2026)
- Tap a person's **name** (in the list or at the top of a conversation) to open their profile; tap anywhere else on a row to open the chat. Always uses their current username, so renamed accounts still open correctly.
- Removed the separate "Profile" link.

## 1.7.0 (Dec 4, 2026)
- **📜 History:** sends the other person your old chat history as images, for when Rentmen has wiped their copy (it does when you change your password). Loads the whole conversation, lets you pick the date range, shows a preview of every image, and asks before sending. Uses Rentmen's normal photo sending.
- Photo sending was reorganized so both the 📎 button and History use the same steps.

## 1.6.0 (Dec 4, 2026)
Signals for telling serious clients from time-wasters, shown in the conversation header:
- **Online history:** when they were last online, and once a week of history builds up, how many of the last days they were on. The inbox records this itself each time it refreshes (Rentmen only reports the last time).
- **New account:** a "New acct" tag for accounts that look less than a month old, and an estimated "account made by" date. Estimated from account numbers and photo upload times across your contacts.
- **Chat length:** how long you've been chatting, total messages, and how many from each side. Counted the first time you open a conversation; the list shows the message count after that.
- All of this is saved on each device separately.

## 1.5.2 (Dec 4, 2026)
- **Premium** badge now comes from the PREMIUM tag on each person's profile page (the chat data doesn't include it). Profiles are rechecked weekly, one per second in the background.
- Removed "Copy info".

## 1.5.1 (Dec 4, 2026)
- First try at a premium badge, from the chat data (which turned out not to include it).
- "Copy info" in the conversation header, to check what Rentmen reports.
- Search box gets its own row on computers too, so the filter buttons fit.

## 1.5.0 (Dec 2, 2026)
- **Flag for later:** tap any message (or 🚩 Flag in a conversation's header) to flag it, with the city you'll follow up in and an optional note.
- **🚩 Flagged** filter lists every flagged conversation, even ones older than 30 days. Combine it with the city picker to see who to answer when you arrive somewhere.
- Flagged rows show the city and note; the flagged message is outlined in the conversation. "Done · remove flag" clears it.
- Flags are saved on each device separately.

## 1.4.1
- Removes hidden backslashes (like `was\.`) that come along when you paste text copied from Claude or other apps.

## 1.4.0 (Nov 19, 2026)
- Unread conversations are bold; read ones are slightly dimmer.
- "You:" reliably marks messages you sent last, from the moment the inbox opens.
- "Reply" tag when the other person messaged last.
- New **Needs reply** filter next to Unread.
- Photos Rentmen has removed show "Photo no longer available".

## 1.3.1 (Nov 18, 2026)
- Rentmen's `<br />` tags display as real line breaks.
- Phones: return adds a new line; tap Send to send. Computers: Enter sends, Shift+Enter adds a line.

## 1.3.0 (Nov 18, 2026)
- Phone alerts through ntfy from the always-on device: "New message · name · city", every 30 seconds, never message text. "Alerts paused" notice if the site can't be reached.

## 1.2.0 (Nov 18, 2026)
- Photos display as images; tap for full size.
- 📎 sends a JPG/PNG through Rentmen's photo upload; large photos are shrunk first.

## 1.1.1 (Nov 18, 2026)
- Removed "Delete chat" to prevent accidental deletion. Unsend remains.

## 1.1.0 (Nov 17, 2026)
- Unsend your own messages.
- Replies now notify Rentmen's live chat and trigger the recipient's push alert, like Rentmen's own messenger.
- (Briefly) Delete chat.

## 1.0.3 (Nov 17, 2026)
- Apostrophes and other coded characters display correctly.
- 16px reply box so iPhone doesn't zoom and cut off the screen.

## iPhone version (Nov 16, 2026)
- Safari userscript build for the Userscripts app.

## 1.0.2 (Nov 16, 2026)
- "Rentmen view" fully hides the inbox.

## 1.0.1 (Nov 16, 2026)
- List fills in while loading; refresh checks only the newest pages; header button for Rentmen view.

## 1.0.0 (Nov 16, 2026)
- First version: last 30 days, profile cities, search, city and Unread filters, read and reply.
