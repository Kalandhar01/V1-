/* ============================================
   Authentication Module
   ============================================ */

class Auth {
  static STORAGE_KEY = 'ssp_currentUser';
  static USERS_KEY = 'ssp_users';

  static _rootPrefix() {
    const parts = window.location.pathname.split('/').filter(s => s);
    const known = new Set(['auth', 'admin', 'global', 'user']);
    let rootIdx = -1;
    for (let i = parts.length - 1; i >= 0; i--) {
      if (known.has(parts[i])) { rootIdx = i - 1; break; }
    }
    const depth = rootIdx >= 0 ? parts.length - rootIdx - 2 : parts.length - 1;
    return '../'.repeat(Math.max(depth, 0));
  }

  static init() {
    if (!localStorage.getItem(this.USERS_KEY)) {
      localStorage.setItem(this.USERS_KEY, JSON.stringify([]));
    }
  }

  static login(email, password) {
    const users = JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) return null;
    user.status = user.status || 'active';
    user.lastActive = new Date().toISOString();
    user.updatedAt = user.updatedAt || user.lastActive;
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    const session = { id: user.id, name: user.name, email: user.email, role: user.role };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(session));
    return session;
  }

  static register(data) {
    const users = JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
    if (users.find(u => u.email === data.email)) return null;
    const newUser = {
      id: `u${Date.now()}`,
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
    };
    users.push(newUser);
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    const session = { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(session));
    return session;
  }

  static logout() {
    localStorage.removeItem(this.STORAGE_KEY);
    window.location.href = this._rootPrefix() + 'auth/login.html';
  }

  static getCurrentUser() {
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  }

  static isAuthenticated() {
    return !!this.getCurrentUser();
  }

  static requireAuth(redirectTo) {
    if (!redirectTo) redirectTo = this._rootPrefix() + 'auth/login.html';
    if (!this.isAuthenticated()) {
      window.location.href = redirectTo;
      return false;
    }
    return true;
  }

  static requireRole(role, redirectTo) {
    if (!redirectTo) redirectTo = this._rootPrefix() + 'auth/login.html';
    const user = this.getCurrentUser();
    if (!user) {
      window.location.href = redirectTo;
      return false;
    }
    if (user.role !== role) {
      const prefix = this._rootPrefix();
      const dashboard = role === 'admin' ? prefix + 'admin/dashboard/dashboard.html' : prefix + 'user/dashboard/dashboard.html';
      window.location.href = dashboard;
      return false;
    }
    return true;
  }
}

Auth.init();
