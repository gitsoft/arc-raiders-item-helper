// ARIH Application Logic
console.log('ARIH System Initialized');

// DOM Elements
const searchInput = document.getElementById('search-input');
const resultsArea = document.getElementById('results-area');

// State
let itemsDatabase = [];
let debounceTimer;

// SECURITY: Escape HTML characters
function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// SECURITY: Sanitize URL (allow http/https only)
function sanitizeUrl(url) {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return escapeHtml(url);
    }
    return '#';
}

// Initialize
async function init() {
    try {
        const response = await fetch('items.json');
        if (!response.ok) throw new Error('Failed to load database');
        itemsDatabase = await response.json();
        console.log(`Database loaded: ${itemsDatabase.length} unique items`);
    } catch (error) {
        console.error('System Error:', error);
        resultsArea.innerHTML = `<div class="placeholder-message" style="color:var(--accent-color)">SYSTEM ERROR: DATABASE CONNECTION FAILED</div>`;
    }
}

// Search Logic
function performSearch() {
    const query = searchInput.value.trim().toLowerCase();
    
    // Clear results
    resultsArea.innerHTML = '';

    if (query.length === 0) {
        resultsArea.innerHTML = `
            <div class="placeholder-message">
                SYSTEM READY.<br>
                INITIATE SEARCH TO IDENTIFY ASSETS.
            </div>`;
        return;
    }

    const matches = [];

    // Filter and Flatten
    itemsDatabase.forEach(item => {
        if (item.name.toLowerCase().includes(query)) {
            // Add all sources for this item
            item.sources.forEach(source => {
                matches.push({
                    name: item.name,
                    category: source.category,
                    action: source.action,
                    reason: source.reason
                });
            });
        }
    });

    if (matches.length === 0) {
        resultsArea.innerHTML = `
            <div class="placeholder-message">
                NO ASSETS FOUND.<br>
                CHECK SPELLING OR EXPAND PARAMETERS.
            </div>`;
        return;
    }

    // Render matches
    renderResults(matches);
}

function renderResults(items) {
    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'item-card';

        // Determine Action Class
        let actionClass = 'action-recycle';
        const actionLower = item.action.toLowerCase();
        if (actionLower.includes('keep')) actionClass = 'action-keep';
        else if (actionLower.includes('sell')) actionClass = 'action-sell';

        // SECURITY: Escape all inputs
        const safeCategory = escapeHtml(item.category);
        const safeName = escapeHtml(item.name);
        const safeAction = escapeHtml(item.action);

        // Convert Markdown links to HTML links in Reason, with security checks
        // 1. Split by links
        // Regex: [text](url)
        const parts = item.reason.split(/(\[[^\]]+\]\([^)]+\))/g);
        
        const safeReasonParts = parts.map(part => {
            const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
            if (linkMatch) {
                const linkText = escapeHtml(linkMatch[1]);
                const linkUrl = sanitizeUrl(linkMatch[2]);
                return `<a href="${linkUrl}" target="_blank" style="color:var(--accent-color);text-decoration:none;border-bottom:1px solid">${linkText}</a>`;
            } else {
                return escapeHtml(part);
            }
        });

        const safeReasonHtml = safeReasonParts.join('');

        card.innerHTML = `
            <div class="card-header">
                <div>
                    <div class="item-category">${safeCategory}</div>
                    <div class="item-name">${safeName}</div>
                </div>
                <div class="action-badge ${actionClass}">${safeAction}</div>
            </div>
            <div class="item-reason">${safeReasonHtml}</div>
        `;

        resultsArea.appendChild(card);
    });
}

// Event Listeners
searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(performSearch, 500);
});

// Start
init();
