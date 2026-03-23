// Global state
const DEFAULT_COLOR = '#fbc02d';
let keywordRules = [];
let isPaused = false;
let highlightCheckTimer = null;
let highlightedEmails = new Map(); // emailId => color

// Get keywords from storage and highlight emails
async function init() {
  const data = await chrome.storage.sync.get(['keywords', 'isPaused']);
  let storedKeywords = data.keywords || [];
  isPaused = data.isPaused || false;

  keywordRules = normalizeKeywordRules(storedKeywords);

  console.log('[Shortlist] Initialized with keyword rules:', keywordRules, 'isPaused:', isPaused);
  
  // Aggressive initial highlighting at multiple intervals
  setTimeout(() => {
    if (!isPaused && keywordRules.length > 0) {
      highlightEmails();
    }
  }, 100);
  
  setTimeout(() => {
    if (!isPaused && keywordRules.length > 0) {
      highlightEmails();
    }
  }, 500);
  
  setTimeout(() => {
    if (!isPaused && keywordRules.length > 0) {
      highlightEmails();
    }
  }, 1500);
  
  // Monitor the DOM for changes and highlight emails
  const observer = new MutationObserver(() => {
    // Clear existing timer
    if (highlightCheckTimer) clearTimeout(highlightCheckTimer);
    
    // Debounce highlighting
    highlightCheckTimer = setTimeout(() => {
      if (!isPaused && keywordRules.length > 0) {
        highlightEmails();
      }
    }, 300);
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  // Periodic re-highlighting to catch any missed emails and maintain highlights
  setInterval(() => {
    if (!isPaused && keywordRules.length > 0) {
      highlightEmails();
    }
  }, 2000);
  
  // Setup listener for opened email detail views (to check attachments)
  setupDetailViewListener();
  
  console.log('[Shortlist] DOM observer and periodic highlighting started');
}

// Highlight emails containing keywords
function highlightEmails() {
  if (keywordRules.length === 0) {
    console.log('[Shortlist] No keywords to search');
    return;
  }

  console.log('[Shortlist] Running highlight check for rules:', keywordRules);
  
  // Find email rows
  let emailRows = findEmailRows();
  
  if (emailRows.length === 0) {
    console.warn('[Shortlist] No email rows found with any selector');
    return;
  }
  
  console.log('[Shortlist] Found', emailRows.length, 'email rows to check');
  let highlightedCount = 0;
  
  emailRows.forEach((row, index) => {
    try {
      // Generate a unique ID for this email row
      const emailId = generateEmailId(row);
      
      // Get all text from the row and its children
      let text = '';
      
      // Walk through all text nodes
      const walker = document.createTreeWalker(
        row,
        NodeFilter.SHOW_TEXT,
        null,
        false
      );
      
      let node;
      while (node = walker.nextNode()) {
        text += node.textContent + ' ';
      }
      
      if (!text.trim()) {
        text = row.textContent || '';
      }
      
      // Match email content even when sender formatting splits words.
      let matchedRule = findMatchingRule(text);
      
      // Also check attachments if email has any
      if (!matchedRule) {
        matchedRule = checkAttachmentsForKeywords(row);
      }

      // Always keep highlights on emails we've marked, they persist
      if (matchedRule || highlightedEmails.has(emailId)) {
        const color = matchedRule ? matchedRule.color : highlightedEmails.get(emailId);
        row.setAttribute('data-shortlist-highlighted', 'true');
        row.classList.add('keyword-highlighted');
        applyHighlightColor(row, color);
        highlightedEmails.set(emailId, color);
        highlightedCount++;
      }
    } catch (e) {
      console.error('[Shortlist] Error processing row:', e);
    }
  });
  
  console.log('[Shortlist] Highlighted', highlightedCount, 'out of', emailRows.length, 'emails');
}

function normalizeKeywordRules(items) {
  return (items || []).map((item) => {
    if (typeof item === 'string') {
      return { keyword: item.trim(), color: DEFAULT_COLOR };
    }

    return {
      keyword: (item.keyword || '').trim(),
      color: item.color || DEFAULT_COLOR
    };
  }).filter((item) => item.keyword);
}

function normalizeForMatch(value) {
  return (value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactForMatch(value) {
  return normalizeForMatch(value).replace(/[^a-z0-9]+/gi, '');
}

function findMatchingRule(text) {
  const normalizedText = normalizeForMatch(text);
  const compactText = compactForMatch(text);

  for (const rule of keywordRules) {
    if (rule.color === 'none') {
      continue;
    }

    const normalizedKeyword = normalizeForMatch(rule.keyword);
    const compactKeyword = compactForMatch(rule.keyword);

    if (normalizedKeyword && normalizedText.includes(normalizedKeyword)) {
      return rule;
    }

    if (compactKeyword && compactText.includes(compactKeyword)) {
      return rule;
    }
  }

  return null;
}

function hexToRgba(hex, alpha) {
  if (!hex || hex === 'none') {
    return `rgba(251, 192, 45, ${alpha})`;
  }

  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((ch) => ch + ch).join('')
    : clean;

  const r = parseInt(full.substring(0, 2), 16);
  const g = parseInt(full.substring(2, 4), 16);
  const b = parseInt(full.substring(4, 6), 16);

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyHighlightColor(row, color) {
  const base = color && color !== 'none' ? color : DEFAULT_COLOR;
  row.style.setProperty('--shortlist-highlight-accent', base);
  row.style.setProperty('--shortlist-highlight-bg', hexToRgba(base, 0.22));
  row.style.setProperty('--shortlist-highlight-bg-hover', hexToRgba(base, 0.32));
}

// Generate a unique ID for an email based on its attributes and content
function generateEmailId(row) {
  // Try to get email identifiers from the row
  const draggableId = row.getAttribute('data-draggable-id') || '';
  const messageId = row.getAttribute('data-message-id') || '';
  const legacyThreadId = row.getAttribute('data-legacy-thread-id') || '';
  const threadPermId = row.getAttribute('data-thread-perm-id') || '';
  
  if (draggableId) return draggableId;
  if (messageId) return messageId;
  if (legacyThreadId) return legacyThreadId;
  if (threadPermId) return threadPermId;
  
  // Fallback: hash first part of text content
  let text = row.textContent || '';
  text = text.substring(0, 150).replace(/\s+/g, ' ').trim();
  return 'text_' + text;
}

// Check if text matches any keyword
// Check if attached documents contain keywords
function checkAttachmentsForKeywords(row) {
  try {
    // Strategy 1: Look for attachment badges/labels in the row
    const attachmentLabels = row.querySelectorAll('[aria-label*="attachment"], [aria-label*="Attachment"], [aria-label*="file"], [data-attid]');
    
    console.log('[Shortlist] Checking row for attachments, found:', attachmentLabels.length);
    
    if (attachmentLabels.length > 0) {
      return checkAttachmentElements(row);
    }
    
    // Strategy 2: Look for attachment icons or indicators via classes
    const attachmentIndicators = row.querySelectorAll('.aVW, .g8, [role="img"][aria-label*="attach"], .nvO');
    
    if (attachmentIndicators.length > 0) {
      console.log('[Shortlist] Found attachment indicators:', attachmentIndicators.length);
      return checkAttachmentElements(row);
    }
    
    // Strategy 3: Check if row text contains attachment-related keywords
    const rowText = row.textContent || '';
    if (rowText.toLowerCase().includes('attachment') || rowText.toLowerCase().includes('file') || rowText.includes('📎')) {
      console.log('[Shortlist] Row contains attachment indicators, checking deeper');
      return checkAttachmentElements(row);
    }
    
    return false;
  } catch (e) {
    console.error('[Shortlist] Error checking attachments:', e);
    return false;
  }
}

// Check attachment elements for keywords
function checkAttachmentElements(container) {
  try {
    // Find all elements that might be attachments
    const potentialAttachments = [];
    
    // Method 1: Look for aria-label with attachment mentions
    const ariaLabelElements = container.querySelectorAll('[aria-label*="attachment"], [aria-label*="Attachment"], [aria-label*="file"], [aria-label*="File"], [aria-label*="pdf"], [aria-label*="PDF"], [aria-label*="doc"], [aria-label*="Doc"]');
    potentialAttachments.push(...Array.from(ariaLabelElements));
    
    // Method 2: Look for data attributes used by Gmail for attachments
    const dataAttidElements = container.querySelectorAll('[data-attid], [data-attachment-index]');
    potentialAttachments.push(...Array.from(dataAttidElements));
    
    // Method 3: Look for specific Gmail attachment classes
    const attachmentClasses = container.querySelectorAll('.aVW, .g8, .a7, .aZo, [role="button"] .g8');
    potentialAttachments.push(...Array.from(attachmentClasses));
    
    // Method 4: Look for any element with download or file-related aria labels
    const downloadElements = container.querySelectorAll('[aria-label*="Download"], [aria-label*="download"]');
    potentialAttachments.push(...Array.from(downloadElements));
    
    console.log('[Shortlist] Found potential attachment elements:', potentialAttachments.length);
    
    // Deduplicate
    const seen = new Set();
    const uniqueAttachments = [];
    for (const att of potentialAttachments) {
      if (!seen.has(att)) {
        seen.add(att);
        uniqueAttachments.push(att);
      }
    }
    
    // Check all unique attachments
    for (const attachment of uniqueAttachments) {
      // Get text from the attachment and its children
      let attachmentText = '';
      
      // Try aria-label first (most reliable)
      const ariaLabel = attachment.getAttribute('aria-label');
      if (ariaLabel) {
        attachmentText = ariaLabel;
      }
      
      // Also get text content
      attachmentText += ' ' + (attachment.textContent || '');
      
      // Also check title and other attributes
      const title = attachment.getAttribute('title');
      if (title) {
        attachmentText += ' ' + title;
      }
      
      const dataFilename = attachment.getAttribute('data-filename');
      if (dataFilename) {
        attachmentText += ' ' + dataFilename;
      }
      
      console.log('[Shortlist] Checking attachment text:', attachmentText.substring(0, 100));
      
      const matchedRule = findMatchingRule(attachmentText);
      if (matchedRule) {
        console.log('[Shortlist] ✓ Match found in attachment:', matchedRule.keyword, 'in', attachmentText.substring(0, 100));
        return matchedRule;
      }
    }
    
    return null;
  } catch (e) {
    console.error('[Shortlist] Error processing attachments:', e);
    return null;
  }
}

// When an email is opened in detail view, check attachment contents
function setupDetailViewListener() {
  // Watch for when user opens an email
  const detailObserver = new MutationObserver(() => {
    // Check if we're in an opened email detail view
    const emailDetailContainer = document.querySelector('[role="main"] [role="presentation"]');
    
    if (emailDetailContainer) {
      checkDetailViewAttachments(emailDetailContainer);
    }
  });
  
  // Observe for detail view changes
  const mainArea = document.querySelector('[role="main"]');
  if (mainArea) {
    detailObserver.observe(mainArea, {
      childList: true,
      subtree: true
    });
  }
}

// Check attachments in the detail/opened email view
function checkDetailViewAttachments(container) {
  try {
    // Find the attachments section in the email detail view
    const attachmentSection = container.querySelector('.aVW, .aG5, [aria-label="Attachments"], .a13');
    
    if (!attachmentSection) return;
    
    // Find all attachment items
    const attachments = attachmentSection.querySelectorAll('[data-attid], .aZo, [role="button"]');
    
    for (const attachment of attachments) {
      const attachmentText = attachment.textContent || '';
      
      const matchedRule = findMatchingRule(attachmentText);
      if (matchedRule) {
        console.log('[Shortlist] ✓ Match found in detail view attachment:', matchedRule.keyword);
        return matchedRule;
      }
      
      // Try to get preview text
      const previewElements = attachment.querySelectorAll('.aG5, .Ej');
      for (const preview of previewElements) {
        const previewText = preview.textContent || '';
        const previewRule = findMatchingRule(previewText);
        if (previewRule) {
          return previewRule;
        }
      }
    }
  } catch (e) {
    console.error('[Shortlist] Error checking detail view attachments:', e);
  }

  return null;
}

// Find email rows using multiple strategies
function findEmailRows() {
  let rows = [];

  const mainArea = document.querySelector('[role="main"]') || document;

  // Strategy 1: Gmail classic inbox rows (table rows)
  rows = Array.from(mainArea.querySelectorAll('tr.zA'));
  if (rows.length > 0) {
    console.log('[Shortlist] Found rows via tr.zA:', rows.length);
    return rows;
  }

  // Strategy 2: Gmail rows with thread id attributes
  rows = Array.from(mainArea.querySelectorAll('tr[data-legacy-thread-id], tr[data-thread-perm-id]'));
  if (rows.length > 0) {
    console.log('[Shortlist] Found rows via legacy thread attrs:', rows.length);
    return rows;
  }
  
  // Strategy 3: data-draggable-id with thread
  rows = Array.from(mainArea.querySelectorAll('[data-draggable-id*="thread"]'));
  if (rows.length > 0) {
    console.log('[Shortlist] Found rows via data-draggable-id thread:', rows.length);
    return rows;
  }
  
  // Strategy 4: Any data-draggable-id
  rows = Array.from(mainArea.querySelectorAll('[data-draggable-id]'));
  if (rows.length > 0) {
    console.log('[Shortlist] Found rows via generic data-draggable-id:', rows.length);
    return rows;
  }
  
  // Strategy 5: role=row with message/thread attributes
  rows = Array.from(mainArea.querySelectorAll('[role="row"][data-message-id], [role="row"][data-legacy-thread-id], [role="row"][data-thread-perm-id]'));
  if (rows.length > 0) {
    console.log('[Shortlist] Found rows via role=row with ids:', rows.length);
    return rows;
  }
  
  // Strategy 6: All role=row elements (filtered for email-like rows)
  let allRows = Array.from(mainArea.querySelectorAll('[role="row"]'));
  rows = allRows.filter(r => {
    const height = r.offsetHeight;
    const text = r.textContent.trim();
    // Email rows have reasonable height/content and are not pure headers/toolbars.
    const hasCheckbox = !!r.querySelector('div[role="checkbox"], input[type="checkbox"]');
    return height > 15 && text.length > 5 && (hasCheckbox || /\b(AM|PM|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/i.test(text));
  });
  
  if (rows.length > 5) {
    console.log('[Shortlist] Found rows via filtered role=row:', rows.length);
    return rows;
  }
  
  // Strategy 7: Gmail specific class patterns (div/tr)
  rows = Array.from(mainArea.querySelectorAll('.zA, tr[class*="zA"], div[class*="zA"]'));
  if (rows.length > 0) {
    console.log('[Shortlist] Found rows via Gmail class:', rows.length);
    return rows;
  }
  
  // Strategy 8: Look for divs with role=button that look like emails
  rows = Array.from(mainArea.querySelectorAll('div[role="button"]'));
  rows = rows.filter(r => {
    const text = r.textContent;
    // Check for email-like content: email address, date, or time
    return text.includes('@') || 
           text.match(/\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i) || 
           text.match(/\d{1,2}:\d{2}/) ||
           text.length > 30;
  });
  
  if (rows.length > 0) {
    console.log('[Shortlist] Found rows via role=button filter:', rows.length);
    return rows;
  }
  
  // Strategy 9: Last-resort fallback in main content area.
  rows = Array.from(mainArea.querySelectorAll('tr, [role="row"], [data-draggable-id], div[role="button"]'));
  rows = rows.filter(r => {
    const text = (r.textContent || '').trim();
    return r.offsetHeight > 10 && text.length > 10;
  });
  if (rows.length > 0) {
    console.log('[Shortlist] Found rows via fallback main area:', rows.length);
    return rows;
  }
  
  return [];
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[Shortlist] Message received:', request.action);
  
  if (request.action === 'keywordsUpdated') {
    keywordRules = normalizeKeywordRules(request.keywords || []);
    highlightedEmails.clear();
    document.querySelectorAll('.keyword-highlighted').forEach((row) => {
      row.classList.remove('keyword-highlighted');
      row.removeAttribute('data-shortlist-highlighted');
      row.style.removeProperty('--shortlist-highlight-accent');
      row.style.removeProperty('--shortlist-highlight-bg');
      row.style.removeProperty('--shortlist-highlight-bg-hover');
    });

    console.log('[Shortlist] Keywords updated to rules:', keywordRules);
    if (!isPaused) {
      highlightEmails();
    }
    sendResponse({ status: 'keywords updated' });
  } else if (request.action === 'pauseStateChanged') {
    isPaused = request.isPaused;
    console.log('[Shortlist] Pause state changed to:', isPaused);
    
    const allHighlighted = document.querySelectorAll('.keyword-highlighted');
    if (isPaused) {
      allHighlighted.forEach(row => {
        row.classList.remove('keyword-highlighted');
      });
      console.log('[Shortlist] Removed', allHighlighted.length, 'highlights');
    } else {
      if (keywordRules.length > 0) {
        highlightEmails();
      }
    }
    sendResponse({ status: 'pause state updated' });
  } else if (request.action === 'forceHighlight') {
    console.log('[Shortlist] Force highlight requested');
    if (!isPaused && keywordRules.length > 0) {
      highlightEmails();
    }
    sendResponse({ status: 'highlight forced' });
  }
});

// Start the extension
init();

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync') {
    if (changes.keywords) {
      let storedKeywords = changes.keywords.newValue || [];

      keywordRules = normalizeKeywordRules(storedKeywords);
      console.log('[Shortlist] Storage: Keywords changed to rules:', keywordRules);
      if (!isPaused && keywordRules.length > 0) {
        highlightEmails();
      }
    }
    if (changes.isPaused) {
      isPaused = changes.isPaused.newValue || false;
      console.log('[Shortlist] Storage: Pause state changed to:', isPaused);
      
      if (isPaused) {
        document.querySelectorAll('.keyword-highlighted').forEach(row => {
          row.classList.remove('keyword-highlighted');
          row.style.removeProperty('--shortlist-highlight-accent');
          row.style.removeProperty('--shortlist-highlight-bg');
          row.style.removeProperty('--shortlist-highlight-bg-hover');
        });
      } else {
        if (keywordRules.length > 0) {
          highlightEmails();
        }
      }
    }
  }
});

console.log('[Shortlist] Content script loaded');
