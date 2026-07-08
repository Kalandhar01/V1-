class UserFormsPage {
  constructor() {
    this.previewMode = new URLSearchParams(window.location.search).get('preview') === '1';
    const current = Auth.getCurrentUser();
    if (!current) {
      Auth.requireAuth();
      return;
    }
    if (!this.previewMode && current.role !== 'user') {
      Auth.requireRole('user');
      return;
    }
    this.user = current;
    this.forms = [];
    this.responses = [];
    this.selectedFormId = new URLSearchParams(window.location.search).get('id');
    this.startedAt = Date.now();
    this.search = '';
    this.init();
  }

  init() {
    if (typeof Utils !== 'undefined' && Utils.checkExpiredItems) Utils.checkExpiredItems();
    this.renderUser();
    this.loadData();
    this.renderList();
    this.bindEvents();
    if (this.selectedFormId) this.selectForm(this.selectedFormId);
    document.querySelector('.main')?.classList.add('main--loaded');
  }

  getAvailStatus(form) {
    if (form.isExpired || form.status === 'expired') return 'expired';
    if (form.noExpiry) return 'active';
    if (!form.startDate) return 'active';
    const now = new Date();
    const startStr = form.startTime ? `${form.startDate}T${form.startTime}` : `${form.startDate}T00:00`;
    const startDt = new Date(startStr);
    if (isNaN(startDt.getTime())) return 'active';
    if (now < startDt) return 'not_started';
    if (form.endDate) {
      const endStr = form.endTime ? `${form.endDate}T${form.endTime}` : `${form.endDate}T23:59`;
      const endDt = new Date(endStr);
      if (!isNaN(endDt.getTime()) && now > endDt) return 'expired';
    }
    return 'active';
  }

  loadData() {
    this.forms = Storage.get('forms').filter(form => (form.status === 'active' || form.status === 'expired') || (this.previewMode && form.id === this.selectedFormId));
    this.responses = Storage.get('responses');
  }

  renderUser() {
    document.getElementById('userName').textContent = this.user.name;
    document.getElementById('userEmail').textContent = this.user.email;
    document.getElementById('userAvatar').textContent = (this.user.name || 'U').charAt(0).toUpperCase();
    if (this.previewMode) document.getElementById('pageSubtitle').textContent = 'Previewing a generated form';
  }

  esc(value) {
    return typeof Utils !== 'undefined' ? Utils.escapeHtml(value) : String(value || '');
  }

  userHasSubmitted(formId) {
    return this.responses.some(response => response.formId === formId && response.userId === this.user.id);
  }

  getFilteredForms() {
    let list = [...this.forms];
    if (this.search) {
      const query = this.search.toLowerCase();
      list = list.filter(form => (form.name || '').toLowerCase().includes(query) || (form.description || '').toLowerCase().includes(query));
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

  renderList() {
    const list = document.getElementById('formsList');
    const forms = this.getFilteredForms();
    document.getElementById('formCount').textContent = forms.length;

    if (forms.length === 0) {
      list.innerHTML = '<p class="empty-state">No published forms available</p>';
      return;
    }

    list.innerHTML = forms.map(form => {
      const submitted = this.userHasSubmitted(form.id);
      const status = this.getAvailStatus(form);
      let statusText = '';
      if (status === 'expired') statusText = ' · <span style="color:var(--accent-red,#ef4444)">Expired</span>';
      else if (status === 'not_started') statusText = ' · <span style="color:var(--accent-amber,#f59e0b)">Scheduled</span>';
      else if (submitted) statusText = ' · <span style="color:var(--accent-green,#10b981)">Submitted</span>';
      return `<div class="portal-item ${form.id === this.selectedFormId ? 'portal-item--active' : ''}" data-id="${form.id}">
        <div class="portal-item-icon"><i class="fas fa-file-alt"></i></div>
        <div class="portal-item-body">
          <span class="portal-item-title">${this.esc(form.name)}</span>
          <span class="portal-item-meta">${(form.fields || []).length} fields · ${form.submissionType === 'single' ? 'Single' : 'Multiple'} submission${statusText}</span>
        </div>
      </div>`;
    }).join('');
  }

  selectForm(id) {
    const form = this.forms.find(item => item.id === id) || Storage.getById('forms', id);
    if (!form) return;
    this.selectedFormId = id;
    this.startedAt = Date.now();
    document.querySelectorAll('.portal-item').forEach(item => item.classList.toggle('portal-item--active', item.dataset.id === id));
    const panel = document.getElementById('formPanel');
    const empty = document.getElementById('formEmpty');
    const detail = document.getElementById('formDetail');
    const formEl = document.getElementById('generatedForm');
    empty.hidden = true;
    detail.hidden = false;
    panel.classList.remove('form-panel--empty');

    const status = this.getAvailStatus(form);
    if (status === 'expired') {
      const endStr = form.endTime ? `${form.endDate}T${form.endTime}` : `${form.endDate}T23:59`;
      const endDate = form.endDate ? new Date(form.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      const endTime = form.endTime || '';
      formEl.innerHTML = `<div class="form-avail-msg form-avail-msg--expired">
        <i class="fas fa-clock"></i>
        <h3>This form has expired</h3>
        <p>Submission closed on ${endDate} ${endTime}</p>
        <a href="../dashboard/dashboard.html" class="btn btn--primary"><i class="fas fa-th-large"></i> Back to Dashboard</a>
      </div>`;
      formEl.style.opacity = '0';
      requestAnimationFrame(() => { formEl.style.opacity = '1'; formEl.style.transition = 'opacity 0.25s ease'; });
      return;
    }
    if (status === 'not_started') {
      const startDate = new Date(form.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const startTime = form.startTime || '';
      formEl.innerHTML = `<div class="form-avail-msg form-avail-msg--pending">
        <i class="fas fa-hourglass-half"></i>
        <h3>This form is not yet available</h3>
        <p>Starts on ${startDate} ${startTime}</p>
      </div>`;
      formEl.style.opacity = '0';
      requestAnimationFrame(() => { formEl.style.opacity = '1'; formEl.style.transition = 'opacity 0.25s ease'; });
      return;
    }
    const singleDone = form.submissionType === 'single' && this.userHasSubmitted(form.id) && !this.previewMode;
    formEl.innerHTML = this.renderGeneratedForm(form, singleDone);
    if (!singleDone) this.initFormInteractions();
  }

  initFormInteractions() {
    document.querySelectorAll('.generated-star').forEach(el => {
      el.addEventListener('click', () => {
        const val = el.dataset.value;
        const field = el.dataset.field;
        el.parentElement.querySelectorAll('.generated-star').forEach(s => {
          s.classList.toggle('generated-star--active', parseInt(s.dataset.value) <= parseInt(val));
        });
        document.querySelector(`input[name="${field}"]`).value = val;
      });
    });
    document.querySelectorAll('.generated-range-input').forEach(el => {
      el.addEventListener('input', () => {
        el.parentElement.querySelector('.generated-range-value').textContent = el.value;
      });
    });
    document.querySelectorAll('.generated-file').forEach(el => {
      el.addEventListener('click', () => {
        el.querySelector('input[type="file"]')?.click();
      });
      const fileInput = el.querySelector('input[type="file"]');
      if (fileInput) {
        fileInput.addEventListener('change', () => {
          const span = el.querySelector('span');
          if (span && fileInput.files.length > 0) span.textContent = fileInput.files[0].name;
        });
      }
    });
    document.querySelectorAll('.generated-signature-canvas').forEach(el => this.initSignatureCanvas(el));
    document.querySelectorAll('.generated-signature-clear').forEach(el => {
      el.addEventListener('click', () => {
        const canvas = el.parentElement.parentElement.querySelector('.generated-signature-canvas');
        if (canvas) this.clearSignatureCanvas(canvas);
      });
    });
    document.querySelectorAll('.generated-toggle-input').forEach(el => {
      el.addEventListener('change', () => {
        const text = el.parentElement.querySelector('.generated-toggle-text');
        if (text) text.textContent = el.checked ? 'On' : 'Off';
      });
    });
  }

  initSignatureCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    let drawing = false;
    const rect = () => canvas.getBoundingClientRect();
    const getPos = (e) => {
      const r = rect();
      return { x: (e.clientX || e.touches?.[0]?.clientX || 0) - r.left, y: (e.clientY || e.touches?.[0]?.clientY || 0) - r.top };
    };
    const start = (e) => { e.preventDefault(); drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const move = (e) => { if (!drawing) return; e.preventDefault(); const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const stop = (e) => { if (drawing) { drawing = false; ctx.closePath(); this.saveSignature(canvas); } };
    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    canvas.addEventListener('mouseup', stop);
    canvas.addEventListener('mouseleave', stop);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', stop);
  }

  clearSignatureCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    this.saveSignature(canvas);
  }

  saveSignature(canvas) {
    const hidden = canvas.parentElement.querySelector('input[type="hidden"]');
    if (hidden) hidden.value = canvas.toDataURL();
  }

  renderGeneratedForm(form, locked) {
    const fields = form.fields || [];
    const badgeText = locked ? 'Submitted' : (this.previewMode ? 'Preview' : 'Open');
    const header = `<div class="form-header">
      <div class="form-header__info">
        <h2 class="form-header__title">${this.esc(form.name || 'Untitled Form')}</h2>
        ${form.description ? `<p class="form-header__desc">${this.esc(form.description)}</p>` : ''}
      </div>
      <span class="status-badge ${locked ? 'status-badge--inactive' : 'status-badge--active'}">${badgeText}</span>
    </div>`;
    const body = fields.map(field => this.renderField(field, locked)).join('');
    const action = locked
      ? '<div class="generated-actions"><span class="status-badge status-badge--inactive">Single submission completed</span></div>'
      : '<div class="generated-actions"><button class="btn btn--primary" type="submit"><i class="fas fa-paper-plane"></i> Submit</button></div>';
    return header + body + action;
  }

  defaultPlaceholder(type) {
    const map = {
      phone: '+1 (555) 000-0000',
      email: 'you@example.com',
      url: 'https://example.com',
      search: 'Search...',
      address_line1: '123 Main Street',
      address_line2: 'Apt, Suite, etc.',
      city: 'City',
      state: 'State / Province',
      country: 'Country',
      zip: 'Postal Code',
      full_name: 'John Doe',
      first_name: 'John',
      last_name: 'Doe',
      company: 'Company Name',
      designation: 'Job Title',
      employee_id: 'Employee ID',
      age: 'Your age',
    };
    return map[type] || '';
  }

  renderField(field, locked) {
    if (field.hidden || field.type === 'hidden') {
      return `<input type="hidden" name="${field.id}" value="${this.esc(field.defaultValue || '')}">`;
    }
    if (field.type === 'divider') return '<div class="generated-divider"></div>';
    if (field.type === 'section_title') return `<div class="generated-section">${this.esc(field.label || '')}</div>`;
    if (field.type === 'paragraph') return `<div class="generated-paragraph">${this.esc(field.label || field.description || '')}</div>`;
    if (field.type === 'spacer') return '<div class="generated-spacer"></div>';

    const widthClass = field.fieldWidth === 'half' ? ' generated-field--half'
      : field.fieldWidth === 'third' ? ' generated-field--third'
      : field.fieldWidth === 'twoThird' ? ' generated-field--twoThird'
      : '';
    const required = field.required ? ' required' : '';
    const disabled = locked || field.disabled ? ' disabled' : '';
    const readonly = field.readOnly ? ' readonly' : '';
    const label = `<label class="generated-label" for="${field.id}">${this.esc(field.label || field.type)}${field.required ? '<span class="generated-required">*</span>' : ''}</label>`;
    const help = field.helpText || field.description ? `<div class="generated-help">${this.esc(field.helpText || field.description)}</div>` : '';
    const validation = field.validation || {};
    const min = validation.min !== null && validation.min !== undefined ? ` min="${validation.min}"` : '';
    const max = validation.max !== null && validation.max !== undefined ? ` max="${validation.max}"` : '';
    const step = validation.step !== null && validation.step !== undefined ? ` step="${validation.step}"` : '';
    const minLength = validation.minLength !== null && validation.minLength !== undefined ? ` minlength="${validation.minLength}"` : '';
    const maxLength = validation.maxLength !== null && validation.maxLength !== undefined ? ` maxlength="${validation.maxLength}"` : '';
    const ph = field.placeholder || this.defaultPlaceholder(field.type);
    const placeholder = ph ? ` placeholder="${this.esc(ph)}"` : '';
    const value = ` value="${this.esc(field.defaultValue || '')}"`;
    let input = '';

    if (field.type === 'textarea') {
      input = `<textarea class="generated-textarea" name="${field.id}" id="${field.id}"${placeholder}${required}${disabled}${readonly}${minLength}${maxLength}>${this.esc(field.defaultValue || '')}</textarea>`;
    } else if (field.type === 'dropdown') {
      input = `<select class="generated-select" name="${field.id}" id="${field.id}"${required}${disabled}>
        <option value="">Select...</option>
        ${(field.options || []).map(option => `<option value="${this.esc(option)}"${field.defaultValue === option ? ' selected' : ''}>${this.esc(option)}</option>`).join('')}
      </select>`;
    } else if (field.type === 'multi_select') {
      input = `<select class="generated-select" name="${field.id}" id="${field.id}" multiple${required}${disabled}>
        ${(field.options || []).map(option => `<option value="${this.esc(option)}">${this.esc(option)}</option>`).join('')}
      </select><div class="generated-helptext">Hold Ctrl/Cmd to select multiple</div>`;
    } else if (field.type === 'radio') {
      input = `<div class="generated-choice">${(field.options || []).map(option => `<label><input type="radio" name="${field.id}" value="${this.esc(option)}"${required}${disabled}${field.defaultValue === option ? ' checked' : ''}> ${this.esc(option)}</label>`).join('')}</div>`;
    } else if (field.type === 'checkbox') {
      input = `<div class="generated-choice">${(field.options || []).map(option => `<label><input type="checkbox" name="${field.id}" value="${this.esc(option)}"${disabled}> ${this.esc(option)}</label>`).join('')}</div>`;
    } else if (field.type === 'gender') {
      const opts = ['Male', 'Female', 'Other', 'Prefer not to say'];
      input = `<div class="generated-choice">${opts.map(option => `<label><input type="radio" name="${field.id}" value="${option}"${required}${disabled}> ${option}</label>`).join('')}</div>`;
    } else if (field.type === 'toggle') {
      input = `<label class="generated-toggle${disabled ? ' generated-toggle--disabled' : ''}"><input type="checkbox" name="${field.id}" class="generated-toggle-input"${disabled}${field.defaultValue ? ' checked' : ''}> <span class="generated-toggle-track"><span class="generated-toggle-thumb"></span></span> <span class="generated-toggle-text">${field.defaultValue ? 'On' : 'Off'}</span></label>`;
    } else if (field.type === 'rating') {
      const maxRating = validation.maxRating || 5;
      let stars = '';
      for (let i = 1; i <= maxRating; i++) {
        const checked = field.defaultValue && parseInt(field.defaultValue) >= i ? ' data-checked="1"' : '';
        stars += `<span class="generated-star" data-value="${i}"${checked} data-field="${field.id}">★</span>`;
      }
      input = `<div class="generated-stars">${stars}</div><input type="hidden" name="${field.id}" id="${field.id}" value="${this.esc(field.defaultValue || '')}"${required}>`;
    } else if (field.type === 'range' || field.type === 'slider') {
      const rMin = validation.min !== null && validation.min !== undefined ? validation.min : 0;
      const rMax = validation.max !== null && validation.max !== undefined ? validation.max : 100;
      const rStep = validation.step || 1;
      const rVal = field.defaultValue || Math.round((rMin + rMax) / 2);
      input = `<div class="generated-range"><input class="generated-range-input" type="range" name="${field.id}" id="${field.id}" min="${rMin}" max="${rMax}" step="${rStep}" value="${rVal}"${disabled}> <span class="generated-range-value">${rVal}</span></div>`;
    } else if (field.type === 'file') {
      input = `<label class="generated-file"><i class="fas fa-upload"></i> <span>Choose file</span><input type="file" name="${field.id}"${required}${disabled} hidden></label>`;
    } else if (field.type === 'image') {
      input = `<label class="generated-file"><i class="fas fa-image"></i> <span>Choose image</span><input type="file" name="${field.id}" accept="image/*"${required}${disabled} hidden></label>`;
    } else if (field.type === 'signature') {
      input = `<div class="generated-signature"><canvas class="generated-signature-canvas" width="400" height="150"></canvas><input type="hidden" name="${field.id}" id="${field.id}"><div class="generated-signature-actions"><button type="button" class="generated-signature-clear"><i class="fas fa-undo"></i> Clear</button></div></div>`;
    } else if (field.type === 'color') {
      input = `<input class="generated-color" type="color" name="${field.id}" id="${field.id}" value="${field.defaultValue || '#6D5DF6'}"${disabled}>`;
    } else {
      const typeMap = { phone: 'tel', datetime: 'datetime-local', age: 'number', dob: 'date', password: 'password', url: 'url', email: 'email', search: 'search' };
      const inputType = typeMap[field.type] || 'text';
      input = `<input class="generated-input" type="${inputType}" name="${field.id}" id="${field.id}"${placeholder}${value}${required}${disabled}${readonly}${min}${max}${step}${minLength}${maxLength}>`;
    }

    return `<div class="generated-field${widthClass}" data-field-id="${field.id}">${label}${help}${input}</div>`;
  }

  collectAnswers(formEl, form) {
    const answers = {};
    (form.fields || []).forEach(field => {
      if (field.type === 'divider' || field.type === 'section_title' || field.type === 'paragraph' || field.type === 'spacer') return;
      if (field.type === 'checkbox') {
        answers[field.id] = Array.from(formEl.querySelectorAll(`[name="${field.id}"]:checked`)).map(input => input.value);
      } else if (field.type === 'multi_select') {
        const sel = formEl.querySelector(`[name="${field.id}"]`);
        answers[field.id] = sel ? Array.from(sel.selectedOptions).map(o => o.value) : [];
      } else if (field.type === 'file' || field.type === 'image') {
        const input = formEl.querySelector(`[name="${field.id}"]`);
        answers[field.id] = input && input.files ? Array.from(input.files).map(file => file.name) : [];
      } else if (field.type === 'rating') {
        const hidden = formEl.querySelector(`[name="${field.id}"]`);
        answers[field.id] = hidden ? hidden.value : '';
      } else if (field.type === 'signature') {
        const hidden = formEl.querySelector(`[name="${field.id}"]`);
        answers[field.id] = hidden ? hidden.value : '';
      } else {
        const input = formEl.querySelector(`[name="${field.id}"]`);
        answers[field.id] = input ? input.value : '';
      }
    });
    return answers;
  }

  submitForm(event) {
    event.preventDefault();
    if (this.previewMode) {
      this.showToast('Preview mode does not submit responses', 'error');
      return;
    }
    const form = Storage.getById('forms', this.selectedFormId);
    if (!form) return;
    if (form.submissionType === 'single' && this.userHasSubmitted(form.id)) {
      this.showToast('You have already submitted this form', 'error');
      this.selectForm(form.id);
      return;
    }
    const formEl = event.currentTarget;
    const answers = this.collectAnswers(formEl, form);
    const errors = [];
    (form.fields || []).forEach(field => {
      if (typeof Validation !== 'undefined') {
        errors.push(...Validation.validateFieldValue(field, answers[field.id]));
      }
    });
    if (errors.length > 0) {
      this.showToast(errors[0], 'error');
      return;
    }
    const completion = typeof Validation !== 'undefined' ? Validation.completionPercent(form.fields || [], answers) : 100;
    Storage.add('responses', {
      formId: form.id,
      userId: this.user.id,
      answers,
      completion,
      completionTime: Math.max(1, Math.round((Date.now() - this.startedAt) / 1000)),
      status: completion === 100 ? 'completed' : 'partial',
      submittedAt: new Date().toISOString(),
    });
    Storage.update('users', this.user.id, { lastActive: new Date().toISOString(), status: 'active' });
    Storage.log('submit', 'form', form.id, `"${this.user.name}" submitted "${form.name}"`);
    this.loadData();
    this.renderList();
    this.selectForm(form.id);
    this.showToast('Response submitted', 'success');
  }

  showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `portal-toast portal-toast--visible portal-toast--${type}`;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => toast.classList.remove('portal-toast--visible'), 2400);
  }

  bindEvents() {
    document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());
    document.getElementById('formSearch').addEventListener('input', (event) => {
      this.search = event.target.value.trim();
      this.renderList();
    });
    document.getElementById('formsList').addEventListener('click', (event) => {
      const item = event.target.closest('.portal-item');
      if (item) this.selectForm(item.dataset.id);
    });
    document.getElementById('generatedForm').addEventListener('submit', (event) => this.submitForm(event));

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

    window.addEventListener('ssp:storage', (event) => {
      if (!event.detail || !['forms', 'responses'].includes(event.detail.collection)) return;
      this.loadData();
      this.renderList();
      if (this.selectedFormId) this.selectForm(this.selectedFormId);
    });
  }
}

document.addEventListener('DOMContentLoaded', () => new UserFormsPage());
