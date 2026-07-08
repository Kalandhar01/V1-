/* ============================================
   Settings — Smart Survey Platform
   Profile, Preferences, Platform, About
   ============================================ */

class App {
  constructor() {
    if (!Auth.requireAuth()) return;
    if (!Auth.requireRole('admin')) return;
    this.user = Auth.getCurrentUser();
    this.dirty = false;
    this.init();
  }

  init() {
    Header.load();
    Sidebar.load();
    this.setupHeader();
    this.loadSettings();
    this.buildCddMenus();
    this.applySettings();
    this.bindEvents();
    this.updateDirtyState();
  }

  setupHeader() {
    Header.setLeft(`
      <h1 class="top-title">Settings</h1>
      <p class="top-sub">Manage your profile, preferences, and platform defaults.</p>
    `);
  }

  /* ─── DEFAULTS ─── */
  getDefaults() {
    return {
      profile: {
        name: this.user.name || '',
        email: this.user.email || '',
        picture: null,
      },
      preferences: {
        theme: 'light',
        language: 'en',
        timezone: 'UTC',
      },
      platform: {
        autoSave: true,
        defaultSubmissionType: 'single',
      },
    };
  }

  loadSettings() {
    const saved = Storage.get('settings');
    this.settings = saved
      ? { ...this.getDefaults(), ...saved, profile: { ...this.getDefaults().profile, ...(saved.profile || {}) }, preferences: { ...this.getDefaults().preferences, ...(saved.preferences || {}) }, platform: { ...this.getDefaults().platform, ...(saved.platform || {}) } }
      : this.getDefaults();
  }

  saveSettings() {
    Storage.save('settings', this.settings);
  }

  /* ─── LANGUAGE + TIMEZONE OPTIONS ─── */
  getLanguages() {
    return [
      { value: 'en', label: 'English' },
      { value: 'es', label: 'Spanish' },
      { value: 'fr', label: 'French' },
      { value: 'de', label: 'German' },
      { value: 'ja', label: 'Japanese' },
    ];
  }

  getTimezones() {
    return [
      { value: 'UTC', label: 'UTC — Coordinated Universal Time' },
      { value: 'EST', label: 'EST — Eastern Standard Time' },
      { value: 'PST', label: 'PST — Pacific Standard Time' },
      { value: 'GMT', label: 'GMT — Greenwich Mean Time' },
      { value: 'IST', label: 'IST — India Standard Time' },
      { value: 'CET', label: 'CET — Central European Time' },
    ];
  }

  getSubmissionTypes() {
    return [
      { value: 'single', label: 'Single Submission' },
      { value: 'multiple', label: 'Multiple Submissions' },
    ];
  }

  buildCddMenus() {
    this.populateCdd('cddLanguage', this.getLanguages());
    this.populateCdd('cddTimezone', this.getTimezones());
    this.populateCdd('cddSubmissionType', this.getSubmissionTypes());
  }

  populateCdd(id, options) {
    const el = document.getElementById(id);
    if (!el) return;
    const menu = el.querySelector('.cdd-menu');
    if (!menu) return;
    menu.innerHTML = options.map(o => `
      <button type="button" class="cdd-opt" data-value="${o.value}" data-label="${o.label}" role="option">
        <span>${o.label}</span>
        <i class="fas fa-check cdd-opt-check"></i>
      </button>
    `).join('');
  }

  /* ─── RENDER UI FROM SETTINGS ─── */
  applySettings() {
    const s = this.settings;

    // Profile
    document.getElementById('profileName').value = s.profile.name;
    document.getElementById('profileEmail').value = s.profile.email;
    this.renderAvatar(s.profile.picture, s.profile.name);

    // Preferences — Theme segmented
    document.querySelectorAll('.settings-segmented__btn').forEach(b => {
      b.classList.toggle('settings-segmented__btn--active', b.dataset.theme === s.preferences.theme);
    });
    this.applyTheme(s.preferences.theme);

    // Preferences — Language + Timezone
    this.setCDDValue('cddLanguage', s.preferences.language);
    this.setCDDValue('cddTimezone', s.preferences.timezone);

    // Platform
    document.getElementById('autoSaveToggle').checked = s.platform.autoSave !== false;
    this.setCDDValue('cddSubmissionType', s.platform.defaultSubmissionType);

    // About (read-only — pulled from APP constants)
    const aboutName = document.getElementById('aboutName');
    const aboutVersion = document.getElementById('aboutVersion');
    const aboutDev = document.getElementById('aboutDev');
    if (aboutName) aboutName.textContent = APP.name;
    if (aboutVersion) aboutVersion.textContent = `v${APP.version}`;
    if (aboutDev) aboutDev.textContent = 'SmartSurvey Team';
  }

  renderAvatar(dataUrl, name) {
    const avatar = document.getElementById('avatarEl');
    const removeBtn = document.getElementById('avatarRemoveBtn');
    if (dataUrl) {
      avatar.innerHTML = `<img src="${dataUrl}" alt="Profile picture"><span class="settings-avatar__overlay"><i class="fas fa-camera"></i></span>`;
      removeBtn.hidden = false;
    } else {
      const initial = (name || this.user.name || 'A').charAt(0).toUpperCase();
      avatar.innerHTML = `${initial}<span class="settings-avatar__overlay"><i class="fas fa-camera"></i></span>`;
      removeBtn.hidden = true;
    }
  }

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this.settings.preferences.theme = theme;
  }

  /* ─── CDD HELPERS ─── */
  setCDDValue(id, value) {
    const el = document.getElementById(id);
    if (!el) return;
    const valueEl = el.querySelector('.cdd-value');
    const opts = el.querySelectorAll('.cdd-opt');
    let matched = false;
    opts.forEach(o => {
      const isActive = o.dataset.value === value;
      o.classList.toggle('cdd-opt--active', isActive);
      if (isActive) {
        if (valueEl) valueEl.textContent = o.dataset.label || o.textContent.replace(/\s+/g, ' ').trim();
        matched = true;
      }
    });
    // Fallback for unknown value
    if (!matched && valueEl && opts.length > 0) {
      valueEl.textContent = opts[0].dataset.label || opts[0].textContent.trim();
    }
  }

  getCDDValue(id) {
    const el = document.getElementById(id);
    if (!el) return '';
    const active = el.querySelector('.cdd-opt--active');
    return active ? active.dataset.value : '';
  }

  /* ─── DIRTY TRACKING ─── */
  markDirty() {
    this.dirty = true;
    this.updateDirtyState();
  }

  updateDirtyState() {
    const saveBtn = document.getElementById('saveSettingsBtn');
    const info = document.getElementById('settingsActionsInfo');
    if (!saveBtn) return;
    saveBtn.classList.toggle('btn-save--dirty', this.dirty);
    if (info) {
      info.innerHTML = this.dirty
        ? '<i class="fas fa-circle-info"></i> You have unsaved changes'
        : '<i class="fas fa-circle-check"></i> All changes saved';
    }
  }

  /* ─── COLLECT FROM UI ─── */
  collectSettings() {
    return {
      profile: {
        name: document.getElementById('profileName').value.trim(),
        email: document.getElementById('profileEmail').value.trim(),
        picture: this.settings.profile.picture || null,
      },
      preferences: {
        theme: this.settings.preferences.theme,
        language: this.getCDDValue('cddLanguage') || 'en',
        timezone: this.getCDDValue('cddTimezone') || 'UTC',
      },
      platform: {
        autoSave: document.getElementById('autoSaveToggle').checked,
        defaultSubmissionType: this.getCDDValue('cddSubmissionType') || 'single',
      },
    };
  }

  /* ─── TOAST ─── */
  showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.className = `toast toast--${type} toast--visible`;
    toast.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i><span>${message}</span>`;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => toast.classList.remove('toast--visible'), 2400);
  }

  /* ─── SAVE ─── */
  handleSave() {
    const next = this.collectSettings();

    // Validate email
    if (next.profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.profile.email)) {
      this.showToast('Please enter a valid email address', 'error');
      return;
    }
    if (!next.profile.name) {
      this.showToast('Name is required', 'error');
      return;
    }

    // Persist settings
    this.settings = next;
    this.saveSettings();
    this.dirty = false;
    this.updateDirtyState();
    this.showToast('Settings saved successfully', 'success');

    // Sync admin name/email back to users collection
    const users = Storage.get('users') || [];
    const u = users.find(x => x.id === this.user.id);
    if (u) {
      if (next.profile.name && next.profile.name !== u.name) u.name = next.profile.name;
      if (next.profile.email && next.profile.email !== u.email) u.email = next.profile.email;
      Storage.save('users', users);
      // Also update the in-memory session
      this.user.name = u.name;
      this.user.email = u.email;
      localStorage.setItem(Auth.STORAGE_KEY, JSON.stringify(this.user));
      Header.renderUser();
      Sidebar.renderUser();
    }

    // Password change (optional)
    const currPw = document.getElementById('currentPassword').value;
    const newPw = document.getElementById('newPassword').value;
    const confirmPw = document.getElementById('confirmPassword').value;
    if (currPw || newPw || confirmPw) {
      if (!currPw || !newPw || !confirmPw) {
        this.showToast('Fill all password fields to change password', 'error');
        return;
      }
      if (newPw !== confirmPw) {
        this.showToast('New passwords do not match', 'error');
        return;
      }
      if (newPw.length < 6) {
        this.showToast('Password must be at least 6 characters', 'error');
        return;
      }
      const usersForPw = Storage.get('users') || [];
      const u2 = usersForPw.find(x => x.id === this.user.id);
      if (!u2 || u2.password !== currPw) {
        this.showToast('Current password is incorrect', 'error');
        return;
      }
      u2.password = newPw;
      Storage.save('users', usersForPw);
      document.getElementById('currentPassword').value = '';
      document.getElementById('newPassword').value = '';
      document.getElementById('confirmPassword').value = '';
      this.showToast('Password changed successfully', 'success');
    }
  }

  /* ─── RESET ─── */
  handleReset() {
    if (!confirm('Reset all settings to defaults? This will not affect your password or profile picture.')) return;
    this.settings = this.getDefaults();
    this.saveSettings();
    this.applySettings();
    this.dirty = false;
    this.updateDirtyState();
    this.showToast('Settings reset to defaults', 'success');
  }

  /* ─── AVATAR UPLOAD ─── */
  handleAvatarUpload(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.showToast('Please upload an image file', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.showToast('Image must be smaller than 2MB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      this.settings.profile.picture = e.target.result;
      this.renderAvatar(e.target.result, this.settings.profile.name);
      this.markDirty();
    };
    reader.readAsDataURL(file);
  }

  handleAvatarRemove() {
    this.settings.profile.picture = null;
    this.renderAvatar(null, this.settings.profile.name);
    this.markDirty();
  }

  /* ─── EVENTS ─── */
  bindEvents() {
    // Profile inputs
    document.getElementById('profileName').addEventListener('input', (e) => {
      this.settings.profile.name = e.target.value;
      if (!this.settings.profile.picture) this.renderAvatar(null, e.target.value);
      this.markDirty();
    });
    document.getElementById('profileEmail').addEventListener('input', (e) => {
      this.settings.profile.email = e.target.value;
      this.markDirty();
    });

    // Password visibility toggles
    document.querySelectorAll('.settings-pw-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const wrap = btn.closest('.settings-pw-wrap');
        const input = wrap?.querySelector('input');
        const icon = btn.querySelector('i');
        if (!input) return;
        if (input.type === 'password') {
          input.type = 'text';
          if (icon) { icon.classList.remove('fa-eye'); icon.classList.add('fa-eye-slash'); }
        } else {
          input.type = 'password';
          if (icon) { icon.classList.remove('fa-eye-slash'); icon.classList.add('fa-eye'); }
        }
      });
    });

    // Theme segmented control
    document.querySelectorAll('.settings-segmented__btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = btn.dataset.theme;
        document.querySelectorAll('.settings-segmented__btn').forEach(b => {
          b.classList.toggle('settings-segmented__btn--active', b === btn);
        });
        this.applyTheme(theme);
        this.markDirty();
      });
    });

    // CDD dropdowns (inits, open/close, selection)
    document.querySelectorAll('.cdd').forEach(el => {
      const trigger = el.querySelector('.cdd-trigger');
      const menu = el.querySelector('.cdd-menu');
      if (!trigger || !menu) return;

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.cdd--open').forEach(c => { if (c !== el) c.classList.remove('cdd--open'); });
        el.classList.toggle('cdd--open');
      });

      menu.querySelectorAll('.cdd-opt').forEach(opt => {
        opt.addEventListener('click', (e) => {
          e.stopPropagation();
          this.setCDDValue(el.id, opt.dataset.value);
          el.classList.remove('cdd--open');
          this.markDirty();
        });
      });
    });

    // Close CDDs on outside click
    document.addEventListener('click', () => {
      document.querySelectorAll('.cdd--open').forEach(c => c.classList.remove('cdd--open'));
    });

    // Auto-save toggle
    document.getElementById('autoSaveToggle').addEventListener('change', (e) => {
      this.settings.platform.autoSave = e.target.checked;
      this.markDirty();
    });

    // Avatar upload
    const avatar = document.getElementById('avatarEl');
    const avatarInput = document.getElementById('avatarInput');
    avatar.addEventListener('click', () => avatarInput.click());
    avatarInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) this.handleAvatarUpload(file);
      e.target.value = '';
    });
    document.getElementById('avatarRemoveBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleAvatarRemove();
    });

    // Save / Reset
    document.getElementById('saveSettingsBtn').addEventListener('click', () => this.handleSave());
    document.getElementById('resetSettingsBtn').addEventListener('click', () => this.handleReset());

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.cdd--open').forEach(c => c.classList.remove('cdd--open'));
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        this.handleSave();
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => { new App(); });
