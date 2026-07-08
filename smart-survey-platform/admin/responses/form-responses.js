class App {
  constructor() {
    if (!Auth.requireAuth()) return;
    if (!Auth.requireRole('admin')) return;
    this.user = Auth.getCurrentUser();
    this.deleteTargetId = null;
    this.forms = [];
    this.responses = [];
    this.users = [];
    this.selectedFormId = null;
    this.selectedForm = null;
    this.selectedResponseId = null;
    this.formSearch = '';
    this.formFilter = 'all';
    this.respSearch = '';
    this.page = 1;
    this.perPage = 10;
    this.init();
  }

  init() {
    Header.load();
    Sidebar.load();
    Header.setLeft(`
      <h1 class="top-title">Response Center</h1>
      <p class="top-sub" id="pageSub">Browse forms and review user responses.</p>
    `);
    Header.prependRight(`
      <div class="top-search glass-search">
        <i class="fas fa-search"></i>
        <input type="text" placeholder="Search responses..." class="top-search-input" id="respSearch">
        <span class="top-search-hint">⌘K</span>
      </div>
      <button class="top-icon-btn" id="refreshBtn" title="Refresh"><i class="fas fa-sync-alt"></i></button>
      <button class="top-btn" id="exportCsvBtn"><i class="fas fa-download"></i> Export CSV</button>
      <button class="top-btn top-btn--ghost" id="exportPdfBtn"><i class="fas fa-file-pdf"></i> PDF</button>
    `);
    this.loadData();
    this.renderStats();
    this.renderFormList();
    this.renderActivity();
    this.bindEvents();
    setTimeout(() => this.hideSkeleton(), 300);
    const focusId = new URLSearchParams(window.location.search).get('id');
    if (focusId && this.forms.some(f => f.id === focusId)) {
      this.selectForm(focusId);
    }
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

  /* ─── STATS ─── */
  renderStats() {
    const totalForms = this.forms.length;
    const totalResp = this.responses.length;
    const today = this.responses.filter(r => {
      if (!r.submittedAt) return false;
      const d = new Date(r.submittedAt);
      const now = new Date();
      return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const avgTime = totalResp > 0 ? Math.round(30 + (this.forms.reduce((s, f) => s + (f.fields || []).length, 0) / Math.max(this.forms.length, 1)) * 15 / totalResp) + 's' : '0s';

    const pendingReview = this.responses.filter(r => {
      const f = this.forms.find(f2 => f2.id === r.formId);
      if (!f || !f.fields) return true;
      const ans = r.answers || {};
      const filled = f.fields.filter(fl => {
        const val = ans[fl.id];
        return val !== undefined && val !== null && val !== '' && !(Array.isArray(val) && val.length === 0);
      }).length;
      return filled < f.fields.length;
    }).length;

    this.animateValue('statForms', 0, totalForms);
    this.animateValue('statTotal', 0, totalResp);
    this.animateValue('statToday', 0, today);
    this.animateValue('statAvg', 0, pendingReview);
    document.getElementById('formBadge').textContent = totalForms;
  }

  animateValue(id, start, end) {
    const el = document.getElementById(id);
    if (!el) return;
    const duration = 400;
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const current = Math.round(start + (end - start) * progress);
      el.textContent = current;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ─── FORM LIST ─── */
  renderFormList() {
    const list = document.getElementById('formList');
    let filtered = [...this.forms];
    if (this.formFilter !== 'all') filtered = filtered.filter(f => f.status === this.formFilter);
    if (this.formSearch) {
      const q = this.formSearch.toLowerCase();
      filtered = filtered.filter(f => f.name.toLowerCase().includes(q) || (f.category || '').toLowerCase().includes(q));
    }
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state-inline"><i class="fas fa-file-alt"></i><h4>No Forms Found</h4><p>${this.forms.length === 0 ? 'Create your first form to get started.' : 'No forms match your criteria.'}</p></div>`;
      this.clearDetail();
      const nameEl = document.getElementById('selectedFormName');
      const metaEl = document.getElementById('selectedFormMeta');
      if (nameEl) nameEl.textContent = 'No Forms';
      if (metaEl) metaEl.textContent = 'No forms match the current filter.';
      document.getElementById('tableWrap').innerHTML = '';
      document.getElementById('pagination').style.display = 'none';
      return;
    }
    list.innerHTML = filtered.map(f => this.buildFormCard(f)).join('');
    if (!this.selectedFormId || !filtered.some(f => f.id === this.selectedFormId)) {
      if (filtered.length > 0) {
        this.selectedFormId = filtered[0].id;
        this.selectedForm = Storage.getById('forms', this.selectedFormId);
        this.selectedResponseId = null;
        this.page = 1;
        this.respSearch = '';
        const searchInput = document.getElementById('respFilterInput');
        if (searchInput) searchInput.value = '';
        document.querySelectorAll('.ws-form-card').forEach(c => c.classList.toggle('ws-form-card--active', c.dataset.formId === this.selectedFormId));
        this.renderCurrentForm();
      }
    }
  }

  buildFormCard(f) {
    const respCount = this.responses.filter(r => r.formId === f.id).length;
    const lastResp = this.responses
      .filter(r => r.formId === f.id)
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))[0];
    const lastTime = lastResp ? this.timeAgo(lastResp.submittedAt) : 'No responses';
    const active = f.id === this.selectedFormId;
    const statusLabel = f.status === 'active' ? 'Active' : 'Inactive';

    return `<div class="ws-form-card ${active ? 'ws-form-card--active' : ''}" data-form-id="${f.id}">
      <div class="ws-form-icon"><i class="fas fa-file-alt"></i></div>
      <div class="ws-form-body">
        <div class="ws-form-name">${this.esc(f.name)}</div>
        <div class="ws-form-meta">${this.esc(f.category || 'Uncategorized')} · ${lastTime}</div>
      </div>
      <div class="ws-form-right">
        <div class="ws-form-count">${respCount}</div>
        <span class="ws-form-count-label">responses</span>
        <div class="ws-form-badge ws-form-badge--${f.status}">${statusLabel}</div>
      </div>
    </div>`;
  }

  /* ─── SELECT FORM ─── */
  selectForm(formId) {
    this.selectedFormId = formId;
    this.selectedForm = Storage.getById('forms', formId);
    this.selectedResponseId = null;
    this.page = 1;
    this.respSearch = '';
    const searchInput = document.getElementById('respFilterInput');
    if (searchInput) searchInput.value = '';
    document.querySelectorAll('.ws-form-card').forEach(c => c.classList.toggle('ws-form-card--active', c.dataset.formId === formId));
    this.renderCurrentForm();
  }

  renderCurrentForm() {
    const f = this.selectedForm;
    const nameEl = document.getElementById('selectedFormName');
    const metaEl = document.getElementById('selectedFormMeta');
    if (!f) {
      nameEl.textContent = 'Select a Form';
      metaEl.textContent = 'Choose a form from the left to view responses';
      document.getElementById('tableWrap').innerHTML = `<div class="empty-state-inline"><i class="fas fa-arrow-left"></i><h4>Select a Form</h4><p>Choose a form from the left sidebar to view its responses.</p></div>`;
      document.getElementById('pagination').style.display = 'none';
      this.clearDetail();
      return;
    }
    const respCount = this.responses.filter(r => r.formId === f.id).length;
    nameEl.textContent = this.esc(f.name);
    metaEl.textContent = `${respCount} response${respCount !== 1 ? 's' : ''} · ${f.status} · ${f.submissionType || 'Single'} submission`;
    document.getElementById('respCountBadge').textContent = respCount;
    document.getElementById('pagination').style.display = respCount > 0 ? 'flex' : 'none';
    this.renderTable();
  }

  /* ─── TABLE ─── */
  renderTable() {
    const wrap = document.getElementById('tableWrap');
    const f = this.selectedForm;
    if (!f) {
      wrap.innerHTML = `<div class="empty-state-inline"><i class="fas fa-arrow-left"></i><h4>Select a Form</h4><p>Choose a form from the left sidebar to view its responses.</p></div>`;
      return;
    }
    let resp = this.responses.filter(r => r.formId === f.id);
    if (this.respSearch) {
      const q = this.respSearch.toLowerCase();
      resp = resp.filter(r => {
        const user = Storage.getById('users', r.userId);
        if (user && (user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q))) return true;
        const ans = r.answers || {};
        for (const k of Object.keys(ans)) {
          const v = ans[k];
          if (Array.isArray(v)) { if (v.some(x => String(x).toLowerCase().includes(q))) return true; }
          else if (String(v || '').toLowerCase().includes(q)) return true;
        }
        return false;
      });
    }
    resp.sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
    const total = resp.length;
    const totalPages = Math.max(1, Math.ceil(total / this.perPage));
    if (this.page > totalPages) this.page = totalPages;
    const start = (this.page - 1) * this.perPage;
    const pageItems = resp.slice(start, start + this.perPage);

    document.getElementById('pageInfo').textContent = total > 0 ? `${start + 1}–${Math.min(start + this.perPage, total)} of ${total}` : '0 of 0';
    document.getElementById('pagePrev').disabled = this.page <= 1;
    document.getElementById('pageNext').disabled = this.page >= totalPages;

    if (total === 0) {
      wrap.innerHTML = `<div class="empty-state-inline"><i class="fas fa-inbox"></i><h4>No Responses Yet</h4><p>Waiting for users to submit responses to this form.</p></div>`;
      return;
    }
    wrap.innerHTML = `<table class="resp-table">
      <thead><tr>
        <th style="width:48px"></th><th>Name</th><th>Email</th><th>Submitted</th><th style="width:100px">Status</th>
      </tr></thead>
      <tbody>${pageItems.map(r => this.buildTableRow(r)).join('')}</tbody>
    </table>`;
  }

  buildTableRow(r) {
    const user = Storage.getById('users', r.userId);
    const name = user ? user.name : 'Unknown User';
    const email = user ? user.email : '';
    const avatar = name.charAt(0).toUpperCase();
    const time = this.timeAgo(r.submittedAt);
    const fullTime = r.submittedAt ? new Date(r.submittedAt).toLocaleString() : '';
    const fields = this.selectedForm ? (this.selectedForm.fields || []) : [];
    const ans = r.answers || {};
    const filled = fields.filter(fl => {
      const val = ans[fl.id];
      return val !== undefined && val !== null && val !== '' && !(Array.isArray(val) && val.length === 0);
    }).length;
    const status = filled >= fields.length ? 'complete' : filled > 0 ? 'partial' : 'pending';
    const statusLabel = status === 'complete' ? 'Complete' : status === 'partial' ? 'Partial' : 'Pending';
    const selected = r.id === this.selectedResponseId;

    return `<tr class="resp-row ${selected ? 'resp-row--selected' : ''}" data-resp-id="${r.id}">
      <td class="td-avatar"><span class="resp-avatar-sm">${avatar}</span></td>
      <td class="td-name">${this.esc(name)}</td>
      <td class="td-email">${this.esc(email)}</td>
      <td class="td-time" title="${this.esc(fullTime)}">${time}</td>
      <td class="td-status"><span class="r-badge r-badge--${status}">${statusLabel}</span></td>
    </tr>`;
  }

  /* ─── SELECT RESPONSE ─── */
  selectResponse(respId) {
    this.selectedResponseId = respId;
    this.renderTable();
    const resp = Storage.getById('responses', respId);
    if (!resp) return;
    this.renderDetail(resp);
    if (window.innerWidth <= 1200) {
      document.getElementById('wsRight').classList.add('ws-right--open');
    }
  }

  clearDetail() {
    this.selectedResponseId = null;
    document.getElementById('rightEmpty').style.display = 'flex';
    document.getElementById('rightContent').style.display = 'none';
    document.getElementById('wsRight').classList.remove('ws-right--open');
  }

  renderDetail(resp) {
    document.getElementById('rightEmpty').style.display = 'none';
    document.getElementById('rightContent').style.display = 'flex';
    const user = Storage.getById('users', resp.userId);
    const name = user ? user.name : 'Unknown User';
    const email = user ? user.email : '';
    const avatar = name.charAt(0).toUpperCase();
    document.getElementById('detailAvatar').textContent = avatar;
    document.getElementById('detailName').textContent = name;
    document.getElementById('detailEmail').textContent = email;
    document.getElementById('detailTime').textContent = resp.submittedAt ? new Date(resp.submittedAt).toLocaleString() : '—';
    document.getElementById('detailDevice').textContent = 'Web';
    document.getElementById('detailBrowser').textContent = navigator.userAgent.includes('Chrome') ? 'Chrome' : navigator.userAgent.includes('Firefox') ? 'Firefox' : 'Web';
    document.getElementById('detailIp').textContent = '—';
    this.deleteTargetId = resp.id;

    const fields = this.selectedForm ? (this.selectedForm.fields || []) : [];
    const answers = resp.answers || {};
    const fieldIcons = { text: 'fa-font', number: 'fa-hashtag', date: 'fa-calendar', dropdown: 'fa-chevron-down', radio: 'fa-dot-circle', checkbox: 'fa-check-square', textarea: 'fa-align-left', email: 'fa-envelope', tel: 'fa-phone', phone: 'fa-phone', url: 'fa-link', file: 'fa-file-upload' };

    let html = '';
    for (const field of fields) {
      const val = answers[field.id];
      const type = field.type || 'text';
      let display;
      if (val === undefined || val === null || val === '') display = '<span class="detail-answer-value--empty">No answer</span>';
      else if (type === 'checkbox' && Array.isArray(val)) display = val.length > 0 ? this.esc(val.join(', ')) : '<span class="detail-answer-value--empty">No answer</span>';
      else if (typeof val === 'boolean') display = val ? 'Yes' : 'No';
      else display = this.esc(String(val));
      const icon = fieldIcons[type] || 'fa-font';
      const label = field.label || field.name || field.id;
      html += `<div class="detail-answer-card">
        <div class="detail-answer-icon"><i class="fas ${icon}"></i></div>
        <div class="detail-answer-body">
          <span class="detail-answer-label">${this.esc(label)}</span>
          <span class="detail-answer-value">${display}</span>
        </div>
      </div>`;
    }
    document.getElementById('detailAnswers').innerHTML = html;
  }

  /* ─── ACTIVITY ─── */
  renderActivity() {
    const list = document.getElementById('activityList');
    const badge = document.getElementById('actBadge');
    const acts = [];
    const colors = ['var(--accent-light)', 'rgba(16,185,129,0.08)', 'rgba(6,182,212,0.08)'];
    const icons = ['fa-pen', 'fa-check', 'fa-reply'];

    this.responses.forEach(r => {
      const f = Storage.getById('forms', r.formId);
      const u = Storage.getById('users', r.userId);
      if (f && u) {
        acts.push({
          text: `<strong>${this.esc(u.name)}</strong> submitted <strong>${this.esc(f.name)}</strong>`,
          time: r.submittedAt, icon: 'fa-reply', bg: colors[2]
        });
      }
    });
    this.forms.forEach(f => {
      acts.push({
        text: `<strong>${this.esc(f.name)}</strong> created`,
        time: f.createdAt, icon: 'fa-pen', bg: colors[0]
      });
    });
    acts.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    const shown = acts.slice(0, 8);
    badge.textContent = acts.length;
    if (shown.length === 0) {
      list.innerHTML = '<div class="activity-empty">No activity yet</div>';
      return;
    }
    list.innerHTML = shown.map((a, i) =>
      `<div class="activity-item" style="animation-delay:${i * 0.04}s">
        <div class="activity-dot" style="background:${a.bg}"><i class="fas ${a.icon}"></i></div>
        <div class="activity-body">
          <div class="activity-text">${a.text}</div>
          <div class="activity-time">${this.timeAgo(a.time)}</div>
        </div>
      </div>`
    ).join('');
  }

  /* ─── EXPORT ─── */
  exportCsv() {
    if (!this.selectedForm) { this.showToast('Select a form first', 'error'); return; }
    const resp = this.responses.filter(r => r.formId === this.selectedForm.id);
    if (resp.length === 0) { this.showToast('No responses to export', 'error'); return; }
    const fields = this.selectedForm.fields || [];
    const header = ['User', 'Email', 'Submitted At', ...fields.map(f => f.label || f.name || f.id)];
    const rows = resp.map(r => {
      const user = Storage.getById('users', r.userId);
      const ans = r.answers || {};
      return [
        user ? user.name : 'Unknown', user ? user.email : '',
        r.submittedAt ? new Date(r.submittedAt).toLocaleString() : '',
        ...fields.map(f => {
          const v = ans[f.id];
          return Array.isArray(v) ? v.join('; ') : (v !== undefined && v !== null ? String(v) : '');
        })
      ];
    });
    const csv = [header, ...rows].map(row => row.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.selectedForm.name.replace(/[^a-z0-9]/gi, '_')}_responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast('CSV exported', 'success');
  }

  /* ─── DELETE ─── */
  confirmDelete(id) {
    this.deleteTargetId = id;
    document.getElementById('deleteModal').classList.add('modal--visible');
  }

  executeDelete() {
    if (!this.deleteTargetId) return;
    Storage.delete('responses', this.deleteTargetId);
    document.getElementById('deleteModal').classList.remove('modal--visible');
    const resp = Storage.getById('responses', this.deleteTargetId);
    this.loadData();
    this.renderStats();
    this.renderFormList();
    this.renderCurrentForm();
    this.renderActivity();
    this.clearDetail();
    this.showToast('Response deleted', 'success');
    this.deleteTargetId = null;
  }

  /* ─── TOAST ─── */
  showToast(msg, type) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast toast--' + type;
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('toast--visible')));
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('toast--visible'), 3000);
  }

  /* ─── BIND EVENTS ─── */
  bindEvents() {
    document.getElementById('exportCsvBtn').addEventListener('click', () => this.exportCsv());
    document.getElementById('exportPdfBtn').addEventListener('click', () => {
      if (this.selectedResponseId) {
        window.print();
      } else {
        this.showToast('Select a response to print', 'error');
      }
    });
    document.getElementById('refreshBtn').addEventListener('click', () => {
      this.loadData();
      this.renderStats();
      this.renderFormList();
      this.renderCurrentForm();
      this.renderActivity();
      if (this.selectedResponseId) {
        const resp = Storage.getById('responses', this.selectedResponseId);
        if (resp) this.renderDetail(resp);
        else this.clearDetail();
      }
      this.showToast('Data refreshed', 'success');
    });

    document.getElementById('printResp').addEventListener('click', () => window.print());
    document.getElementById('exportRespCsv').addEventListener('click', () => this.exportCsv());
    document.getElementById('deleteResp').addEventListener('click', () => {
      if (this.deleteTargetId) this.confirmDelete(this.deleteTargetId);
    });
    document.getElementById('closeDetail').addEventListener('click', () => this.clearDetail());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.getElementById('deleteModal').classList.remove('modal--visible');
        if (window.innerWidth <= 1200) this.clearDetail();
      }
    });

    document.getElementById('respSearch').addEventListener('input', (e) => {
      this.respSearch = e.target.value.toLowerCase().trim();
      this.page = 1;
      this.renderTable();
    });

    document.getElementById('respFilterInput').addEventListener('input', (e) => {
      this.respSearch = e.target.value.toLowerCase().trim();
      this.page = 1;
      this.renderTable();
    });

    document.getElementById('formSearch').addEventListener('input', (e) => {
      this.formSearch = e.target.value.toLowerCase().trim();
      this.renderFormList();
    });

    document.getElementById('pagePrev').addEventListener('click', () => {
      if (this.page > 1) { this.page--; this.renderTable(); }
    });
    document.getElementById('pageNext').addEventListener('click', () => {
      const total = this.responses.filter(r => r.formId === (this.selectedForm ? this.selectedForm.id : '')).length;
      const totalPages = Math.max(1, Math.ceil(total / this.perPage));
      if (this.page < totalPages) { this.page++; this.renderTable(); }
    });

    /* Form filter buttons */
    document.querySelectorAll('.ws-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.ws-filter-btn').forEach(b => b.classList.remove('ws-filter-btn--active'));
        btn.classList.add('ws-filter-btn--active');
        this.formFilter = btn.dataset.filter;
        this.renderFormList();
      });
    });

    /* Form list click — select form */
    document.getElementById('formList').addEventListener('click', (e) => {
      const card = e.target.closest('.ws-form-card');
      if (card) {
        const id = card.dataset.formId;
        if (id !== this.selectedFormId) {
          this.selectForm(id);
        }
      }
    });

    /* Table row click — select response */
    document.getElementById('tableWrap').addEventListener('click', (e) => {
      const row = e.target.closest('.resp-row');
      if (row) {
        const id = row.dataset.respId;
        this.selectResponse(id);
      }
    });

    /* Delete modal */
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