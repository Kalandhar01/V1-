class UserProfilePage {
  constructor() {
    const current = Auth.getCurrentUser();
    if (!current) { Auth.requireAuth(); return; }
    if (current.role !== 'user') { Auth.requireRole('user'); return; }
    this.user = current;
    this.init();
  }

  init() {
    this.renderUser();
    this.renderProfile();
    this.renderStats();
    this.bindEvents();
    document.querySelector('.main')?.classList.add('main--loaded');
  }

  renderUser() {
    document.getElementById('userName').textContent = this.user.name;
    document.getElementById('userEmail').textContent = this.user.email;
    document.getElementById('userAvatar').textContent = (this.user.name || 'U').charAt(0).toUpperCase();
  }

  renderProfile() {
    const fullUser = Storage.getById('users', this.user.id) || this.user;
    const name = fullUser.name || this.user.name || 'User';
    const email = fullUser.email || this.user.email || '—';
    const joined = fullUser.createdAt ? new Date(fullUser.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '—';
    const lastActive = fullUser.lastActive ? new Date(fullUser.lastActive).toLocaleString() : '—';

    document.getElementById('profileAvatar').textContent = name.charAt(0).toUpperCase();
    document.getElementById('profileName').textContent = name;
    document.getElementById('profileEmail').textContent = email;
    document.getElementById('profileJoined').textContent = 'Joined ' + joined;
    document.getElementById('detailName').textContent = name;
    document.getElementById('detailEmail').textContent = email;
    document.getElementById('detailRole').textContent = 'User';
    document.getElementById('detailJoined').textContent = joined;
    document.getElementById('detailLastActive').textContent = lastActive;
  }

  renderStats() {
    const userId = this.user.id;
    const formsSubmitted = Storage.where('responses', r => r.userId === userId).length;
    const pollsVoted = Storage.where('votes', v => v.userId === userId).length;

    const fullUser = Storage.getById('users', userId);
    const createdAt = fullUser ? fullUser.createdAt : null;
    const daysActive = createdAt ? Math.max(1, Math.floor((Date.now() - new Date(createdAt).getTime()) / 86400000)) : 0;
    const lastActive = fullUser && fullUser.lastActive ? Utils.timeAgo(fullUser.lastActive) : '—';

    document.getElementById('statForms').textContent = formsSubmitted;
    document.getElementById('statPolls').textContent = pollsVoted;
    document.getElementById('statActive').textContent = daysActive;
    document.getElementById('lastActive').textContent = lastActive;
  }

  bindEvents() {
    document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());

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

document.addEventListener('DOMContentLoaded', () => new UserProfilePage());
