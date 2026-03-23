// Shortlist Highlighter Service Worker

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Initialize default values
    chrome.storage.sync.get(['keywords'], (data) => {
      if (!data.keywords) {
        chrome.storage.sync.set({ keywords:[], isPaused: false });
      }
    });
  }
});
