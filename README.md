<img align="right" src="https://visitor-badge.laobi.icu/badge?page_id=nihalawasthi.Extension-Shortlist-Highlighter">

# Shortlist Highlighter

Shortlist Highlighter is a Gmail browser extension that scans your inbox for keyword matches and highlights important emails automatically.

## What It Does

- Always runs on Gmail without manual activation.
- Highlights emails by keyword with per-keyword colors.
- Supports keyword tags for better organization.
- Supports temporary keyword disable using no-color mode.
- Scans attachment names and available preview metadata.
- Handles formatted email text using normalization so styled content can still match.
- Includes quick pause and resume controls.

## Key Features

- Automatic Gmail scanning on page load and dynamic updates.
- Keyword management from popup.
- Optional tag field per keyword.
- Per-keyword color selection.
- No-color toggle per keyword.
- Attachment-aware matching.
- Case-insensitive matching.
- Real-time updates when keywords change.

## Installation

1. Open `chrome://extensions/`.
2. Enable Developer Mode.
3. Click Load unpacked.
4. Select this project folder.
5. Pin the extension to your toolbar if needed.

## How To Use

1. Open the extension popup.
2. Add a keyword and optional tag.
3. Choose a color per keyword.
4. Open Gmail inbox.
5. Matched emails are highlighted automatically.
6. Use Pause when you want to temporarily stop highlighting.

## Matching Logic

- Email subject and visible row content are scanned.
- Text is normalized to improve matching across styled/fragmented HTML.
- Compact matching helps with split words due to formatting spans.
- Attachment filenames and available attachment labels are scanned.

## Supported Content

- Email subject text.
- Email row preview text.
- Attachment names.
- Attachment labels/metadata visible in Gmail.

## Project Structure

- `manifest.json`: Extension manifest and permissions.
- `popup.html`: Popup UI.
- `popup.js`: Popup logic for keywords, tags, colors, and toggle states.
- `content-script.js`: Gmail scanning and highlighting engine.
- `styles.css`: Highlight styles.
- `service-worker.js`: Install/bootstrap behavior.
- `public/icon-16.png`, `public/icon-48.png`, `public/icon-128.png`: Extension icons.

## Permissions

- `storage`: Persist keywords, tags, colors, and states.
- `activeTab`: Tab interactions for updates.
- `https://mail.google.com/*`: Gmail page access for content script.

## Troubleshooting

### Icons not loading

- Make sure icon files are real PNG files, not renamed JPG files.
- Reload extension in `chrome://extensions`.

### No emails getting highlighted

- Ensure extension is not paused.
- Confirm keyword color is not set to no-color.
- Reload Gmail tab once.
- Open DevTools Console and check logs from `content-script.js`.

### Attachment matches missing

- Gmail exposes only attachment metadata/labels in list view.
- Full file body scanning is limited by browser extension access and Gmail UI exposure.

## Version

v2.2

## License

MIT
