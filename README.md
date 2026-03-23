[![Version](https://badgen.net/badge/Version/v1.0.0/:color?icon=github)](https://github.com/)
[![Visitors](https://visitor-badge.laobi.icu/badge?page_id=nihalawasthi.Extension-Shortlist-Highlighter)](https://github.com/)

# Shortlist Highlighter

Shortlist Highlighter is a Chrome extension for Gmail that automatically scans your inbox and highlights important emails based on custom keywords.

---

## Features

### Automatic Gmail Scanning
- Runs continuously without manual activation
- Detects new emails dynamically

### Keyword-Based Highlighting
- Highlight emails using custom keywords
- Assign unique colors per keyword

### Tag Support
- Add optional tags to organize keywords

### Custom Color Control
- Choose highlight colors individually

### No-Color Mode
- Temporarily disable highlighting for specific keywords

### Attachment-Aware Matching
- Scans attachment names and visible metadata

### Smart Text Matching
- Case-insensitive matching
- Handles formatted and fragmented Gmail text

### Quick Controls
- Pause and resume highlighting anytime

---

## Installation

1. Open Chrome and go to:
   `chrome://extensions/`
2. Enable Developer Mode (top right)
3. Click "Load unpacked"
4. Select the project folder
5. (Optional) Pin the extension to your toolbar

---

## How to Use

1. Open the extension popup
2. Add a keyword (and optional tag)
3. Select a highlight color
4. Open your Gmail inbox
5. Matching emails will be highlighted automatically
6. Use "Pause" to temporarily disable highlighting

---

## Matching Logic

The extension scans and matches against:

- Email subject lines
- Email preview/snippet text
- Attachment filenames
- Visible attachment labels/metadata

### Additional Handling
- Text normalization for styled or split HTML content
- Matching across fragmented words caused by Gmail formatting
- Case-insensitive comparisons

---

## Supported Content

- Email subject text  
- Email preview text  
- Attachment names  
- Attachment metadata (visible in Gmail)

---

## Permissions

| Permission | Purpose |
|------------|--------|
| `storage` | Save keywords, tags, colors, and settings |
| `activeTab` | Interact with the current Gmail tab |
| `https://mail.google.com/*` | Access Gmail content for highlighting |

---

## Author

Nihal Awasthi
