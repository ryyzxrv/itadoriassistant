ITADORI ASSISTANT — REPLACEMENT FILES

ZIP CONTENTS ARE ALREADY AT PROJECT ROOT LEVEL.
Extract directly into the bot's project root (the folder containing index.js) and overwrite matching files.

Files:
- src/lib/core/menu-categories.js   (NEW shared category taxonomy, ordering, emoji and section grouping)
- src/lib/core/media.js             (database-backed feature banner pool + no immediate repeat)
- src/lib/core/command-ui.js        (shared presenter for migrated command cards)
- plugins/main/menu.js              (grouped category picker)
- plugins/main/allmenu.js           (same taxonomy/order and grouped picker)
- plugins/main/ping.js              (uses shared command presenter)
- plugins/main/sc.js                (uses shared command presenter and random banner pool)
- plugins/owner/setmenu.js          (persists menuVariant and commandUiVariant)
- plugins/owner/setthumb.js         (manages feature banner pool and regular thumbnail overrides)

IMPORTANT SCOPE:
- .setmenu persists one selected variant. The main menu and allmenu read menuVariant.
- .ping and .sc/.script are wired to the shared command presenter in this replacement.
- Other command plugins are NOT automatically migrated by this patch; they must call sendCommandCard() to adopt HTML/image/text variants. Do not assume every command is converted.
- V3 and V5 use the HTML rich-response transport for migrated command cards. This is not raw HTML sent as chat text.
- Download/content thumbnails are not redirected to the feature banner pool.

Banner commands:
- .setthumb feature list
- .setthumb feature https://example.com/banner.jpg
- .setthumb feature reset

Reset restores the default featureThumbs from config/settings by clearing the DB override.
No database or session files are included. Existing user/group/database/session data must be kept.

Validation performed:
- node --check on all changed JavaScript files
- taxonomy/order/grouping smoke test
- WhatsApp live transport was not exercised in this environment.
