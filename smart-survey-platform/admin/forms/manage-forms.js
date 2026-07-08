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
      if (e.key === 'Escape') {
        this.close();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.navigate(e.key === 'ArrowDown' ? 1 : -1);
      }
    });

    document.addEventListener('click', (e) => {
      if (this.isOpen && !this.el.contains(e.target)) {
        this.close();
      }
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
      <h1 class="top-title">Manage Forms</h1>
      <p class="top-sub">Create, edit, organize and monitor all dynamic forms from one place.</p>
    `);
    Header.prependRight(`
      <div class="top-search">
        <i class="fas fa-search"></i>
        <input type="text" placeholder="Search forms..." class="top-search-input" id="searchInput">
        <span class="top-search-hint">⌘K</span>
      </div>
      <button class="top-icon-btn" id="filterToggle" title="Filters"><i class="fas fa-filter"></i></button>
      <button class="top-icon-btn" id="sortToggle" title="Sort"><i class="fas fa-sort"></i></button>
      <button class="top-icon-btn" id="notifBtn"><i class="fas fa-bell"></i><span class="top-notif-dot"></span></button>
      <a href="create-form.html" class="top-btn"><i class="fas fa-plus"></i> Create Form</a>
    `);
    this.initDropdowns();
    this.loadData();
    this.renderStats();
    this.renderForms();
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
    this.forms = Storage.get('forms');
    this.responses = Storage.get('responses');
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

  /* STATS */
  renderStats() {
    const total = this.forms.length;
    const active = this.forms.filter(f => f.status === 'active' && !f.isExpired).length;
    const expired = this.forms.filter(f => f.isExpired || f.status === 'expired').length;
    const draft = this.forms.filter(f => f.status === 'draft').length;
    const published = this.forms.filter(f => f.status === 'active').length;
    const respCount = this.responses.length;
    const thisMonth = new Date().getMonth();
    const thisYear = new Date().getFullYear();
    const monthCount = this.forms.filter(f => {
      const d = new Date(f.createdAt);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    }).length;

    document.getElementById('sTotal').textContent = total;
    document.getElementById('sActive').textContent = active;
    document.getElementById('sResponses').textContent = respCount;
    document.getElementById('sMonth').textContent = monthCount;
    document.getElementById('totalBadge').textContent = total;

    const pct = total > 0 ? Math.round((active / total) * 100) : 0;
    document.getElementById('sTrend1').textContent = total + ' total';
    document.getElementById('sTrend2').textContent = `${active} active, ${expired} expired, ${draft} draft`;
    document.getElementById('sTrend3').textContent = respCount + ' total';
    document.getElementById('sTrend4').textContent = monthCount + ' this month';

    this.renderSparkline('sSpark1', this.forms, 'createdAt');
    this.renderSparkline('sSpark2', this.forms.filter(f => f.status === 'active'), 'createdAt');
    this.renderSparkline('sSpark3', this.responses, 'submittedAt');
    this.renderSparkline('sSpark4', this.forms, 'createdAt');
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
    let filtered = [...this.forms];
    const status = this.dropdowns.status ? this.dropdowns.status.selectedValue : 'all';
    const subType = this.dropdowns.subType ? this.dropdowns.subType.selectedValue : 'all';
    const category = this.dropdowns.category ? this.dropdowns.category.selectedValue : 'all';
    const sort = this.dropdowns.sort ? this.dropdowns.sort.selectedValue : 'newest';

    if (status === 'active') filtered = filtered.filter(f => f.status === 'active' && !f.isExpired);
    else if (status === 'expired') filtered = filtered.filter(f => f.isExpired || f.status === 'expired');
    else if (status !== 'all') filtered = filtered.filter(f => f.status === status);
    if (subType !== 'all') filtered = filtered.filter(f => f.submissionType === subType);
    if (category !== 'all') filtered = filtered.filter(f => (f.category || 'survey') === category);

    if (sort === 'newest') filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else if (sort === 'oldest') filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else if (sort === 'responses') {
      filtered.sort((a, b) => {
        const aR = this.responses.filter(r => r.formId === a.id).length;
        const bR = this.responses.filter(r => r.formId === b.id).length;
        return bR - aR;
      });
    }

    const label = status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1);
    document.getElementById('formsTitle').textContent = label + ' Forms';
    this.renderFormCards(filtered);
  }

  /* FORM CARDS */
  renderForms() {
    this.applyFilters();
  }

  renderFormCards(filtered) {
    const list = document.getElementById('formList');
    const badge = document.getElementById('formsBadge');
    badge.textContent = filtered.length;
    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state">
        <i class="fas fa-file-alt" style="font-size:60px;opacity:0.1;margin-bottom:16px"></i>
        <h3>No Forms Created Yet</h3>
        <p>Create your first dynamic form to start collecting responses.</p>
        <a href="create-form.html" class="empty-btn"><i class="fas fa-plus" style="font-size:14px"></i> Create Form</a>
      </div>`;
      return;
    }
    list.innerHTML = filtered.map(f => this.buildFormCard(f)).join('');
  }

  getFieldIcon(type) {
    const map = { text: 'fa-font', number: 'fa-hashtag', date: 'fa-calendar', dropdown: 'fa-chevron-down', radio: 'fa-dot-circle', checkbox: 'fa-check-square', textarea: 'fa-align-left', email: 'fa-envelope', tel: 'fa-phone', phone: 'fa-phone', url: 'fa-link', file: 'fa-file-upload' };
    return map[type] || 'fa-font';
  }
  getFieldTypeLabel(type) {
    const map = { text: 'Text Field', number: 'Number Field', date: 'Date Picker', dropdown: 'Dropdown', radio: 'Radio Button', checkbox: 'Checkbox', textarea: 'Text Area', email: 'Email Field', tel: 'Phone Field', phone: 'Phone Field', url: 'URL Field', file: 'File Upload' };
    return map[type] || 'Text Field';
  }

  buildFormCard(f) {
    const respCount = this.responses.filter(r => r.formId === f.id).length;
    const fields = f.fields || [];
    const cat = f.category || (f.submissionType === 'single' ? 'survey' : 'feedback');
    const subType = f.submissionType === 'single' ? 'Single' : 'Multiple';
    const created = new Date(f.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const updated = new Date(f.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const isExpired = f.isExpired || f.status === 'expired';
    const isExpanded = this.expandedId === f.id;

    let expiryHtml = '';
    if (isExpired && f.endDate) {
      const endStr = f.endTime ? `${f.endDate}T${f.endTime}` : `${f.endDate}T23:59`;
      expiryHtml = `<span class="f-badge f-badge--expired">Expired ${this.timeAgo(endStr)}</span>`;
    } else if (!f.noExpiry && f.endDate) {
      const endStr = f.endTime ? `${f.endDate}T${f.endTime}` : `${f.endDate}T23:59`;
      const diff = new Date(endStr) - Date.now();
      if (diff > 0) {
        const days = Math.ceil(diff / 86400000);
        expiryHtml = `<span class="f-badge f-badge--category">Expires ${days > 1 ? `in ${days}d` : 'Tomorrow'} ${f.endTime ? f.endTime.slice(0,5) : ''}</span>`;
      } else {
        expiryHtml = `<span class="f-badge f-badge--expired">Expired ${this.timeAgo(endStr)}</span>`;
      }
    } else {
      expiryHtml = `<span class="f-badge f-badge--category">Never Expires</span>`;
    }
    const estTime = fields.length * 1.5;
    const reqCount = fields.filter(fld => fld.required).length;
    const compRate = respCount > 0 ? Math.min(Math.round((respCount / (fields.length || 1)) * 20), 100) : 0;

    /* ─── Premium Field Cards ─── */
    let fieldsHtml = '';
    if (fields.length > 0) {
      fieldsHtml = fields.slice(0, 6).map((fld, i) => {
        const icon = this.getFieldIcon(fld.type);
        const typeLabel = this.getFieldTypeLabel(fld.type);
        const isReq = fld.required;
        const hasOptions = (fld.type === 'dropdown' || fld.type === 'radio' || fld.type === 'checkbox') && fld.options && fld.options.length > 0;
        const optionsHtml = hasOptions ? `<div class="f-field-options-list">${fld.options.map(o => `<span class="f-field-option-tag">${this.esc(o.label || o)}</span>`).join('')}</div>` : '';
        return `<div class="f-field-card" style="--i:${i}">
          <div class="f-field-icon ${isReq ? '' : 'f-field-icon--optional'}"><i class="fas ${icon}"></i></div>
          <div class="f-field-info">
            <span class="f-field-label">${this.esc(fld.label || fld.name)}</span>
            <span class="f-field-type">${typeLabel}</span>
            ${optionsHtml}
          </div>
          <span class="f-field-badge f-field-badge--${isReq ? 'required' : 'optional'}">${isReq ? 'Required' : 'Optional'}</span>
        </div>`;
      }).join('');
      if (fields.length > 6) {
        fieldsHtml += `<div class="f-field-card f-field-card--more" style="--i:6"><i class="fas fa-plus"></i> +${fields.length - 6} more fields</div>`;
      }
    } else {
      fieldsHtml = `<div style="font-size:13px;color:var(--t3);padding:12px 14px;background:var(--b2);border-radius:12px;text-align:center">No fields configured</div>`;
    }

    /* ─── Config Cards ─── */
    const configCards = [
      { icon: 'fa-check-circle', color: 'purple', label: 'Submission', value: subType + ' Submission' },
      { icon: 'fa-folder', color: 'blue', label: 'Category', value: cat.charAt(0).toUpperCase() + cat.slice(1) },
      { icon: 'fa-calendar-alt', color: 'green', label: 'Created', value: created },
      { icon: 'fa-sync-alt', color: 'amber', label: 'Updated', value: updated },
      { icon: 'fa-list-check', color: 'purple', label: 'Fields', value: `${reqCount} required / ${fields.length} total` },
    ];

    /* ─── Recent Responses ─── */
    const recentResp = this.responses
      .filter(r => r.formId === f.id)
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
      .slice(0, 5);

    let respHtml = '';
    if (recentResp.length === 0) {
      respHtml = '<div class="f-r-empty">No responses yet</div>';
    } else {
      respHtml = recentResp.map((r, ri) => {
        const u = Storage.getById('users', r.userId);
        const name = u ? u.name : 'Anonymous';
        return `<div class="f-r-card" style="--i:${ri}">
          <div class="f-r-avatar">${name.charAt(0).toUpperCase()}</div>
          <div class="f-r-body">
            <span class="f-r-name">${this.esc(name)}</span>
            <span class="f-r-meta">${this.timeAgo(r.submittedAt)}</span>
          </div>
          <a href="#" class="f-r-view">View</a>
        </div>`;
      }).join('');
    }

    /* ─── Analytics Strip ─── */
    const maxPossible = fields.length * respCount || 1;
    const partRate = respCount > 0 ? Math.min(Math.round((respCount / maxPossible) * 100), 100) : 0;
    const avgTimeStr = respCount > 0 && fields.length > 0
      ? (() => { const s = Math.round((fields.length * 90) / respCount); return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`; })()
      : '—';

    const analytics = [
      { icon: 'fa-list-ol', color: 'purple', value: fields.length, label: 'Total Fields', href: 'create-form.html?id=' + f.id },
      { icon: 'fa-chart-bar', color: 'green', value: respCount, label: 'Responses', href: '../responses/form-responses.html?id=' + f.id },
      { icon: 'fa-stopwatch', color: 'blue', value: avgTimeStr, label: 'Avg. Completion' },
      { icon: 'fa-chart-line', color: 'amber', value: compRate + '%', label: 'Completion Rate' },
    ];

    return `<div class="f-card ${isExpanded ? 'f-card--expanded' : ''}" data-id="${f.id}">
      <div class="f-card-header" data-action="toggle">
        <div class="f-card-icon" style="background:${f.status === 'active' ? 'var(--accent-light)' : 'var(--b2)'};color:${f.status === 'active' ? 'var(--purple)' : 'var(--t3)'}">
          <i class="fas fa-file-alt"></i>
        </div>
        <div class="f-card-body">
          <div class="f-card-name">${this.esc(f.name)}</div>
          <div class="f-card-meta">Created ${created} · Updated ${updated}</div>
          <div class="f-card-badges">
            <span class="f-badge f-badge--${isExpired ? 'expired' : f.status}">${isExpired ? '🔴 Expired' : f.status === 'active' ? '🟢 Active' : f.status === 'draft' ? '🟡 Draft' : f.status}</span>
            <span class="f-badge f-badge--${subType.toLowerCase()}">${subType}</span>
            <span class="f-badge f-badge--category">${cat}</span>
            ${expiryHtml}
          </div>
        </div>
        <div class="f-card-actions">
          <div class="f-ghost">
            <button class="f-ghost-btn f-ghost-btn--view" data-action="preview" data-id="${f.id}" aria-label="Preview">
              <i class="fas fa-eye"></i>
            </button>
            <button class="f-ghost-btn f-ghost-btn--edit" data-action="edit" data-id="${f.id}" aria-label="Edit">
              <i class="fas fa-pen"></i>
            </button>
            <button class="f-ghost-btn f-ghost-btn--delete" data-action="delete" data-id="${f.id}" aria-label="Delete">
              <i class="fas fa-trash-alt"></i>
            </button>
          </div>
          <label class="f-toggle">
            <input type="checkbox" ${f.status === 'active' ? 'checked' : ''} data-action="toggle-status" data-id="${f.id}">
            <span class="f-toggle-slider"></span>
          </label>
          <button class="f-dot-btn" data-action="context-menu" data-id="${f.id}" aria-label="More actions">
            <i class="fas fa-ellipsis-v"></i>
          </button>
          <div class="f-context-menu" data-context-menu="${f.id}">
            <button class="f-context-item" data-action="preview" data-id="${f.id}">
              <span class="f-context-item-icon"><i class="fas fa-eye"></i></span>
              <span class="f-context-item-body">
                <span class="f-context-item-label">Preview</span>
                <span class="f-context-item-desc">Open the live form preview</span>
              </span>
            </button>
            <button class="f-context-item" data-action="edit" data-id="${f.id}">
              <span class="f-context-item-icon"><i class="fas fa-pen"></i></span>
              <span class="f-context-item-body">
                <span class="f-context-item-label">Edit</span>
                <span class="f-context-item-desc">Modify form fields and settings</span>
              </span>
            </button>
            <button class="f-context-item" data-action="duplicate" data-id="${f.id}">
              <span class="f-context-item-icon"><i class="fas fa-copy"></i></span>
              <span class="f-context-item-body">
                <span class="f-context-item-label">Duplicate</span>
                <span class="f-context-item-desc">Create a copy of this form</span>
              </span>
            </button>
            <button class="f-context-item" data-action="share" data-id="${f.id}">
              <span class="f-context-item-icon"><i class="fas fa-share-alt"></i></span>
              <span class="f-context-item-body">
                <span class="f-context-item-label">Share</span>
                <span class="f-context-item-desc">Copy public form link</span>
              </span>
            </button>
            <div class="f-context-divider"></div>
            <button class="f-context-item" data-action="export" data-id="${f.id}">
              <span class="f-context-item-icon"><i class="fas fa-download"></i></span>
              <span class="f-context-item-body">
                <span class="f-context-item-label">Export CSV</span>
                <span class="f-context-item-desc">Download responses as CSV</span>
              </span>
            </button>
            <button class="f-context-item" data-action="analytics" data-id="${f.id}">
              <span class="f-context-item-icon"><i class="fas fa-chart-pie"></i></span>
              <span class="f-context-item-body">
                <span class="f-context-item-label">Analytics</span>
                <span class="f-context-item-desc">View response statistics</span>
              </span>
            </button>
            <button class="f-context-item" data-action="responses" data-id="${f.id}">
              <span class="f-context-item-icon"><i class="fas fa-list"></i></span>
              <span class="f-context-item-body">
                <span class="f-context-item-label">Responses</span>
                <span class="f-context-item-desc">View all form responses</span>
              </span>
            </button>
            <div class="f-context-divider"></div>
            <button class="f-context-item f-context-item--danger" data-action="delete" data-id="${f.id}">
              <span class="f-context-item-icon"><i class="fas fa-trash-alt"></i></span>
              <span class="f-context-item-body">
                <span class="f-context-item-label">Delete</span>
                <span class="f-context-item-desc">Remove this form permanently</span>
              </span>
            </button>
          </div>
        </div>
      </div>
      <div class="f-card-stats">
        <span class="f-stat"><i class="fas fa-file-alt"></i><strong>${fields.length}</strong> fields</span>
        <span class="f-stat"><i class="fas fa-chart-bar"></i><strong>${respCount}</strong> responses</span>
        <span class="f-stat"><i class="fas fa-clock"></i><strong>${reqCount}</strong> required</span>
        <span class="f-stat"><i class="fas fa-plus"></i><strong>~${estTime}m</strong> est. time</span>
      </div>
      <div class="f-card-progress">
        <div class="f-progress-bar"><div class="f-progress-fill f-progress-fill--purple" style="width:${Math.min(compRate, 100)}%"></div></div>
        <div class="f-progress-row">
          <span>Completion rate</span>
          <span class="f-progress-right">
            <span>${compRate}% · ${respCount} total responses</span>
            <button class="f-expand-btn" data-action="toggle" data-id="${f.id}" aria-label="Toggle details">
              <span class="f-expand-text">${isExpanded ? 'Hide' : 'Details'}</span>
              <i class="fas fa-chevron-down f-expand-icon"></i>
            </button>
          </span>
        </div>
      </div>
      <div class="f-card-details">
        <div class="f-details-inner">
          <div class="f-details-grid">
            <!-- LEFT: Field Cards -->
            <div class="f-details-col">
              <h4><i class="fas fa-layer-group"></i> Configured Fields</h4>
              <div class="f-field-list">${fieldsHtml}</div>
            </div>
            <!-- RIGHT: Config + Responses -->
            <div class="f-details-col">
              <h4><i class="fas fa-cog"></i> Form Configuration</h4>
              <div class="f-config-grid">
                ${configCards.map(c => `<div class="f-config-card">
                  <div class="f-config-icon f-config-icon--${c.color}"><i class="fas ${c.icon}"></i></div>
                  <div class="f-config-body">
                    <span class="f-config-label">${c.label}</span>
                    <span class="f-config-value">${c.value}</span>
                  </div>
                </div>`).join('')}
              </div>
              <h4><i class="fas fa-users"></i> Recent Responses</h4>
              <div class="f-responses-mini" id="miniResp${f.id}">${respHtml}</div>
            </div>
          </div>
          <!-- BOTTOM: Analytics Strip -->
          <div class="f-analytics-strip">
            ${analytics.map((a, i) => `<div class="f-analytics-item" style="--i:${i}${a.href ? ';cursor:pointer' : ''}" ${a.href ? 'onclick="window.location.href=\'' + a.href + '\'"' : ''}>
              <div class="f-analytics-icon f-analytics-icon--${a.color}"><i class="fas ${a.icon}"></i></div>
              <div class="f-analytics-body">
                <span class="f-analytics-value">${a.value}</span>
                <span class="f-analytics-label">${a.label}</span>
              </div>
            </div>`).join('')}
          </div>
        </div>
      </div>
    </div>`;
  }

  /* TOGGLE EXPAND */
  toggleExpand(id) {
    this.expandedId = this.expandedId === id ? null : id;
    this.applyFilters();
    if (this.expandedId) {
      const card = document.querySelector(`.f-card[data-id="${this.expandedId}"]`);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /* TOGGLE STATUS */
  toggleStatus(id) {
    const form = Storage.getById('forms', id);
    if (!form) return;
    const ns = form.status === 'active' ? 'inactive' : 'active';
    Storage.update('forms', id, { status: ns });
    Storage.log('status_change', 'form', id, `"${form.name}" ${ns === 'active' ? 'activated' : 'deactivated'}`);
    if (ns === 'inactive' && this.expandedId === id) this.expandedId = null;
    this.loadData();
    this.renderStats();
    this.renderInsights();
    this.renderActivity();
    this.applyFilters();
    this.showToast(`"${form.name}" ${ns === 'active' ? 'activated' : 'deactivated'}`, 'success');
  }

  /* DUPLICATE */
  duplicateForm(id) {
    const form = Storage.getById('forms', id);
    if (!form) return;
    const copy = { ...form, id: undefined, name: form.name + ' (Copy)', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), status: 'inactive' };
    Storage.add('forms', copy);
    Storage.log('duplicate', 'form', id, `"${form.name}" duplicated`);
    this.loadData();
    this.renderStats();
    this.renderInsights();
    this.renderActivity();
    this.applyFilters();
    this.showToast(`"${form.name}" duplicated successfully`, 'success');
  }

  /* SHARE */
  shareForm(id) {
    const form = Storage.getById('forms', id);
    if (!form) return;
    const url = new URL('../../user/forms/forms.html?id=' + encodeURIComponent(id), window.location.href).href;
    const copy = typeof Utils !== 'undefined' ? Utils.copyText(url) : navigator.clipboard.writeText(url);
    copy.then(() => {
      this.showToast(`Share link for "${form.name}" copied`, 'success');
    }).catch(() => {
      this.showToast(`Share link: ${url}`, 'success');
    });
  }

  exportFormCsv(id) {
    const form = Storage.getById('forms', id);
    if (!form) return;
    const fields = form.fields || [];
    const rows = this.responses.filter(r => r.formId === id);
    if (rows.length === 0) {
      this.showToast('No responses to export', 'error');
      return;
    }
    const csvRows = [
      ['User', 'Email', 'Submitted At', ...fields.map(field => field.label || field.id)],
      ...rows.map(response => {
        const user = Storage.getById('users', response.userId);
        const answers = response.answers || {};
        return [
          user ? user.name : 'Anonymous',
          user ? user.email : '',
          response.submittedAt ? new Date(response.submittedAt).toLocaleString() : '',
          ...fields.map(field => {
            const value = answers[field.id];
            return Array.isArray(value) ? value.join('; ') : (value ?? '');
          }),
        ];
      }),
    ];
    if (typeof Utils !== 'undefined') {
      Utils.downloadCsv(`${form.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_responses.csv`, csvRows);
    } else {
      const csv = csvRows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${form.name}_responses.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    this.showToast('CSV exported', 'success');
  }

  /* DELETE */
  confirmDelete(id) {
    const form = Storage.getById('forms', id);
    if (!form) return;
    this.deleteTargetId = id;
    document.getElementById('deleteFormName').textContent = `"${form.name}"`;
    document.getElementById('deleteModal').classList.add('modal--visible');
  }

  executeDelete() {
    if (!this.deleteTargetId) return;
    const form = Storage.getById('forms', this.deleteTargetId);
    const name = form ? form.name : 'Unknown';
    Storage.delete('forms', this.deleteTargetId);
    this.responses.filter(r => r.formId === this.deleteTargetId).forEach(r => Storage.delete('responses', r.id));
    Storage.log('delete', 'form', this.deleteTargetId, `"${name}" deleted`);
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
    document.querySelectorAll('.f-context-menu').forEach(m => m.classList.remove('f-context-menu--open'));
    document.querySelectorAll('.f-dot-btn').forEach(b => b.classList.remove('f-dot-btn--open'));
  }

  toggleMenu(id) {
    if (this.openMenuId === id) {
      this.closeAllMenus();
      return;
    }
    this.closeAllMenus();
    const menu = document.querySelector(`[data-context-menu="${id}"]`);
    const btn = document.querySelector(`button.f-dot-btn[data-id="${id}"]`);
    if (menu) menu.classList.add('f-context-menu--open');
    if (btn) btn.classList.add('f-dot-btn--open');
    this.openMenuId = id;
  }

  /* INSIGHTS */
  renderInsights() {
    const active = this.forms.filter(f => f.status === 'active').length;
    const inactive = this.forms.filter(f => f.status === 'inactive').length;
    const totalChanges = this.forms.length + this.responses.length;

    let last = this.forms.slice().sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
    const lastMod = last.length > 0 ? last[0].name : '-';

    const size = new Blob([JSON.stringify(localStorage)]).size;
    const storageStr = size < 1024 ? size + ' B' : size < 1048576 ? (size / 1024).toFixed(1) + ' KB' : (size / 1048576).toFixed(1) + ' MB';

    document.getElementById('pActiveForms').textContent = active;
    document.getElementById('pInactiveForms').textContent = inactive;
    document.getElementById('pRecentUpdates').textContent = totalChanges + ' changes';
    document.getElementById('pLastModified').textContent = lastMod;
    document.getElementById('panelUpdated').textContent = 'Updated ' + this.timeAgo(new Date().toISOString());
  }

  /* ACTIVITY */
  renderActivity() {
    const list = document.getElementById('activityList');
    const badge = document.getElementById('actBadge');
    const acts = [];
    const colors = ['var(--accent-light)', 'rgba(16,185,129,0.08)', 'rgba(6,182,212,0.08)', 'rgba(245,158,11,0.08)'];
    const icons = ['fa-pen', 'fa-check', 'fa-rotate', 'fa-clipboard-list'];

    this.forms.forEach(f => {
      acts.push({ text: `<strong>${this.esc(f.name)}</strong> created`, time: f.createdAt, icon: 'fa-pen', bg: colors[0] });
      if (f.updatedAt && f.updatedAt !== f.createdAt) {
        const action = f.status === 'active' ? 'published' : 'updated';
        acts.push({ text: `<strong>${this.esc(f.name)}</strong> ${action}`, time: f.updatedAt, icon: f.status === 'active' ? 'fa-check' : 'fa-rotate', bg: f.status === 'active' ? colors[1] : colors[2] });
      }
    });
    this.responses.forEach(r => {
      const f = Storage.getById('forms', r.formId);
      const u = Storage.getById('users', r.userId);
      if (f && u) acts.push({ text: `<strong>${this.esc(u.name)}</strong> submitted <strong>${this.esc(f.name)}</strong>`, time: r.submittedAt, icon: 'fa-clipboard-list', bg: colors[3] });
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
      if (!e.target.closest('.f-context-menu') && !e.target.closest('.f-dot-btn')) {
        this.closeAllMenus();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.getElementById('deleteModal').classList.remove('modal--visible');
        this.closeAllMenus();
      }
    });

    const searchInp = document.querySelector('.top-search-input');
    if (searchInp) {
      searchInp.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.toLowerCase().trim();
        document.querySelectorAll('.f-card').forEach(card => {
          card.style.display = card.textContent.toLowerCase().includes(this.searchQuery) ? '' : 'none';
        });
      });
    }

    document.getElementById('resetFilters').addEventListener('click', () => {
      Object.values(this.dropdowns).forEach(dd => dd.reset());
      this.searchQuery = '';
      const inp = document.querySelector('.top-search-input');
      if (inp) inp.value = '';
      document.querySelectorAll('.f-card').forEach(c => c.style.display = '');
      this.applyFilters();
    });

    document.getElementById('formList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === 'toggle') {
        if (e.target.closest('.f-card-actions')) return;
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
      else if (action === 'edit') window.location.href = 'create-form.html?id=' + id;
      else if (action === 'preview') window.open('../../user/forms/forms.html?id=' + id + '&preview=1', '_blank');
      else if (action === 'duplicate') this.duplicateForm(id);
      else if (action === 'share') this.shareForm(id);
      else if (action === 'export') this.exportFormCsv(id);
      else if (action === 'analytics') window.location.href = '../responses/form-responses.html?formId=' + id;
      else if (action === 'responses') window.location.href = '../responses/form-responses.html?formId=' + id;
      else if (action === 'delete') this.confirmDelete(id);
      this.closeAllMenus();
    });

    window.addEventListener('ssp:storage', (event) => {
      if (!event.detail || !['forms', 'responses'].includes(event.detail.collection)) return;
      this.loadData();
      this.renderStats();
      this.renderInsights();
      this.renderActivity();
      this.applyFilters();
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
