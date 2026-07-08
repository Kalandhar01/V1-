const Sidebar = (() => {
  const HTML = `<aside class="side" id="side">
  <div class="side-logo">
    <div class="side-logo-mark"><i class="fas fa-layer-group"></i></div>
    <div>
      <span class="side-logo-t">SmartSurvey</span>
      <span class="side-logo-s">Admin Center</span>
    </div>
  </div>
  <nav class="side-nav">
    <span class="side-label">Main</span>
    <a href="dashboard/dashboard.html" class="side-link" data-page="dashboard">
      <i class="fas fa-th-large"></i><span>Dashboard</span>
    </a>
    <div class="side-group" data-group="forms">
      <button class="side-group-trigger">
        <i class="fas fa-file-alt"></i><span>Forms</span>
        <i class="fas fa-chevron-down side-group-arrow"></i>
      </button>
      <div class="side-sub">
        <div>
          <a href="forms/create-form.html" class="side-link side-link--child" data-page="create-form">
            <i class="fas fa-plus-circle"></i><span>Create Form</span>
          </a>
          <a href="forms/manage-forms.html" class="side-link side-link--child" data-page="manage-forms">
            <i class="fas fa-list"></i><span>Manage Forms</span>
          </a>
        </div>
      </div>
    </div>
    <div class="side-group" data-group="polls">
      <button class="side-group-trigger">
        <i class="fas fa-check-circle"></i><span>Polls</span>
        <i class="fas fa-chevron-down side-group-arrow"></i>
      </button>
      <div class="side-sub">
        <div>
          <a href="polls/create-poll.html" class="side-link side-link--child" data-page="create-poll">
            <i class="fas fa-plus-circle"></i><span>Create Poll</span>
          </a>
          <a href="polls/manage-polls.html" class="side-link side-link--child" data-page="manage-polls">
            <i class="fas fa-list"></i><span>Manage Polls</span>
          </a>
        </div>
      </div>
    </div>
    <div class="side-group" data-group="responses">
      <button class="side-group-trigger">
        <i class="fas fa-chart-bar"></i><span>Responses</span>
        <i class="fas fa-chevron-down side-group-arrow"></i>
      </button>
      <div class="side-sub">
        <div>
          <a href="responses/form-responses.html" class="side-link side-link--child" data-page="form-responses">
            <i class="fas fa-file-alt"></i><span>Form Responses</span>
          </a>
          <a href="responses/poll-responses.html" class="side-link side-link--child" data-page="poll-responses">
            <i class="fas fa-poll"></i><span>Poll Responses</span>
          </a>
        </div>
      </div>
    </div>
    <span class="side-label">Management</span>
    <a href="users/manage-users.html" class="side-link" data-page="manage-users">
      <i class="fas fa-users"></i><span>Users</span>
    </a>
    <a href="settings/settings.html" class="side-link" data-page="settings">
      <i class="fas fa-cog"></i><span>Settings</span>
    </a>
  </nav>
  <div class="side-footer">
    <div class="side-user">
      <div class="side-user-avatar" id="userAvatar">A</div>
      <div class="side-user-info">
        <strong id="userName">Admin</strong>
        <span id="userRole">Administrator</span>
      </div>
    </div>
    <button class="side-logout" id="logoutBtn"><i class="fas fa-sign-out-alt"></i></button>
  </div>
</aside>`;

  return {
    load() {
      const container = document.getElementById('sidebar');
      if (!container) return;
      container.innerHTML = HTML;
      this.fixLinks();
      this.setActive();
      this.bindEvents();
      this.renderUser();
    },

    fixLinks() {
      document.querySelectorAll('#sidebar .side-link').forEach(link => {
        const href = link.getAttribute('href');
        if (href && !href.startsWith('http') && !href.startsWith('#') && !href.startsWith('javascript:')) {
          link.href = '../' + href;
        }
      });
    },

    setActive() {
      const pageName = window.location.pathname.split('/').pop().replace('.html', '');
      document.querySelectorAll('#sidebar [data-page]').forEach(el => {
        if (el.dataset.page === pageName) {
          el.classList.add('side-link--active');
          const group = el.closest('.side-group');
          if (group) group.classList.add('side-group--expanded');
        }
      });
      const filename = window.location.pathname.split('/').pop();
      document.querySelectorAll('#sidebar .side-link').forEach(el => {
        const href = el.getAttribute('href');
        if (href && href.endsWith(filename)) {
          el.classList.add('side-link--active');
          const group = el.closest('.side-group');
          if (group) group.classList.add('side-group--expanded');
        }
      });
    },

    bindEvents() {
      document.querySelectorAll('#sidebar .side-group-trigger').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          btn.parentElement.classList.toggle('side-group--expanded');
        });
      });
      const sideToggle = document.getElementById('sideToggle');
      const side = document.getElementById('side');
      const overlay = document.getElementById('overlay');
      if (sideToggle && side && overlay) {
        sideToggle.addEventListener('click', () => {
          side.classList.toggle('side--open');
          overlay.classList.toggle('overlay--visible');
        });
        overlay.addEventListener('click', () => {
          side.classList.remove('side--open');
          overlay.classList.remove('overlay--visible');
        });
      }
      const logoutBtn = document.getElementById('logoutBtn');
      if (logoutBtn) logoutBtn.addEventListener('click', () => Auth.logout());
    },

    renderUser() {
      const user = Auth.getCurrentUser();
      if (!user) return;
      const initial = user.name ? user.name.charAt(0).toUpperCase() : 'A';
      ['userAvatar', 'userName', 'userRole'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (id === 'userAvatar') el.textContent = initial;
        else if (id === 'userName') el.textContent = user.name;
        else if (id === 'userRole') el.textContent = user.role || 'Administrator';
      });
    },
  };
})();
