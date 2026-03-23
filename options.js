// Load keywords from storage on page load
window.addEventListener('DOMContentLoaded', loadKeywords);

// Event listeners
document.getElementById('addBtn').addEventListener('click', addKeyword);
document.getElementById('keywordInput').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addKeyword();
});

// Load and display keywords
async function loadKeywords() {
  const data = await chrome.storage.sync.get(['keywords']);
  const keywords = data.keywords || [];
  displayKeywords(keywords);
}

// Display keywords in the list
function displayKeywords(keywords) {
  const list = document.getElementById('keywordsList');
  list.innerHTML = '';
  
  if (keywords.length === 0) {
    list.innerHTML = '<div class="empty-state">No keywords added yet. Add one to get started!</div>';
    return;
  }
  
  keywords.forEach((keyword, index) => {
    const item = document.createElement('div');
    item.className = 'keyword-item';
    item.innerHTML = `
      <span>${escapeHtml(keyword)}</span>
      <button class="delete-btn" onclick="deleteKeyword(${index})">Delete</button>
    `;
    list.appendChild(item);
  });
}

// Add a new keyword
async function addKeyword() {
  const input = document.getElementById('keywordInput');
  const keyword = input.value.trim();
  
  if (!keyword) {
    showStatus('Please enter a keyword', 'error');
    return;
  }
  
  // Get current keywords
  const data = await chrome.storage.sync.get(['keywords']);
  const keywords = data.keywords || [];
  
  // Check for duplicates
  if (keywords.includes(keyword)) {
    showStatus('This keyword already exists', 'error');
    return;
  }
  
  // Add new keyword
  keywords.push(keyword);
  
  // Save to storage
  await chrome.storage.sync.set({ keywords });
  
  // Clear input and reload display
  input.value = '';
  displayKeywords(keywords);
  showStatus(`"${keyword}" added successfully!`, 'success');
}

// Delete a keyword
async function deleteKeyword(index) {
  const data = await chrome.storage.sync.get(['keywords']);
  const keywords = data.keywords || [];
  const deleted = keywords.splice(index, 1)[0];
  
  // Save to storage
  await chrome.storage.sync.set({ keywords });
  
  // Reload display
  displayKeywords(keywords);
  showStatus(`"${deleted}" removed`, 'success');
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

// Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
