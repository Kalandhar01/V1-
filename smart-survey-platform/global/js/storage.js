/* ============================================
   Storage Module — LocalStorage Database
   ============================================ */

class Storage {
  static PREFIX = 'ssp_';
  static ALIASES = { votes: 'pollResponses' };
  static OBJECT_KEYS = ['settings', 'analytics'];

  static normalize(collection) {
    return this.ALIASES[collection] || collection;
  }

  static key(collection) {
    return `${this.PREFIX}${this.normalize(collection)}`;
  }

  static legacyKey(collection) {
    return `${this.PREFIX}${collection}`;
  }

  static isObjectKey(collection) {
    return this.OBJECT_KEYS.includes(this.normalize(collection));
  }

  static fallback(collection) {
    return this.isObjectKey(collection) ? {} : [];
  }

  static parse(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  static get(collection, fallback) {
    const normalized = this.normalize(collection);
    const defaultValue = fallback !== undefined ? fallback : this.fallback(normalized);
    let raw = localStorage.getItem(this.key(normalized));

    if (!raw && collection !== normalized) {
      raw = localStorage.getItem(this.legacyKey(collection));
      if (raw) localStorage.setItem(this.key(normalized), raw);
    }

    const data = this.parse(raw, defaultValue);
    if (this.isObjectKey(normalized)) {
      return data && !Array.isArray(data) ? data : defaultValue;
    }
    return Array.isArray(data) ? data : defaultValue;
  }

  static save(collection, data) {
    const normalized = this.normalize(collection);
    const key = this.key(normalized);
    localStorage.setItem(key, JSON.stringify(data));
    if (collection !== normalized) {
      localStorage.setItem(this.legacyKey(collection), JSON.stringify(data));
    }
    window.dispatchEvent(new CustomEvent('ssp:storage', {
      detail: { collection: normalized, data },
    }));
  }

  static add(collection, item) {
    const data = this.get(collection);
    const normalized = this.normalize(collection);
    const now = new Date().toISOString();
    const next = {
      ...item,
      id: item.id || `${normalized}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: item.createdAt || now,
      updatedAt: item.updatedAt || now,
    };
    data.push(next);
    this.save(normalized, data);
    return next;
  }

  static update(collection, id, updates) {
    const data = this.get(collection);
    const index = data.findIndex(item => item.id === id);
    if (index === -1) return null;
    data[index] = { ...data[index], ...updates, updatedAt: new Date().toISOString() };
    this.save(collection, data);
    return data[index];
  }

  static upsert(collection, item) {
    if (item.id && this.getById(collection, item.id)) {
      return this.update(collection, item.id, item);
    }
    return this.add(collection, item);
  }

  static delete(collection, id) {
    const data = this.get(collection);
    const filtered = data.filter(item => item.id !== id);
    if (filtered.length === data.length) return false;
    this.save(collection, filtered);
    return true;
  }

  static getById(collection, id) {
    const data = this.get(collection);
    return data.find(item => item.id === id) || null;
  }

  static where(collection, predicate) {
    const data = this.get(collection);
    return data.filter(predicate);
  }

  static count(collection) {
    return this.get(collection).length;
  }

  static countWhere(collection, predicate) {
    return this.get(collection).filter(predicate).length;
  }

  static seed(collection, items) {
    const existing = this.get(collection);
    if (Array.isArray(existing) && existing.length === 0) {
      this.save(collection, items);
    }
  }

  static log(action, entityType, entityId, message, meta = {}) {
    return this.add('activityLogs', {
      action,
      entityType,
      entityId,
      message,
      meta,
      createdAt: new Date().toISOString(),
    });
  }
}
