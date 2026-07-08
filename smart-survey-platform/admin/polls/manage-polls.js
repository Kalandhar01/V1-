/* CUSTOM DROPDOWN */
class CustomDropdown {
  constructor(el) {
    this.el = el;
    this.trigger = el.querySelector('.cdd-trigger');
    this.menu = el.querySelector('.cdd-menu');
    this.options = el.querySelectorAll('.cdd-option');
    this.valueEl = el.querySelector('.cdd-value');
    this.filterKey = el.dataset.filter;
    this.isOpen = false;
    this.selectedValue = 'all';
    this.onChange = null;

    this.options.forEach(opt => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        this.select(opt.dataset.value, opt.textContent.trim());
      });
    });

    this.trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle();
    });

    this.trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.toggle();
      }
      if (e.key === 'Escape') this.close();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.navigate(e.key === 'ArrowDown' ? 1 : -1);
      }
    });

    document.addEventListener('click', (e) => {
      if (this.isOpen && !this.el.contains(e.target)) this.close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
  }

  toggle() { this.isOpen ? this.close() : this.open(); }

  open() {
    this.isOpen = true;
    this.el.classList.add('cdd--open');
    this.trigger.setAttribute('aria-expanded', 'true');
  }

  close() {
    this.isOpen = false;
    this.el.classList.remove('cdd--open');
    this.trigger.setAttribute('aria-expanded', 'false');
  }

  select(value, label) {
    this.selectedValue = value;
    this.options.forEach(o => {
      const sel = o.dataset.value === value;
      o.classList.toggle('selected', sel);
      o.setAttribute('aria-selected', sel);
    });
    this.valueEl.textContent = label;
    if (this.onChange) this.onChange(value, label);
    this.close();
  }

  navigate(dir) {
    const arr = Array.from(this.options);
    const cur = arr.findIndex(o => o.classList.contains('selected'));
    const next = Math.max(0, Math.min(arr.length - 1, cur + dir));
    arr[next].focus();
  }

  reset() {
    const first = this.options[0];
    if (first) this.select(first.dataset.value, first.textContent.trim());
  }
}

class App {
  constructor() {
    if (!Auth.requireAuth()) return;
    if (!Auth.requireRole('admin')) return;
    this.user = Auth.getCurrentUser();
    this.deleteTargetId = null;
    this.searchQuery = '';
    this.expandedId = null;
    this.openMenuId = null;
    this.dropdowns = {};
    this.init();
  }

  init() {
    if (typeof Utils !== 'undefined' && Utils.checkExpiredItems) {
      Utils.checkExpiredItems();
    }
    Header.load();
    Sidebar.load();
    Header.setLeft(`
      <h1 class="top-title">Manage Polls</h1>
      <p class="top-sub">Create, publish and manage all dynamic polls from one place.</p>
    `);
    Header.prependRight(`
      <div class="top-search">
        <i class="fas fa-search"></i>
        <input type="text" placeholder="Search polls..." id="searchInput" class="top-search-input">
        <span class="top-search-hint">⌘K</span>
      </div>
      <button class="top-icon-btn" id="filterToggle" title="Filters"><i class="fas fa-filter"></i></button>
      <button class="top-icon-btn" id="sortToggle" title="Sort"><i class="fas fa-sort"></i></button>
      <button class="top-icon-btn" id="notifBtn"><i class="fas fa-bell"></i><span class="top-notif-dot"></span></button>
      <a href="create-poll.html" class="top-btn"><i class="fas fa-plus"></i> Create Poll</a>
    `);
    this.initDropdowns();
    this.loadData();
    this.renderStats();
    this.renderPolls();
    this.renderInsights();
    this.renderActivity();
    this.bindEvents();
    setTimeout(() => this.hideSkeleton(), 300);
    const focusId = new URLSearchParams(window.location.search).get('id');
    if (focusId) {
      setTimeout(() => this.toggleExpand(focusId), 600);
    }
  }

  initDropdowns() {
    document.querySelectorAll('.cdd').forEach(el => {
      const dd = new CustomDropdown(el);
      const key = el.dataset.filter;
      this.dropdowns[key] = dd;
      dd.onChange = () => this.applyFilters();
    });
  }

  hideSkeleton() {
    const sk = document.getElementById('loadingSkeleton');
    if (sk) sk.style.display = 'none';
  }



  loadData() {
    this.polls = Storage.get('polls');
    this.votes = Storage.get('votes');
    this.users = Storage.get('users');
  }

  timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  esc(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  getTotalVotesForPoll(pollId) {
    return this.votes.filter(v => v.pollId === pollId).length;
  }

  getPollVoteCount(poll) {
    return (poll.options || []).reduce((sum, o) => sum + (o.votes || 0), 0);
  }

  /* STATS */
  renderStats() {
    const total = this.polls.length;
    const active = this.polls.filter(p => p.status === 'active' && !p.isExpired).length;
    const expired = this.polls.filter(p => p.isExpired || p.status === 'expired').length;
    const draft = this.polls.filter(p => p.status === 'draft').length;
    const totalVotes = this.votes.length;
    const thisMonth = new Date().getMonth();
    const thisYear = new Date().getFullYear();
    const monthCount = this.polls.filter(p => {
      const d = new Date(p.createdAt);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    }).length;

    document.getElementById('sTotal').textContent = total;
    document.getElementById('sActive').textContent = active;
    document.getElementById('sVotes').textContent = totalVotes;
    document.getElementById('sMonth').textContent = monthCount;
    document.getElementById('totalBadge').textContent = total;

    const pct = total > 0 ? Math.round((active / total) * 100) : 0;
    document.getElementById('sTrend1').textContent = total + ' total';
    document.getElementById('sTrend2').textContent = `${active} active, ${expired} expired, ${draft} draft`;
    document.getElementById('sTrend3').textContent = totalVotes + ' total';
    document.getElementById('sTrend4').textContent = monthCount + ' this month';

    this.renderSparkline('sSpark1', this.polls, 'createdAt');
    this.renderSparkline('sSpark2', this.polls.filter(p => p.status === 'active'), 'createdAt');
    this.renderSparkline('sSpark3', this.votes, 'submittedAt');
    this.renderSparkline('sSpark4', this.polls, 'createdAt');
  }

  renderSparkline(containerId, items, dateKey) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const svg = container.querySelector('polyline');
    if (!svg) return;
    if (items.length === 0) {
      svg.setAttribute('points', '');
      return;
    }
    const sorted = [...items].sort((a, b) => new Date(a[dateKey] || 0) - new Date(b[dateKey] || 0));
    const count = sorted.length;
    const points = count === 1
      ? '0,28 100,28'
      : sorted.map((item, i) => {
          const x = (i / (count - 1)) * 100;
          const y = 28 - ((i / (count - 1)) * 24);
          return `${x},${Math.round(y)}`;
        }).join(' ');
    svg.setAttribute('points', points);
  }

  /* FILTER / SORT */
  applyFilters() {
    let filtered = [...this.polls];
    const status = this.dropdowns.status ? this.dropdowns.status.selectedValue : 'all';
    const pollType = this.dropdowns.pollType ? this.dropdowns.pollType.selectedValue : 'all';
    const category = this.dropdowns.category ? this.dropdowns.category.selectedValue : 'all';
    const sort = this.dropdowns.sort ? this.dropdowns.sort.selectedValue : 'newest';

    if (status === 'active') filtered = filtered.filter(p => p.status === 'active' && !p.isExpired);
    else if (status === 'expired') filtered = filtered.filter(p => p.isExpired || p.status === 'expired');
    else if (status !== 'all') filtered = filtered.filter(p => p.status === status);
    if (pollType !== 'all') filtered = filtered.filter(p => p.choiceType === pollType);
    if (category !== 'all') filtered = filtered.filter(p => (p.category || 'general') === category);

    if (sort === 'newest') filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else if (sort === 'oldest') filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else if (sort === 'votes') {
      filtered.sort((a, b) => {
        const aV = this.getTotalVotesForPoll(a.id);
        const bV = this.getTotalVotesForPoll(b.id);
        return bV - aV;
      });
    }

    const label = status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1);
    document.getElementById('pollsTitle').textContent = label + ' Polls';
    this.renderPollCards(filtered);
  }

  /* POLL CARDS */
  renderPolls() {
    this.applyFilters();
  }

  renderPollCards(filtered) {
    const list = document.getElementById('pollList');
    const badge = document.getElementById('pollsBadge');
    badge.textContent = filtered.length;
    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state">
        <i class="fas fa-poll"></i>
        <h3>No Polls Created Yet</h3>
        <p>Start collecting opinions by creating your first poll.</p>
        <a href="create-poll.html" class="empty-btn"><i class="fas fa-plus" style="font-size:14px"></i> Create Poll</a>
      </div>`;
      return;
    }
    list.innerHTML = filtered.map(p => this.buildPollCard(p)).join('');
  }

  buildPollCard(p) {
    const options = p.options || [];
    const totalOpts = options.length;
    const voteCount = this.getTotalVotesForPoll(p.id);
    const cat = p.category || 'general';
    const choiceType = p.choiceType === 'multiple' ? 'Multiple' : 'Single';
    const created = new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const updated = new Date(p.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const isExpanded = this.expandedId === p.id;
    const isExpired = p.isExpired || p.status === 'expired';
    let expiryHtml = '';
    if (isExpired && p.endDate) {
      const endStr = p.endTime ? `${p.endDate}T${p.endTime}` : `${p.endDate}T23:59`;
      expiryHtml = `<span class="p-badge p-badge--expired">Expired ${this.timeAgo(endStr)}</span>`;
    } else if (!p.noExpiry && p.endDate) {
      const endStr = p.endTime ? `${p.endDate}T${p.endTime}` : `${p.endDate}T23:59`;
      const diff = new Date(endStr) - Date.now();
      if (diff > 0) {
        const days = Math.ceil(diff / 86400000);
        expiryHtml = `<span class="p-badge p-badge--category">Expires ${days > 1 ? `in ${days}d` : 'Tomorrow'} ${p.endTime ? p.endTime.slice(0,5) : ''}</span>`;
      } else {
        expiryHtml = `<span class="p-badge p-badge--expired">Expired ${this.timeAgo(endStr)}</span>`;
      }
    } else {
      expiryHtml = `<span class="p-badge p-badge--category">Never Expires</span>`;
    }

    const maxPossible = voteCount > 0 ? totalOpts * voteCount : 1;
    const participation = voteCount > 0 ? Math.min(Math.round((voteCount / maxPossible) * 100), 100) : 0;

    let remaining = '—';
    if (p.endsAt) {
      const end = new Date(p.endsAt);
      const now = Date.now();
      if (end > now) {
        const days = Math.ceil((end - now) / 86400000);
        remaining = days > 1 ? `${days}d left` : days === 1 ? '1d left' : '< 1d left';
      } else {
        remaining = 'Ended';
      }
    }

    return `<div class="poll-card ${isExpanded ? 'poll-card--expanded' : ''}" data-id="${p.id}">
      <div class="poll-card-header" data-action="toggle">
        <div class="poll-card-icon" style="background:${p.status === 'active' ? 'var(--accent-light)' : p.status === 'closed' ? 'rgba(239,68,68,0.08)' : 'var(--b2)'};color:${p.status === 'active' ? 'var(--purple)' : p.status === 'closed' ? 'var(--red)' : 'var(--t3)'}">
          <i class="fas fa-poll"></i>
        </div>
        <div class="poll-card-body">
          <div class="poll-card-question">${this.esc(p.question)}</div>
          ${p.description ? `<div class="poll-card-desc">${this.esc(p.description)}</div>` : ''}
          <div class="poll-card-badges">
            <span class="p-badge p-badge--${isExpired ? 'expired' : p.status}">${isExpired ? '🔴 Expired' : p.status === 'active' ? '🟢 Active' : p.status === 'draft' ? '🟡 Draft' : p.status}</span>
            ${expiryHtml}
            <span class="p-badge p-badge--${choiceType.toLowerCase()}">${choiceType} Choice</span>
            <span class="p-badge p-badge--category">${cat}</span>
          </div>
        </div>
        <div class="poll-card-actions">
          <div class="p-ghost">
            <button class="p-ghost-btn p-ghost-btn--view" data-action="preview" data-id="${p.id}" aria-label="Preview">
              <i class="fas fa-eye"></i>
            </button>
            <button class="p-ghost-btn p-ghost-btn--edit" data-action="edit" data-id="${p.id}" aria-label="Edit">
              <i class="fas fa-pen"></i>
            </button>
            <button class="p-ghost-btn p-ghost-btn--delete" data-action="delete" data-id="${p.id}" aria-label="Delete">
              <i class="fas fa-trash-alt"></i>
            </button>
          </div>
          <label class="poll-toggle">
            <input type="checkbox" ${p.status === 'active' ? 'checked' : ''} data-action="toggle-status" data-id="${p.id}">
            <span class="poll-toggle-slider"></span>
          </label>
          <button class="p-dot-btn" data-action="context-menu" data-id="${p.id}" aria-label="More actions">
            <i class="fas fa-ellipsis-v"></i>
          </button>
          <div class="p-context-menu" data-context-menu="${p.id}">
            <button class="p-context-item" data-action="preview" data-id="${p.id}">
              <span class="p-context-item-icon"><i class="fas fa-eye"></i></span>
              <span class="p-context-item-body">
                <span class="p-context-item-label">Preview</span>
                <span class="p-context-item-desc">Open the live poll preview</span>
              </span>
            </button>
            <button class="p-context-item" data-action="edit" data-id="${p.id}">
              <span class="p-context-item-icon"><i class="fas fa-pen"></i></span>
              <span class="p-context-item-body">
                <span class="p-context-item-label">Edit</span>
                <span class="p-context-item-desc">Modify poll question and options</span>
              </span>
            </button>
            <button class="p-context-item" data-action="results" data-id="${p.id}">
              <span class="p-context-item-icon"><i class="fas fa-chart-bar"></i></span>
              <span class="p-context-item-body">
                <span class="p-context-item-label">Results</span>
                <span class="p-context-item-desc">View poll results and statistics</span>
              </span>
            </button>
            <button class="p-context-item" data-action="duplicate" data-id="${p.id}">
              <span class="p-context-item-icon"><i class="fas fa-copy"></i></span>
              <span class="p-context-item-body">
                <span class="p-context-item-label">Duplicate</span>
                <span class="p-context-item-desc">Create a copy of this poll</span>
              </span>
            </button>
            <button class="p-context-item" data-action="share" data-id="${p.id}">
              <span class="p-context-item-icon"><i class="fas fa-share-alt"></i></span>
              <span class="p-context-item-body">
                <span class="p-context-item-label">Share</span>
                <span class="p-context-item-desc">Copy public poll link</span>
              </span>
            </button>
            <div class="p-context-divider"></div>
            <button class="p-context-item" data-action="export" data-id="${p.id}">
              <span class="p-context-item-icon"><i class="fas fa-download"></i></span>
              <span class="p-context-item-body">
                <span class="p-context-item-label">Export Results</span>
                <span class="p-context-item-desc">Download results as CSV</span>
              </span>
            </button>
            <button class="p-context-item" data-action="analytics" data-id="${p.id}">
              <span class="p-context-item-icon"><i class="fas fa-chart-pie"></i></span>
              <span class="p-context-item-body">
                <span class="p-context-item-label">Analytics</span>
                <span class="p-context-item-desc">View poll analytics</span>
              </span>
            </button>
            <div class="p-context-divider"></div>
            <button class="p-context-item p-context-item--danger" data-action="delete" data-id="${p.id}">
              <span class="p-context-item-icon"><i class="fas fa-trash-alt"></i></span>
              <span class="p-context-item-body">
                <span class="p-context-item-label">Delete</span>
                <span class="p-context-item-desc">Remove this poll permanently</span>
              </span>
            </button>
          </div>
        </div>
      </div>
      <div class="poll-card-stats">
        <span class="p-stat"><i class="fas fa-list-ol"></i><strong>${totalOpts}</strong> options</span>
        <span class="p-stat"><i class="fas fa-vote-yea"></i><strong>${voteCount}</strong> votes</span>
        <span class="p-stat"><i class="fas fa-percent"></i><strong>${participation}%</strong> participation</span>
        <span class="p-stat"><i class="fas fa-hourglass-half"></i><strong>${remaining}</strong></span>
      </div>
      <div class="poll-card-progress">
        <div class="p-progress-bar"><div class="p-progress-fill p-progress-fill--purple" style="width:${Math.min(participation, 100)}%"></div></div>
        <div class="p-progress-row">
          <span>Participation rate</span>
          <span class="p-progress-right">
            <span>${participation}% · ${voteCount} total votes</span>
            <button class="p-expand-btn" data-action="toggle" data-id="${p.id}" aria-label="Toggle details">
              <span class="p-expand-text">${isExpanded ? 'Hide' : 'Details'}</span>
              <i class="fas fa-chevron-down p-expand-icon"></i>
            </button>
          </span>
        </div>
      </div>
      <div class="poll-card-details">
        <div class="p-details-inner">
          <div class="p-details-grid">
            <div class="p-details-col">
              <h4><i class="fas fa-list-check"></i> Poll Options</h4>
              <div class="p-option-list">${this.buildOptionsHtml(p)}</div>
            </div>
            <div class="p-details-col">
              <h4><i class="fas fa-cog"></i> Poll Configuration</h4>
              <div class="p-config-grid">
                <div class="p-config-card">
                  <div class="p-config-icon p-config-icon--purple"><i class="fas fa-check-circle"></i></div>
                  <div class="p-config-body">
                    <span class="p-config-label">Choice Type</span>
                    <span class="p-config-value">${choiceType} Choice</span>
                  </div>
                </div>
                <div class="p-config-card">
                  <div class="p-config-icon p-config-icon--blue"><i class="fas fa-tag"></i></div>
                  <div class="p-config-body">
                    <span class="p-config-label">Category</span>
                    <span class="p-config-value">${cat}</span>
                  </div>
                </div>
                <div class="p-config-card">
                  <div class="p-config-icon p-config-icon--green"><i class="fas fa-calendar-alt"></i></div>
                  <div class="p-config-body">
                    <span class="p-config-label">Created</span>
                    <span class="p-config-value">${created}</span>
                  </div>
                </div>
                <div class="p-config-card">
                  <div class="p-config-icon p-config-icon--amber"><i class="fas fa-sync-alt"></i></div>
                  <div class="p-config-body">
                    <span class="p-config-label">Updated</span>
                    <span class="p-config-value">${updated}</span>
                  </div>
                </div>
                <div class="p-config-card">
                  <div class="p-config-icon p-config-icon--pink"><i class="fas fa-clock"></i></div>
                  <div class="p-config-body">
                    <span class="p-config-label">End Date</span>
                    <span class="p-config-value">${p.endsAt ? new Date(p.endsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No end date'}</span>
                  </div>
                </div>
                <div class="p-config-card">
                  <div class="p-config-icon p-config-icon--purple"><i class="fas fa-list-ol"></i></div>
                  <div class="p-config-body">
                    <span class="p-config-label">Options</span>
                    <span class="p-config-value">${totalOpts} options</span>
                  </div>
                </div>
              </div>
              <h4><i class="fas fa-users"></i> Recent Voters</h4>
              <div class="p-voters-mini" id="miniVoters${p.id}">${this.buildRecentVotersHtml(p.id)}</div>
            </div>
          </div>
          <div class="p-analytics-strip">
            <div class="p-analytics-item" style="--i:0">
              <div class="p-analytics-icon p-analytics-icon--purple"><i class="fas fa-list-ol"></i></div>
              <div class="p-analytics-body">
                <span class="p-analytics-value">${totalOpts}</span>
                <span class="p-analytics-label">Options</span>
              </div>
            </div>
            <div class="p-analytics-item" style="--i:1">
              <div class="p-analytics-icon p-analytics-icon--green"><i class="fas fa-vote-yea"></i></div>
              <div class="p-analytics-body">
                <span class="p-analytics-value">${voteCount}</span>
                <span class="p-analytics-label">Votes</span>
              </div>
            </div>
            <div class="p-analytics-item" style="--i:2">
              <div class="p-analytics-icon p-analytics-icon--blue"><i class="fas fa-percent"></i></div>
              <div class="p-analytics-body">
                <span class="p-analytics-value">${participation}%</span>
                <span class="p-analytics-label">Participation</span>
              </div>
            </div>
            <div class="p-analytics-item" style="--i:3">
              <div class="p-analytics-icon p-analytics-icon--amber"><i class="fas fa-hourglass-half"></i></div>
              <div class="p-analytics-body">
                <span class="p-analytics-value">${remaining}</span>
                <span class="p-analytics-label">Status</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  }

  buildOptionsHtml(poll) {
    const options = poll.options || [];
    const pollVotes = this.votes.filter(v => v.pollId === poll.id);
    const totalVotes = pollVotes.length;
    if (options.length === 0) {
      return '<div style="font-size:13px;color:var(--t3);padding:12px 14px;background:var(--b2);border-radius:12px;text-align:center">No options configured</div>';
    }
    const optionVotes = options.map(o => pollVotes.filter(v => (v.selectedOptions || []).includes(o.label || o)).length);
    const maxVotes = Math.max(...optionVotes, 1);

    return options.map((opt, i) => {
      const v = optionVotes[i];
      const pct = totalVotes > 0 ? Math.round((v / totalVotes) * 100) : 0;
      const isWinner = totalVotes > 0 && v === maxVotes && v > 0;
      return `<div class="p-option-row" style="--i:${i}">
        <div class="p-option-bar" style="width:${pct}%"></div>
        <div class="p-option-rank">${i + 1}</div>
        <span class="p-option-label">${this.esc(opt.label)}</span>
        <div class="p-option-stats">
          ${isWinner ? '<span class="p-option-winner"><i class="fas fa-crown"></i> Winner</span>' : ''}
          <span class="p-option-pct">${pct}%</span>
          <span class="p-option-votes">${v} vote${v !== 1 ? 's' : ''}</span>
        </div>
      </div>`;
    }).join('');
  }

  buildRecentVotersHtml(pollId) {
    const recent = this.votes
      .filter(v => v.pollId === pollId)
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
      .slice(0, 5);
    if (recent.length === 0) {
      return '<div class="p-voter-empty">No votes yet</div>';
    }
    return recent.map((v, vi) => {
      const u = Storage.getById('users', v.userId);
      const name = u ? u.name : 'Anonymous';
      const opts = Array.isArray(v.selectedOptions) ? v.selectedOptions.join(', ') : '';
      return `<div class="p-voter-card" style="--i:${vi}">
        <div class="p-voter-avatar">${name.charAt(0).toUpperCase()}</div>
        <div class="p-voter-body">
          <span class="p-voter-name">${this.esc(name)}</span>
          <span class="p-voter-meta">${opts ? this.esc(opts) + ' · ' : ''}${this.timeAgo(v.submittedAt)}</span>
        </div>
      </div>`;
    }).join('');
  }

  /* TOGGLE EXPAND */
  toggleExpand(id) {
    this.expandedId = this.expandedId === id ? null : id;
    this.applyFilters();
    if (this.expandedId) {
      this.loadRecentVoters(this.expandedId);
      const card = document.querySelector(`.poll-card[data-id="${this.expandedId}"]`);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /* TOGGLE STATUS */
  toggleStatus(id) {
    const poll = Storage.getById('polls', id);
    if (!poll) return;
    let ns;
    if (poll.status === 'active') ns = 'inactive';
    else if (poll.status === 'inactive') ns = 'active';
    else if (poll.status === 'draft') ns = 'active';
    else ns = 'active';
    Storage.update('polls', id, { status: ns });
    if (this.expandedId === id) this.expandedId = null;
    this.loadData();
    this.renderStats();
    this.renderInsights();
    this.renderActivity();
    this.applyFilters();
    this.showToast(`"${poll.question}" ${ns === 'active' ? 'published' : 'deactivated'}`, 'success');
  }

  /* DUPLICATE */
  duplicatePoll(id) {
    const poll = Storage.getById('polls', id);
    if (!poll) return;
    const copy = { ...poll, id: undefined, question: poll.question + ' (Copy)', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), status: 'draft', options: (poll.options || []).map(o => ({ ...o, votes: 0 })) };
    Storage.add('polls', copy);
    this.loadData();
    this.renderStats();
    this.renderInsights();
    this.renderActivity();
    this.applyFilters();
    this.showToast(`"${poll.question}" duplicated successfully`, 'success');
  }

  /* SHARE */
  sharePoll(id) {
    const poll = Storage.getById('polls', id);
    if (!poll) return;
    const url = window.location.origin + '/user/polls/poll-details.html?id=' + id;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        this.showToast(`Share link for "${poll.question}" copied`, 'success');
      }).catch(() => {
        this.showToast(`Share link: ${url}`, 'success');
      });
    } else {
      this.showToast(`Share link: ${url}`, 'success');
    }
  }

  /* DELETE */
  confirmDelete(id) {
    const poll = Storage.getById('polls', id);
    if (!poll) return;
    this.deleteTargetId = id;
    document.getElementById('deletePollName').textContent = `"${poll.question}"`;
    document.getElementById('deleteModal').classList.add('modal--visible');
  }

  executeDelete() {
    if (!this.deleteTargetId) return;
    const poll = Storage.getById('polls', this.deleteTargetId);
    const name = poll ? poll.question : 'Unknown';
    Storage.delete('polls', this.deleteTargetId);
    this.votes.filter(v => v.pollId === this.deleteTargetId).forEach(v => Storage.delete('votes', v.id));
    if (this.expandedId === this.deleteTargetId) this.expandedId = null;
    this.deleteTargetId = null;
    document.getElementById('deleteModal').classList.remove('modal--visible');
    this.loadData();
    this.renderStats();
    this.renderInsights();
    this.renderActivity();
    this.applyFilters();
    this.showToast(`"${name}" deleted permanently`, 'success');
  }

  /* CONTEXT MENU */
  closeAllMenus() {
    this.openMenuId = null;
    document.querySelectorAll('.p-context-menu').forEach(m => m.classList.remove('p-context-menu--open'));
    document.querySelectorAll('.p-dot-btn').forEach(b => b.classList.remove('p-dot-btn--open'));
  }

  toggleMenu(id) {
    if (this.openMenuId === id) {
      this.closeAllMenus();
      return;
    }
    this.closeAllMenus();
    const menu = document.querySelector(`[data-context-menu="${id}"]`);
    const btn = document.querySelector(`button.p-dot-btn[data-id="${id}"]`);
    if (menu) menu.classList.add('p-context-menu--open');
    if (btn) btn.classList.add('p-dot-btn--open');
    this.openMenuId = id;
  }

  /* INSIGHTS */
  renderInsights() {
    const active = this.polls.filter(p => p.status === 'active').length;
    const today = new Date().toISOString().slice(0, 10);
    const votesToday = this.votes.filter(v => v.submittedAt && v.submittedAt.slice(0, 10) === today).length;

    const endingSoon = this.polls.filter(p => {
      if (!p.endsAt || p.status !== 'active') return false;
      const end = new Date(p.endsAt);
      const diff = end - Date.now();
      return diff > 0 && diff <= 7 * 86400000;
    }).length;

    let highestVoted = '-';
    let highestCount = 0;
    this.polls.forEach(p => {
      const c = this.getTotalVotesForPoll(p.id);
      if (c > highestCount) { highestVoted = p.question; highestCount = c; }
    });

    const last7 = new Date(Date.now() - 7 * 86400000).toISOString();
    let mostActive = '-';
    let mostActiveCount = 0;
    this.polls.forEach(p => {
      const c = this.votes.filter(v => v.pollId === p.id && v.submittedAt && v.submittedAt >= last7).length;
      if (c > mostActiveCount) { mostActive = p.question; mostActiveCount = c; }
    });

    document.getElementById('pHighestVoted').textContent = highestVoted;
    document.getElementById('pMostActive').textContent = mostActive;
    document.getElementById('pActivePolls').textContent = active;
    document.getElementById('pVotesToday').textContent = votesToday;
    document.getElementById('pEndingSoon').textContent = endingSoon;
    document.getElementById('panelUpdated').textContent = 'Updated ' + this.timeAgo(new Date().toISOString());
  }

  /* ACTIVITY */
  renderActivity() {
    const list = document.getElementById('activityList');
    const badge = document.getElementById('actBadge');
    const acts = [];
    const colors = ['var(--accent-light)', 'rgba(16,185,129,0.08)', 'rgba(6,182,212,0.08)', 'rgba(245,158,11,0.08)', 'rgba(236,72,153,0.08)'];
    const icons = ['fa-poll', 'fa-check', 'fa-rotate', 'fa-clipboard-list', 'fa-vote-yea'];

    this.polls.forEach(p => {
      acts.push({ text: `<strong>${this.esc(p.question)}</strong> poll created`, time: p.createdAt, icon: 'fa-poll', bg: colors[0] });
      if (p.updatedAt && p.updatedAt !== p.createdAt) {
        const action = p.status === 'active' ? 'published' : p.status === 'closed' ? 'closed' : 'updated';
        const bg = p.status === 'active' ? colors[1] : p.status === 'closed' ? colors[4] : colors[2];
        acts.push({ text: `<strong>${this.esc(p.question)}</strong> ${action}`, time: p.updatedAt, icon: p.status === 'active' ? 'fa-check' : p.status === 'closed' ? 'fa-archive' : 'fa-rotate', bg });
      }
    });
    this.votes.forEach(v => {
      const p = Storage.getById('polls', v.pollId);
      const u = Storage.getById('users', v.userId);
      if (p && u) acts.push({ text: `<strong>${this.esc(u.name)}</strong> voted on <strong>${this.esc(p.question)}</strong>`, time: v.submittedAt, icon: 'fa-vote-yea', bg: colors[3] });
    });
    acts.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    const shown = acts.slice(0, 10);
    badge.textContent = acts.length;
    if (shown.length === 0) {
      list.innerHTML = '<div style="padding:24px 0;text-align:center;color:var(--t3);font-size:14px">No activity yet</div>';
      return;
    }
    list.innerHTML = shown.map(a =>
      `<div class="act-item"><div class="act-dot" style="background:${a.bg}"><i class="fas ${a.icon}"></i></div><div class="act-body"><div class="act-text">${a.text}</div><div class="act-time">${this.timeAgo(a.time)}</div></div></div>`
    ).join('');
  }

  /* TOAST */
  showToast(msg, type) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast toast--' + type;
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('toast--visible')));
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('toast--visible'), 3000);
  }

  /* EVENTS */
  bindEvents() {
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.p-context-menu') && !e.target.closest('.p-dot-btn')) {
        this.closeAllMenus();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.getElementById('deleteModal').classList.remove('modal--visible');
        this.closeAllMenus();
      }
    });

    document.querySelector('.top-search-input').addEventListener('input', (e) => {
      this.searchQuery = e.target.value.toLowerCase().trim();
      document.querySelectorAll('.poll-card').forEach(card => {
        card.style.display = card.textContent.toLowerCase().includes(this.searchQuery) ? '' : 'none';
      });
    });

    document.getElementById('resetFilters').addEventListener('click', () => {
      Object.values(this.dropdowns).forEach(dd => dd.reset());
      this.searchQuery = '';
      const inp = document.querySelector('.top-search-input');
      if (inp) inp.value = '';
      document.querySelectorAll('.poll-card').forEach(c => c.style.display = '');
      this.applyFilters();
    });

    document.getElementById('pollList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === 'toggle') {
        if (e.target.closest('.poll-card-actions')) return;
        this.toggleExpand(id);
      }
      else if (action === 'toggle-status') {
        e.preventDefault();
        this.toggleStatus(id);
      }
      else if (action === 'context-menu') {
        e.stopPropagation();
        this.toggleMenu(id);
        return;
      }
      else if (action === 'edit') window.location.href = 'create-poll.html?id=' + id;
      else if (action === 'preview') window.open('preview-poll.html?id=' + id, '_blank');
      else if (action === 'results') window.open('poll-results.html?id=' + id, '_blank');
      else if (action === 'duplicate') this.duplicatePoll(id);
      else if (action === 'share') this.sharePoll(id);
      else if (action === 'export') this.showToast('Export feature coming soon', 'success');
      else if (action === 'analytics') this.showToast('Analytics feature coming soon', 'success');
      else if (action === 'delete') this.confirmDelete(id);
      this.closeAllMenus();
    });

    document.getElementById('deleteCancel').addEventListener('click', () => {
      this.deleteTargetId = null;
      document.getElementById('deleteModal').classList.remove('modal--visible');
    });
    document.getElementById('deleteModalBg').addEventListener('click', () => {
      this.deleteTargetId = null;
      document.getElementById('deleteModal').classList.remove('modal--visible');
    });
    document.getElementById('deleteConfirm').addEventListener('click', () => this.executeDelete());
  }
}

document.addEventListener('DOMContentLoaded', () => { new App(); });
