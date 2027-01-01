ITADORI ASSISTANT - REPLACEMENT FILES

Copy every file in this ZIP to the matching relative path in your bot root.
Allow overwrite/replace when prompted. Do NOT replace the database directory or any session files.

Files included:
- config.js
- src/lib/data/database.js
- src/lib/core/app-config.js (new)
- src/lib/core/media.js
- plugins/main/menu.js
- plugins/main/allmenu.js
- plugins/owner/setmenu.js
- plugins/owner/setthumb.js

What changed:
1. Central menu variant configuration is read from database/main/settings.json.
2. setmenu saves immediately, verifies the saved value, and reports failures.
3. Menu variants 2 and 3 now have their own menu rendering paths; V1 native flow/audio, V4 media-light, V5 RichMenu remain.
4. Feature banner pool is database-overridable through .setthumb feature <url>, supports list/reset, and has a 20-image limit.
5. Random feature banners avoid repeating the immediately previous image when multiple images are configured.
6. Existing media cache remains bounded with TTL/LRU; downloader/content-specific thumbnails are not randomized.
7. Database default settings now include menuVariant: 1 without replacing existing settings.

Install:
- Stop the bot.
- Copy the files to their exact relative paths, replacing existing files.
- Start the bot again.
- Run .setmenu 1 through .setmenu 5 to select a menu style.
- Run .setthumb to inspect media settings.
- Add banner pool entries with .setthumb feature https://your-image-url.jpg
- Run .setthumb feature list to view the pool; .setthumb feature reset restores config defaults.

Validation performed:
- node --check on every changed JavaScript file.
- app-config smoke test for default and persisted menu variant.

Note:
TikTok notifier baseline/retry and 15-minute scheduler logic were already present in the supplied backup, so those files were not unnecessarily replaced. This patch does not include database contents, credentials, or WhatsApp session files.
