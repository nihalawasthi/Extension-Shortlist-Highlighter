# Shortlist Highlighter

A Chrome/Edge web extension that automatically highlights emails in Gmail containing your specified keywords.

## Features

- ✨ **Always Active**: Once installed, the extension automatically highlights matching emails - no activation needed
- 🎯 **Add Keywords with Tags**: Easily add keywords through the extension popup, with optional tags for better organization
- 🌟 **Auto-Highlight**: Emails containing your keywords are automatically highlighted in yellow
- 📎 **Advanced Attachment Scanning**: Emails with attachments containing your keywords are also highlighted (scans filenames and preview text)
- ⏸ **Pause/Resume**: Pause the extension anytime with a single click, resume when ready
- 💾 **Cloud Sync**: Keywords are synced across your devices via Chrome sync
- 🔄 **Real-time Updates**: Highlighting updates instantly when keywords change

## Installation

### For Chrome/Chromium Browsers:

1. **Clone or download this repository**
2. Open `chrome://extensions/` in your browser
3. Enable **Developer Mode** (toggle in the top right corner)
4. Click **Load unpacked**
5. Navigate to this project folder and select it
6. The extension will be installed!

## How It Works

1. **Install the extension** using the steps above
2. **Click the extension icon** in your browser toolbar to open the popup
3. **Add keywords** you want to track - enter a keyword optionally add a tag for organization, then click "Add"
4. **Open Gmail** at `https://mail.google.com`
5. **View highlights** - emails containing your keywords will automatically be highlighted in yellow
6. **Pause anytime** - use the "Pause" button in the popup to temporarily disable highlighting

## Features Breakdown

### Popup Interface
The popup (accessed by clicking the extension icon) shows:
- **Status**: Whether the extension is Active or Paused
- **Pause/Resume Button**: Toggle highlighting on/off
- **Keywords Section**: Add new keywords and manage existing ones
- **Real-time Updates**: All changes apply instantly to Gmail

### Keyword Management
- Add unlimited keywords
- **Optional Tags**: Add a tag to each keyword for better organization (e.g., "invoice" tagged as "work" or "meeting" tagged as "urgent")
- View all your active keywords with their tags displayed
- Delete keywords you no longer need
- Case-insensitive matching with word boundaries

### Pause Functionality
- Click the **Pause** button to temporarily disable highlighting
- Extension status changes to red "Paused" indicator
- Click **Resume** to reactivate highlighting
- Pause state is saved and persists across sessions

## Files Overview

- **manifest.json** - Extension configuration (Manifest V3)
- **popup.html / popup.js** - Main extension interface for keyword management and pause control
- **content-script.js** - Gmail integration and email highlighting logic
- **styles.css** - Highlighting visual styles
- **service-worker.js** - Background service worker

## Highlighting Style

Emails with matching keywords are highlighted with:
- Yellow background (semi-transparent)
- Yellow left border
- Hover effect for enhanced visibility

## How Highlighting Works

The extension:
1. Monitors Gmail for new emails (watches DOM changes)
2. Checks each email's text content against your keywords
3. **Scans email attachments** - checks attachment filenames and previews for keywords
4. Applies highlighting class to matching emails
5. Updates in real-time as you add/remove keywords
6. Respects pause state - no highlighting when paused

### Attachment Scanning

- **Automatic scanning**: When an email has attachments, the extension automatically checks:
  - Attachment filenames for keyword matches
  - Attachment labels and aria-labels (accessibility text)
  - Attachment preview text (when available)
  - Attachment metadata and file data attributes
- **Enhanced detection**: Uses multiple strategies to find attachments across different Gmail layouts and themes
- **Example**: If your keyword is "important" and an email has an attachment named "important_document.pdf", that email will be highlighted
- **Works with**: PDFs, documents, images, spreadsheets and other files - as long as the filename or accessible metadata contains the keyword
- **No file download**: The extension scans only attachment data visible in Gmail, without downloading actual files
- **Case-insensitive**: Attachment names are matched case-insensitively just like email content

## Permissions

This extension requests:
- **storage**: To save your keywords and pause state
- **host_permissions**: Access to `https://mail.google.com/*` to inject highlighting code

## Troubleshooting

### Keywords not highlighting?
1. Make sure you've added keywords in the popup
2. Check that the extension is not paused (look for red "Paused" indicator)
3. Refresh Gmail to force a re-check
4. Check browser console (F12) for any errors

### Highlighting disappeared?
- Check if you accidentally paused the extension
- Verify keywords still exist in the popup
- Refresh the Gmail page

### Extension not working at all?
- Make sure you're on `https://mail.google.com`
- Check that JavaScript is enabled in your browser
- Reload the extension from `chrome://extensions`

### Attachments not being detected?
- Email attachments are scanned based on filenames and preview text shown by Gmail
- Some files may not show preview text due to Gmail's limitations
- Try searching for the keyword in the filename instead of the file content
- Refresh Gmail or reload the extension if attachment detection stops working

## Version

v2.1 - Enhanced attachment scanning & added keyword tags for better organization

## Supported Content

- ✅ Email subject lines
- ✅ Email body text  
- ✅ Attachment filenames
- ✅ Attachment preview text (when available)
- ⚠️ Full document content (limited by Gmail's preview support)

## License

MIT License - Feel free to modify and distribute as needed

## Support

For issues or feature requests, please verify:
1. Keywords are properly added in the popup
2. Extension is not paused (check the pause button status)
3. You're on the Gmail website (mail.google.com)
4. JavaScript is enabled in your browser
