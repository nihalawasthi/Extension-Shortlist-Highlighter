const DEFAULT_COLOR = '#fbc02d';
const PRESET_COLORS = [
  '#fbc02d', '#43a047', '#1e88e5', '#d81b60', '#ef6c00', '#8e24aa',
  '#00897b', '#6d4c41', '#546e7a', '#f4511e', '#3949ab', '#c0ca33'
];
let openColorSelectorIndex = null;

// Load on page load
window.addEventListener('DOMContentLoaded', init);

// Event listeners
document.getElementById('addBtn').addEventListener('click', addKeyword);
document.getElementById('keywordInput').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addKeyword();
});
document.getElementById('tagInput').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addKeyword();
});
document.getElementById('pauseBtn').addEventListener('click', togglePause);

// Initialize popup
async function init() {
  await loadPauseState();
  await loadKeywords();
  await broadcastKeywordsUpdated();
}

// Load pause state from storage
async function loadPauseState() {
  const data = await chrome.storage.sync.get(['isPaused']);
  const isPaused = data.isPaused || false;
  updatePauseButton(isPaused);
}

// Update pause button and UI state
function updatePauseButton(isPaused) {
  const pauseBtn = document.getElementById('pauseBtn');
  const statusText = document.getElementById('statusText');
  const disabledOverlay = document.getElementById('disabledOverlay');
  const keywordInput = document.getElementById('keywordInput');
  const tagInput = document.getElementById('tagInput');
  const addBtn = document.getElementById('addBtn');
  
  if (isPaused) {
    pauseBtn.textContent = '▶ Resume';
    pauseBtn.classList.add('paused');
    statusText.textContent = 'Paused';
    statusText.style.color = '#ff6b6b';
    disabledOverlay.classList.add('show');
    keywordInput.disabled = true;
    tagInput.disabled = true;
    addBtn.disabled = true;
  } else {
    pauseBtn.textContent = '⏸ Pause';
    pauseBtn.classList.remove('paused');
    statusText.textContent = 'Active';
    statusText.style.color = '#4ade80';
    disabledOverlay.classList.remove('show');
    keywordInput.disabled = false;
    tagInput.disabled = false;
    addBtn.disabled = false;
  }
}

// Toggle pause state
async function togglePause() {
  const data = await chrome.storage.sync.get(['isPaused']);
  const newState = !(data.isPaused || false);
  
  await chrome.storage.sync.set({ isPaused: newState });
  updatePauseButton(newState);
  
  // Notify content script of pause state change
  const tabs = await chrome.tabs.query({ url: 'https://mail.google.com/*' });
  tabs.forEach(tab => {
    chrome.tabs.sendMessage(tab.id, { action: 'pauseStateChanged', isPaused: newState }).catch(() => {});
  });
}

function normalizeKeywordRecords(items) {
  return (items || []).map((item) => {
    if (typeof item === 'string') {
      return { keyword: item, tag: '', color: DEFAULT_COLOR };
    }

    return {
      keyword: (item.keyword || '').trim(),
      tag: item.tag || '',
      color: item.color || DEFAULT_COLOR,
      lastColor: item.lastColor || item.color || DEFAULT_COLOR
    };
  }).filter((item) => item.keyword);
}

function toKeywordPayload(items) {
  return items.map((item) => ({
    keyword: item.keyword,
    tag: item.tag || '',
    color: item.color || DEFAULT_COLOR,
    lastColor: item.lastColor || item.color || DEFAULT_COLOR
  }));
}

function getVisibleColor(item) {
  if (!item || item.color === 'none') {
    return item && item.lastColor ? item.lastColor : DEFAULT_COLOR;
  }
  return item.color || DEFAULT_COLOR;
}

function isValidHexColor(value) {
  return /^#[0-9a-f]{6}$/i.test(value);
}

async function broadcastKeywordsUpdated() {
  const data = await chrome.storage.sync.get(['keywords']);
  const keywords = normalizeKeywordRecords(data.keywords || []);
  const payload = toKeywordPayload(keywords);

  const tabs = await chrome.tabs.query({ url: 'https://mail.google.com/*' });
  tabs.forEach((tab) => {
    chrome.tabs.sendMessage(tab.id, { action: 'keywordsUpdated', keywords: payload }).catch(() => {});
    chrome.tabs.sendMessage(tab.id, { action: 'forceHighlight' }).catch(() => {});
  });
}

// Load and display keywords
async function loadKeywords() {
  const data = await chrome.storage.sync.get(['keywords']);
  const keywords = normalizeKeywordRecords(data.keywords || []);
  displayKeywords(keywords);
}

// Display keywords in the list
function displayKeywords(keywords) {
  const list = document.getElementById('keywordsList');
  const count = document.getElementById('keywordCount');
  
  list.innerHTML = '';
  count.textContent = keywords.length;
  
  if (keywords.length === 0) {
    list.innerHTML = '<div class="empty-state">No keywords yet. Add one to highlight emails!</div>';
    return;
  }
  
  keywords.forEach((item, index) => {
    const keyword = item.keyword;
    const tag = item.tag || '';
    const color = item.color || DEFAULT_COLOR;
    const visibleColor = getVisibleColor(item);
    const isEnabled = color !== 'none';
    
    const itemDiv = document.createElement('div');
    itemDiv.className = 'keyword-item';
    
    const infoDiv = document.createElement('div');
    infoDiv.className = 'keyword-info';

    const mainRow = document.createElement('div');
    mainRow.className = 'keyword-main-row';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.className = 'keyword-radio';
    radio.id = `value-${index}`;
    radio.name = `value-radio-${index}`;
    radio.value = `value-${index}`;
    radio.checked = isEnabled;
    radio.style.accentColor = visibleColor;
    radio.title = 'Pick highlight color';
    radio.addEventListener('click', (e) => {
      e.preventDefault();
      openColorSelectorIndex = openColorSelectorIndex === index ? null : index;
      displayKeywords(keywords);
    });
    mainRow.appendChild(radio);
    
    const keywordSpan = document.createElement('div');
    keywordSpan.className = 'keyword-name';
    keywordSpan.textContent = keyword;
    keywordSpan.title = 'Pick highlight color';

    keywordSpan.addEventListener('click', () => {
      openColorSelectorIndex = openColorSelectorIndex === index ? null : index;
      displayKeywords(keywords);
    });

    mainRow.appendChild(keywordSpan);
    infoDiv.appendChild(mainRow);

    if (openColorSelectorIndex === index) {
      const selector = document.createElement('div');
      selector.className = 'color-selector';

      const grid = document.createElement('div');
      grid.className = 'color-grid';

      PRESET_COLORS.forEach((preset) => {
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = 'color-swatch';
        swatch.style.backgroundColor = preset;
        swatch.title = preset;
        if (isEnabled && visibleColor.toLowerCase() === preset.toLowerCase()) {
          swatch.classList.add('selected');
        }
        swatch.addEventListener('click', async () => {
          openColorSelectorIndex = null;
          await updateKeywordColor(index, preset);
        });
        grid.appendChild(swatch);
      });

      selector.appendChild(grid);

      const customRow = document.createElement('div');
      customRow.className = 'color-custom-row';

      const customInput = document.createElement('input');
      customInput.type = 'text';
      customInput.placeholder = '#RRGGBB';
      customInput.value = visibleColor;

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'mini-btn';
      applyBtn.textContent = 'Apply';
      applyBtn.addEventListener('click', async () => {
        const value = customInput.value.trim();
        if (!isValidHexColor(value)) {
          showStatus('Use color like #1e88e5', 'error');
          return;
        }
        openColorSelectorIndex = null;
        await updateKeywordColor(index, value);
      });

      customInput.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
          const value = customInput.value.trim();
          if (!isValidHexColor(value)) {
            showStatus('Use color like #1e88e5', 'error');
            return;
          }
          openColorSelectorIndex = null;
          await updateKeywordColor(index, value);
        }
      });

      customRow.appendChild(customInput);
      customRow.appendChild(applyBtn);
      selector.appendChild(customRow);

      const noColorBtn = document.createElement('button');
      noColorBtn.type = 'button';
      noColorBtn.className = 'no-color-btn';
      noColorBtn.textContent = 'No color';
      noColorBtn.addEventListener('click', async () => {
        openColorSelectorIndex = null;
        await updateKeywordColor(index, 'none');
      });
      selector.appendChild(noColorBtn);

      infoDiv.appendChild(selector);
    }
    
    if (tag) {
      const tagSpan = document.createElement('div');
      tagSpan.className = 'keyword-tag';
      tagSpan.textContent = tag;
      infoDiv.appendChild(tagSpan);
    } else {
      const emptyTag = document.createElement('div');
      emptyTag.className = 'keyword-tag empty';
      emptyTag.textContent = 'No tag';
      infoDiv.appendChild(emptyTag);
    }
    
    const controls = document.createElement('div');
    controls.className = 'keyword-controls';


    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.dataset.index = index;
    deleteBtn.addEventListener('click', (e) => {
      deleteKeyword(parseInt(e.target.dataset.index));
    });
    
    itemDiv.appendChild(infoDiv);
    controls.appendChild(deleteBtn);
    itemDiv.appendChild(controls);
    list.appendChild(itemDiv);
  });
}

async function updateKeywordColor(index, color) {
  const data = await chrome.storage.sync.get(['keywords']);
  const keywords = normalizeKeywordRecords(data.keywords || []);

  if (!keywords[index]) {
    return;
  }

  const current = keywords[index];

  if (color === 'none') {
    if (current.color && current.color !== 'none') {
      current.lastColor = current.color;
    }
    current.color = 'none';
  } else {
    current.color = color;
    current.lastColor = color;
  }

  await chrome.storage.sync.set({ keywords });
  displayKeywords(keywords);
  await broadcastKeywordsUpdated();
}

// Add a new keyword
async function addKeyword() {
  const input = document.getElementById('keywordInput');
  const tagInput = document.getElementById('tagInput');
  const keyword = input.value.trim();
  const tag = tagInput.value.trim();
  const color = DEFAULT_COLOR;
  
  if (!keyword) {
    showStatus('Please enter a keyword', 'error');
    return;
  }
  
  // Get current keywords
  const data = await chrome.storage.sync.get(['keywords']);
  let keywords = normalizeKeywordRecords(data.keywords || []);
  
  // Check for duplicates
  if (keywords.some(k => {
    const existingKeyword = k.keyword;
    return existingKeyword.toLowerCase() === keyword.toLowerCase();
  })) {
    showStatus('This keyword already exists', 'error');
    return;
  }
  
  // Add new keyword with tag
  keywords.push({ keyword, tag, color, lastColor: color });
  
  // Save to storage
  await chrome.storage.sync.set({ keywords });
  
  // Notify content script to update highlighting
  await broadcastKeywordsUpdated();
  
  // Clear inputs and reload display
  input.value = '';
  tagInput.value = '';
  displayKeywords(keywords);
  showStatus(`"${keyword}" added${tag ? ` with tag "${tag}"` : ''}!`, 'success');
}

// Delete a keyword
async function deleteKeyword(index) {
  const data = await chrome.storage.sync.get(['keywords']);
  let keywords = normalizeKeywordRecords(data.keywords || []);
  
  const deletedItem = keywords.splice(index, 1)[0];
  const deletedKeyword = deletedItem.keyword;
  
  // Save to storage
  await chrome.storage.sync.set({ keywords });
  
  // Notify content script to update highlighting
  await broadcastKeywordsUpdated();
  
  // Reload display
  displayKeywords(keywords);
  showStatus(`"${deletedKeyword}" removed`, 'success');
}

// Show status message
function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = `status ${type}`;
  
  setTimeout(() => {
    status.className = 'status';
  }, 3000);
}

// Listen for storage changes to update UI in real-time if changed elsewhere
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync') {
    if (changes.keywords) {
      loadKeywords();
    }
    if (changes.isPaused) {
      updatePauseButton(changes.isPaused.newValue || false);
    }
  }
});
