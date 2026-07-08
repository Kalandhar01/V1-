class App {
  constructor() {
    if (!Auth.requireAuth()) return;
    if (!Auth.requireRole('admin')) return;
    this.user = Auth.getCurrentUser();
    this.init();
  }

  init() {
    Header.load();
    Sidebar.load();
    this.setupHeader();
    this.notifyExpired();
    this.loadData();
    this.renderStats();
    this.renderForms();
    this.renderPolls();
    this.renderSubmissions();
    this.renderVotes();
    this.renderTimeline();
    this.renderTopForms();
    this.renderTopPolls();
    this.renderInsights();
    this.renderGreeting();
    this.bindEvents();
  }

  setupHeader() {
    const h = new Date().getHours();
    const greeting = (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + ', ' + this.user.name;
    Header.setLeft(`
      <h1 class="top-title">Dashboard</h1>
      <p class="top-greeting" id="topGreeting">${greeting} 👋</p>
      <p class="top-greeting-2">Manage all forms, polls and responses from one place.</p>
    `);
    Header.prependRight(`
      <div class="top-search">
        <i class="fas fa-search"></i>
        <input type="text" placeholder="Search anything..." id="searchInput" class="top-search-input">
        <span class="top-search-hint">⌘K</span>
      </div>
      <button class="top-icon-btn" id="notifBtn">
        <i class="fas fa-bell"></i>
        <span class="top-notif-dot"></span>
      </button>
      <a href="../forms/create-form.html" class="top-btn"><i class="fas fa-plus"></i> Create</a>
    `);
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

  renderGreeting() {
    const h = new Date().getHours();
    document.getElementById('topGreeting').textContent =
      (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + ', ' + this.user.name + ' 👋';
  }

  loadData() {
    this.forms = Storage.get('forms');
    this.polls = Storage.get('polls');
    this.responses = Storage.get('responses');
    this.users = Storage.get('users');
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
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  renderStats() {
    const tf = this.forms.length;
    const tp = this.polls.length;
    const fr = this.responses.length;
    const pv = Storage.get('votes').length;
    const af = this.forms.filter(f => f.status === 'active' && !f.isExpired).length;
    const ap = this.polls.filter(p => p.status === 'active' && !p.isExpired).length;
    const ef = this.forms.filter(f => f.isExpired || f.status === 'expired').length;
    const ep = this.polls.filter(p => p.isExpired || p.status === 'expired').length;
    const df = this.forms.filter(f => f.status === 'draft').length;
    const dp = this.polls.filter(p => p.status === 'draft').length;
    document.getElementById('sForms').textContent = tf;
    document.getElementById('sFormsC').textContent = `${af} active, ${ef} expired, ${df} draft`;
    document.getElementById('sPolls').textContent = tp;
    document.getElementById('sPollsC').textContent = `${ap} active, ${ep} expired, ${dp} draft`;
    document.getElementById('sFormResp').textContent = fr;
    document.getElementById('sPollResp').textContent = pv;
    document.getElementById('sActiveForms').textContent = af;
    document.getElementById('sInactiveC').textContent = `${ef} expired / ${df} draft`;
    document.getElementById('sActivePolls').textContent = ap;
    document.getElementById('sInactivePollsC').textContent = `${ep} expired / ${dp} draft`;
    document.getElementById('totalBadge').textContent = tf + tp + fr + pv;
  }

  renderForms() {
    const list = document.getElementById('formsList');
    const badge = document.getElementById('formsBadge');
    const sorted = [...this.forms].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);
    badge.textContent = this.forms.length;
    if (sorted.length === 0) {
      list.innerHTML = `<div class="empty"><i class="fas fa-file-alt" style="font-size:36px;opacity:0.2;margin-bottom:8px"></i><p>No forms created yet</p><span>Create your first form to get started</span><a href="../forms/create-form.html" class="empty-btn">Create Form</a></div>`;
      return;
    }
    list.innerHTML = sorted.map(f => {
      const resp = this.responses.filter(r => r.formId === f.id).length;
      const cat = f.submissionType === 'single' ? 'Survey' : 'Feedback';
      const created = new Date(f.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const isExpired = f.isExpired || f.status === 'expired';
      const statusClass = isExpired ? 'expired' : f.status === 'active' ? 'active' : 'inactive';
      const statusLabel = isExpired ? 'Expired' : f.status;
      return `<div class="card" onclick="location.href='../responses/form-responses.html?id=${f.id}'">
        <div class="card-icon card-icon--form"><i class="fas fa-file-alt"></i></div>
        <div class="card-body">
          <div class="card-name">${f.name}</div>
          <div class="card-meta"><span>${cat}</span><span class="card-meta-dot"></span><span>${f.fields ? f.fields.length : 0} fields</span><span class="card-meta-dot"></span><span>${created}</span></div>
        </div>
        <span class="card-badge card-badge--${statusClass}">${statusLabel}</span>
        <div class="card-right"><div class="card-num">${resp}</div><div class="card-label">responses</div></div>
        <div class="card-actions">
          <button class="card-btn card-btn--view" onclick="event.stopPropagation();location.href='../forms/manage-forms.html?id=${f.id}'"><i class="fas fa-eye"></i></button>
          <button class="card-btn card-btn--edit" onclick="event.stopPropagation();location.href='../forms/create-form.html?id=${f.id}'"><i class="fas fa-pen"></i></button>
        </div>
      </div>`;
    }).join('');
  }

  renderPolls() {
    const list = document.getElementById('pollsList');
    const badge = document.getElementById('pollsBadge');
    const sorted = [...this.polls].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);
    badge.textContent = this.polls.length;
    if (sorted.length === 0) {
      list.innerHTML = `<div class="empty"><i class="fas fa-poll" style="font-size:36px;opacity:0.2;margin-bottom:8px"></i><p>No polls created yet</p><span>Create your first poll to gather votes</span><a href="../polls/create-poll.html" class="empty-btn">Create Poll</a></div>`;
      return;
    }
    list.innerHTML = sorted.map(p => {
      const votes = Storage.where('votes', v => v.pollId === p.id).length;
      const created = new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const isExpired = p.isExpired || p.status === 'expired';
      const statusClass = isExpired ? 'expired' : p.status === 'active' ? 'active' : 'inactive';
      const statusLabel = isExpired ? 'Expired' : p.status;
      return `<div class="card" onclick="location.href='../responses/poll-responses.html?id=${p.id}'">
        <div class="card-icon card-icon--poll"><i class="fas fa-poll"></i></div>
        <div class="card-body">
          <div class="card-name">${p.question}</div>
          <div class="card-meta"><span>${p.options ? p.options.length : 0} options</span><span class="card-meta-dot"></span><span>${p.choiceType || 'Single'}</span><span class="card-meta-dot"></span><span>${created}</span></div>
        </div>
        <span class="card-badge card-badge--${statusClass}">${statusLabel}</span>
        <div class="card-right"><div class="card-num">${votes}</div><div class="card-label">votes</div></div>
        <div class="card-actions">
          <button class="card-btn card-btn--view" onclick="event.stopPropagation();location.href='../polls/manage-polls.html?id=${p.id}'"><i class="fas fa-chart-bar"></i></button>
          <button class="card-btn card-btn--edit" onclick="event.stopPropagation();location.href='../polls/create-poll.html?id=${p.id}'"><i class="fas fa-pen"></i></button>
        </div>
      </div>`;
    }).join('');
  }

  renderSubmissions() {
    const body = document.getElementById('subBody');
    const badge = document.getElementById('subBadge');
    const sorted = [...this.responses].sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)).slice(0, 10);
    badge.textContent = this.responses.length;
    if (sorted.length === 0) {
      body.innerHTML = `<tr class="table-empty"><td colspan="6"><div class="empty"><i class="fas fa-file-alt" style="font-size:36px;opacity:0.2;margin-bottom:8px"></i><p>No submissions yet</p><span>User submissions will appear here</span></div></td></tr>`;
      return;
    }
    const colors = ['#6D5DF6','#06B6D4','#10B981','#F59E0B','#EC4899','#8B5CF6','#14B8A6','#F97316','#6366F1','#EF4444'];
    body.innerHTML = sorted.map((r, i) => {
      const user = Storage.getById('users', r.userId);
      const form = Storage.getById('forms', r.formId);
      const c = colors[i % colors.length];
      const init = user ? user.name.charAt(0).toUpperCase() : '?';
      return `<tr>
        <td><div class="t-avatar" style="background:${c}">${init}</div></td>
        <td><div class="t-user"><div class="t-user-info"><strong>${user ? user.name : 'Unknown'}</strong><span>${user ? user.email : '-'}</span></div></div></td>
        <td>${form ? form.name : 'Unknown'}</td>
        <td style="color:var(--t3);font-size:12px">${this.timeAgo(r.submittedAt)}</td>
        <td><span class="badge badge--${r.status || 'completed'}">${r.status || 'completed'}</span></td>
        <td><button class="t-btn" onclick="alert('View submission')">View</button></td>
      </tr>`;
    }).join('');
  }

  renderVotes() {
    const body = document.getElementById('voteBody');
    const badge = document.getElementById('voteBadge');
    const allVotes = Storage.get('votes');
    const voteActs = [];
    allVotes.forEach(v => {
      const poll = Storage.getById('polls', v.pollId);
      const user = Storage.getById('users', v.userId);
      if (poll && user) voteActs.push({ user, poll, time: v.submittedAt });
    });
    voteActs.sort((a, b) => new Date(b.time) - new Date(a.time));
    const shown = voteActs.slice(0, 10);
    badge.textContent = voteActs.length;
    if (shown.length === 0) {
      body.innerHTML = `<tr class="table-empty"><td colspan="6"><div class="empty"><i class="fas fa-check-circle" style="font-size:36px;opacity:0.2;margin-bottom:8px"></i><p>No votes yet</p><span>Poll votes will appear here</span></div></td></tr>`;
      return;
    }
    const colors = ['#6D5DF6','#06B6D4','#10B981','#F59E0B','#EC4899','#8B5CF6','#14B8A6','#F97316','#6366F1','#EF4444'];
    body.innerHTML = shown.map((item, i) => {
      const c = colors[i % colors.length];
      const init = item.user ? item.user.name.charAt(0).toUpperCase() : '?';
      return `<tr>
        <td><div class="t-avatar" style="background:${c}">${init}</div></td>
        <td><div class="t-user"><div class="t-user-info"><strong>${item.user ? item.user.name : 'Unknown'}</strong><span>${item.user ? item.user.email : '-'}</span></div></div></td>
        <td>${item.poll.question}</td>
        <td style="color:var(--t3);font-size:12px">${this.timeAgo(item.time)}</td>
        <td><span class="badge badge--active">Voted</span></td>
        <td><button class="t-btn" onclick="alert('View poll results')">Summary</button></td>
      </tr>`;
    }).join('');
  }

  renderTimeline() {
    const el = document.getElementById('timeline');
    const badge = document.getElementById('actBadge');
    const acts = [];
    this.responses.forEach(r => {
      const f = Storage.getById('forms', r.formId);
      const u = Storage.getById('users', r.userId);
      if (u && f) acts.push({ text: `<strong>${u.name}</strong> submitted <strong>${f.name}</strong>`, time: r.submittedAt, color: '#6D5DF6', init: u.name.charAt(0) });
    });
    this.forms.forEach(f => {
      acts.push({ text: `<strong>${f.name}</strong> ${f.status === 'active' ? 'published' : 'created'}`, time: f.createdAt, color: '#10B981', init: f.name.charAt(0) });
    });
    this.polls.forEach(p => {
      acts.push({ text: `<strong>${p.question}</strong> poll created`, time: p.createdAt, color: '#06B6D4', init: 'P' });
    });
    this.users.forEach(u => {
      acts.push({ text: `<strong>${u.name}</strong> registered`, time: u.createdAt, color: '#F59E0B', init: u.name.charAt(0) });
    });
    acts.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    const shown = acts.slice(0, 8);
    badge.textContent = acts.length;
    if (shown.length === 0) {
      el.innerHTML = `<div class="empty" style="padding:28px"><i class="fas fa-history" style="font-size:36px;opacity:0.2;margin-bottom:8px"></i><p>No activity yet</p></div>`;
      return;
    }
    el.innerHTML = shown.map(a =>
      `<div class="tl-item"><div class="tl-avatar" style="background:${a.color}">${a.init}</div><div class="tl-info"><div class="tl-text">${a.text}</div><div class="tl-time">${this.timeAgo(a.time)}</div></div></div>`
    ).join('');
  }

  renderTopForms() {
    const el = document.getElementById('topForms');
    const ranked = [...this.forms].map(f => ({ form: f, resp: this.responses.filter(r => r.formId === f.id).length })).sort((a, b) => b.resp - a.resp).slice(0, 5);
    if (ranked.length === 0 || ranked.every(r => r.resp === 0)) {
      el.innerHTML = '<div class="empty" style="padding:24px"><p style="font-size:13px">No data yet</p></div>';
      return;
    }
    el.innerHTML = ranked.map((item, i) =>
      `<div class="rank">
        <span class="rank-n">${i + 1}</span>
        <div class="rank-info"><div class="rank-name">${item.form.name}</div><div class="rank-stat">${item.form.fields ? item.form.fields.length : 0} fields</div></div>
        <span class="rank-val">${item.resp}</span>
      </div>`
    ).join('');
  }

  renderTopPolls() {
    const el = document.getElementById('topPolls');
    const ranked = [...this.polls].map(p => ({ poll: p, votes: Storage.where('votes', v => v.pollId === p.id).length })).sort((a, b) => b.votes - a.votes).slice(0, 5);
    if (ranked.length === 0 || ranked.every(r => r.votes === 0)) {
      el.innerHTML = '<div class="empty" style="padding:24px"><p style="font-size:13px">No data yet</p></div>';
      return;
    }
    el.innerHTML = ranked.map((item, i) =>
      `<div class="rank">
        <span class="rank-n">${i + 1}</span>
        <div class="rank-info"><div class="rank-name">${item.poll.question}</div><div class="rank-stat">${item.poll.options ? item.poll.options.length : 0} options</div></div>
        <span class="rank-val">${item.votes}</span>
      </div>`
    ).join('');
  }

  renderInsights() {
    const topForm = [...this.forms].sort((a, b) => this.responses.filter(r => r.formId === b.id).length - this.responses.filter(r => r.formId === a.id).length)[0];
    const topPoll = [...this.polls].sort((a, b) => {
      const aV = Storage.where('votes', v => v.pollId === a.id).length;
      const bV = Storage.where('votes', v => v.pollId === b.id).length;
      return bV - aV;
    })[0];
    const totalU = this.users.length;
    const totalR = this.responses.length;
    const rate = totalU > 0 ? Math.round((totalR / totalU) * 100) : 0;
    const today = new Date().toISOString().slice(0, 10);
    const todayC = this.responses.filter(r => r.submittedAt && r.submittedAt.slice(0, 10) === today).length;
    document.getElementById('insTopForm').textContent = topForm ? topForm.name : '-';
    document.getElementById('insTopFormC').textContent = topForm ? `${this.responses.filter(r => r.formId === topForm.id).length} responses` : '0 responses';
    document.getElementById('insTopPoll').textContent = topPoll ? topPoll.question : '-';
    const tv = topPoll ? Storage.where('votes', v => v.pollId === topPoll.id).length : 0;
    document.getElementById('insTopPollC').textContent = topPoll ? `${tv} votes` : '0 votes';
    document.getElementById('insRate').textContent = `${Math.min(rate, 100)}%`;
    document.getElementById('insToday').textContent = todayC;
  }

  bindEvents() {
    window.addEventListener('ssp:storage', () => {
      this.loadData();
      this.renderStats();
      this.renderForms();
      this.renderPolls();
      this.renderSubmissions();
      this.renderVotes();
      this.renderTimeline();
      this.renderTopForms();
      this.renderTopPolls();
      this.renderInsights();
    });

    window.addEventListener('storage', (e) => {
      if (e.key && e.key.startsWith('ssp_')) {
        this.loadData();
        this.renderStats();
        this.renderForms();
        this.renderPolls();
        this.renderSubmissions();
        this.renderVotes();
        this.renderTimeline();
        this.renderTopForms();
        this.renderTopPolls();
        this.renderInsights();
      }
    });

    document.getElementById('notifBtn').addEventListener('click', () => {
      alert('Notifications coming soon');
    });
    document.querySelector('.top-search-input')?.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      document.querySelectorAll('.card').forEach(c => {
        c.style.display = c.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    });
  }
}

document.addEventListener('DOMContentLoaded', () => { new App(); });
