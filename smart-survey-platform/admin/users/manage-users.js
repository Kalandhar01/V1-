class App {
  constructor() {
    if (!Auth.requireAuth()) return;
    if (!Auth.requireRole('admin')) return;
    this.user = Auth.getCurrentUser();
    this.filterRole = 'user';
    this.filterStatus = 'all';
    this.filterSort = 'newest';
    this.searchQuery = '';
    this.selectedUserId = null;
    this.init();
  }

  init() {
    Header.load();
    Sidebar.load();
    this.setupHeader();
    this.loadData();
    setTimeout(() => {
      this.renderStats();
      this.renderCards();
      this.renderActivity();
      this.bindEvents();
      this.showContent();
    }, 400);
  }

  setupHeader() {
    Header.setLeft(`
      <h1 class="top-title">Users</h1>
      <p class="top-sub">Manage platform users, monitor activity and review participation.</p>
    `);
    Header.prependRight(`
      <button class="top-btn--ghost top-icon-btn" id="exportBtn" title="Export CSV">
        <i class="fas fa-download"></i>
      </button>
      <button class="top-btn" id="inviteBtn">
        <i class="fas fa-user-plus"></i> Invite User
      </button>
    `);
  }

  showContent() {
    const sk = document.getElementById('skeleton');
    const pg = document.getElementById('usersPage');
    if (sk) sk.style.display = 'none';
    if (pg) pg.style.display = 'block';
  }

  loadData() {
    this.users = Storage.get('users') || [];
    this.forms = Storage.get('forms') || [];
    this.polls = Storage.get('polls') || [];
    this.responses = Storage.get('responses') || [];
    this.votes = Storage.get('votes') || [];
  }

  timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    const weeks = Math.floor(days / 7);
    if (weeks < 4) return `${weeks}w ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  getInitials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0][0].toUpperCase();
  }

  getUserColor(name) {
    const colors = ['#6D5DF6','#06B6D4','#10B981','#F59E0B','#EC4899','#8B5CF6','#14B8A6','#F97316','#6366F1','#EF4444'];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }

  getFilteredUsers() {
    let result = this.users.filter(u => {
      if (this.filterRole !== 'all' && u.role !== this.filterRole) return false;
      if (this.filterStatus !== 'all' && u.status !== this.filterStatus) return false;
      if (this.searchQuery) {
        const q = this.searchQuery.toLowerCase();
        const match = (u.name || '').toLowerCase().includes(q) ||
                      (u.email || '').toLowerCase().includes(q) ||
                      (u.role || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    if (this.filterSort === 'newest') {
      result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (this.filterSort === 'oldest') {
      result.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    } else if (this.filterSort === 'name') {
      result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (this.filterSort === 'name-desc') {
      result.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    } else if (this.filterSort === 'activity') {
      result.sort((a, b) => new Date(this.getLastActivity(b) || 0) - new Date(this.getLastActivity(a) || 0));
    }

    return result;
  }

  getUserStats(u) {
    const formSubs = this.responses.filter(r => r.userId === u.id).length;
    const pollVotes = this.votes.filter(v => v.userId === u.id).length;
    return { formSubs, pollVotes };
  }

  getLastActivity(u) {
    const userResps = this.responses.filter(r => r.userId === u.id);
    const userVotes = this.votes.filter(v => v.userId === u.id);
    const allActs = [
      ...userResps.map(r => ({ time: r.submittedAt })),
      ...userVotes.map(v => ({ time: v.submittedAt }))
    ];
    if (u.updatedAt) allActs.push({ time: u.updatedAt });
    allActs.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    return allActs.length > 0 ? allActs[0].time : u.createdAt;
  }

  renderStats() {
    const filtered = this.getFilteredUsers();
    const total = filtered.length;
    const active = filtered.filter(u => u.status !== 'inactive').length;
    const totalSubs = this.responses.length;
    const totalVotes = this.votes.length;
    const pctActive = total > 0 ? Math.round((active / total) * 100) : 0;

    const animate = (id, val) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = '0';
      const duration = 600;
      const start = performance.now();
      const target = parseInt(val) || 0;
      const step = (now) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target);
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    animate('sTotalUsers', total);
    animate('sActiveUsers', active);
    animate('sSubmissions', totalSubs);
    animate('sVotes', totalVotes);

    document.getElementById('sTotalTrend').textContent = `${pctActive}% active`;
    document.getElementById('sActiveTrend').textContent = `${pctActive}%`;
  }

  renderCards() {
    const grid = document.getElementById('usersGrid');
    const empty = document.getElementById('usersEmpty');
    const footer = document.getElementById('usersGridFooter');
    const count = document.getElementById('showingCount');
    const filtered = this.getFilteredUsers();

    if (filtered.length === 0) {
      grid.innerHTML = '';
      empty.classList.add('users-empty--visible');
      if (footer) footer.style.display = 'none';
      if (count) count.textContent = 'Showing 0 users';
      return;
    }
    empty.classList.remove('users-empty--visible');
    if (footer) footer.style.display = 'flex';
    if (count) count.textContent = `Showing ${filtered.length} user${filtered.length !== 1 ? 's' : ''}`;

    grid.innerHTML = filtered.map((u, i) => {
      const stats = this.getUserStats(u);
      const lastAct = this.getLastActivity(u);
      const color = this.getUserColor(u.name);
      const isAdmin = u.role === 'admin';
      const isActive = u.status !== 'inactive';
      const delay = Math.min(i * 0.04, 0.4);

      return `<div class="user-card" data-user-id="${u.id}" style="animation-delay:${delay}s">
        <div class="user-card__top">
          <div class="user-card__avatar" style="background:${color}">
            ${this.getInitials(u.name)}
            <span class="user-card__avatar-dot user-card__avatar-dot--${isActive ? 'active' : 'inactive'}"></span>
          </div>
          <div class="user-card__info">
            <div class="user-card__name">${u.name || 'Unknown'}</div>
            <div class="user-card__email">${u.email || '-'}</div>
          </div>
          <div class="user-card__badges">
            <span class="badge badge--${isAdmin ? 'admin' : 'user'}"><i class="fas fa-${isAdmin ? 'shield-alt' : 'user'}"></i> ${isAdmin ? 'Admin' : 'User'}</span>
            <span class="badge badge--${isActive ? 'active' : 'inactive'}"><i class="fas fa-circle" style="font-size:6px"></i> ${isActive ? 'Active' : 'Inactive'}</span>
          </div>
        </div>
        <div class="user-card__stats">
          <div class="user-card__stat">
            <span class="user-card__stat-value">${stats.formSubs}</span>
            <span class="user-card__stat-label">Forms</span>
          </div>
          <div class="user-card__stat">
            <span class="user-card__stat-value">${stats.pollVotes}</span>
            <span class="user-card__stat-label">Votes</span>
          </div>
          <div class="user-card__stat">
            <span class="user-card__stat-value" style="font-size:13px;font-weight:600">${this.timeAgo(lastAct)}</span>
            <span class="user-card__stat-label">Activity</span>
          </div>
          <div class="user-card__stat">
            <span class="user-card__stat-value" style="font-size:13px;font-weight:600">${this.formatDate(u.createdAt)}</span>
            <span class="user-card__stat-label">Joined</span>
          </div>
        </div>
        <div class="user-card__footer">
          <div class="user-card__footer-left">
            <i class="fas fa-clock"></i> Last active ${this.timeAgo(lastAct)}
          </div>
          <div class="user-card__footer-right">
            <button class="user-card__view-btn" data-action="view"><i class="fas fa-eye"></i> View</button>
            <button class="user-card__delete-btn" data-action="delete" data-user-id="${u.id}"><i class="fas fa-trash-alt"></i></button>
            <div class="user-card__menu-wrap">
              <button class="user-card__menu-btn" data-action="menu"><i class="fas fa-ellipsis-v"></i></button>
              <div class="user-card__menu" id="menu_${u.id}">
                <button class="user-card__menu-item" data-action="view"><i class="fas fa-eye"></i> View Profile</button>
                <button class="user-card__menu-item" data-action="responses"><i class="fas fa-file-alt"></i> View Form Responses</button>
                <button class="user-card__menu-item" data-action="votes"><i class="fas fa-check-double"></i> View Poll Activity</button>
                <div class="user-card__menu-divider"></div>
                <button class="user-card__menu-item" data-action="email"><i class="fas fa-envelope"></i> Send Email</button>
                <button class="user-card__menu-item" data-action="export-user"><i class="fas fa-download"></i> Export User Data</button>
                <div class="user-card__menu-divider"></div>
                <button class="user-card__menu-item user-card__menu-item--danger" data-action="${isActive ? 'deactivate' : 'activate'}"><i class="fas fa-${isActive ? 'ban' : 'check-circle'}"></i> ${isActive ? 'Deactivate' : 'Activate'} User</button>
                <button class="user-card__menu-item user-card__menu-item--danger" data-action="delete"><i class="fas fa-trash"></i> Delete User</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  renderActivity() {
    const el = document.getElementById('activityTimeline');
    const badge = document.getElementById('actBadge');
    const acts = [];

    this.responses.forEach(r => {
      const u = this.users.find(x => x.id === r.userId);
      const f = this.forms.find(x => x.id === r.formId);
      if (u && f) acts.push({ text: `<strong>${u.name}</strong> submitted <strong>${f.name}</strong>`, time: r.submittedAt, color: this.getUserColor(u.name), init: this.getInitials(u.name) });
    });

    this.votes.forEach(v => {
      const u = this.users.find(x => x.id === v.userId);
      const p = this.polls.find(x => x.id === v.pollId);
      if (u && p) acts.push({ text: `<strong>${u.name}</strong> voted on <strong>${p.question}</strong>`, time: v.submittedAt, color: '#F59E0B', init: this.getInitials(u.name) });
    });

    this.users.forEach(u => {
      acts.push({ text: `<strong>${u.name}</strong> ${u.role === 'admin' ? 'joined as admin' : 'registered'}`, time: u.createdAt, color: '#10B981', init: this.getInitials(u.name) });
    });

    acts.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    const shown = acts.slice(0, 10);
    badge.textContent = acts.length;

    if (shown.length === 0) {
      el.innerHTML = `<div class="empty" style="padding:28px"><i class="fas fa-history" style="font-size:32px;opacity:0.15;margin-bottom:8px"></i><p>No activity yet</p></div>`;
      return;
    }

    el.innerHTML = shown.map((a, i) =>
      `<div class="tl-item" style="animation-delay:${i * 0.03}s">
        <div class="tl-avatar" style="background:${a.color}">${a.init}</div>
        <div class="tl-info">
          <div class="tl-text">${a.text}</div>
          <div class="tl-time">${this.timeAgo(a.time)}</div>
        </div>
      </div>`
    ).join('');
  }

  renderDrawer(userId) {
    const drawer = document.getElementById('userDrawer');
    const overlay = document.getElementById('drawerOverlay');
    const body = document.getElementById('drawerBody');
    const actions = document.getElementById('drawerActions');
    const u = this.users.find(x => x.id === userId);
    if (!u) return;

    this.selectedUserId = userId;
    const stats = this.getUserStats(u);
    const color = this.getUserColor(u.name);
    const isAdmin = u.role === 'admin';
    const isActive = u.status !== 'inactive';
    const userResps = this.responses.filter(r => r.userId === u.id);
    const userVotes = this.votes.filter(v => v.userId === u.id);
    const totalActivity = userResps.length + userVotes.length;
    const completionRate = totalActivity > 0 ? Math.min(100, Math.round((userResps.length / Math.max(1, totalActivity)) * 100)) : 0;

    const recentResps = [...userResps].sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)).slice(0, 5);
    const recentVotes = [...userVotes].sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)).slice(0, 5);

    const acts = [];
    userResps.forEach(r => {
      const f = this.forms.find(x => x.id === r.formId);
      if (f) acts.push({ text: `Submitted <strong>${f.name}</strong>`, time: r.submittedAt, color: '#6D5DF6', icon: 'file-alt' });
    });
    userVotes.forEach(v => {
      const p = this.polls.find(x => x.id === v.pollId);
      if (p) acts.push({ text: `Voted on <strong>${p.question}</strong>`, time: v.submittedAt, color: '#F59E0B', icon: 'check-double' });
    });
    if (u.createdAt) acts.push({ text: `User <strong>registered</strong>`, time: u.createdAt, color: '#10B981', icon: 'user-plus' });
    if (u.updatedAt) acts.push({ text: `Profile <strong>updated</strong>`, time: u.updatedAt, color: '#06B6D4', icon: 'pen' });
    acts.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));

    actions.innerHTML = `
      <button class="drawer-close d-action-btn--ghost" title="Print" id="drawerPrint"><i class="fas fa-print"></i></button>
    `;

    body.innerHTML = `
      <div class="d-profile">
        <div class="d-avatar" style="background:${color}">${this.getInitials(u.name)}</div>
        <div class="d-info">
          <span class="d-name">${u.name || 'Unknown'}</span>
          <span class="d-email">${u.email || '-'}</span>
          <div class="d-meta">
            <span class="d-role-badge d-role-badge--${isAdmin ? 'admin' : 'user'}"><i class="fas fa-${isAdmin ? 'shield-alt' : 'user'}"></i> ${isAdmin ? 'Admin' : 'User'}</span>
            <span class="d-joined"><i class="fas fa-calendar"></i> Joined ${this.formatDate(u.createdAt)}</span>
          </div>
        </div>
      </div>
      <div class="d-stats-grid">
        <div class="d-stat-card"><span class="d-stat-v">${stats.formSubs}</span><span class="d-stat-l">Forms</span></div>
        <div class="d-stat-card"><span class="d-stat-v">${stats.pollVotes}</span><span class="d-stat-l">Votes</span></div>
        <div class="d-stat-card"><span class="d-stat-v">${totalActivity}</span><span class="d-stat-l">Activities</span></div>
        <div class="d-stat-card"><span class="d-stat-v">${completionRate}%</span><span class="d-stat-l">Rate</span></div>
      </div>
      <div class="d-section">
        <div class="d-section-h"><i class="fas fa-file-alt"></i> Recent Form Submissions <span class="d-section-count">${userResps.length}</span></div>
        ${recentResps.length === 0 ? '<div class="d-empty"><i class="fas fa-file-alt"></i>No submissions yet</div>' : recentResps.map(r => {
          const f = this.forms.find(x => x.id === r.formId);
          return `<div class="d-item">
            <div class="d-item-icon d-item-icon--form"><i class="fas fa-file-alt"></i></div>
            <div class="d-item-body">
              <div class="d-item-name">${f ? f.name : 'Unknown form'}</div>
              <div class="d-item-time">${this.timeAgo(r.submittedAt)}</div>
            </div>
            <a href="../responses/form-responses.html" class="d-item-action">View</a>
          </div>`;
        }).join('')}
      </div>
      <div class="d-section">
        <div class="d-section-h"><i class="fas fa-check-double"></i> Recent Poll Votes <span class="d-section-count">${userVotes.length}</span></div>
        ${recentVotes.length === 0 ? '<div class="d-empty"><i class="fas fa-check-double"></i>No votes yet</div>' : recentVotes.map(v => {
          const p = this.polls.find(x => x.id === v.pollId);
          return `<div class="d-item">
            <div class="d-item-icon d-item-icon--vote"><i class="fas fa-check-double"></i></div>
            <div class="d-item-body">
              <div class="d-item-name">${p ? p.question : 'Unknown poll'}</div>
              <div class="d-item-time">${this.timeAgo(v.submittedAt)}</div>
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="d-section">
        <div class="d-section-h"><i class="fas fa-history"></i> Activity Timeline</div>
        ${acts.length === 0 ? '<div class="d-empty"><i class="fas fa-history"></i>No activity yet</div>' : `<div class="d-timeline">${acts.slice(0, 8).map(a =>
          `<div class="d-tl-item">
            <div class="d-tl-dot" style="background:${a.color}"><i class="fas fa-${a.icon}" style="font-size:11px"></i></div>
            <div class="d-tl-text">${a.text}</div>
            <div class="d-tl-time">${this.timeAgo(a.time)}</div>
          </div>`
        ).join('')}</div>`}
      </div>
      <div class="d-actions">
        <button class="d-action-btn d-action-btn--primary" id="drawerExport"><i class="fas fa-download"></i> Export Profile</button>
        <button class="d-action-btn d-action-btn--danger" id="drawerDeactivate"><i class="fas fa-${isActive ? 'ban' : 'check-circle'}"></i> ${isActive ? 'Deactivate' : 'Activate'}</button>
      </div>
    `;

    drawer.classList.add('drawer--open');
    overlay.classList.add('drawer-overlay--visible');
    this.closeAllMenus();

    document.getElementById('drawerPrint')?.addEventListener('click', () => window.print());
    document.getElementById('drawerExport')?.addEventListener('click', () => this.exportUserData(u));
    document.getElementById('drawerDeactivate')?.addEventListener('click', () => {
      u.status = isActive ? 'inactive' : 'active';
      Storage.save('users', this.users);
      this.loadData();
      this.renderStats();
      this.renderCards();
      this.renderDrawer(userId);
      this.showToast(`"${u.name}" ${isActive ? 'deactivated' : 'activated'}`, 'success');
    });
  }

  closeDrawer() {
    document.getElementById('userDrawer').classList.remove('drawer--open');
    document.getElementById('drawerOverlay').classList.remove('drawer-overlay--visible');
    this.closeAllMenus();
  }

  closeAllMenus() {
    document.querySelectorAll('.user-card__menu--open').forEach(m => m.classList.remove('user-card__menu--open'));
  }

  closeAllCDDs() {
    document.querySelectorAll('.cdd--open').forEach(c => c.classList.remove('cdd--open'));
  }

  showToast(msg, type) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const t = document.createElement('div');
    t.className = 'toast toast--' + type;
    t.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${msg}`;
    document.body.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('toast--visible')));
    setTimeout(() => { t.classList.remove('toast--visible'); setTimeout(() => t.remove(), 400); }, 2500);
  }

  deleteUser(userId) {
    const u = this.users.find(x => x.id === userId);
    if (!u) return;
    if (!confirm(`Are you sure you want to permanently delete "${u.name}"?`)) return;
    this.users = this.users.filter(x => x.id !== userId);
    Storage.save('users', this.users);
    this.loadData();
    this.renderStats();
    this.renderCards();
    this.renderActivity();
    if (this.selectedUserId === userId) this.closeDrawer();
    this.showToast(`"${u.name}" deleted permanently`, 'success');
  }

  exportUserData(u) {
    const stats = this.getUserStats(u);
    const userResps = this.responses.filter(r => r.userId === u.id);
    const userVotes = this.votes.filter(v => v.userId === u.id);
    let csv = `Field,Value\nName,${u.name || ''}\nEmail,${u.email || ''}\nRole,${u.role || 'user'}\nStatus,${u.status === 'inactive' ? 'Inactive' : 'Active'}\nForms Submitted,${stats.formSubs}\nPoll Votes,${stats.pollVotes}\nJoined,${u.createdAt || ''}\n`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(u.name || 'user').replace(/\s+/g, '_').toLowerCase()}_data.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(`Data exported for "${u.name}"`, 'success');
  }

  bindEvents() {
    // Card click → drawer (only if not clicking interactive elements)
    document.getElementById('usersGrid').addEventListener('click', (e) => {
      const card = e.target.closest('.user-card');
      if (!card) return;
      if (e.target.closest('.user-card__menu-btn') || e.target.closest('.user-card__menu') || e.target.closest('.user-card__view-btn') || e.target.closest('.user-card__delete-btn')) return;
      this.renderDrawer(card.dataset.userId);
    });

    // View button on cards
    document.getElementById('usersGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.user-card__view-btn');
      if (!btn) return;
      const card = btn.closest('.user-card');
      if (card) this.renderDrawer(card.dataset.userId);
    });

    // Delete button on cards
    document.getElementById('usersGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.user-card__delete-btn');
      if (!btn) return;
      e.stopPropagation();
      const userId = btn.dataset.userId;
      if (userId) this.deleteUser(userId);
    });

    // Three-dot menu toggle
    document.getElementById('usersGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.user-card__menu-btn');
      if (!btn) return;
      e.stopPropagation();
      this.closeAllMenus();
      const menu = btn.nextElementSibling;
      if (menu) menu.classList.toggle('user-card__menu--open');
    });

    // Menu actions
    document.addEventListener('click', (e) => {
      const item = e.target.closest('.user-card__menu-item');
      if (!item) return;
      const action = item.dataset.action;
      const menu = item.closest('.user-card__menu');
      const userId = menu?.id?.replace('menu_', '');
      if (!userId) return;
      this.closeAllMenus();

      const u = this.users.find(x => x.id === userId);
      if (!u) return;

      switch (action) {
        case 'view':
          this.renderDrawer(userId);
          break;
        case 'responses':
          this.renderDrawer(userId);
          setTimeout(() => {
            document.querySelector('.d-section-h i.fa-file-alt')?.closest('.d-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 400);
          break;
        case 'votes':
          this.renderDrawer(userId);
          setTimeout(() => {
            document.querySelector('.d-section-h i.fa-check-double')?.closest('.d-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 400);
          break;
        case 'email':
          if (u.email) {
            window.location.href = `mailto:${u.email}`;
            this.showToast(`Opening mail client for "${u.name}"`, 'success');
          } else {
            this.showToast('No email address available', 'error');
          }
          break;
        case 'export-user':
          this.exportUserData(u);
          break;
        case 'activate':
          u.status = 'active';
          Storage.save('users', this.users);
          this.loadData();
          this.renderStats();
          this.renderCards();
          this.showToast(`"${u.name}" activated successfully`, 'success');
          break;
        case 'deactivate':
          u.status = 'inactive';
          Storage.save('users', this.users);
          this.loadData();
          this.renderStats();
          this.renderCards();
          if (this.selectedUserId === userId) this.renderDrawer(userId);
          this.showToast(`"${u.name}" deactivated`, 'success');
          break;
        case 'delete':
          this.deleteUser(userId);
          break;
      }
    });

    // Close menus on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.user-card__menu') && !e.target.closest('.user-card__menu-btn')) {
        this.closeAllMenus();
      }
    });

    // Close drawer
    document.getElementById('drawerClose').addEventListener('click', () => this.closeDrawer());
    document.getElementById('drawerOverlay').addEventListener('click', () => this.closeDrawer());

    // Search
    document.getElementById('searchInput').addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.renderCards();
    });

    // CDD - Role
    this.initCDD('roleFilter', (val) => {
      this.filterRole = val;
      this.renderCards();
    });

    // CDD - Status
    this.initCDD('statusFilter', (val) => {
      this.filterStatus = val;
      this.renderCards();
    });

    // CDD - Sort
    this.initCDD('sortFilter', (val) => {
      this.filterSort = val;
      this.renderCards();
    });

      // Reset filters
    document.getElementById('resetFilters').addEventListener('click', () => {
      this.filterRole = 'user';
      this.filterStatus = 'all';
      this.filterSort = 'newest';
      this.searchQuery = '';
      document.getElementById('searchInput').value = '';
      document.querySelectorAll('.cdd-opt--selected').forEach(o => o.classList.remove('cdd-opt--selected'));
      this.resetCDD('roleFilter', 'User');
      this.resetCDD('statusFilter', 'All Status');
      this.resetCDD('sortFilter', 'Newest');
      this.renderCards();
      this.showToast('Filters reset', 'success');
    });

    // Export
    document.getElementById('exportBtn').addEventListener('click', () => {
      const users = this.getFilteredUsers();
      if (users.length === 0) { this.showToast('No users to export', 'error'); return; }
      let csv = 'Name,Email,Role,Forms Submitted,Votes,Status\n';
      users.forEach(u => {
        const stats = this.getUserStats(u);
        csv += `"${u.name || ''}","${u.email || ''}",${u.role || 'user'},${stats.formSubs},${stats.pollVotes},${u.status === 'inactive' ? 'Inactive' : 'Active'}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'users_export.csv';
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('Users exported successfully', 'success');
    });

    // Invite modal
    document.getElementById('inviteBtn').addEventListener('click', () => {
      document.getElementById('inviteModal').classList.add('modal--visible');
      document.getElementById('overlay').classList.add('overlay--visible');
      document.getElementById('inviteName').value = '';
      document.getElementById('inviteEmail').value = '';
      document.querySelectorAll('.invite-role-btn').forEach(b => b.classList.remove('invite-role-btn--active'));
      document.getElementById('inviteRoleUser').classList.add('invite-role-btn--active');
    });

    document.getElementById('inviteCancel').addEventListener('click', () => {
      document.getElementById('inviteModal').classList.remove('modal--visible');
      document.getElementById('overlay').classList.remove('overlay--visible');
    });

    document.getElementById('inviteModal').addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-bg')) {
        document.getElementById('inviteModal').classList.remove('modal--visible');
        document.getElementById('overlay').classList.remove('overlay--visible');
      }
    });

    document.getElementById('emptyInvite').addEventListener('click', () => {
      document.getElementById('inviteBtn').click();
    });

    document.querySelectorAll('.invite-role-btn').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.invite-role-btn').forEach(x => x.classList.remove('invite-role-btn--active'));
        b.classList.add('invite-role-btn--active');
      });
    });

    document.getElementById('inviteConfirm').addEventListener('click', () => {
      const name = document.getElementById('inviteName').value.trim();
      const email = document.getElementById('inviteEmail').value.trim();
      const role = document.querySelector('.invite-role-btn--active')?.dataset.role || 'user';
      if (!name || !email) { this.showToast('Please fill in all fields', 'error'); return; }
      if (!email.includes('@')) { this.showToast('Invalid email address', 'error'); return; }
      if (this.users.find(u => u.email === email)) { this.showToast('A user with this email already exists', 'error'); return; }
      const newUser = {
        id: 'u_' + Date.now(),
        name,
        email,
        password: 'password123',
        role,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: null,
      };
      this.users.push(newUser);
      Storage.save('users', this.users);
      this.loadData();
      this.renderStats();
      this.renderCards();
      this.renderActivity();
      document.getElementById('inviteModal').classList.remove('modal--visible');
      document.getElementById('overlay').classList.remove('overlay--visible');
      this.showToast(`Invitation sent to ${email}`, 'success');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('searchInput')?.focus();
      }
      if (e.key === 'Escape') {
        this.closeDrawer();
        this.closeAllMenus();
        if (document.getElementById('inviteModal')?.classList.contains('modal--visible')) {
          document.getElementById('inviteModal').classList.remove('modal--visible');
          document.getElementById('overlay').classList.remove('overlay--visible');
        }
      }
    });

    // Close dropdowns on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.cdd')) {
        this.closeAllCDDs();
      }
    });

    window.addEventListener('storage', (e) => {
      if (e.key && e.key.startsWith('ssp_')) {
        this.loadData();
        this.renderStats();
        this.renderCards();
        this.renderActivity();
      }
    });
  }

  initCDD(id, onChange) {
    const el = document.getElementById(id);
    if (!el) return;
    const trigger = el.querySelector('.cdd-trigger');
    const menu = el.querySelector('.cdd-menu');
    const value = el.querySelector('.cdd-trigger__value');

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeAllCDDs();
      el.classList.toggle('cdd--open');
    });

    menu.querySelectorAll('.cdd-opt').forEach(opt => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = opt.dataset.value;
        value.textContent = opt.textContent.trim();
        menu.querySelectorAll('.cdd-opt').forEach(o => o.classList.remove('cdd-opt--selected'));
        opt.classList.add('cdd-opt--selected');
        el.classList.remove('cdd--open');
        if (onChange) onChange(val);
      });

      let autoVal = 'all';
      if (id === 'roleFilter') autoVal = this.filterRole || 'all';
      else if (id === 'sortFilter') autoVal = this.filterSort || 'newest';

      if (opt.dataset.value === autoVal) {
        opt.classList.add('cdd-opt--selected');
        value.textContent = opt.textContent.trim();
      }
    });
  }

  resetCDD(id, label) {
    const el = document.getElementById(id);
    if (!el) return;
    const value = el.querySelector('.cdd-trigger__value');
    if (value) value.textContent = label;
    el.querySelectorAll('.cdd-opt').forEach(o => o.classList.remove('cdd-opt--selected'));
    let defaultVal = 'all';
    if (id === 'roleFilter') defaultVal = 'user';
    else if (id === 'sortFilter') defaultVal = 'newest';
    el.querySelector(`.cdd-opt[data-value="${defaultVal}"]`)?.classList.add('cdd-opt--selected');
  }
}

document.addEventListener('DOMContentLoaded', () => { new App(); });
