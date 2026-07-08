class UserPollsPage {
  constructor() {
    const current = Auth.getCurrentUser();
    if (!current) { Auth.requireAuth(); return; }
    if (current.role !== 'user') { Auth.requireRole('user'); return; }
    this.user = current;
    this.polls = [];
    this.votes = [];
    this.selectedPollId = null;
    this.search = '';
    this.pendingSubmission = null;
    this.init();
  }

  init() {
    if (typeof Utils !== 'undefined' && Utils.checkExpiredItems) Utils.checkExpiredItems();
    this.renderUser();
    this.loadData();
    this.renderList();
    this.bindEvents();
    if (this.selectedPollId) this.selectPoll(this.selectedPollId);
    document.querySelector('.main')?.classList.add('main--loaded');
  }

  getAvailStatus(poll) {
    if (poll.isExpired || poll.status === 'expired') return 'expired';
    if (poll.noExpiry) return 'active';
    if (!poll.startDate) return 'active';
    const now = new Date();
    const startStr = poll.startTime ? `${poll.startDate}T${poll.startTime}` : `${poll.startDate}T00:00`;
    if (now < new Date(startStr)) return 'not_started';
    if (poll.endDate) {
      const endStr = poll.endTime ? `${poll.endDate}T${poll.endTime}` : `${poll.endDate}T23:59`;
      if (now > new Date(endStr)) return 'expired';
    }
    return 'active';
  }

  loadData() {
    this.polls = Storage.get('polls').filter(p => p.status === 'active' || p.status === 'expired');
    this.votes = Storage.where('votes', v => v.userId === this.user.id);
  }

  renderUser() {
    document.getElementById('userName').textContent = this.user.name;
    document.getElementById('userEmail').textContent = this.user.email;
    document.getElementById('userAvatar').textContent = (this.user.name || 'U').charAt(0).toUpperCase();
  }

  esc(value) {
    return typeof Utils !== 'undefined' ? Utils.escapeHtml(value) : String(value || '');
  }

  getFilteredPolls() {
    let list = [...this.polls];
    if (this.search) {
      const q = this.search.toLowerCase();
      list = list.filter(p => (p.question || '').toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
    }
    return list.sort((a, b) => {
      const sa = this.getAvailStatus(a), sb = this.getAvailStatus(b);
      if (sa === 'expired' && sb !== 'expired') return 1;
      if (sa !== 'expired' && sb === 'expired') return -1;
      if (sa === 'not_started' && sb === 'active') return 1;
      if (sa === 'active' && sb === 'not_started') return -1;
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    });
  }

  userHasVoted(pollId) {
    return this.votes.some(v => v.pollId === pollId);
  }

  renderList() {
    const list = document.getElementById('pollsList');
    const polls = this.getFilteredPolls();
    document.getElementById('pollCount').textContent = polls.length;

    if (polls.length === 0) {
      list.innerHTML = '<p class="empty-state">No active polls available</p>';
      return;
    }

    list.innerHTML = polls.map(p => {
      const voted = this.userHasVoted(p.id);
      const status = this.getAvailStatus(p);
      let statusTag = '';
      if (status === 'expired') statusTag = ' · <span style="color:var(--accent-red,#ef4444)">Expired</span>';
      else if (status === 'not_started') statusTag = ' · <span style="color:var(--accent-amber,#f59e0b)">Scheduled</span>';
      else if (voted) statusTag = ' · <span style="color:var(--accent-green)">Voted</span>';
      return `<div class="portal-item ${p.id === this.selectedPollId ? 'portal-item--active' : ''}" data-id="${p.id}">
        <div class="portal-item-icon" style="color:var(--accent-amber);background:rgba(245,158,11,0.1)"><i class="fas fa-poll"></i></div>
        <div class="portal-item-body">
          <span class="portal-item-title">${this.esc(p.question)}</span>
          <span class="portal-item-meta">${(p.options || []).length} options${statusTag}</span>
        </div>
      </div>`;
    }).join('');
  }

  selectPoll(id) {
    const poll = this.polls.find(p => p.id === id);
    if (!poll) return;
    this.selectedPollId = id;

    document.querySelectorAll('.portal-item').forEach(item => item.classList.toggle('portal-item--active', item.dataset.id === id));

    const panel = document.getElementById('pollPanel');
    const empty = document.getElementById('pollEmpty');
    const detail = document.getElementById('pollDetail');
    const body = document.getElementById('pollBody');

    empty.hidden = true;
    detail.hidden = false;
    panel.classList.remove('poll-panel--empty');

    body.style.opacity = '0';
    body.style.transform = 'translateY(6px)';

    const status = this.getAvailStatus(poll);
    if (status === 'expired') {
      const endDate = poll.endDate ? new Date(poll.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      const endTime = poll.endTime || '';
      body.innerHTML = `<div class="form-avail-msg form-avail-msg--expired">
        <i class="fas fa-clock"></i>
        <h3>This poll has ended</h3>
        <p>Voting closed on ${endDate} ${endTime}</p>
        <a href="../dashboard/dashboard.html" class="btn btn--primary"><i class="fas fa-th-large"></i> Back to Dashboard</a>
      </div>`;
      requestAnimationFrame(() => {
        body.style.opacity = '1';
        body.style.transform = 'translateY(0)';
        body.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      });
      return;
    }
    if (status === 'not_started') {
      const startDate = new Date(poll.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const startTime = poll.startTime || '';
      body.innerHTML = `<div class="form-avail-msg form-avail-msg--pending">
        <i class="fas fa-hourglass-half"></i>
        <h3>This poll is not yet available</h3>
        <p>Starts on ${startDate} ${startTime}</p>
      </div>`;
      requestAnimationFrame(() => {
        body.style.opacity = '1';
        body.style.transform = 'translateY(0)';
        body.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      });
      return;
    }
    const voted = this.userHasVoted(poll.id);
    const allPollVotes = Storage.where('votes', v => v.pollId === poll.id);
    const totalVotes = allPollVotes.length;
    const limitReached = poll.maxVotes && totalVotes >= poll.maxVotes;
    const locked = voted || limitReached;

    body.innerHTML = this.renderPoll(poll, locked, voted, limitReached);

    requestAnimationFrame(() => {
      body.style.opacity = '1';
      body.style.transform = 'translateY(0)';
      body.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    });
  }

  renderPoll(poll, locked, voted, limitReached) {
    const options = poll.options || [];
    const choiceType = poll.choiceType === 'multiple' ? 'checkbox' : 'radio';
    const inputName = choiceType === 'checkbox' ? 'poll_' + poll.id + '[]' : 'poll_' + poll.id;

    const category = poll.category || 'general';
    const createdDate = poll.createdAt ? new Date(poll.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
    const choiceLabel = poll.choiceType === 'multiple' ? 'Multiple Choice' : 'Single Choice';

    const userVote = this.votes.find(v => v.pollId === poll.id);
    const votedLabels = userVote && userVote.selectedOptions ? userVote.selectedOptions : [];

    let html = '';

    html += `<div class="poll-header">
      <h2 class="poll-title">${this.esc(poll.question || 'Untitled Poll')}</h2>
      ${poll.description ? `<p class="poll-desc">${this.esc(poll.description)}</p>` : ''}
      <div class="poll-meta">
        <span><i class="fas fa-folder"></i> ${category.charAt(0).toUpperCase() + category.slice(1)}</span>
        <span><i class="fas ${choiceType === 'checkbox' ? 'fa-check-square' : 'fa-dot-circle'}"></i> ${choiceLabel}</span>
        ${createdDate ? `<span><i class="fas fa-calendar-alt"></i> ${createdDate}</span>` : ''}
      </div>
    </div>`;

    options.forEach(opt => {
      const isSelected = voted && votedLabels.includes(opt.label);

      html += `<label class="poll-option ${locked ? 'poll-option--locked' : ''} ${isSelected ? 'poll-option--selected' : ''}">
        ${locked
          ? `<span class="poll-option-checked">${isSelected ? '<i class="fas fa-check-circle"></i>' : '<i class="far fa-circle"></i>'}</span>`
          : `<input type="${choiceType}" name="${inputName}" value="${this.esc(opt.label)}">`
        }
        <span class="poll-option-label">
          <span class="poll-option-text">${this.esc(opt.label)}</span>
          ${opt.description ? `<span class="poll-option-desc">${this.esc(opt.description)}</span>` : ''}
        </span>
      </label>`;
    });

    if (voted) {
      const labels = votedLabels.join(', ');
      html += `<div class="poll-voted-badge"><i class="fas fa-check-circle"></i> You voted for ${this.esc(labels)}</div>`;
    }

    if (limitReached && !voted) {
      html += '<div style="margin-top:12px;padding:10px 14px;border-radius:8px;background:rgba(245,158,11,0.1);color:var(--accent-amber);font-size:13px;text-align:center"><i class="fas fa-info-circle"></i> This poll has reached its submission limit</div>';
    }

    if (locked) {
      html += '<div style="text-align:center;margin-top:16px"><span class="status-badge status-badge--inactive">' + (voted ? 'Completed' : 'Voting closed') + '</span></div>';
    } else {
      html += '<div class="poll-actions"><button class="btn btn--primary" id="submitVoteBtn"><i class="fas fa-vote-yea"></i> Vote</button></div>';
    }

    return html;
  }

  submitVote() {
    const poll = this.polls.find(p => p.id === this.selectedPollId);
    if (!poll) return;
    if (this.userHasVoted(poll.id)) { this.showToast('You have already voted', 'error'); return; }

    const choiceType = poll.choiceType;
    const name = 'poll_' + poll.id;
    let selected;

    if (choiceType === 'multiple') {
      selected = Array.from(document.querySelectorAll(`input[name="${name}[]"]:checked`)).map(el => el.value);
    } else {
      const el = document.querySelector(`input[name="${name}"]:checked`);
      selected = el ? [el.value] : [];
    }

    if (selected.length === 0) { this.showToast('Select an option to vote', 'error'); return; }
    if (choiceType === 'single' && selected.length > 1) selected = [selected[0]];

    this.pendingSubmission = { poll, selected };
    this.showConfirmModal();
  }

  executeVote() {
    if (!this.pendingSubmission) return;
    const { poll, selected } = this.pendingSubmission;
    this.pendingSubmission = null;

    Storage.add('votes', {
      pollId: poll.id,
      userId: this.user.id,
      selectedOptions: selected,
      submittedAt: new Date().toISOString(),
    });
    Storage.update('users', this.user.id, { lastActive: new Date().toISOString() });
    Storage.log('vote', 'poll', poll.id, `"${this.user.name}" voted on "${poll.question}"`);

    this.loadData();
    this.renderList();
    this.hideConfirmModal();
    this.showSuccessDialog();
  }

  showConfirmModal() {
    document.getElementById('confirmModal').classList.add('poll-modal--visible');
  }

  hideConfirmModal() {
    document.getElementById('confirmModal').classList.remove('poll-modal--visible');
  }

  showSuccessDialog() {
    document.getElementById('successModal').classList.add('poll-modal--visible');
  }

  hideSuccessDialog() {
    document.getElementById('successModal').classList.remove('poll-modal--visible');
  }

  showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'portal-toast portal-toast--visible portal-toast--' + type;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => toast.classList.remove('portal-toast--visible'), 2400);
  }

  bindEvents() {
    document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());
    document.getElementById('pollSearch').addEventListener('input', (e) => {
      this.search = e.target.value.trim();
      this.renderList();
    });
    document.getElementById('pollsList').addEventListener('click', (e) => {
      const item = e.target.closest('.portal-item');
      if (item) this.selectPoll(item.dataset.id);
    });
    document.getElementById('pollBody').addEventListener('click', (e) => {
      if (e.target.closest('#submitVoteBtn')) this.submitVote();
      if (!e.target.closest('.poll-option--locked')) {
        const option = e.target.closest('.poll-option');
        if (option && !option.querySelector('input[type="checkbox"]') && !option.classList.contains('poll-option--locked')) {
          option.closest('#pollBody')?.querySelectorAll('.poll-option').forEach(o => o.classList.remove('poll-option--selected'));
          option.classList.add('poll-option--selected');
        }
      }
    });

    document.getElementById('confirmCancelBtn').addEventListener('click', () => this.hideConfirmModal());
    document.getElementById('confirmBackdrop').addEventListener('click', () => this.hideConfirmModal());
    document.getElementById('confirmSubmitBtn').addEventListener('click', () => this.executeVote());

    document.getElementById('successBackdrop').addEventListener('click', () => this.hideSuccessDialog());
    document.getElementById('successStayBtn').addEventListener('click', () => {
      this.hideSuccessDialog();
      this.selectPoll(this.selectedPollId);
    });
    document.getElementById('successDashboardBtn').addEventListener('click', () => {
      window.location.href = '../dashboard/dashboard.html';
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

    window.addEventListener('ssp:storage', (e) => {
      if (!e.detail || !['polls', 'votes'].includes(e.detail.collection)) return;
      this.loadData();
      this.renderList();
      if (this.selectedPollId) this.selectPoll(this.selectedPollId);
    });
  }
}

document.addEventListener('DOMContentLoaded', () => new UserPollsPage());
