class UserHistoryPage {
  constructor() {
    const current = Auth.getCurrentUser();
    if (!current) { Auth.requireAuth(); return; }
    if (current.role !== 'user') { Auth.requireRole('user'); return; }
    this.user = current;
    this.tab = 'forms';
    this.search = '';
    this.init();
  }

  init() {
    this.renderUser();
    this.renderList();
    this.bindEvents();
    document.querySelector('.main')?.classList.add('main--loaded');
  }

  renderUser() {
    document.getElementById('userName').textContent = this.user.name;
    document.getElementById('userEmail').textContent = this.user.email;
    document.getElementById('userAvatar').textContent = (this.user.name || 'U').charAt(0).toUpperCase();
  }

  esc(value) {
    return typeof Utils !== 'undefined' ? Utils.escapeHtml(value) : String(value || '');
  }

  getTimeAgo(dateStr) {
    return typeof Utils !== 'undefined' ? Utils.timeAgo(dateStr) : '';
  }

  getFormsData() {
    const responses = Storage.where('responses', r => r.userId === this.user.id);
    const items = [];

    responses.forEach(r => {
      const form = Storage.getById('forms', r.formId);
      if (!form) return;
      const answers = r.answers || {};
      const fields = form.fields || [];
      const details = fields.map(f => ({
        label: f.label || f.id || 'Field',
        value: answers[f.id] !== undefined ? answers[f.id] : '',
      }));

      items.push({
        id: r.id,
        formId: form.id,
        name: form.name,
        meta: fields.length + ' field' + (fields.length !== 1 ? 's' : ''),
        time: r.submittedAt,
        details,
      });
    });

    return items.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
  }

  getPollsData() {
    const votes = Storage.where('votes', v => v.userId === this.user.id);
    const items = [];

    votes.forEach(v => {
      const poll = Storage.getById('polls', v.pollId);
      if (!poll) return;
      const selected = Array.isArray(v.selectedOptions) ? v.selectedOptions : [];
      const details = (poll.options || []).map(opt => ({
        label: opt.label,
        selected: selected.includes(opt.label),
      }));

      items.push({
        id: v.id,
        pollId: poll.id,
        name: poll.question || 'Untitled Poll',
        meta: selected.length + ' option' + (selected.length !== 1 ? 's' : '') + ' selected',
        time: v.submittedAt,
        details,
        selected,
      });
    });

    return items.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
  }

  renderList() {
    const el = document.getElementById('historyList');
    let items;
    let icon;
    let iconClass;

    if (this.tab === 'forms') {
      items = this.getFormsData();
      icon = 'fa-file-alt';
      iconClass = 'hist-icon--form';
    } else {
      items = this.getPollsData();
      icon = 'fa-poll';
      iconClass = 'hist-icon--poll';
    }

    if (this.search) {
      const q = this.search.toLowerCase();
      items = items.filter(i => i.name.toLowerCase().includes(q) || i.meta.toLowerCase().includes(q));
    }

    if (items.length === 0) {
      el.innerHTML = '<div class="empty-state">No ' + this.tab + ' history found</div>';
      return;
    }

    el.innerHTML = items.map((item, idx) => {
      const time = this.getTimeAgo(item.time);
      const detailId = 'histDetail_' + idx;

      return `<div class="hist-card">
        <div class="hist-card-main" data-target="${detailId}">
          <div class="hist-icon ${iconClass}"><i class="fas ${icon}"></i></div>
          <div class="hist-body">
            <div class="hist-name">${this.esc(item.name)}</div>
            <div class="hist-meta">${this.esc(item.meta)}</div>
          </div>
          <span class="hist-time">${time}</span>
          <div class="hist-chevron"><i class="fas fa-chevron-down"></i></div>
        </div>
        <div class="hist-detail" id="${detailId}">
          ${this.renderDetail(item)}
        </div>
      </div>`;
    }).join('');
  }

  renderDetail(item) {
    if (this.tab === 'forms') {
      if (!item.details || item.details.length === 0) {
        return '<div class="hist-detail-empty">No field data</div>';
      }
      return item.details.map(d => {
        const val = this.formatValue(d.value);
        return `<div class="hist-detail-row">
          <span class="hist-detail-label">${this.esc(d.label)}</span>
          <span class="hist-detail-value">${val}</span>
        </div>`;
      }).join('');
    }

    if (this.tab === 'polls') {
      if (!item.details || item.details.length === 0) {
        return '<div class="hist-detail-empty">No options available</div>';
      }
      return item.details.map(d => {
        const cls = d.selected ? 'hist-detail-option--selected' : '';
        const icon = d.selected ? '<i class="fas fa-check-circle"></i>' : '<i class="far fa-circle"></i>';
        return `<div class="hist-detail-option ${cls}">
          <span class="hist-detail-option-icon">${icon}</span>
          <span class="hist-detail-option-label">${this.esc(d.label)}</span>
        </div>`;
      }).join('');
    }

    return '';
  }

  formatValue(val) {
    if (val === null || val === undefined) return '<span class="hist-detail-empty-val">—</span>';
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (Array.isArray(val)) return val.length ? val.map(v => this.esc(String(v))).join(', ') : '<span class="hist-detail-empty-val">—</span>';
    if (typeof val === 'object') return '<span class="hist-detail-empty-val">—</span>';
    const s = String(val);
    if (s.length > 100) return this.esc(s.slice(0, 100)) + '&hellip;';
    return this.esc(s);
  }

  bindEvents() {
    document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());
    document.getElementById('searchInput').addEventListener('input', (e) => {
      this.search = e.target.value.trim();
      this.renderList();
    });

    document.querySelectorAll('.hist-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.hist-tab').forEach(t => t.classList.remove('hist-tab--active'));
        tab.classList.add('hist-tab--active');
        this.tab = tab.dataset.tab;
        this.renderList();
      });
    });

    document.getElementById('historyList').addEventListener('click', (e) => {
      const main = e.target.closest('.hist-card-main');
      if (!main) return;
      const targetId = main.dataset.target;
      const detail = document.getElementById(targetId);
      if (!detail) return;
      const card = main.closest('.hist-card');
      const isOpen = card.classList.contains('hist-card--open');
      card.classList.toggle('hist-card--open');
      if (isOpen) {
        detail.style.maxHeight = '0';
      } else {
        detail.style.maxHeight = detail.scrollHeight + 'px';
      }
    });

    const sidebar = document.getElementById('sidebar');
    const toggle = document.getElementById('sidebarToggle');
    const overlay = document.getElementById('overlay');
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('sidebar--open');
      overlay.classList.toggle('overlay--visible');
    });
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('sidebar--open');
      overlay.classList.remove('overlay--visible');
    });

    window.addEventListener('ssp:storage', () => {
      this.renderList();
    });
  }
}

document.addEventListener('DOMContentLoaded', () => new UserHistoryPage());
