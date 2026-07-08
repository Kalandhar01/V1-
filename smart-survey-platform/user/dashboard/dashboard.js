/* ============================================
   User Dashboard — Logic
   ============================================ */

'use strict';

class UserDashboard {
  constructor() {
    if (!Auth.requireAuth()) return;
    if (!Auth.requireRole('user')) return;
    this.user = Auth.getCurrentUser();
    this.init();
  }

  init() {
    this.notifyExpired();
    this.renderUserInfo();
    this.renderStats();
    this.renderActiveForms();
    this.renderActivePolls();
    this.renderRecentForms();
    this.renderRecentPolls();
    this.bindEvents();
    document.querySelector('.main')?.classList.add('main--loaded');
  }

  notifyExpired() {
    if (typeof Utils !== 'undefined' && Utils.checkExpiredItems) {
      const expired = Utils.checkExpiredItems();
      expired.forEach(item => {
        const label = item.type === 'forms' ? 'Form' : 'Poll';
        this.showToast(`${label} "${item.name}" has expired.`, 'info');
      });
    }
  }

  showToast(msg, type) {
    const el = document.createElement('div');
    el.className = `toast toast--${type} toast--visible`;
    el.innerHTML = `<i class="fas fa-${type === 'info' ? 'info-circle' : 'exclamation-circle'}"></i> ${msg}`;
    document.body.appendChild(el);
    setTimeout(() => {
      el.classList.remove('toast--visible');
      setTimeout(() => el.remove(), 400);
    }, 4000);
  }

  getAvailStatus(item) {
    if (item.isExpired || item.status === 'expired') return 'expired';
    if (item.noExpiry) return 'active';
    if (!item.startDate) return 'active';
    const now = new Date();
    const startStr = item.startTime ? `${item.startDate}T${item.startTime}` : `${item.startDate}T00:00`;
    if (now < new Date(startStr)) return 'not_started';
    if (item.endDate) {
      const endStr = item.endTime ? `${item.endDate}T${item.endTime}` : `${item.endDate}T23:59`;
      if (now > new Date(endStr)) return 'expired';
    }
    return 'active';
  }

  esc(value) {
    return typeof Utils !== 'undefined' ? Utils.escapeHtml(value) : String(value || '');
  }

  renderUserInfo() {
    document.getElementById('userName').textContent = this.user.name;
    document.getElementById('userEmail').textContent = this.user.email;
    document.getElementById('userAvatar').textContent = this.user.name.charAt(0).toUpperCase();
    document.getElementById('greeting').textContent = `Welcome back, ${this.user.name.split(' ')[0]}`;
  }

  renderStats() {
    const allForms = Storage.get('forms');
    const allPolls = Storage.get('polls');
    const submittedIds = new Set(Storage.where('responses', r => r.userId === this.user.id).map(r => r.formId));
    const votedIds = new Set(Storage.where('votes', v => v.userId === this.user.id).map(v => v.pollId));
    const activeForms = allForms.filter(f => this.getAvailStatus(f) === 'active' && !submittedIds.has(f.id));
    const activePolls = allPolls.filter(p => this.getAvailStatus(p) === 'active' && !votedIds.has(p.id));
    const expiredForms = allForms.filter(f => this.getAvailStatus(f) === 'expired');
    const expiredPolls = allPolls.filter(p => this.getAvailStatus(p) === 'expired');
    const responses = Storage.where('responses', r => r.userId === this.user.id);

    document.getElementById('availableForms').textContent = activeForms.length;
    document.getElementById('availablePolls').textContent = activePolls.length;

    const formSubmissions = responses.filter(r => {
      const form = Storage.getById('forms', r.formId);
      return form;
    }).length;

    const pollVotes = Storage.where('votes', v => v.userId === this.user.id).length;

    document.getElementById('submittedCount').textContent = formSubmissions;
    document.getElementById('votedCount').textContent = pollVotes || 0;

    const expiredTotal = expiredForms.length + expiredPolls.length;
    const expiredEl = document.getElementById('expiredCount');
    if (expiredEl) expiredEl.textContent = expiredTotal;
    const expiredCard = document.getElementById('expiredCountCard');
    if (expiredCard) expiredCard.textContent = expiredTotal;
  }

  renderActiveForms() {
    const container = document.getElementById('activeFormsList');
    const all = Storage.get('forms');
    const submittedIds = new Set(Storage.where('responses', r => r.userId === this.user.id).map(r => r.formId));
    const forms = all.filter(f => !submittedIds.has(f.id)).sort((a, b) => {
      const sa = this.getAvailStatus(a), sb = this.getAvailStatus(b);
      if (sa === 'expired' && sb !== 'expired') return 1;
      if (sa !== 'expired' && sb === 'expired') return -1;
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    }).slice(0, 5);

    if (forms.length === 0) {
      container.innerHTML = '<p class="empty-state">No forms available</p>';
      return;
    }

    container.innerHTML = forms.map(f => {
      const status = this.getAvailStatus(f);
      let badge, badgeClass;
      if (status === 'expired') { badge = '🔴 Expired'; badgeClass = 'status-badge--inactive'; }
      else if (status === 'not_started') { badge = '🟡 Scheduled'; badgeClass = 'status-badge--draft'; }
      else { badge = '🟢 Open'; badgeClass = 'status-badge--active'; }
      return `
      <div class="list-item" onclick="window.location.href='../forms/forms.html'">
        <div class="list-item-left">
          <span class="list-item-name">${this.esc(f.name)}</span>
          <span class="list-item-meta">${(f.fields || []).length} fields &middot; ${f.submissionType === 'single' ? 'One-time' : 'Multiple'} submission</span>
        </div>
        <div class="list-item-right">
          <span class="status-badge ${badgeClass}">${badge}</span>
        </div>
      </div>
    `;
    }).join('');
  }

  renderActivePolls() {
    const container = document.getElementById('activePollsList');
    const all = Storage.get('polls');
    const votedIds = new Set(Storage.where('votes', v => v.userId === this.user.id).map(v => v.pollId));
    const polls = all.filter(p => !votedIds.has(p.id)).sort((a, b) => {
      const sa = this.getAvailStatus(a), sb = this.getAvailStatus(b);
      if (sa === 'expired' && sb !== 'expired') return 1;
      if (sa !== 'expired' && sb === 'expired') return -1;
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    }).slice(0, 5);

    if (polls.length === 0) {
      container.innerHTML = '<p class="empty-state">No polls available</p>';
      return;
    }

    container.innerHTML = polls.map(p => {
      const totalVotes = Storage.where('votes', v => v.pollId === p.id).length;
      const status = this.getAvailStatus(p);
      let badge, badgeClass;
      if (status === 'expired') { badge = '🔴 Closed'; badgeClass = 'status-badge--inactive'; }
      else if (status === 'not_started') { badge = '🟡 Scheduled'; badgeClass = 'status-badge--draft'; }
      else { badge = '🟢 Open'; badgeClass = 'status-badge--active'; }
      return `
        <div class="list-item" onclick="window.location.href='../polls/polls.html'">
          <div class="list-item-left">
            <span class="list-item-name">${this.esc(p.question)}</span>
            <span class="list-item-meta">${p.options.length} options &middot; ${totalVotes} total votes</span>
          </div>
          <div class="list-item-right">
            <span class="status-badge ${badgeClass}">${badge}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  renderRecentForms() {
    const container = document.getElementById('recentFormsList');
    const responses = Storage.where('responses', r => r.userId === this.user.id)
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
      .slice(0, 5);

    if (responses.length === 0) {
      container.innerHTML = '<p class="empty-state">No submissions yet</p>';
      return;
    }

    container.innerHTML = responses.map(r => {
      const form = Storage.getById('forms', r.formId);
      const name = form ? form.name : 'Unknown form';
      const time = typeof Utils !== 'undefined' ? Utils.timeAgo(r.submittedAt) : '';
      return `
        <div class="list-item" onclick="window.location.href='../forms/forms.html'">
          <div class="list-item-left">
            <span class="list-item-name">${this.esc(name)}</span>
            <span class="list-item-meta">Submitted ${time}</span>
          </div>
          <div class="list-item-right">
            <span class="status-badge status-badge--active">View</span>
          </div>
        </div>
      `;
    }).join('');
  }

  renderRecentPolls() {
    const container = document.getElementById('recentPollsList');
    const votes = Storage.where('votes', v => v.userId === this.user.id)
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
      .slice(0, 5);

    if (votes.length === 0) {
      container.innerHTML = '<p class="empty-state">No votes yet</p>';
      return;
    }

    container.innerHTML = votes.map(v => {
      const poll = Storage.getById('polls', v.pollId);
      const name = poll ? poll.question : 'Unknown poll';
      const opts = Array.isArray(v.selectedOptions) ? v.selectedOptions.join(', ') : '';
      const time = typeof Utils !== 'undefined' ? Utils.timeAgo(v.submittedAt) : '';
      return `
        <div class="list-item" onclick="window.location.href='../polls/polls.html'">
          <div class="list-item-left">
            <span class="list-item-name">${this.esc(name)}</span>
            <span class="list-item-meta">${this.esc(opts)} &middot; ${time}</span>
          </div>
          <div class="list-item-right">
            <span class="status-badge status-badge--active">View</span>
          </div>
        </div>
      `;
    }).join('');
  }

  bindEvents() {
    document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());

    window.addEventListener('ssp:storage', () => {
      this.renderStats();
      this.renderActiveForms();
      this.renderActivePolls();
      this.renderRecentForms();
      this.renderRecentPolls();
    });

    window.addEventListener('storage', (e) => {
      if (e.key && e.key.startsWith('ssp_')) {
        this.renderStats();
        this.renderActiveForms();
        this.renderActivePolls();
        this.renderRecentForms();
        this.renderRecentPolls();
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
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new UserDashboard();
});
