/**
 * Nexus Intel - Application JavaScript
 * Handles routing, data management, and UI interactions
 */

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }

    // Initialize the app
    initApp();
});

function isLoggedIn() {
    return localStorage.getItem('nexus_logged_in') === 'true';
}

function initApp() {
    loadUserInfo();
    setupNavigation();
    setupMobileMenu();
    loadDashboardData();

    // Handle initial route
    const hash = window.location.hash.slice(1) || 'dashboard';
    navigateTo(hash);

    // Start background processes
    startRealTimeAlerts();
}

// ============================================
// USER MANAGEMENT
// ============================================

function loadUserInfo() {
    const user = JSON.parse(localStorage.getItem('nexus_current_user') || '{}');

    if (user.name) {
        document.getElementById('user-name').textContent = user.name;
        document.getElementById('user-avatar').textContent = getInitials(user.name);

        // Settings
        document.getElementById('settings-name').value = user.name || '';
        document.getElementById('settings-email').value = user.email || '';
        document.getElementById('settings-company').value = user.company || '';
    }
}

function getInitials(name) {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function logout() {
    localStorage.removeItem('nexus_logged_in');
    localStorage.removeItem('nexus_current_user');
    window.location.href = 'login.html';
}

function saveSettings() {
    const user = JSON.parse(localStorage.getItem('nexus_current_user') || '{}');
    user.name = document.getElementById('settings-name').value;
    user.email = document.getElementById('settings-email').value;
    user.company = document.getElementById('settings-company').value;
    localStorage.setItem('nexus_current_user', JSON.stringify(user));
    loadUserInfo();
    showToast('Settings saved successfully!');
}

// ============================================
// NAVIGATION
// ============================================

function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item[data-page]');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            navigateTo(page);
        });
    });

    // Handle browser back/forward
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.slice(1) || 'dashboard';
        navigateTo(hash, false);
    });
}

function navigateTo(page, updateHash = true) {
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.page === page) {
            item.classList.add('active');
        }
    });

    // Show correct page
    document.querySelectorAll('.page').forEach(p => {
        p.classList.remove('active');
    });
    const pageEl = document.getElementById('page-' + page);
    if (pageEl) {
        pageEl.classList.add('active');
    }

    // Update URL hash
    if (updateHash) {
        window.location.hash = page;
    }

    // Load page-specific data
    loadPageData(page);

    // Close mobile menu
    document.getElementById('sidebar').classList.remove('open');
}

function loadPageData(page) {
    switch (page) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'competitors':
            loadCompetitorsTable();
            break;
        case 'battlecards':
            loadBattlecardsGrid();
            break;
        case 'alerts':
            loadAlertsList();
            break;
        case 'analytics':
            loadAnalyticsData();
            break;
        case 'library':
            loadLibrary();
            break;
        case 'settings':
            loadSettings();
            break;
    }
}

function setupMobileMenu() {
    const btn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');

    btn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
}

// ============================================
// DATA HELPERS
// ============================================

function getCompetitors() {
    return JSON.parse(localStorage.getItem('nexus_competitors') || '[]');
}

function getBattlecards() {
    return JSON.parse(localStorage.getItem('nexus_battlecards') || '[]');
}

function getInsights() {
    return JSON.parse(localStorage.getItem('nexus_insights') || '[]');
}

function getDeals() {
    return JSON.parse(localStorage.getItem('nexus_deals') || '[]');
}

function saveCompetitors(competitors) {
    localStorage.setItem('nexus_competitors', JSON.stringify(competitors));
}

function saveBattlecards(battlecards) {
    localStorage.setItem('nexus_battlecards', JSON.stringify(battlecards));
}

function saveInsights(insights) {
    localStorage.setItem('nexus_insights', JSON.stringify(insights));
}

function saveDeals(deals) {
    localStorage.setItem('nexus_deals', JSON.stringify(deals));
}

function getCompetitorById(id) {
    return getCompetitors().find(c => c.id === id);
}

// ============================================
// DASHBOARD
// ============================================

function loadDashboardData() {
    const competitors = getCompetitors();
    const battlecards = getBattlecards();
    const insights = getInsights();
    const deals = getDeals();

    // Update stats
    document.getElementById('stat-competitors').textContent = competitors.length;
    document.getElementById('stat-battlecards').textContent = battlecards.length;

    const unreadAlerts = insights.filter(i => !i.read).length;
    document.getElementById('stat-alerts').textContent = unreadAlerts;
    document.getElementById('alerts-badge').textContent = unreadAlerts;
    document.getElementById('alerts-badge').style.display = unreadAlerts > 0 ? 'block' : 'none';

    // Calculate win rate
    const wonDeals = deals.filter(d => d.outcome === 'won').length;
    const totalDeals = deals.length;
    const winRate = totalDeals > 0 ? Math.round((wonDeals / totalDeals) * 100) : 0;
    document.getElementById('stat-winrate').textContent = winRate + '%';

    // Load insights
    loadInsightsList(insights.slice(0, 5));

    // Load top competitors
    loadTopCompetitors(competitors.slice(0, 4));

    // Load win rate chart
    loadWinRateChart(deals, competitors);
}

function loadInsightsList(insights) {
    const container = document.getElementById('insights-list');

    if (insights.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 20px;">No recent insights</p>';
        return;
    }

    container.innerHTML = insights.map(insight => {
        const icon = getInsightIcon(insight.type);
        const timeAgo = getTimeAgo(insight.createdAt);
        const competitor = getCompetitorById(insight.competitorId);

        return `
            <div class="insight-item ${insight.read ? '' : 'unread'}" onclick="viewInsight(${insight.id})">
                <div class="insight-priority ${insight.priority}">${icon}</div>
                <div class="insight-content">
                    <div class="insight-title">${insight.title}</div>
                    <div class="insight-meta">${competitor ? competitor.name : 'Unknown'} • ${timeAgo}</div>
                </div>
            </div>
        `;
    }).join('');
}

function loadTopCompetitors(competitors) {
    const container = document.getElementById('top-competitors');

    if (competitors.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 20px;">No competitors yet. Add your first one!</p>';
        return;
    }

    container.innerHTML = competitors.map(comp => `
        <div class="competitor-item" onclick="navigateTo('competitors')">
            <div class="competitor-avatar">${getInitials(comp.name)}</div>
            <div class="competitor-details">
                <div class="competitor-name">${comp.name}</div>
                <div class="competitor-industry">${comp.industry || 'Unknown industry'}</div>
            </div>
            <span class="threat-badge ${comp.threatLevel}">${comp.threatLevel}</span>
        </div>
    `).join('');
}

function loadWinRateChart(deals, competitors) {
    const container = document.getElementById('winrate-chart');

    if (competitors.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align: center; width: 100%;">Add competitors to see win rate data</p>';
        return;
    }

    // Calculate win rate per competitor
    const competitorStats = competitors.slice(0, 5).map(comp => {
        const compDeals = deals.filter(d => d.competitorId === comp.id);
        const wins = compDeals.filter(d => d.outcome === 'won').length;
        const total = compDeals.length;
        const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;
        return { name: comp.name, winRate, total };
    });

    const maxRate = Math.max(...competitorStats.map(s => s.winRate), 100);

    container.innerHTML = competitorStats.map(stat => `
        <div class="chart-bar">
            <div class="chart-bar-value">${stat.winRate}%</div>
            <div class="chart-bar-fill" style="height: ${(stat.winRate / maxRate) * 150}px"></div>
            <div class="chart-bar-label">${stat.name.split(' ')[0]}</div>
        </div>
    `).join('');
}

function getInsightIcon(type) {
    const icons = {
        pricing: '💰',
        product: '📦',
        hiring: '👥',
        news: '📰',
        default: '📊'
    };
    return icons[type] || icons.default;
}

function getTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
}

// ============================================
// COMPETITORS
// ============================================

function loadCompetitorsTable() {
    const competitors = getCompetitors();
    const tbody = document.getElementById('competitors-table-body');

    if (competitors.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 40px;">No competitors yet. Click "Add Competitor" to get started.</td></tr>';
        return;
    }

    tbody.innerHTML = competitors.map(comp => `
        <tr>
            <td>
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div class="competitor-avatar" style="width: 36px; height: 36px; font-size: 0.8rem;">${getInitials(comp.name)}</div>
                    <div>
                        <div style="font-weight: 500;">${comp.name}</div>
                        <div style="font-size: 0.8rem; color: var(--text-muted);">${comp.website || 'No website'}</div>
                    </div>
                </div>
            </td>
            <td>${comp.industry || '-'}</td>
            <td>${comp.size || '-'}</td>
            <td><span class="threat-badge ${comp.threatLevel}">${comp.threatLevel}</span></td>
            <td>${new Date(comp.createdAt).toLocaleDateString()}</td>
            <td>
                <div class="table-actions">
                    <button class="table-btn" onclick="editCompetitor(${comp.id})" title="Edit">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                    <button class="table-btn delete" onclick="deleteCompetitor(${comp.id})" title="Delete">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function showAddCompetitorModal() {
    document.getElementById('add-competitor-form').reset();
    openModal('modal-add-competitor');
}

function addCompetitor(e) {
    e.preventDefault();

    const competitor = {
        id: Date.now(),
        name: document.getElementById('comp-name').value,
        website: document.getElementById('comp-website').value,
        industry: document.getElementById('comp-industry').value,
        size: document.getElementById('comp-size').value,
        threatLevel: document.getElementById('comp-threat').value,
        description: document.getElementById('comp-description').value,
        strengths: [],
        weaknesses: [],
        createdAt: new Date().toISOString()
    };

    const competitors = getCompetitors();
    competitors.push(competitor);
    saveCompetitors(competitors);

    closeModal('modal-add-competitor');
    loadPageData(window.location.hash.slice(1) || 'dashboard');
    showToast('Competitor added successfully!');
}

function deleteCompetitor(id) {
    if (!confirm('Are you sure you want to delete this competitor?')) return;

    let competitors = getCompetitors();
    competitors = competitors.filter(c => c.id !== id);
    saveCompetitors(competitors);

    loadCompetitorsTable();
    showToast('Competitor deleted');
}

function editCompetitor(id) {
    // For simplicity, just show a toast. In a full app, we'd populate the form
    showToast('Edit feature coming soon!');
}

// ============================================
// BATTLECARDS
// ============================================

function loadBattlecardsGrid() {
    const battlecards = getBattlecards();
    const container = document.getElementById('battlecards-grid');

    if (battlecards.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                    <path d="M9 9h6M9 13h6M9 17h4"/>
                </svg>
                <h3>No battlecards yet</h3>
                <p>Create battlecards to equip your sales team with winning strategies.</p>
                <button class="btn btn-primary" onclick="showAddBattlecardModal()">Create First Battlecard</button>
            </div>
        `;
        return;
    }

    container.innerHTML = battlecards.map(bc => {
        const competitor = getCompetitorById(bc.competitorId);
        return `
            <div class="battlecard-card" onclick="viewBattlecard(${bc.id})">
                <div class="battlecard-header">
                    <div>
                        <div class="battlecard-title">${bc.title}</div>
                        <div class="battlecard-competitor">vs ${competitor ? competitor.name : 'Unknown'}</div>
                    </div>
                    <span class="threat-badge ${competitor?.threatLevel || 'medium'}">${competitor?.threatLevel || 'medium'}</span>
                </div>
                <div class="battlecard-overview">${bc.overview || 'No overview provided.'}</div>
                <div class="battlecard-footer">
                    <span class="battlecard-updated">Updated ${getTimeAgo(bc.updatedAt)}</span>
                    <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); viewBattlecard(${bc.id})">View</button>
                </div>
            </div>
        `;
    }).join('');
}

function showAddBattlecardModal() {
    // Populate competitor dropdown
    const select = document.getElementById('bc-competitor');
    const competitors = getCompetitors();

    select.innerHTML = '<option value="">Select competitor...</option>' +
        competitors.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    document.getElementById('add-battlecard-form').reset();
    openModal('modal-add-battlecard');
}

function addBattlecard(e) {
    e.preventDefault();

    const battlecard = {
        id: Date.now(),
        competitorId: parseInt(document.getElementById('bc-competitor').value),
        title: document.getElementById('bc-title').value,
        overview: document.getElementById('bc-overview').value,
        keyDifferentiators: document.getElementById('bc-differentiators').value.split('\n').filter(s => s.trim()),
        pricingComparison: document.getElementById('bc-pricing').value,
        winTips: document.getElementById('bc-tips').value.split('\n').filter(s => s.trim()),
        objectionHandling: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    const battlecards = getBattlecards();
    battlecards.push(battlecard);
    saveBattlecards(battlecards);

    closeModal('modal-add-battlecard');
    loadBattlecardsGrid();
    showToast('Battlecard created successfully!');
}

function viewBattlecard(id) {
    const battlecard = getBattlecards().find(bc => bc.id === id);
    if (!battlecard) return;

    const competitor = getCompetitorById(battlecard.competitorId);

    document.getElementById('view-bc-title').textContent = battlecard.title;
    document.getElementById('battlecard-view-content').innerHTML = `
        <div class="bc-section">
            <h4>Competitor</h4>
            <p>${competitor ? competitor.name : 'Unknown'}</p>
        </div>
        <div class="bc-section">
            <h4>Overview</h4>
            <p>${battlecard.overview || 'No overview provided.'}</p>
        </div>
        ${battlecard.keyDifferentiators?.length > 0 ? `
            <div class="bc-section">
                <h4>Key Differentiators</h4>
                <ul>
                    ${battlecard.keyDifferentiators.map(d => `<li>${d}</li>`).join('')}
                </ul>
            </div>
        ` : ''}
        ${battlecard.pricingComparison ? `
            <div class="bc-section">
                <h4>Pricing Comparison</h4>
                <p>${battlecard.pricingComparison}</p>
            </div>
        ` : ''}
        ${battlecard.winTips?.length > 0 ? `
            <div class="bc-section">
                <h4>Win Tips</h4>
                <ul>
                    ${battlecard.winTips.map(t => `<li>${t}</li>`).join('')}
                </ul>
            </div>
        ` : ''}
        ${battlecard.objectionHandling?.length > 0 ? `
            <div class="bc-section">
                <h4>Objection Handling</h4>
                ${battlecard.objectionHandling.map(obj => `
                    <p><strong>Objection:</strong> ${obj.objection}</p>
                    <p><strong>Response:</strong> ${obj.response}</p>
                `).join('<hr style="border-color: var(--border-subtle); margin: 12px 0;">')}
            </div>
        ` : ''}
    `;

    openModal('modal-view-battlecard');
}

// ============================================
// ALERTS
// ============================================

function loadAlertsList() {
    const insights = getInsights();
    const container = document.getElementById('alerts-list-full');

    if (insights.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
                <h3>No alerts yet</h3>
                <p>Alerts will appear here when competitors make notable moves.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = insights.map(insight => {
        const competitor = getCompetitorById(insight.competitorId);
        const icon = getInsightIcon(insight.type);

        return `
            <div class="alert-item ${insight.read ? '' : 'unread'}" onclick="markInsightRead(${insight.id})">
                <div class="alert-icon ${insight.type}">${icon}</div>
                <div class="alert-content">
                    <div class="alert-title">${insight.title}</div>
                    <div class="alert-description">${insight.description}</div>
                    <div class="alert-meta">
                        <span>${competitor ? competitor.name : 'Unknown'}</span>
                        <span>${insight.source}</span>
                        <span>${getTimeAgo(insight.createdAt)}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function viewInsight(id) {
    const insight = getInsights().find(i => i.id === id);
    markInsightRead(id);

    if (insight && insight.link) {
        window.open(insight.link, '_blank');
    } else {
        navigateTo('alerts');
    }
}

function markInsightRead(id) {
    const insights = getInsights();
    const insight = insights.find(i => i.id === id);
    if (insight) {
        insight.read = true;
        saveInsights(insights);
        loadAlertsList();
        updateAlertBadge();
    }
}

function markAllAlertsRead() {
    const insights = getInsights();
    insights.forEach(i => i.read = true);
    saveInsights(insights);
    loadAlertsList();
    updateAlertBadge();
    showToast('All alerts marked as read');
}

function updateAlertBadge() {
    const insights = getInsights();
    const unread = insights.filter(i => !i.read).length;
    document.getElementById('stat-alerts').textContent = unread;
    document.getElementById('alerts-badge').textContent = unread;
    document.getElementById('alerts-badge').style.display = unread > 0 ? 'block' : 'none';
}

// ============================================
// ANALYTICS
// ============================================

function loadAnalyticsData() {
    const deals = getDeals();

    const wins = deals.filter(d => d.outcome === 'won');
    const losses = deals.filter(d => d.outcome === 'lost');
    const totalRevenue = wins.reduce((sum, d) => sum + (d.value || 0), 0);
    const winRate = deals.length > 0 ? Math.round((wins.length / deals.length) * 100) : 0;

    document.getElementById('analytics-wins').textContent = wins.length;
    document.getElementById('analytics-losses').textContent = losses.length;
    document.getElementById('analytics-revenue').textContent = '$' + totalRevenue.toLocaleString();
    document.getElementById('analytics-winrate').textContent = winRate + '%';

    // Load deals table
    const tbody = document.getElementById('deals-table-body');

    if (deals.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 40px;">No deals logged yet. Click "Log Deal" to track your wins and losses.</td></tr>';
        return;
    }

    tbody.innerHTML = deals.sort((a, b) => new Date(b.date) - new Date(a.date)).map(deal => {
        const competitor = getCompetitorById(deal.competitorId);
        return `
            <tr>
                <td>${deal.name}</td>
                <td>${competitor ? competitor.name : 'Unknown'}</td>
                <td><span class="outcome-badge ${deal.outcome}">${deal.outcome}</span></td>
                <td>${deal.value ? '$' + deal.value.toLocaleString() : '-'}</td>
                <td>${new Date(deal.date).toLocaleDateString()}</td>
                <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis;">${deal.notes || '-'}</td>
            </tr>
        `;
    }).join('');
}

function showAddDealModal() {
    // Populate competitor dropdown
    const select = document.getElementById('deal-competitor');
    const competitors = getCompetitors();

    select.innerHTML = '<option value="">Select competitor...</option>' +
        competitors.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    document.getElementById('add-deal-form').reset();
    openModal('modal-add-deal');
}

function addDeal(e) {
    e.preventDefault();

    const deal = {
        id: Date.now(),
        name: document.getElementById('deal-name').value,
        competitorId: parseInt(document.getElementById('deal-competitor').value),
        outcome: document.getElementById('deal-outcome').value,
        value: parseInt(document.getElementById('deal-value').value) || 0,
        notes: document.getElementById('deal-notes').value,
        date: new Date().toISOString()
    };

    const deals = getDeals();
    deals.push(deal);
    saveDeals(deals);

    closeModal('modal-add-deal');
    loadAnalyticsData();
    showToast('Deal logged successfully!');
}

// ============================================
// LIBRARY
// ============================================

// ============================================
// LIBRARY
// ============================================

function getResources() {
    return JSON.parse(localStorage.getItem('nexus_resources') || '[]');
}

function saveResources(resources) {
    localStorage.setItem('nexus_resources', JSON.stringify(resources));
}

function loadLibrary() {
    const resources = getResources();
    const container = document.getElementById('library-grid');

    if (resources.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                </svg>
                <h3>No resources yet</h3>
                <p>Add documents, links, and notes to build your knowledge base.</p>
                <button class="btn btn-primary" onclick="showAddResourceModal()">Add First Resource</button>
            </div>
        `;
        return;
    }

    container.innerHTML = resources.map(res => `
        <div class="resource-card" onclick="window.open('${res.link || '#'}', '_blank')">
            <div class="resource-icon">
                ${getResourceIcon(res.type)}
            </div>
            <div class="resource-title">${res.title}</div>
            <div class="resource-meta">
                <span class="resource-type">${res.category}</span>
                <span class="resource-date">${getTimeAgo(res.createdAt)}</span>
            </div>
        </div>
    `).join('');

    // Add "New" card at the end
    // container.innerHTML += ...
}

function getResourceIcon(type) {
    // Simple mapping
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
}

function showAddResourceModal() {
    document.getElementById('add-resource-form').reset();
    openModal('modal-add-resource');
}

function addResource(e) {
    e.preventDefault();

    const title = document.getElementById('res-title').value;
    const category = document.getElementById('res-category').value;
    const link = document.getElementById('res-link').value;

    const resource = {
        id: Date.now(),
        title: title,
        category: category,
        type: 'link',
        link: link,
        createdAt: new Date().toISOString()
    };
    saveAndRenderResource(resource);
}

function saveAndRenderResource(resource) {
    const resources = getResources();
    resources.push(resource);
    saveResources(resources);

    closeModal('modal-add-resource');
    loadLibrary();
    showToast('Resource added successfully!');
}

// ============================================
// TEAM & SETTINGS
// ============================================

function loadSettings() {
    loadUserInfo();
    loadTeam();

    // Check NWC status
    const nwcUri = localStorage.getItem('nexus_nwc_uri');
    const nwcStatus = document.getElementById('nwc-status');
    const nwcBtn = document.getElementById('nwc-btn');

    if (nwcUri) {
        nwcStatus.textContent = 'Connected';
        nwcStatus.classList.remove('disconnected');
        nwcStatus.classList.add('connected'); // Add class in css if needed, or inline style
        nwcStatus.style.color = 'var(--success-500)';
        nwcBtn.textContent = 'Disconnect';
        nwcBtn.onclick = disconnectNWC;
    }
}

function loadTeam() {
    const user = JSON.parse(localStorage.getItem('nexus_current_user') || '{}');
    const teamMembers = JSON.parse(localStorage.getItem('nexus_team_members') || '[]');

    // Ensure current user is in list
    let allMembers = [
        { name: user.name || 'You', email: user.email, role: 'Owner' },
        ...teamMembers
    ];

    document.getElementById('team-count').textContent = allMembers.length;

    const container = document.getElementById('team-list');
    container.innerHTML = allMembers.map((member, index) => `
        <div class="team-member">
            <div class="member-info">
                <div class="member-avatar">${getInitials(member.name || member.email)}</div>
                <div class="member-details">
                    <span class="member-name">${member.name || member.email}</span>
                    <span class="member-email">${member.email}</span>
                </div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
                <span class="member-role">${member.role}</span>
                ${index > 0 ? `<button class="btn-icon-sm" onclick="removeMember(${index - 1})" title="Remove">&times;</button>` : ''}
            </div>
        </div>
    `).join('');

    // Disable invite if limit reached
    const inviteBtn = document.getElementById('invite-btn');
    if (allMembers.length >= (user.maxTeamMembers || 3)) {
        inviteBtn.disabled = true;
        inviteBtn.title = 'Team limit reached';
    } else {
        inviteBtn.disabled = false;
        inviteBtn.title = '';
    }
}

function showInviteModal() {
    document.getElementById('invite-team-form').reset();
    openModal('modal-invite-team');
}

function inviteMember(e) {
    e.preventDefault();
    const email = document.getElementById('invite-email').value;
    const role = document.getElementById('invite-role').value;

    const teamMembers = JSON.parse(localStorage.getItem('nexus_team_members') || '[]');

    teamMembers.push({
        email: email,
        role: role,
        name: email.split('@')[0], // Placeholder name
        invitedAt: new Date().toISOString()
    });

    localStorage.setItem('nexus_team_members', JSON.stringify(teamMembers));
    closeModal('modal-invite-team');
    loadTeam();
    showToast(`Invitation sent to ${email}`);
}

function removeMember(index) {
    if (!confirm('Remove this team member?')) return;

    const teamMembers = JSON.parse(localStorage.getItem('nexus_team_members') || '[]');
    teamMembers.splice(index, 1);
    localStorage.setItem('nexus_team_members', JSON.stringify(teamMembers));
    loadTeam();
    showToast('Team member removed');
}

// ============================================
// CRM IMPORT
// ============================================

function showImportCRMModal() {
    document.getElementById('import-crm-form').reset();
    document.getElementById('crm-file-label').textContent = 'Click to upload CRM export';
    openModal('modal-import-crm');
}

function handleCRMFileSelect(input) {
    if (input.files && input.files[0]) {
        document.getElementById('crm-file-label').textContent = input.files[0].name;
    }
}

function importCRM(e) {
    e.preventDefault();

    const fileInput = document.getElementById('crm-file');
    const type = document.getElementById('import-type').value;

    if (fileInput.files.length === 0) return;

    const file = fileInput.files[0];
    const validExts = ['.csv', '.doc', '.docx'];
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

    if (!validExts.includes(ext)) {
        showToast('Invalid file type. Please upload .csv or .doc');
        return;
    }

    // Simulate processing
    const originalText = e.submitter.textContent;
    e.submitter.textContent = 'Processing...';
    e.submitter.disabled = true;

    setTimeout(() => {
        // Mock success
        const importCount = Math.floor(Math.random() * 20) + 5;

        // Add some mock data based on type
        if (type === 'competitors' || type === 'both') {
            const competitors = getCompetitors();
            const newComp = {
                id: Date.now(),
                name: 'Imported Co ' + Math.floor(Math.random() * 100),
                website: 'https://imported.com',
                industry: 'Imported',
                size: '100-500',
                threatLevel: 'medium',
                description: 'Imported from CRM',
                strengths: ['Imported'],
                weaknesses: [],
                createdAt: new Date().toISOString()
            };
            competitors.push(newComp);
            saveCompetitors(competitors);
        }

        if (type === 'deals' || type === 'both') {
            const deals = getDeals();
            deals.push({
                id: Date.now(),
                name: 'Imported Deal ' + Math.floor(Math.random() * 100),
                competitorId: 1,
                outcome: 'won',
                value: 25000,
                notes: 'Imported from CRM',
                date: new Date().toISOString()
            });
            saveDeals(deals);
        }

        closeModal('modal-import-crm');
        showToast(`Successfully imported ${importCount} records from ${file.name}`);

        // Reset button
        e.submitter.textContent = originalText;
        e.submitter.disabled = false;

        // Reload current page if relevant
        const page = window.location.hash.slice(1);
        if (page === 'competitors' || page === 'analytics' || page === 'dashboard') {
            loadPageData(page);
        }
    }, 1500);
}

// ============================================
// REAL-TIME NEWS (Hacker News API) & NWC
// ============================================

function startRealTimeAlerts() {
    // Initial fetch
    fetchRealNews();

    // Poll every minute
    setInterval(() => {
        fetchRealNews();
    }, 60000);
}

async function fetchRealNews() {
    try {
        // Fetch top stories IDs
        const response = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
        const ids = await response.json();

        // Take top 5
        const topIds = ids.slice(0, 5);

        // Fetch details
        const storyPromises = topIds.map(id =>
            fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).then(res => res.json())
        );

        const stories = await Promise.all(storyPromises);
        const insights = getInsights();
        let newCount = 0;

        stories.forEach(story => {
            if (!story || !story.title) return;

            // Check if exists
            const exists = insights.find(i => i.sourceId === story.id);
            if (exists) return;

            // Map to insight
            const insight = {
                id: Date.now() + Math.random(),
                sourceId: story.id,
                competitorId: null, // General market news
                type: determineNewsType(story.title),
                title: story.title,
                description: `Read full story at ${new URL(story.url || 'https://news.ycombinator.com').hostname}`,
                source: 'Hacker News',
                priority: story.score > 100 ? 'high' : 'medium',
                read: false,
                link: story.url,
                createdAt: new Date(story.time * 1000).toISOString()
            };

            insights.unshift(insight);
            newCount++;
        });

        if (newCount > 0) {
            saveInsights(insights);
            updateAlertBadge();
            if (document.getElementById('insights-list') || document.getElementById('alerts-list-full')) {
                loadPageData(window.location.hash.slice(1));
            }
            showToast(`${newCount} new market insights detected`);
        }

    } catch (error) {
        console.error('Failed to fetch real-time news:', error);
    }
}

function determineNewsType(title) {
    const t = title.toLowerCase();
    if (t.includes('launch') || t.includes('release')) return 'product';
    if (t.includes('hiring') || t.includes('job')) return 'hiring';
    if (t.includes('price') || t.includes('cost')) return 'pricing';
    return 'news';
}

// ============================================
// NOSTR WALLET CONNECT (NWC)
// ============================================

function showNWCModal() {
    document.getElementById('nwc-form').reset();
    openModal('modal-nwc');
}

function connectNWC(e) {
    e.preventDefault();
    const uri = document.getElementById('nwc-uri').value;

    if (!uri.startsWith('nostr+walletconnect://')) {
        showToast('Invalid connection string. Must start with nostr+walletconnect://');
        return;
    }

    localStorage.setItem('nexus_nwc_uri', uri);
    closeModal('modal-nwc');
    loadSettings();
    showToast('Wallet connected successfully via NWC!');
}

function disconnectNWC() {
    if (!confirm('Disconnect wallet?')) return;
    localStorage.removeItem('nexus_nwc_uri');

    // Reset UI
    const nwcStatus = document.getElementById('nwc-status');
    const nwcBtn = document.getElementById('nwc-btn');
    nwcStatus.textContent = 'Not connected';
    nwcStatus.style.color = '';
    nwcStatus.classList.add('disconnected');
    nwcBtn.textContent = 'Connect';
    nwcBtn.onclick = showNWCModal;

    showToast('Wallet disconnected');
}

// ============================================
// MODALS
// ============================================

function openModal(modalId) {
    document.getElementById('modal-overlay').classList.add('show');
    document.getElementById(modalId).classList.add('show');
}

function closeModal(modalId) {
    document.getElementById('modal-overlay').classList.remove('show');
    document.getElementById(modalId).classList.remove('show');
}

// Close modal on overlay click
document.getElementById('modal-overlay')?.addEventListener('click', () => {
    document.querySelectorAll('.modal.show').forEach(modal => {
        modal.classList.remove('show');
    });
    document.getElementById('modal-overlay').classList.remove('show');
});

// ============================================
// UTILITIES
// ============================================

function showToast(message) {
    // Remove existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        padding: 14px 24px;
        background: var(--bg-card);
        border: 1px solid var(--border-light);
        border-radius: var(--radius-md);
        color: var(--text-primary);
        font-size: 0.9rem;
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add toast animation styles
const toastStyles = document.createElement('style');
toastStyles.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(toastStyles);

function exportData() {
    const data = {
        competitors: getCompetitors(),
        battlecards: getBattlecards(),
        insights: getInsights(),
        deals: getDeals(),
        user: JSON.parse(localStorage.getItem('nexus_current_user') || '{}'),
        exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexus-intel-export.json';
    a.click();
    URL.revokeObjectURL(url);

    showToast('Data exported successfully!');
}

function clearAllData() {
    if (!confirm('This will reset all demo data. Are you sure?')) return;

    localStorage.removeItem('nexus_competitors');
    localStorage.removeItem('nexus_battlecards');
    localStorage.removeItem('nexus_insights');
    localStorage.removeItem('nexus_deals');
    localStorage.removeItem('nexus_initialized');

    // Re-initialize demo data
    window.location.reload();
}

// Global search (basic implementation)
document.getElementById('global-search')?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    if (query.length < 2) return;

    const competitors = getCompetitors().filter(c =>
        c.name.toLowerCase().includes(query) ||
        c.industry?.toLowerCase().includes(query)
    );

    if (competitors.length > 0) {
        showToast(`Found ${competitors.length} matching competitor(s)`);
    }
});

console.log('%c🚀 Nexus Intel App Loaded', 'font-size: 16px; font-weight: bold; color: #6366f1;');
