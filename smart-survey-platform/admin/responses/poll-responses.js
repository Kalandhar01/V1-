class App {
  constructor() {
    if (!Auth.requireAuth()) return;
    if (!Auth.requireRole('admin')) return;
    this.user = Auth.getCurrentUser();
    this.deleteTargetId = null;
    this.polls = [];
    this.votes = [];
    this.users = [];
    this.selectedPollId = null;
    this.selectedPoll = null;
    this.selectedVoteId = null;
    this.pollSearch = '';
    this.pollFilter = 'all';
    this.voteSearch = '';
    this.page = 1;
    this.perPage = 10;
    this.init();
  }

  init() {
    Header.load();
    Sidebar.load();
    Header.setLeft(`
      <h1 class="top-title">Poll Responses</h1>
      <p class="top-sub" id="pageSub">Review and manage all poll votes from one place.</p>
    `);
    Header.prependRight(`
      <div class="top-search glass-search">
        <i class="fas fa-search"></i>
        <input type="text" placeholder="Search votes..." class="top-search-input" id="voteGlobalSearch">
        <span class="top-search-hint">⌘K</span>
      </div>
      <button class="top-icon-btn" id="refreshBtn" title="Refresh"><i class="fas fa-sync-alt"></i></button>
    `);
    this.loadData();
    this.renderStats();
    this.renderPollList();
    this.renderActivity();
    this.bindEvents();
    setTimeout(() => this.hideSkeleton(), 300);
    const focusId = new URLSearchParams(window.location.search).get('id');
    if (focusId && this.polls.some(p => p.id === focusId)) {
      this.selectPoll(focusId);
    }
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
    if (typeof str !== 'string') return '';
    return str.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/'/g,'&#039;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  renderStats() {
    const totalPolls = this.polls.length;
    const totalVotes = this.votes.length;
    const today = new Date().toISOString().slice(0, 10);
    const todayVotes = this.votes.filter(v => v.submittedAt && v.submittedAt.slice(0, 10) === today).length;
    const uniqueVoters = new Set(this.votes.map(v => v.userId)).size;

    document.getElementById('statPolls').textContent = totalPolls;
    document.getElementById('statTotal').textContent = totalVotes;
    document.getElementById('statToday').textContent = todayVotes;
    document.getElementById('statVoters').textContent = uniqueVoters;
  }

  getFilteredPolls() {
    let list = [...this.polls];
    if (this.pollSearch) {
      const q = this.pollSearch.toLowerCase();
      list = list.filter(p => p.question.toLowerCase().includes(q));
    }
    if (this.pollFilter !== 'all') {
      list = list.filter(p => p.status === this.pollFilter);
    }
    return list;
  }

  renderPollList() {
    const list = document.getElementById('pollList');
    const badge = document.getElementById('pollBadge');
    const filtered = this.getFilteredPolls();
    badge.textContent = filtered.length;

    if (filtered.length === 0) {
      list.innerHTML = '<div class="empty-state-inline"><i class="fas fa-poll"></i><h4>No Polls Found</h4><p>No polls match your criteria.</p></div>';
      return;
    }

    list.innerHTML = filtered.map(p => {
      const voteCount = this.votes.filter(v => v.pollId === p.id).length;
      const isActive = this.selectedPollId === p.id;
      return `<div class="ws-form-card ${isActive ? 'ws-form-card--active' : ''}" data-id="${p.id}">
        <div class="ws-form-icon"><i class="fas fa-poll"></i></div>
        <div class="ws-form-body">
          <div class="ws-form-name">${this.esc(p.question)}</div>
          <div class="ws-form-meta">${p.choiceType === 'multiple' ? 'Multiple Choice' : 'Single Choice'} · ${(p.options || []).length} options</div>
        </div>
        <div class="ws-form-right">
          <div class="ws-form-count">${voteCount}</div>
          <div class="ws-form-count-label">votes</div>
          <span class="ws-form-badge ws-form-badge--${p.status === 'active' ? 'active' : 'inactive'}">${p.status}</span>
        </div>
      </div>`;
    }).join('');
  }

  selectPoll(id) {
    this.selectedPollId = id;
    this.selectedPoll = this.polls.find(p => p.id === id) || null;
    this.page = 1;
    this.selectedVoteId = null;

    document.querySelectorAll('.ws-form-card').forEach(c => {
      c.classList.toggle('ws-form-card--active', c.dataset.id === id);
    });

    if (this.selectedPoll) {
      document.getElementById('selectedPollName').textContent = this.selectedPoll.question;
      const vc = this.votes.filter(v => v.pollId === id).length;
      document.getElementById('selectedPollMeta').textContent = `${vc} vote${vc !== 1 ? 's' : ''} · ${this.selectedPoll.status}`;
    }
    this.renderPollSummary();
    this.renderVoteTable();
  }

  getCurrentVotes() {
    if (!this.selectedPollId) return [];
    let list = this.votes.filter(v => v.pollId === this.selectedPollId);
    if (this.voteSearch) {
      const q = this.voteSearch.toLowerCase();
      list = list.filter(v => {
        const u = Storage.getById('users', v.userId);
        return (u && (u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)));
      });
    }
    list.sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
    return list;
  }

  renderVoteTable() {
    const wrap = document.getElementById('tableWrap');
    const badge = document.getElementById('voteCountBadge');
    const allVotes = this.getCurrentVotes();
    badge.textContent = allVotes.length;

    const totalPages = Math.max(1, Math.ceil(allVotes.length / this.perPage));
    if (this.page > totalPages) this.page = totalPages;
    const start = (this.page - 1) * this.perPage;
    const pageVotes = allVotes.slice(start, start + this.perPage);

    document.getElementById('pageInfo').textContent = `${start + 1}–${Math.min(start + this.perPage, allVotes.length)} of ${allVotes.length}`;
    document.getElementById('pagePrev').disabled = this.page <= 1;
    document.getElementById('pageNext').disabled = this.page >= totalPages;

    if (allVotes.length === 0) {
      wrap.innerHTML = `<div class="empty-state-inline"><i class="fas fa-vote-yea"></i><h4>No Votes Yet</h4><p>${this.selectedPoll ? 'This poll has no votes.' : 'Select a poll from the left to view votes.'}</p></div>`;
      return;
    }

    const colors = ['#6D5DF6','#06B6D4','#10B981','#F59E0B','#EC4899','#8B5CF6','#14B8A6','#F97316'];
    wrap.innerHTML = `<table class="resp-table">
      <thead><tr><th style="width:36px"></th><th>Voter</th><th>Choice</th><th>Time</th><th style="width:80px"></th></tr></thead>
      <tbody>${pageVotes.map((v, i) => {
        const u = Storage.getById('users', v.userId);
        const c = colors[i % colors.length];
        const init = u ? u.name.charAt(0).toUpperCase() : '?';
        const label = u ? u.name : 'Unknown';
        const email = u ? u.email : '-';
        const choices = (v.selectedOptions || []).join(', ') || '—';
        const isSelected = this.selectedVoteId === v.id;
        return `<tr class="resp-row ${isSelected ? 'resp-row--selected' : ''}" data-id="${v.id}">
          <td class="td-avatar"><div class="resp-avatar-sm" style="background:${c};color:#fff">${init}</div></td>
          <td><div class="td-name">${this.esc(label)}</div><div class="td-email">${this.esc(email)}</div></td>
          <td style="color:var(--t2)">${this.esc(choices)}</td>
          <td class="td-time">${this.timeAgo(v.submittedAt)}</td>
          <td><button class="t-view-btn" data-id="${v.id}"><i class="fas fa-eye"></i></button></td>
        </tr>`;
      }).join('')}</tbody>
    </table>`;
  }

  renderPollSummary() {
    const empty = document.getElementById('rightEmpty');
    const summary = document.getElementById('rightSummary');

    if (!this.selectedPoll) {
      if (empty) empty.style.display = '';
      if (summary) summary.style.display = 'none';
      return;
    }

    if (empty) empty.style.display = 'none';
    if (summary) summary.style.display = '';
    document.querySelectorAll('.resp-row').forEach(r => r.classList.remove('resp-row--selected'));

    const poll = this.selectedPoll;
    const pollVotes = this.votes.filter(v => v.pollId === poll.id);
    const uniqueVoters = new Set(pollVotes.map(v => v.userId));
    const totalUsers = this.users.filter(u => u.role === 'user').length;

    // Header
    document.getElementById('psQuestion').textContent = poll.question;

    const startDate = poll.startDate ? new Date(poll.startDate + (poll.startTime ? 'T' + poll.startTime : '')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
    const endDate = poll.endDate ? new Date(poll.endDate + (poll.endTime ? 'T' + poll.endTime : '')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : (poll.noExpiry ? 'Never' : '—');
    const createdAt = poll.createdAt ? new Date(poll.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
    const metaHtml = `
      <div class="ps-meta-item"><span class="ps-meta-label">Status</span><span class="ps-meta-value ps-status ps-status--${poll.status === 'active' ? 'active' : (poll.isExpired || poll.status === 'expired' ? 'expired' : 'draft')}">${poll.isExpired || poll.status === 'expired' ? 'Expired' : poll.status === 'active' ? 'Active' : 'Draft'}</span></div>
      <div class="ps-meta-item"><span class="ps-meta-label">Created</span><span class="ps-meta-value">${createdAt}</span></div>
      <div class="ps-meta-item"><span class="ps-meta-label">Expiry</span><span class="ps-meta-value">${endDate}</span></div>
      <div class="ps-meta-item"><span class="ps-meta-label">Type</span><span class="ps-meta-value">${poll.choiceType === 'multiple' ? 'Multiple Choice' : 'Single Choice'}</span></div>
      <div class="ps-meta-item"><span class="ps-meta-label">Category</span><span class="ps-meta-value">${poll.category || 'General'}</span></div>
    `;
    document.getElementById('psMeta').innerHTML = metaHtml;

    const optResults = document.getElementById('psOptionResults');
    const statsEl = document.getElementById('psStats');
    const chartsEl = document.getElementById('psCharts');
    const emptyEl = document.getElementById('psEmpty');

    if (pollVotes.length === 0) {
      if (optResults) optResults.innerHTML = '';
      if (statsEl) statsEl.innerHTML = '';
      if (chartsEl) chartsEl.innerHTML = '';
      if (emptyEl) {
        emptyEl.style.display = '';
        emptyEl.innerHTML = `<div class="ps-empty-state"><i class="fas fa-inbox"></i><h3>No votes have been submitted yet.</h3><p>0% participation — Waiting for participants...</p></div>`;
      }
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    const options = poll.options || [];
    const totalVotes = pollVotes.length;
    const participationPct = totalUsers > 0 ? Math.round((uniqueVoters.size / totalUsers) * 100) : 0;

    // Option results with progress bars
    const colors = ['#6D5DF6','#06B6D4','#10B981','#F59E0B','#EC4899','#8B5CF6','#14B8A6','#F97316','#6366F1','#E11D48'];
    let optHtml = '<div class="ps-section-title"><i class="fas fa-list-check"></i> Option Results</div><div class="ps-options">';
    const optionVotes = options.map((o, i) => {
      const count = pollVotes.filter(v => (v.selectedOptions || []).includes(o.label || o)).length;
      const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
      const color = colors[i % colors.length];
      return { label: o.label || o, count, pct, color };
    });
    optionVotes.forEach(o => {
      optHtml += `<div class="ps-option">
        <div class="ps-option-top">
          <span class="ps-option-label"><span class="ps-option-dot" style="background:${o.color}"></span>${this.esc(o.label)}</span>
          <span class="ps-option-pct">${o.pct}%</span>
        </div>
        <div class="ps-bar-track"><div class="ps-bar-fill" style="width:${o.pct}%;background:${o.color}"></div></div>
        <span class="ps-option-count">${o.count} vote${o.count !== 1 ? 's' : ''}</span>
      </div>`;
    });
    optHtml += '</div>';
    if (optResults) optResults.innerHTML = optHtml;

    // Statistics card
    const sorted = [...optionVotes].sort((a, b) => b.count - a.count);
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];
    const winningPct = highest ? highest.pct : 0;
    const avgPerOption = options.length > 0 ? (totalVotes / options.length).toFixed(1) : 0;
    const lastVote = pollVotes.sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))[0];
    const lastVoteTime = lastVote ? this.timeAgo(lastVote.submittedAt) : '—';

    const statsHtml = `
      <div class="ps-section-title"><i class="fas fa-chart-simple"></i> Statistics</div>
      <div class="ps-stats-grid">
        <div class="ps-stat-card"><span class="ps-stat-val">${totalVotes}</span><span class="ps-stat-label">Total Votes</span></div>
        <div class="ps-stat-card"><span class="ps-stat-val" style="color:${highest ? highest.color : 'var(--t)'}">${highest ? this.esc(highest.label) : '—'}</span><span class="ps-stat-label">Highest Option</span></div>
        <div class="ps-stat-card"><span class="ps-stat-val" style="color:${lowest ? lowest.color : 'var(--t)'}">${lowest ? this.esc(lowest.label) : '—'}</span><span class="ps-stat-label">Lowest Option</span></div>
        <div class="ps-stat-card"><span class="ps-stat-val">${winningPct}%</span><span class="ps-stat-label">Winning %</span></div>
        <div class="ps-stat-card"><span class="ps-stat-val">${avgPerOption}</span><span class="ps-stat-label">Avg / Option</span></div>
        <div class="ps-stat-card"><span class="ps-stat-val">${lastVoteTime}</span><span class="ps-stat-label">Last Vote</span></div>
      </div>
    `;
    if (statsEl) statsEl.innerHTML = statsHtml;

    // Charts
    let chartsHtml = '<div class="ps-section-title"><i class="fas fa-chart-pie"></i> Charts</div><div class="ps-charts">';

    // Donut chart (SVG)
    const totalR = 60, innerR = 38;
    const circ = 2 * Math.PI * totalR;
    let cumulativePct = 0;
    const donutSlices = optionVotes.map((o, i) => {
      const slicePct = o.pct;
      const offset = circ - (cumulativePct / 100) * circ;
      const length = (slicePct / 100) * circ;
      cumulativePct += slicePct;
      return { ...o, offset, length };
    });
    // Ensure last slice fills the gap
    if (donutSlices.length > 0) {
      const last = donutSlices[donutSlices.length - 1];
      const totalPct = donutSlices.reduce((s, o) => s + o.pct, 0);
      if (totalPct < 100) last.length += ((100 - totalPct) / 100) * circ;
    }

    const r2 = (totalR + innerR) / 2;
    const w = totalR - innerR;
    const sliceCirc = 2 * Math.PI * r2;
    let donutHtml = `<div class="ps-chart-card"><div class="ps-chart-label">Vote Distribution</div><div class="ps-donut-wrap">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r="${r2}" fill="none" stroke="var(--b)" stroke-width="${w}"/>
        ${donutSlices.map(o => {
          const offset2 = sliceCirc - (o.pct / 100) * sliceCirc;
          return `<circle cx="70" cy="70" r="${r2}" fill="none" stroke="${o.color}" stroke-width="${w}" stroke-dasharray="${sliceCirc}" stroke-dashoffset="${offset2}" transform="rotate(-90 70 70)" style="transition:stroke-dashoffset 0.5s ease"/>`;
        }).join('')}
        <text x="70" y="70" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="800" fill="var(--t)">${totalVotes}</text>
        <text x="70" y="90" text-anchor="middle" dominant-baseline="central" font-size="10" fill="var(--t3)">votes</text>
      </svg>
      <div class="ps-donut-legend">${optionVotes.map(o => `<span class="ps-legend-item"><span class="ps-legend-dot" style="background:${o.color}"></span>${this.esc(o.label)}</span>`).join('')}</div>
    </div></div>`;

    // Horizontal bar chart
    const maxPct = Math.max(...optionVotes.map(o => o.pct), 1);
    let barHtml = `<div class="ps-chart-card"><div class="ps-chart-label">Votes per Option</div><div class="ps-bar-chart">`;
    optionVotes.forEach(o => {
      const widthPct = Math.round((o.pct / maxPct) * 100);
      barHtml += `<div class="ps-bar-row">
        <span class="ps-bar-row-label">${this.esc(o.label)}</span>
        <div class="ps-bar-row-track"><div class="ps-bar-row-fill" style="width:${widthPct}%;background:${o.color}"></div></div>
        <span class="ps-bar-row-count">${o.count}</span>
      </div>`;
    });
    barHtml += '</div></div>';

    // Comparison chart if exactly 2 options
    if (optionVotes.length === 2) {
      const a = optionVotes[0], b = optionVotes[1];
      const total = a.count + b.count || 1;
      const aPct = Math.round((a.count / total) * 100);
      const bPct = 100 - aPct;
      barHtml += `<div class="ps-chart-card"><div class="ps-chart-label">Comparison</div><div class="ps-compare">
        <div class="ps-compare-bar">
          <div class="ps-compare-fill" style="width:${aPct}%;background:${a.color}"><span>${aPct}%</span></div>
          <div class="ps-compare-fill" style="width:${bPct}%;background:${b.color}"><span>${bPct}%</span></div>
        </div>
        <div class="ps-compare-labels">
          <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${a.color};margin-right:4px"></span>${this.esc(a.label)}</span>
          <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${b.color};margin-right:4px"></span>${this.esc(b.label)}</span>
        </div>
      </div></div>`;
    }

    chartsHtml += donutHtml + barHtml + '</div>';
    if (chartsEl) chartsEl.innerHTML = chartsHtml;
  }

  showVoterDetail(voteId) {
    const vote = Storage.getById('votes', voteId);
    if (!vote) return;

    this.selectedVoteId = vote.id;
    document.querySelectorAll('.resp-row').forEach(r => r.classList.toggle('resp-row--selected', r.dataset.id === vote.id));

    const u = Storage.getById('users', vote.userId);
    document.getElementById('voterAvatar').textContent = u ? u.name.charAt(0).toUpperCase() : '?';
    document.getElementById('voterName').textContent = u ? u.name : 'Anonymous';
    document.getElementById('voterEmail').textContent = u ? u.email : '—';
    document.getElementById('voterTime').textContent = this.timeAgo(vote.submittedAt) || '—';
    document.getElementById('voterChoices').textContent = (vote.selectedOptions || []).join(', ') || '—';

    const poll = this.selectedPoll || Storage.getById('polls', vote.pollId);
    let answersHtml = '';
    if (poll && poll.options) {
      answersHtml = poll.options.map(o => {
        const isSelected = (vote.selectedOptions || []).includes(o.label || o);
        return `<div class="vd-answer-card">
          <div class="vd-answer-icon" style="background:${isSelected ? 'var(--accent-light)' : 'var(--b2)'};color:${isSelected ? 'var(--accent)' : 'var(--t3)'}">
            <i class="fas fa-${isSelected ? 'check-circle' : 'circle'}"></i>
          </div>
          <div class="vd-answer-body">
            <span class="vd-answer-label">${isSelected ? 'Selected' : 'Not Selected'}</span>
            <span class="vd-answer-value">${this.esc(o.label || o)}</span>
          </div>
        </div>`;
      }).join('');
    } else {
      answersHtml = '<div class="empty-state-inline"><p>Options not available</p></div>';
    }
    document.getElementById('voterAnswers').innerHTML = answersHtml;
    this.deleteTargetId = vote.id;

    document.getElementById('voterOverlay').classList.add('voter-overlay--visible');
    document.getElementById('voterDrawer').classList.add('voter-drawer--visible');
  }

  closeVoterDetail() {
    document.getElementById('voterOverlay').classList.remove('voter-overlay--visible');
    document.getElementById('voterDrawer').classList.remove('voter-drawer--visible');
    document.querySelectorAll('.resp-row').forEach(r => r.classList.remove('resp-row--selected'));
  }

  confirmDelete(id) {
    this.deleteTargetId = id;
    document.getElementById('deleteModal').classList.add('modal--visible');
  }

  executeDelete() {
    if (!this.deleteTargetId) return;
    const vote = Storage.getById('votes', this.deleteTargetId);
    if (!vote) { this.showToast('Vote not found', 'error'); this.deleteTargetId = null; document.getElementById('deleteModal').classList.remove('modal--visible'); return; }
    Storage.delete('votes', this.deleteTargetId);
    if (this.selectedVoteId === this.deleteTargetId) this.closeVoterDetail();
    this.deleteTargetId = null;
    document.getElementById('deleteModal').classList.remove('modal--visible');
    this.loadData();
    this.renderStats();
    this.renderPollList();
    this.renderVoteTable();
    this.renderActivity();
    this.showToast('Vote deleted permanently', 'success');
  }

  showToast(msg, type) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast toast--' + type;
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('toast--visible')));
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('toast--visible'), 3000);
  }

  renderActivity() {
    const list = document.getElementById('activityList');
    const badge = document.getElementById('actBadge');
    const acts = [];
    const colors = ['rgba(109,93,246,0.08)', 'rgba(16,185,129,0.08)', 'rgba(6,182,212,0.08)'];

    this.votes.forEach(v => {
      const p = Storage.getById('polls', v.pollId);
      const u = Storage.getById('users', v.userId);
      if (p && u) acts.push({ text: `<strong>${this.esc(u.name)}</strong> voted in <strong>${this.esc(p.question)}</strong>`, time: v.submittedAt, icon: 'fa-vote-yea', bg: colors[0] });
    });
    this.polls.forEach(p => {
      acts.push({ text: `<strong>${this.esc(p.question)}</strong> poll ${p.status === 'active' ? 'activated' : 'created'}`, time: p.createdAt, icon: 'fa-poll', bg: colors[1] });
    });
    acts.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    const shown = acts.slice(0, 8);
    badge.textContent = acts.length;

    if (shown.length === 0) {
      list.innerHTML = '<div class="activity-empty">No activity yet</div>';
      return;
    }
    list.innerHTML = shown.map(a =>
      `<div class="activity-item"><div class="activity-dot" style="background:${a.bg}"><i class="fas ${a.icon}" style="font-size:13px;color:var(--t2)"></i></div><div class="activity-body"><div class="activity-text">${a.text}</div><div class="activity-time">${this.timeAgo(a.time)}</div></div></div>`
    ).join('');
  }

  bindEvents() {
    document.getElementById('refreshBtn')?.addEventListener('click', () => {
      this.loadData();
      this.renderStats();
      this.renderPollList();
      this.renderVoteTable();
      this.renderActivity();
      if (this.selectedPollId) {
        this.renderPollSummary();
      }
      this.showToast('Data refreshed', 'success');
    });

    document.getElementById('pollList').addEventListener('click', (e) => {
      const card = e.target.closest('.ws-form-card');
      if (card) this.selectPoll(card.dataset.id);
    });

    document.getElementById('tableWrap').addEventListener('click', (e) => {
      const btn = e.target.closest('.t-view-btn');
      const row = e.target.closest('.resp-row');
      if (btn) {
        this.showVoterDetail(btn.dataset.id);
      } else if (row && !e.target.closest('button') && !e.target.closest('.t-view-btn')) {
        this.showVoterDetail(row.dataset.id);
      }
    });

    document.getElementById('voterClose')?.addEventListener('click', () => this.closeVoterDetail());
    document.getElementById('voterCloseBtn')?.addEventListener('click', () => this.closeVoterDetail());
    document.getElementById('voterOverlay')?.addEventListener('click', () => this.closeVoterDetail());
    document.getElementById('voterDeleteBtn')?.addEventListener('click', () => {
      if (this.deleteTargetId) this.confirmDelete(this.deleteTargetId);
      else this.showToast('No vote selected', 'error');
    });

    document.getElementById('deleteCancel')?.addEventListener('click', () => {
      this.deleteTargetId = null;
      document.getElementById('deleteModal').classList.remove('modal--visible');
    });
    document.getElementById('deleteModalBg')?.addEventListener('click', () => {
      this.deleteTargetId = null;
      document.getElementById('deleteModal').classList.remove('modal--visible');
    });
    document.getElementById('deleteConfirm')?.addEventListener('click', () => this.executeDelete());

    document.getElementById('pollSearch')?.addEventListener('input', (e) => {
      this.pollSearch = e.target.value;
      this.renderPollList();
    });

    document.querySelectorAll('.ws-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.ws-filter-btn').forEach(b => b.classList.remove('ws-filter-btn--active'));
        btn.classList.add('ws-filter-btn--active');
        this.pollFilter = btn.dataset.filter;
        this.renderPollList();
      });
    });

    document.getElementById('voteFilterInput')?.addEventListener('input', (e) => {
      this.voteSearch = e.target.value;
      this.page = 1;
      this.renderVoteTable();
    });

    document.getElementById('pagePrev')?.addEventListener('click', () => {
      if (this.page > 1) { this.page--; this.renderVoteTable(); }
    });
    document.getElementById('pageNext')?.addEventListener('click', () => {
      const total = this.getCurrentVotes().length;
      if (this.page < Math.ceil(total / this.perPage)) { this.page++; this.renderVoteTable(); }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.getElementById('deleteModal').classList.remove('modal--visible');
        this.closeVoterDetail();
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => { new App(); });
