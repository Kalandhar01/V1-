const Header = (() => {
  const HTML = `<header class="top" id="mainHeader">
  <div class="top-left">
    <button class="top-toggle" id="sideToggle"><span></span><span></span><span></span></button>
    <div id="headerLeft"></div>
  </div>
  <div class="top-right" id="headerRight">
    <div class="top-profile">
      <div class="top-profile-avatar" id="topAvatar">A</div>
      <div>
        <strong id="topName">Admin</strong>
        <span id="topDate">Online</span>
      </div>
    </div>
  </div>
</header>`;

  return {
    load() {
      const container = document.getElementById('header');
      if (!container) return;
      container.innerHTML = HTML;
      this.renderUser();
      this.bindEvents();
    },

    setLeft(html) {
      const el = document.getElementById('headerLeft');
      if (el) el.innerHTML = html;
    },

    prependRight(html) {
      const el = document.getElementById('headerRight');
      const profile = el ? el.querySelector('.top-profile') : null;
      if (el && profile) {
        el.insertAdjacentHTML('afterbegin', html);
      }
    },

    renderUser() {
      const user = Auth.getCurrentUser();
      if (!user) return;
      const initial = user.name ? user.name.charAt(0).toUpperCase() : 'A';
      const avatarEl = document.getElementById('topAvatar');
      const nameEl = document.getElementById('topName');
      const dateEl = document.getElementById('topDate');
      if (avatarEl) avatarEl.textContent = initial;
      if (nameEl) nameEl.textContent = user.name;
      if (dateEl) {
        const d = new Date();
        const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        dateEl.textContent = `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
      }
    },

    bindEvents() {
      document.addEventListener('keydown', (e) => {
        if ((e.key === 'k' && (e.metaKey || e.ctrlKey))) {
          const inp = document.querySelector('.top-search-input');
          if (inp) { e.preventDefault(); inp.focus(); }
        }
      });
    },
  };
})();
