/* ============================================
   FORM BUILDER - Smart Survey Platform
   Dynamic Drag-and-Drop Form Builder (ES6+)
   ============================================ */

// --- FIELD TYPE CONFIGURATIONS ---
const FORM_FIELD_TYPES = {
  // Basic
  text:         { icon: 'fa-font',           label: 'Text',          cat: 'basic',     desc: 'Single line text input' },
  email:        { icon: 'fa-envelope',       label: 'Email',         cat: 'basic',     desc: 'Email address input' },
  password:     { icon: 'fa-lock',           label: 'Password',      cat: 'basic',     desc: 'Password input' },
  phone:        { icon: 'fa-phone',          label: 'Phone',         cat: 'basic',     desc: 'Phone number input' },
  number:       { icon: 'fa-hashtag',        label: 'Number',        cat: 'basic',     desc: 'Numeric input' },
  textarea:     { icon: 'fa-align-left',     label: 'Textarea',      cat: 'basic',     desc: 'Multi-line text input' },
  url:          { icon: 'fa-link',           label: 'URL',           cat: 'basic',     desc: 'URL input' },
  search:       { icon: 'fa-search',         label: 'Search',        cat: 'basic',     desc: 'Search input' },
  hidden:       { icon: 'fa-eye-slash',      label: 'Hidden',        cat: 'basic',     desc: 'Hidden field' },

  // Selection
  dropdown:     { icon: 'fa-chevron-down',   label: 'Dropdown',       cat: 'selection', desc: 'Select from options' },
  radio:        { icon: 'fa-circle-dot',     label: 'Radio',         cat: 'selection', desc: 'Single choice' },
  checkbox:     { icon: 'fa-check-square',   label: 'Checkbox',      cat: 'selection', desc: 'Multiple choice' },
  multi_select: { icon: 'fa-tasks',          label: 'Multi Select',  cat: 'selection', desc: 'Select multiple options' },

  // Date & Time
  date:         { icon: 'fa-calendar',       label: 'Date',          cat: 'datetime',  desc: 'Date picker' },
  time:         { icon: 'fa-clock',          label: 'Time',          cat: 'datetime',  desc: 'Time picker' },
  datetime:     { icon: 'fa-calendar-alt',   label: 'Date & Time',   cat: 'datetime',  desc: 'Date and time picker' },
  month:        { icon: 'fa-calendar-minus', label: 'Month',         cat: 'datetime',  desc: 'Month picker' },
  week:         { icon: 'fa-calendar-week',  label: 'Week',          cat: 'datetime',  desc: 'Week picker' },

  // Upload
  file:         { icon: 'fa-upload',         label: 'File Upload',   cat: 'upload',    desc: 'File upload' },
  image:        { icon: 'fa-image',          label: 'Image',         cat: 'upload',    desc: 'Image upload' },

  // Advanced
  rating:       { icon: 'fa-star',           label: 'Rating',        cat: 'advanced',  desc: 'Star rating' },
  slider:       { icon: 'fa-sliders-h',      label: 'Slider',        cat: 'advanced',  desc: 'Range slider' },
  toggle:       { icon: 'fa-toggle-on',      label: 'Toggle Switch', cat: 'advanced',  desc: 'On/off toggle' },
  color:        { icon: 'fa-palette',        label: 'Color Picker',  cat: 'advanced',  desc: 'Color picker' },
  range:        { icon: 'fa-arrows-alt-h',   label: 'Range Slider',  cat: 'advanced',  desc: 'Range with min/max' },
  signature:    { icon: 'fa-pen',            label: 'Signature',     cat: 'advanced',  desc: 'Signature pad' },

  // Address
  address_line1:{ icon: 'fa-road',           label: 'Address Line 1', cat: 'address',  desc: 'Street address' },
  address_line2:{ icon: 'fa-road',           label: 'Address Line 2', cat: 'address',  desc: 'Apartment / suite' },
  city:         { icon: 'fa-city',           label: 'City',          cat: 'address',   desc: 'City name' },
  state:        { icon: 'fa-map-marker-alt', label: 'State',         cat: 'address',   desc: 'State / province' },
  country:      { icon: 'fa-globe',          label: 'Country',       cat: 'address',   desc: 'Country name' },
  zip:          { icon: 'fa-mail-bulk',      label: 'ZIP Code',      cat: 'address',   desc: 'Postal code' },

  // Personal
  full_name:    { icon: 'fa-user',           label: 'Full Name',     cat: 'personal',  desc: 'First & last name' },
  first_name:   { icon: 'fa-user',           label: 'First Name',    cat: 'personal',  desc: 'First name only' },
  last_name:    { icon: 'fa-user',           label: 'Last Name',     cat: 'personal',  desc: 'Last name only' },
  gender:       { icon: 'fa-venus-mars',     label: 'Gender',        cat: 'personal',  desc: 'Gender selection' },
  age:          { icon: 'fa-birthday-cake',  label: 'Age',           cat: 'personal',  desc: 'Age input' },
  dob:          { icon: 'fa-calendar',       label: 'DOB',           cat: 'personal',  desc: 'Date of birth' },

  // Business
  company:      { icon: 'fa-building',       label: 'Company Name',  cat: 'business',  desc: 'Company name' },
  designation:  { icon: 'fa-briefcase',      label: 'Designation',   cat: 'business',  desc: 'Job title' },
  employee_id:  { icon: 'fa-id-badge',       label: 'Employee ID',   cat: 'business',  desc: 'Employee identifier' },

  // Layout
  divider:      { icon: 'fa-divide',         label: 'Divider',       cat: 'layout',    desc: 'Horizontal line' },
  section_title:{ icon: 'fa-heading',        label: 'Section Title', cat: 'layout',    desc: 'Section heading' },
  paragraph:    { icon: 'fa-paragraph',      label: 'Paragraph',     cat: 'layout',    desc: 'Text paragraph' },
  spacer:       { icon: 'fa-arrows-v',       label: 'Spacer',        cat: 'layout',    desc: 'Vertical space' },
};

const CATEGORIES = [
  { key: 'basic',     label: 'Basic Fields',     icon: 'fa-edit' },
  { key: 'selection', label: 'Selection Fields',  icon: 'fa-check' },
  { key: 'datetime',  label: 'Date & Time',       icon: 'fa-calendar' },
  { key: 'upload',    label: 'Upload',            icon: 'fa-upload' },
  { key: 'advanced',  label: 'Advanced Fields',   icon: 'fa-cog' },
  { key: 'address',   label: 'Address Fields',    icon: 'fa-map-marker-alt' },
  { key: 'personal',  label: 'Personal Fields',   icon: 'fa-user' },
  { key: 'business',  label: 'Business Fields',   icon: 'fa-briefcase' },
  { key: 'layout',    label: 'Layout Elements',   icon: 'fa-columns' },
];

const STORAGE_KEY = 'ssp_form_builder';
let editingFormId = new URLSearchParams(window.location.search).get('id');

let state = {
  form: { name: 'Untitled Form', description: '', submissionType: 'single', status: 'draft', category: 'survey' },
  fields: [],
  selectedFieldId: null
};

let currentUser = null;

function getBuilderStorageKey() {
  return editingFormId ? STORAGE_KEY + '_' + editingFormId : STORAGE_KEY;
}

/* ============================================
   STARTUP
   ============================================ */
function init() {
  if (!Auth.requireAuth()) return;
  if (!Auth.requireRole('admin')) return;
  currentUser = Auth.getCurrentUser();

  loadState();
  Header.load();
  Sidebar.load();
  Header.setLeft('<h1 class="top-title">' + (editingFormId ? 'Edit Form' : 'Create Form') + '</h1><p class="top-sub">Build forms with custom fields and publish controls.</p>');
  Header.prependRight('<a href="manage-forms.html" class="top-btn top-btn--ghost"><i class="fas fa-arrow-left"></i> Back</a>');

  renderAll();
  bindEvents();
}

/* ============================================
   STATE HELPERS
   ============================================ */
function getDefaultState() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  return {
    form: {
      name: 'Untitled Form',
      description: '',
      submissionType: 'single',
      status: 'draft',
      category: 'survey',
      startDate: now.toISOString().slice(0, 10),
      startTime: pad(now.getHours()) + ':' + pad(now.getMinutes()),
      endDate: '',
      endTime: '',
      noExpiry: true,
    },
    fields: [],
    selectedFieldId: null
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(getBuilderStorageKey());
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.form && Array.isArray(parsed.fields)) {
        state = parsed;
        return;
      }
    }
  } catch (e) {}
  if (editingFormId) {
    const form = Storage.getById('forms', editingFormId);
    if (form) {
      state = {
        form: {
          id: form.id,
          name: form.name || 'Untitled Form',
          description: form.description || '',
          submissionType: form.submissionType || 'single',
          status: form.status === 'active' ? 'published' : 'draft',
          category: form.category || 'survey',
          startDate: form.startDate || '',
          startTime: form.startTime || '',
          endDate: form.endDate || '',
          endTime: form.endTime || '',
          noExpiry: form.noExpiry !== undefined ? form.noExpiry : true,
        },
        fields: (form.fields || []).map(normalizeField),
        selectedFieldId: null
      };
      return;
    }
  }
  state = getDefaultState();
}

function saveState() {
  localStorage.setItem(getBuilderStorageKey(), JSON.stringify(state));
}

function clearBuilderState() {
  localStorage.removeItem(getBuilderStorageKey());
}

/* ============================================
   COMMON HELPERS
   ============================================ */
function escapeHtml(str) {
  if (typeof str !== 'string') return str || '';
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#039;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function makeId() {
  return 'fld_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);
}

function getFieldInfo(type) {
  return FORM_FIELD_TYPES[type] || FORM_FIELD_TYPES.text;
}

function isSelectionType(type) {
  return ['dropdown', 'radio', 'checkbox', 'multi_select'].includes(type);
}

function isLayoutType(type) {
  return ['divider', 'section_title', 'paragraph', 'spacer'].includes(type);
}

function isTextType(type) {
  return ['text', 'email', 'password', 'phone', 'url', 'search', 'textarea', 'address_line1', 'address_line2', 'city', 'state', 'country', 'zip', 'full_name', 'first_name', 'last_name', 'company', 'designation', 'employee_id'].includes(type);
}

function isDateType(type) {
  return ['date', 'time', 'datetime', 'month', 'week', 'dob'].includes(type);
}

function isNumberType(type) {
  return ['number', 'age'].includes(type);
}

function createField(type) {
  const info = getFieldInfo(type);
  const field = {
    id: makeId(),
    type: type,
    label: info.label,
    placeholder: '',
    required: false,
    readOnly: false,
    disabled: false,
    fieldWidth: 'full',
    defaultValue: '',
    helpText: '',
    description: '',
    hidden: false,
    collapsed: false,
    validation: {},
    options: []
  };
  if (type === 'textarea') field.validation.rows = 4;
  if (type === 'textarea') field.validation.charLimit = null;
  if (isSelectionType(type)) field.options = ['Option 1', 'Option 2'];
  if (type === 'rating') field.validation.maxRating = 5;
  if (type === 'slider' || type === 'range') { field.validation.min = 0; field.validation.max = 100; field.validation.step = 1; }
  if (isTextType(type) || type === 'textarea') { field.validation.minLength = null; field.validation.maxLength = null; field.validation.regex = ''; field.validation.errorMessage = ''; }
  if (isNumberType(type)) { field.validation.min = null; field.validation.max = null; field.validation.step = null; }
  if (isDateType(type)) { field.validation.minDate = null; field.validation.maxDate = null; }
  if (type === 'gender') field.options = ['Male', 'Female', 'Other', 'Prefer not to say'];
  return field;
}

function normalizeField(field) {
  const base = createField(field.type || 'text');
  return Object.assign(base, field, {
    validation: Object.assign({}, base.validation, field.validation || {}),
    options: Array.isArray(field.options) ? field.options.map((option) => {
      return typeof option === 'string' ? option : (option && option.label) || '';
    }) : base.options,
    collapsed: false,
  });
}

/* ============================================
   RENDER ALL
   ============================================ */
function renderAll() {
  renderToolbox();
  renderCanvas();
  renderProperties();
  saveState();
}

/* ============================================
   LEFT PANEL - FIELD TOOLBOX
   ============================================ */
function renderToolbox() {
  const body = document.getElementById('toolboxBody');
  const search = (document.getElementById('toolboxSearch').value || '').toLowerCase();
  let html = '';

  CATEGORIES.forEach((cat) => {
    let types = Object.entries(FORM_FIELD_TYPES).filter((item) => {
      return item[1].cat === cat.key;
    });

    if (search) {
      types = types.filter((item) => {
        return item[1].label.toLowerCase().includes(search) || item[1].desc.toLowerCase().includes(search);
      });
      if (types.length === 0) return;
    }

    html += '<div class="fb-cat">';
    html += '<div class="fb-cat__header"><i class="fas ' + cat.icon + '"></i> ' + cat.label + '</div>';
    html += '<div class="fb-cat__fields">';

    types.forEach((item) => {
      const key = item[0];
      const val = item[1];
      html += '<div class="fb-field-card" draggable="true" data-type="' + key + '">';
      html += '<div class="fb-field-card__icon"><i class="fas ' + val.icon + '"></i></div>';
      html += '<div class="fb-field-card__info">';
      html += '<div class="fb-field-card__name">' + val.label + '</div>';
      html += '<div class="fb-field-card__desc">' + val.desc + '</div>';
      html += '</div>';
      html += '<button class="fb-field-card__add" data-type="' + key + '"><i class="fas fa-plus"></i></button>';
      html += '</div>';
    });

    html += '</div></div>';
  });

  if (!html) {
    html = '<div class="fb-empty" style="padding:30px 10px;min-height:auto"><p style="font-size:14px;font-weight:600;color:var(--t2)">No fields found</p><p style="font-size:12px;color:var(--t3)">Try a different search term.</p></div>';
  }

  body.innerHTML = html;
  document.getElementById('toolboxCount').textContent = state.fields.length;
}

/* ============================================
   CENTER PANEL - FORM CANVAS
   ============================================ */
function updateAvailStatus() {
  const statusEl = document.getElementById('formAvailStatus');
  const noExpiry = !!state.form.noExpiry;
  const hasStart = !!(state.form.startDate);
  const hasEnd = !!(state.form.endDate);

  if (noExpiry) {
    statusEl.textContent = 'No Expiry';
    statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--green';
    return;
  }
  if (hasEnd) {
    const endStr = state.form.endDate + (state.form.endTime ? 'T' + state.form.endTime : 'T23:59');
    const endDt = new Date(endStr);
    if (isNaN(endDt.getTime())) { /* invalid date */ }
    else if (endDt < new Date()) {
      statusEl.textContent = 'Expired';
      statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--red';
      return;
    } else {
      const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fmtTime = (t) => t ? ' ' + t.slice(0, 5) : '';
      const startLabel = hasStart ? fmt(new Date(state.form.startDate + 'T12:00:00')) + fmtTime(state.form.startTime) : 'Start';
      const endLabel = fmt(endDt) + fmtTime(state.form.endTime);
      statusEl.textContent = startLabel + ' \u2192 ' + endLabel;
      statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--blue';
      return;
    }
  }
  if (hasStart) {
    const d = new Date(state.form.startDate + 'T12:00:00');
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    statusEl.textContent = 'Available ' + label + (state.form.startTime ? ' ' + state.form.startTime.slice(0, 5) : '');
    statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--green';
    return;
  }
  statusEl.textContent = 'No Expiry';
  statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--gray';
}

function renderCanvas() {
  const container = document.getElementById('canvasFields');
  const empty = document.getElementById('canvasEmpty');
  const catEl = document.getElementById('formCategory');
  if (catEl) catEl.value = state.form.category || 'survey';
  document.getElementById('formName').value = state.form.name;
  document.getElementById('formDesc').value = state.form.description;
  document.getElementById('formStartDate').value = state.form.startDate || '';
  document.getElementById('formStartTime').value = state.form.startTime || '';
  document.getElementById('formEndDate').value = state.form.endDate || '';
  document.getElementById('formEndTime').value = state.form.endTime || '';
  document.getElementById('formNoExpiry').checked = !!state.form.noExpiry;
  const endGroup = document.getElementById('formEndGroup');
  if (endGroup) {
    endGroup.classList.toggle('poll-avail-chip__block--hidden', !!state.form.noExpiry);
    endGroup.querySelectorAll('input').forEach(el => el.disabled = !!state.form.noExpiry);
  }
  updateAvailStatus();

  if (state.fields.length === 0) {
    container.innerHTML = '';
    empty.style.display = 'flex';
    updateToggles();
    return;
  }

  empty.style.display = 'none';
  let html = '';

  state.fields.forEach((f) => {
    const info = getFieldInfo(f.type);
    const selected = f.id === state.selectedFieldId ? 'fb-field--selected' : '';
    const collapsed = f.collapsed ? 'fb-field--collapsed' : '';
    const icon = getFieldInfo(f.type).icon;

    html += '<div class="fb-field ' + selected + ' ' + collapsed + '" data-field-id="' + f.id + '">';
    html += '<div class="fb-field__header">';
    html += '<div class="fb-field__drag" draggable="true"><i class="fas fa-grip-vertical"></i></div>';
    html += '<div class="fb-field__icon"><i class="fas ' + icon + '"></i></div>';
    html += '<div class="fb-field__info">';
    html += '<div class="fb-field__label">' + escapeHtml(f.label || 'Untitled') + '</div>';
    html += '<div class="fb-field__type">' + info.label;
    if (f.required) html += '<span class="fb-field__required-badge">Required</span>';
    html += '</div></div>';
    html += '<div class="fb-field__actions">';
    html += '<div class="fb-field__menu-wrap">';
    html += '<button class="fb-field__action fb-field__action--menu" data-action="menu"><i class="fas fa-ellipsis-v"></i></button>';
    html += '<div class="fb-field__menu" id="menu-' + f.id + '">';
    html += '<button class="fb-field__menu-item" data-action="moveTop"><i class="fas fa-angle-double-up"></i> Move Top</button>';
    html += '<button class="fb-field__menu-item" data-action="moveUp"><i class="fas fa-chevron-up"></i> Move Up</button>';
    html += '<button class="fb-field__menu-item" data-action="moveDown"><i class="fas fa-chevron-down"></i> Move Down</button>';
    html += '<button class="fb-field__menu-item" data-action="moveBottom"><i class="fas fa-angle-double-down"></i> Move Bottom</button>';
    html += '<button class="fb-field__menu-item" data-action="duplicate"><i class="fas fa-copy"></i> Duplicate</button>';
    html += '<button class="fb-field__menu-item" data-action="copy"><i class="fas fa-clipboard"></i> Copy</button>';
    html += '<div class="fb-field__menu-divider"></div>';
    html += '<button class="fb-field__menu-item" data-action="hide"><i class="fas fa-eye' + (f.hidden ? '-slash' : '') + '"></i> ' + (f.hidden ? 'Show' : 'Hide') + '</button>';
    html += '<button class="fb-field__menu-item fb-field__menu-item--danger" data-action="delete"><i class="fas fa-trash-alt"></i> Delete</button>';
    html += '</div></div>';
    html += '<button class="fb-field__action fb-field__action--collapse" data-action="collapse" title="' + (f.collapsed ? 'Expand' : 'Collapse') + '"><i class="fas fa-' + (f.collapsed ? 'chevron-down' : 'chevron-up') + '"></i></button>';
    html += '</div></div>';

    if (!f.collapsed) {
      html += '<div class="fb-field__body"><div style="font-size:13px;color:var(--t3)">' + escapeHtml(f.placeholder || 'No placeholder');
      if (f.helpText) html += ' &middot; ' + escapeHtml(f.helpText);
      html += '</div></div>';
    }

    html += '</div>';
  });

  container.innerHTML = html;
  updateToggles();
}

function updateToggles() {
  document.querySelectorAll('#subTypeToggle .fb-toggle__btn').forEach((btn) => {
    btn.classList.toggle('fb-toggle__btn--active', btn.dataset.value === state.form.submissionType);
  });
  document.querySelectorAll('#statusToggle .fb-toggle__btn').forEach((btn) => {
    btn.classList.toggle('fb-toggle__btn--active', btn.dataset.value === state.form.status);
  });
}

/* ============================================
   RIGHT PANEL - PROPERTIES
   ============================================ */
function renderProperties() {
  const body = document.getElementById('propsBody');
  const field = state.fields.find((f) => { return f.id === state.selectedFieldId; });

  if (!field) {
    body.innerHTML = '<div class="fb-props__empty"><div class="fb-props__empty-icon"><svg width="48" height="48" viewBox="0 0 48 48" fill="none"><rect x="6" y="10" width="36" height="28" rx="6" stroke="#D1D5DB" stroke-width="1.5"/><line x1="14" y1="20" x2="34" y2="20" stroke="#D1D5DB" stroke-width="1.5" stroke-linecap="round"/><line x1="14" y1="26" x2="28" y2="26" stroke="#D1D5DB" stroke-width="1.5" stroke-linecap="round"/></svg></div><h4>No Field Selected</h4><p>Click on a field in the canvas to edit its properties.</p></div>';
    return;
  }

  const info = getFieldInfo(field.type);
  const isLayout = info.cat === 'layout';
  let html = '';

  // Header
  html += '<div class="prop-section"><div class="prop-section__header"><i class="fas ' + info.icon + '"></i> ' + info.label + '</div>';

  // Label
  html += '<div class="prop-group"><label class="prop-label">Field Label</label><input type="text" class="prop-input" id="prop-label" value="' + escapeHtml(field.label || '') + '"></div>';

  if (!isLayout) {
    html += '<div class="prop-group"><label class="prop-label">Placeholder</label><input type="text" class="prop-input" id="prop-placeholder" value="' + escapeHtml(field.placeholder || '') + '"></div>';

    // Toggles row
    html += '<div class="prop-row">';
    html += '<div class="prop-group"><label class="prop-toggle" id="prop-required-toggle"><span class="prop-toggle__track ' + (field.required ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Required</span></label></div>';
    html += '<div class="prop-group"><label class="prop-toggle" id="prop-readonly-toggle"><span class="prop-toggle__track ' + (field.readOnly ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Read Only</span></label></div>';
    html += '</div>';
    html += '<div class="prop-row">';
    html += '<div class="prop-group"><label class="prop-toggle" id="prop-disabled-toggle"><span class="prop-toggle__track ' + (field.disabled ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Disabled</span></label></div>';
    html += '<div class="prop-group"><label class="prop-toggle" id="prop-hidden-toggle"><span class="prop-toggle__track ' + (field.hidden ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Hidden</span></label></div>';
    html += '</div>';
  }
  html += '</div>';

  // Validation for text types
  if (isTextType(field.type) || field.type === 'textarea') {
    html += '<div class="prop-section"><div class="prop-section__header"><i class="fas fa-check-circle"></i> Validation</div>';
    html += '<div class="prop-row"><div class="prop-group"><label class="prop-label">Min Length</label><input type="number" class="prop-input" id="prop-minLength" value="' + (field.validation.minLength ?? '') + '" placeholder="None"></div>';
    html += '<div class="prop-group"><label class="prop-label">Max Length</label><input type="number" class="prop-input" id="prop-maxLength" value="' + (field.validation.maxLength ?? '') + '" placeholder="None"></div></div>';
    if (field.type !== 'textarea') {
      html += '<div class="prop-group"><label class="prop-label">Regex Pattern</label><input type="text" class="prop-input" id="prop-regex" value="' + escapeHtml(field.validation.regex || '') + '" placeholder="e.g. ^[A-Z]+$"></div>';
      html += '<div class="prop-group"><label class="prop-label">Error Message</label><input type="text" class="prop-input" id="prop-errorMsg" value="' + escapeHtml(field.validation.errorMessage || '') + '" placeholder="Custom error message"></div>';
    }
    html += '</div>';
  }

  // Number settings
  if (isNumberType(field.type) || field.type === 'slider' || field.type === 'range') {
    html += '<div class="prop-section"><div class="prop-section__header"><i class="fas fa-hashtag"></i> Number Settings</div>';
    html += '<div class="prop-row">';
    html += '<div class="prop-group"><label class="prop-label">Min</label><input type="number" class="prop-input" id="prop-min" value="' + (field.validation.min ?? '') + '"></div>';
    html += '<div class="prop-group"><label class="prop-label">Max</label><input type="number" class="prop-input" id="prop-max" value="' + (field.validation.max ?? '') + '"></div>';
    html += '<div class="prop-group"><label class="prop-label">Step</label><input type="number" class="prop-input" id="prop-step" value="' + (field.validation.step ?? '') + '" placeholder="1"></div>';
    html += '</div></div>';
  }

  // Textarea settings
  if (field.type === 'textarea') {
    html += '<div class="prop-section"><div class="prop-section__header"><i class="fas fa-align-left"></i> Textarea Settings</div>';
    html += '<div class="prop-row"><div class="prop-group"><label class="prop-label">Rows</label><input type="number" class="prop-input" id="prop-rows" value="' + (field.validation.rows || 4) + '" min="1" max="20"></div>';
    html += '<div class="prop-group"><label class="prop-label">Char Limit</label><input type="number" class="prop-input" id="prop-charLimit" value="' + (field.validation.charLimit ?? '') + '" placeholder="None"></div></div></div>';
  }

  // Date settings
  if (isDateType(field.type)) {
    const dt = field.type === 'datetime' ? 'datetime-local' : (field.type === 'dob' ? 'date' : field.type);
    html += '<div class="prop-section"><div class="prop-section__header"><i class="fas fa-calendar"></i> Date Settings</div>';
    html += '<div class="prop-row"><div class="prop-group"><label class="prop-label">Min Date</label><input type="' + dt + '" class="prop-input" id="prop-minDate" value="' + (field.validation.minDate || '') + '"></div>';
    html += '<div class="prop-group"><label class="prop-label">Max Date</label><input type="' + dt + '" class="prop-input" id="prop-maxDate" value="' + (field.validation.maxDate || '') + '"></div></div></div>';
  }

  // Rating settings
  if (field.type === 'rating') {
    html += '<div class="prop-section"><div class="prop-section__header"><i class="fas fa-star"></i> Rating Settings</div>';
    html += '<div class="prop-group"><label class="prop-label">Max Stars</label><input type="number" class="prop-input" id="prop-maxRating" value="' + (field.validation.maxRating || 5) + '" min="1" max="10"></div></div>';
  }

  // Options editor
  if (isSelectionType(field.type) || field.type === 'gender') {
    html += '<div class="prop-section"><div class="prop-section__header"><i class="fas fa-list"></i> Options</div>';
    html += '<div class="opt-list" id="opt-list">';
    (field.options || []).forEach((opt, idx) => {
      html += '<div class="opt-item" draggable="true" data-index="' + idx + '">';
      html += '<span class="opt-item__drag"><i class="fas fa-grip-vertical"></i></span>';
      html += '<input type="text" class="opt-item__input" value="' + escapeHtml(opt) + '" data-index="' + idx + '" placeholder="Option ' + (idx + 1) + '">';
      html += '<button class="opt-item__dup" data-index="' + idx + '"><i class="fas fa-copy"></i></button>';
      html += '<button class="opt-item__del" data-index="' + idx + '"><i class="fas fa-times"></i></button>';
      html += '</div>';
    });
    html += '</div>';
    html += '<button class="opt-add-btn" id="btn-add-option"><i class="fas fa-plus"></i> Add Option</button></div>';
  }

  body.innerHTML = html;
  bindPropertyEvents(field);
}

/* ============================================
   PROPERTY EVENTS
   ============================================ */
function bindPropertyEvents(field) {

  function bindInput(id, key) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        field[key] = el.value;
        renderCanvas();
        saveState();
      });
    }
  }

  function bindNumber(id, parent) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        const val = el.value === '' ? null : parseFloat(el.value);
        if (parent) { field[parent][id.replace('prop-', '')] = val; }
        saveState();
      });
    }
  }

  function bindToggle(id, key) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', () => {
        field[key] = !field[key];
        el.querySelector('.prop-toggle__track').classList.toggle('prop-toggle__track--on');
        renderCanvas();
        saveState();
      });
    }
  }

  bindInput('prop-label', 'label');

  if (!isLayoutType(field.type)) {
    bindInput('prop-placeholder', 'placeholder');

    bindToggle('prop-required-toggle', 'required');
    bindToggle('prop-readonly-toggle', 'readOnly');
    bindToggle('prop-disabled-toggle', 'disabled');
    bindToggle('prop-hidden-toggle', 'hidden');

    bindNumber('prop-minLength', 'validation');
    bindNumber('prop-maxLength', 'validation');
    bindNumber('prop-min', 'validation');
    bindNumber('prop-max', 'validation');
    bindNumber('prop-step', 'validation');
    bindNumber('prop-rows', 'validation');
    bindNumber('prop-charLimit', 'validation');
    bindNumber('prop-maxRating', 'validation');

    const regexEl = document.getElementById('prop-regex');
    if (regexEl) regexEl.addEventListener('input', () => { field.validation.regex = regexEl.value; saveState(); });
    const errEl = document.getElementById('prop-errorMsg');
    if (errEl) errEl.addEventListener('input', () => { field.validation.errorMessage = errEl.value; saveState(); });
    const minD = document.getElementById('prop-minDate');
    if (minD) minD.addEventListener('input', () => { field.validation.minDate = minD.value; saveState(); });
    const maxD = document.getElementById('prop-maxDate');
    if (maxD) maxD.addEventListener('input', () => { field.validation.maxDate = maxD.value; saveState(); });
  }

  // Options
  const optList = document.getElementById('opt-list');
  if (optList) {
    // Input change
    optList.querySelectorAll('.opt-item__input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const idx = parseInt(inp.dataset.index);
        if (field.options) field.options[idx] = inp.value;
        saveState();
      });
    });

    // Delete option
    optList.querySelectorAll('.opt-item__del').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index);
        if (field.options && field.options.length > 1) {
          field.options.splice(idx, 1);
        } else {
          field.options[0] = '';
        }
        renderProperties();
        saveState();
      });
    });

    // Duplicate option
    optList.querySelectorAll('.opt-item__dup').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index);
        if (field.options) {
          const val = field.options[idx] || 'Option';
          field.options.splice(idx + 1, 0, val + ' (Copy)');
        }
        renderProperties();
        saveState();
      });
    });

    // Drag to reorder options
    let optDragIdx = null;
    optList.querySelectorAll('.opt-item').forEach((item) => {
      item.addEventListener('dragstart', (e) => {
        optDragIdx = parseInt(item.dataset.index);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', '' + optDragIdx);
        item.style.opacity = '0.4';
      });
      item.addEventListener('dragend', () => {
        item.style.opacity = '';
        optDragIdx = null;
        optList.querySelectorAll('.opt-item').forEach((el) => el.style.borderColor = '');
      });
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        item.style.borderColor = 'var(--accent)';
      });
      item.addEventListener('dragleave', () => {
        item.style.borderColor = '';
      });
      item.addEventListener('drop', (e) => {
        e.preventDefault();
        item.style.borderColor = '';
        const fromIdx = optDragIdx;
        const toIdx = parseInt(item.dataset.index);
        if (fromIdx === null || fromIdx === toIdx || !field.options) return;
        const [opt] = field.options.splice(fromIdx, 1);
        field.options.splice(toIdx, 0, opt);
        renderProperties();
        saveState();
      });
    });
  }

  const addBtn = document.getElementById('btn-add-option');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      if (!field.options) field.options = [];
      field.options.push('Option ' + (field.options.length + 1));
      renderProperties();
      saveState();
    });
  }
}

/* ============================================
   PREVIEW
   ============================================ */
function openPreview() {
  const body = document.getElementById('previewBody');
  const errors = validateForm();
  let html = '<div class="preview-form">';
  html += '<h2 class="preview-form__title">' + escapeHtml(state.form.name || 'Untitled Form') + '</h2>';
  if (state.form.description) html += '<p class="preview-form__desc">' + escapeHtml(state.form.description) + '</p>';

  if (errors.length > 0) {
    html += '<div style="background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.2);border-radius:12px;padding:14px 16px;margin-bottom:20px">';
    html += '<div style="display:flex;align-items:center;gap:8px;font-weight:600;color:var(--red);margin-bottom:6px"><i class="fas fa-exclamation-circle"></i> Validation Errors</div>';
    html += '<ul style="margin:0;padding-left:20px">';
    errors.forEach((e) => { html += '<li style="font-size:13px;color:var(--t2);margin-bottom:2px">' + e + '</li>'; });
    html += '</ul></div>';
  }

  state.fields.forEach((f) => { if (!f.hidden) html += renderPreviewField(f); });

  html += '<div style="margin-top:24px"><button style="width:100%;padding:14px;border-radius:12px;font-size:16px;font-weight:600;background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border:none;cursor:pointer;font-family:inherit">Submit</button></div>';
  html += '</div>';

  body.innerHTML = html;
  document.getElementById('previewOverlay').classList.add('fb-overlay--visible');
  document.getElementById('previewModal').classList.add('fb-modal--visible');
}

function renderPreviewField(f) {
  const fid = 'preview_' + f.id;
  const info = getFieldInfo(f.type);
  const req = f.required ? '<span class="preview-field__required">*</span>' : '';
  const help = f.helpText ? '<div class="preview-field__help">' + escapeHtml(f.helpText) + '</div>' : '';
  const label = '<label class="preview-field__label" for="' + fid + '">' + escapeHtml(f.label || info.label) + req + '</label>' + help;
  const val = escapeHtml(f.defaultValue || '');
  const ph = escapeHtml(f.placeholder || '');
  const dis = f.disabled ? ' disabled' : '';
  const ro = f.readOnly ? ' readonly' : '';

  if (f.type === 'divider') return '<div class="preview-field__divider"></div>';
  if (f.type === 'section_title') return '<div class="preview-field__section-title">' + escapeHtml(f.label || 'Section') + '</div>';
  if (f.type === 'paragraph') return '<div class="preview-field__paragraph">' + escapeHtml(f.label || '') + '</div>';
  if (f.type === 'spacer') return '<div class="preview-field__spacer"></div>';
  if (f.type === 'hidden') return '';

  let input = '';
  const baseInput = 'preview-field__input';

  if (f.type === 'textarea') {
    const rows = f.validation.rows || 4;
    input = '<textarea class="' + baseInput + '" id="' + fid + '" placeholder="' + ph + '" style="min-height:' + (rows * 24) + 'px"' + dis + ro + '>' + val + '</textarea>';
  } else if (f.type === 'radio') {
    input = '<div class="preview-field__radio-group">';
    (f.options || []).forEach((o) => { input += '<label class="preview-field__radio"><input type="radio" name="' + fid + '" value="' + escapeHtml(o) + '"' + dis + '> ' + escapeHtml(o) + '</label>'; });
    input += '</div>';
  } else if (f.type === 'checkbox') {
    input = '<div class="preview-field__check-group">';
    (f.options || []).forEach((o) => { input += '<label class="preview-field__check"><input type="checkbox" value="' + escapeHtml(o) + '"' + dis + '> ' + escapeHtml(o) + '</label>'; });
    input += '</div>';
  } else if (f.type === 'dropdown' || f.type === 'multi_select') {
    const multiple = f.type === 'multi_select' ? ' multiple' : '';
    input = '<select class="preview-field__select" id="' + fid + '"' + multiple + dis + '>';
    (f.options || []).forEach((o) => { input += '<option value="' + escapeHtml(o) + '">' + escapeHtml(o) + '</option>'; });
    input += '</select>';
  } else if (f.type === 'toggle') {
    input = '<label class="preview-field__toggle"><input type="checkbox" class="preview-field__toggle-input"' + dis + '> <span class="preview-field__toggle-track"><span class="preview-field__toggle-thumb"></span></span></label>';
  } else if (f.type === 'rating') {
    let stars = '';
    for (let i = 0; i < (f.validation.maxRating || 5); i++) stars += '<span style="cursor:pointer;font-size:28px;color:#D1D5DB">★</span>';
    input = '<div style="display:flex;gap:4px">' + stars + '</div>';
  } else if (f.type === 'slider' || f.type === 'range') {
    input = '<input type="range" class="' + baseInput + '" id="' + fid + '" min="' + (f.validation.min ?? 0) + '" max="' + (f.validation.max ?? 100) + '" step="' + (f.validation.step ?? 1) + '" value="' + (val || f.validation.min || 0) + '" style="padding:0;height:auto;accent-color:var(--accent)"' + dis + '>';
  } else if (f.type === 'file') {
    input = '<input type="file" class="' + baseInput + '" id="' + fid + '"' + dis + ' style="padding:8px">';
  } else if (f.type === 'image') {
    input = '<input type="file" class="' + baseInput + '" id="' + fid + '" accept="image/*"' + dis + ' style="padding:8px">';
  } else if (f.type === 'color') {
    input = '<input type="color" class="' + baseInput + '" id="' + fid + '" value="' + (val || '#6D5DF6') + '" style="padding:4px;height:44px"' + dis + '>';
  } else if (f.type === 'signature') {
    input = '<div style="border:2px dashed var(--b);border-radius:10px;padding:40px 20px;text-align:center;color:var(--t3);font-size:14px"><i class="fas fa-pen" style="font-size:24px;display:block;margin-bottom:8px"></i> Sign here</div>';
  } else if (f.type === 'gender') {
    input = '<div class="preview-field__radio-group">';
    (f.options || []).forEach((o) => { input += '<label class="preview-field__radio"><input type="radio" name="' + fid + '" value="' + escapeHtml(o) + '"' + dis + '> ' + escapeHtml(o) + '</label>'; });
    input += '</div>';
  } else if (isDateType(f.type)) {
    const dt = f.type === 'datetime' ? 'datetime-local' : f.type;
    input = '<input type="' + dt + '" class="' + baseInput + '" id="' + fid + '" value="' + val + '"' + dis + '>';
  } else if (isNumberType(f.type)) {
    const mn = f.validation.min !== null ? ' min="' + f.validation.min + '"' : '';
    const mx = f.validation.max !== null ? ' max="' + f.validation.max + '"' : '';
    const st = f.validation.step ? ' step="' + f.validation.step + '"' : '';
    input = '<input type="number" class="' + baseInput + '" id="' + fid + '" placeholder="' + ph + '" value="' + val + '"' + mn + mx + st + dis + '>';
  } else {
    const t = f.type === 'email' ? 'email' : f.type === 'password' ? 'password' : f.type === 'phone' ? 'tel' : f.type === 'url' ? 'url' : f.type === 'search' ? 'search' : 'text';
    input = '<input type="' + t + '" class="' + baseInput + '" id="' + fid + '" placeholder="' + ph + '" value="' + val + '"' + dis + ro + '>';
  }

  return '<div class="preview-field" style="' + (f.fieldWidth && f.fieldWidth !== 'full' ? 'width:' + (f.fieldWidth === 'half' ? '48%' : f.fieldWidth === 'third' ? '31%' : f.fieldWidth === 'twoThird' ? '64%' : 'auto') + ';display:inline-block' : '') + '">' + label + input + '</div>';
}

function closePreview() {
  document.getElementById('previewOverlay').classList.remove('fb-overlay--visible');
  document.getElementById('previewModal').classList.remove('fb-modal--visible');
}

/* ============================================
   VALIDATION
   ============================================ */
function validateForm() {
  if (typeof Validation !== 'undefined') {
    return Validation.validateFormConfig(state.form, state.fields, 'publish');
  }
  const errors = [];
  if (!state.form.name || state.form.name === 'Untitled Form') errors.push('Form name is required.');
  if (state.fields.length === 0) errors.push('Add at least one field.');
  return errors;
}

/* ============================================
   CONFIGURATION EXPORT
   ============================================ */
function generateConfig() {
  return {
    id: editingFormId || state.form.id || null,
    formName: state.form.name,
    name: state.form.name,
    description: state.form.description,
    submissionType: state.form.submissionType,
    status: state.form.status,
    category: state.form.category || 'survey',
    startDate: state.form.startDate || '',
    startTime: state.form.startTime || '',
    endDate: state.form.endDate || '',
    endTime: state.form.endTime || '',
    noExpiry: !!state.form.noExpiry,
    isExpired: false,
    fields: state.fields.map((f) => {
      return {
        id: f.id, type: f.type, label: f.label, placeholder: f.placeholder,
        required: f.required, readOnly: f.readOnly, disabled: f.disabled,
        hidden: !!f.hidden, description: f.description || '',
        fieldWidth: f.fieldWidth, defaultValue: f.defaultValue, helpText: f.helpText,
        validation: Object.assign({}, f.validation),
        options: f.options ? f.options.slice() : []
      };
    })
  };
}

function exportJSON() {
  const json = JSON.stringify(generateConfig(), null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (state.form.name || 'form').replace(/\s+/g, '_').toLowerCase() + '.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Form exported!', 'success');
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.fields || !Array.isArray(data.fields)) throw new Error('Invalid file');
      state.form.name = data.formName || 'Imported Form';
      state.form.description = data.description || '';
      state.form.submissionType = data.submissionType || 'single';
      state.form.status = data.status || 'draft';
      state.fields = data.fields.map((f) => {
        const newField = createField(f.type || 'text');
        return Object.assign(newField, f);
      });
      state.selectedFieldId = null;
      renderAll();
      showToast('Form imported!', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };
  reader.readAsText(file);
}

/* ============================================
   PUBLISH & SAVE
   ============================================ */
function publishForm() {
  const errors = validateForm();
  if (errors.length > 0) { showToast(errors[0], 'error'); return; }
  document.getElementById('publishFormName').textContent = state.form.name;
  document.getElementById('publishOverlay').classList.add('fb-overlay--visible');
  document.getElementById('publishModal').classList.add('fb-modal--visible');
}

function confirmPublish() {
  const startD = state.form.startDate;
  const endD = state.form.endDate;
  if (!state.form.noExpiry) {
    if (!endD) { showToast('End date is required when expiry is enabled', 'error'); return; }
    const startStr = startD && state.form.startTime ? startD + 'T' + state.form.startTime : startD + 'T00:00';
    const endStr = endD && state.form.endTime ? endD + 'T' + state.form.endTime : endD + 'T23:59';
    if (new Date(endStr) <= new Date(startStr)) { showToast('End date must be after start date', 'error'); return; }
    if (new Date(endStr) < new Date()) { showToast('End date cannot be in the past', 'error'); return; }
  }

  state.form.status = 'published';
  const config = generateConfig();
  const payload = {
    name: config.formName,
    description: config.description,
    submissionType: config.submissionType,
    status: 'active',
    category: config.category,
    fields: config.fields,
    createdBy: currentUser.id,
    startDate: config.startDate,
    startTime: config.startTime,
    endDate: config.endDate,
    endTime: config.endTime,
    noExpiry: config.noExpiry,
    isExpired: false,
  };
  const saved = editingFormId
    ? Storage.update('forms', editingFormId, payload)
    : Storage.add('forms', Object.assign({ id: 'f_' + Date.now() }, payload));
  editingFormId = saved ? saved.id : editingFormId;
  state.form.id = editingFormId;
  clearBuilderState();
  Storage.log('publish', 'form', editingFormId, '"' + state.form.name + '" published');
  document.getElementById('publishOverlay').classList.remove('fb-overlay--visible');
  document.getElementById('publishModal').classList.remove('fb-modal--visible');
  showToast('Form published!', 'success');
  state = getDefaultState();
  setTimeout(() => { window.location.href = 'manage-forms.html'; }, 400);
}

function saveDraft() {
  const errors = typeof Validation !== 'undefined'
    ? Validation.validateFormConfig(state.form, state.fields, 'draft')
    : (!state.form.name ? ['Form name is required.'] : []);
  if (errors.length > 0) { showToast(errors[0], 'error'); return; }
  state.form.status = 'draft';
  const config = generateConfig();
  const payload = {
    name: config.formName,
    description: config.description,
    submissionType: config.submissionType,
    status: 'draft',
    category: config.category,
    fields: config.fields,
    createdBy: currentUser.id,
    startDate: config.startDate,
    startTime: config.startTime,
    endDate: config.endDate,
    endTime: config.endTime,
    noExpiry: config.noExpiry,
    isExpired: false,
  };
  const saved = editingFormId
    ? Storage.update('forms', editingFormId, payload)
    : Storage.add('forms', Object.assign({ id: 'f_' + Date.now() }, payload));
  editingFormId = saved ? saved.id : editingFormId;
  state.form.id = editingFormId;
  clearBuilderState();
  Storage.log('save_draft', 'form', editingFormId, '"' + state.form.name + '" saved as draft');
  showToast('Draft saved!', 'success');
}

function resetBuilder() {
  if (state.fields.length === 0 && state.form.name === 'Untitled Form') return;
  if (!confirm('Clear all fields and reset?')) return;
  state = getDefaultState();
  renderAll();
  showToast('Builder reset', 'success');
}

/* ============================================
   TOAST
   ============================================ */
function showToast(msg, type) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const t = document.createElement('div');
  t.className = 'toast toast--' + type + ' toast--visible';
  t.innerHTML = '<i class="fas fa-' + (type === 'success' ? 'check-circle' : 'exclamation-circle') + '"></i> ' + msg;
  document.body.appendChild(t);
  setTimeout(() => { t.classList.remove('toast--visible'); setTimeout(() => { t.remove(); }, 400); }, 2500);
}

/* ============================================
   EVENTS
   ============================================ */
function bindEvents() {

  // Accordion — Availability Chip
  const trigger = document.getElementById('formAvailTrigger');
  const body = document.getElementById('formAvailBody');
  const chevron = document.getElementById('formAvailChevron');
  let availOpen = false;
  if (trigger && body) {
    trigger.addEventListener('click', () => {
      availOpen = !availOpen;
      body.classList.toggle('poll-avail-chip__body--open', availOpen);
      if (chevron) chevron.classList.toggle('poll-avail-chip__chevron--open', availOpen);
    });
  }

  // Category
  document.getElementById('formCategory')?.addEventListener('change', e => {
    state.form.category = e.target.value;
    saveState();
  });

  document.getElementById('formName').addEventListener('input', (e) => {
    state.form.name = e.target.value || 'Untitled Form';
    saveState();
  });

  document.getElementById('formDesc').addEventListener('input', (e) => {
    state.form.description = e.target.value;
    saveState();
  });

  const bindAvail = (id, key) => {
    document.getElementById(id).addEventListener('input', (e) => {
      state.form[key] = e.target.value;
      updateAvailStatus();
      saveState();
    });
    document.getElementById(id).addEventListener('change', (e) => {
      state.form[key] = e.target.value;
      updateAvailStatus();
      saveState();
    });
  };
  bindAvail('formStartDate', 'startDate');
  bindAvail('formStartTime', 'startTime');
  bindAvail('formEndDate', 'endDate');
  bindAvail('formEndTime', 'endTime');
  document.getElementById('formNoExpiry').addEventListener('change', (e) => {
    state.form.noExpiry = e.target.checked;
    const group = document.getElementById('formEndGroup');
    if (group) {
      group.classList.toggle('poll-avail-chip__block--hidden', !!state.form.noExpiry);
      group.querySelectorAll('input').forEach(el => el.disabled = !!state.form.noExpiry);
    }
    updateAvailStatus();
    saveState();
  });

  // Timezone display
  const tzEl = document.getElementById('formTzOffset');
  if (tzEl) {
    const offset = -new Date().getTimezoneOffset();
    const sign = offset >= 0 ? '+' : '';
    tzEl.textContent = sign + String(Math.floor(offset / 60)).padStart(2, '0') + ':' + String(offset % 60).padStart(2, '0');
  }

  document.querySelectorAll('#subTypeToggle .fb-toggle__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.form.submissionType = btn.dataset.value;
      document.querySelectorAll('#subTypeToggle .fb-toggle__btn').forEach((b) => { b.classList.remove('fb-toggle__btn--active'); });
      btn.classList.add('fb-toggle__btn--active');
      saveState();
    });
  });

  document.querySelectorAll('#statusToggle .fb-toggle__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.form.status = btn.dataset.value;
      document.querySelectorAll('#statusToggle .fb-toggle__btn').forEach((b) => { b.classList.remove('fb-toggle__btn--active'); });
      btn.classList.add('fb-toggle__btn--active');
      saveState();
    });
  });

  // Toolbox: add field via click
  document.getElementById('toolboxBody').addEventListener('click', (e) => {
    const btn = e.target.closest('.fb-field-card__add');
    if (!btn) return;
    const field = createField(btn.dataset.type);
    state.fields.push(field);
    state.selectedFieldId = field.id;
    renderAll();
  });

  // Toolbox search
  document.getElementById('toolboxSearch').addEventListener('input', renderToolbox);

  // --- DRAG & DROP: Toolbox to Canvas ---
  let draggedType = null;

  document.getElementById('toolboxBody').addEventListener('dragstart', (e) => {
    const card = e.target.closest('.fb-field-card');
    if (!card) return;
    draggedType = card.dataset.type;
    card.classList.add('fb-field-card--dragging');
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', draggedType);
  });

  document.getElementById('toolboxBody').addEventListener('dragend', (e) => {
    const card = e.target.closest('.fb-field-card');
    if (card) card.classList.remove('fb-field-card--dragging');
  });

  // --- DRAG & DROP: Canvas drop zone ---
  const dropzone = document.getElementById('dropzone');

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    dropzone.classList.add('fb-canvas__dropzone--drag-over');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('fb-canvas__dropzone--drag-over');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('fb-canvas__dropzone--drag-over');
    const type = e.dataTransfer.getData('text/plain') || draggedType;
    if (!type || !FORM_FIELD_TYPES[type]) return;
    draggedType = null;
    const field = createField(type);
    state.fields.push(field);
    state.selectedFieldId = field.id;
    renderAll();
    showToast('Added: ' + field.label, 'success');
  });

  // --- DRAG & DROP: Canvas reordering ---
  let dragSrcId = null;
  let dragPlaceholder = null;

  document.getElementById('canvasFields').addEventListener('dragstart', (e) => {
    const handle = e.target.closest('.fb-field__drag');
    if (!handle) { e.preventDefault(); return; }
    const fieldEl = handle.closest('.fb-field');
    if (!fieldEl) { e.preventDefault(); return; }
    dragSrcId = fieldEl.dataset.fieldId;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragSrcId);

    dragPlaceholder = document.createElement('div');
    dragPlaceholder.className = 'fb-field fb-field--placeholder';
    dragPlaceholder.style.height = fieldEl.offsetHeight + 'px';
    fieldEl.parentNode.insertBefore(dragPlaceholder, fieldEl.nextSibling);

    requestAnimationFrame(() => {
      fieldEl.classList.add('fb-field--dragging');
      fieldEl.style.transform = 'scale(1.02) rotate(0.5deg)';
    });
  });

  document.getElementById('canvasFields').addEventListener('dragend', (e) => {
    const fieldEl = document.querySelector('.fb-field[data-field-id="' + dragSrcId + '"]');
    if (fieldEl) {
      fieldEl.classList.remove('fb-field--dragging');
      fieldEl.style.transform = '';
    }
    document.querySelectorAll('.fb-field__drop-indicator').forEach((el) => el.remove());
    if (dragPlaceholder && dragPlaceholder.parentNode) dragPlaceholder.parentNode.removeChild(dragPlaceholder);
    dragPlaceholder = null;
    dragSrcId = null;
  });

  document.getElementById('canvasFields').addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!dragSrcId) return;
    if (e.target.closest('.fb-field--dragging')) return;

    const container = document.getElementById('canvasFields');
    const fields = container.querySelectorAll('.fb-field:not(.fb-field--dragging):not(.fb-field--placeholder)');
    let insertBeforeEl = null;

    for (const field of fields) {
      const rect = field.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (e.clientY < midY) {
        insertBeforeEl = field;
        break;
      }
    }

    document.querySelectorAll('.fb-field__drop-indicator').forEach((el) => el.remove());

    if (insertBeforeEl) {
      const ind = document.createElement('div');
      ind.className = 'fb-field__drop-indicator fb-field__drop-indicator--visible';
      ind.style.position = 'relative';
      ind.style.height = '4px';
      ind.style.margin = '-1px 0';
      ind.style.width = '100%';
      ind.style.background = 'var(--accent)';
      ind.style.borderRadius = '2px';
      ind.style.transition = 'all 0.2s ease';
      ind.style.animation = 'dropPulse 0.6s ease infinite alternate';
      ind.style.zIndex = '5';
      container.insertBefore(ind, insertBeforeEl);
    } else {
      const ind = document.createElement('div');
      ind.className = 'fb-field__drop-indicator fb-field__drop-indicator--visible';
      ind.style.position = 'relative';
      ind.style.height = '4px';
      ind.style.margin = '-1px 0';
      ind.style.width = '100%';
      ind.style.background = 'var(--accent)';
      ind.style.borderRadius = '2px';
      ind.style.transition = 'all 0.2s ease';
      ind.style.animation = 'dropPulse 0.6s ease infinite alternate';
      ind.style.zIndex = '5';
      container.appendChild(ind);
    }
  });

  document.getElementById('canvasFields').addEventListener('drop', (e) => {
    e.preventDefault();
    document.querySelectorAll('.fb-field__drop-indicator').forEach((el) => el.remove());

    const droppedField = document.querySelector('.fb-field[data-field-id="' + dragSrcId + '"]');
    if (!droppedField) { cleanup(); return; }
    const container = document.getElementById('canvasFields');
    const fields = container.querySelectorAll('.fb-field:not(.fb-field--dragging):not(.fb-field--placeholder)');
    let insertBeforeEl = null;

    for (const field of fields) {
      const rect = field.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (e.clientY < midY) {
        insertBeforeEl = field;
        break;
      }
    }

    const fromIdx = state.fields.findIndex((f) => f.id === dragSrcId);
    if (fromIdx === -1) { cleanup(); return; }

    saveHistory();
    const movedField = state.fields.splice(fromIdx, 1)[0];

    if (insertBeforeEl) {
      const toIdx = state.fields.findIndex((f) => f.id === insertBeforeEl.dataset.fieldId);
      if (toIdx === -1) { state.fields.splice(fromIdx, 0, movedField); cleanup(); return; }
      state.fields.splice(toIdx, 0, movedField);
      container.insertBefore(droppedField, insertBeforeEl);
    } else {
      state.fields.push(movedField);
      container.appendChild(droppedField);
    }

    droppedField.classList.remove('fb-field--dragging');
    droppedField.style.transform = '';
    if (dragPlaceholder && dragPlaceholder.parentNode) dragPlaceholder.parentNode.removeChild(dragPlaceholder);
    dragPlaceholder = null;
    dragSrcId = null;
    saveState();
    renderProperties();

    function cleanup() {
      droppedField.classList.remove('fb-field--dragging');
      droppedField.style.transform = '';
      if (dragPlaceholder && dragPlaceholder.parentNode) dragPlaceholder.parentNode.removeChild(dragPlaceholder);
      dragPlaceholder = null;
      dragSrcId = null;
    }
  });

  // Canvas: select / actions / three-dot menu
  document.getElementById('canvasFields').addEventListener('click', (e) => {
    const fieldEl = e.target.closest('.fb-field');
    if (!fieldEl) return;
    const fieldId = fieldEl.dataset.fieldId;
    const actionBtn = e.target.closest('.fb-field__action');
    const menuItem = e.target.closest('.fb-field__menu-item');

    // Close all open menus
    if (!e.target.closest('.fb-field__menu-wrap')) {
      document.querySelectorAll('.fb-field__menu--open').forEach((m) => m.classList.remove('fb-field__menu--open'));
    }

    if (menuItem) {
      e.stopPropagation();
      const action = menuItem.dataset.action;

      if (action === 'moveTop') {
        const idx = state.fields.findIndex((f) => f.id === fieldId);
        if (idx > 0) {
          saveHistory();
          const [field] = state.fields.splice(idx, 1);
          state.fields.unshift(field);
          renderCanvas();
          renderProperties();
          saveState();
        }
        return;
      }

      if (action === 'moveUp') {
        const idx = state.fields.findIndex((f) => f.id === fieldId);
        if (idx > 0) {
          saveHistory();
          [state.fields[idx - 1], state.fields[idx]] = [state.fields[idx], state.fields[idx - 1]];
          const el = document.querySelector('.fb-field[data-field-id="' + fieldId + '"]');
          const prevEl = el.previousElementSibling;
          if (el && prevEl) el.parentNode.insertBefore(el, prevEl);
          saveState();
          renderProperties();
        }
        return;
      }

      if (action === 'moveDown') {
        const idx = state.fields.findIndex((f) => f.id === fieldId);
        if (idx < state.fields.length - 1) {
          saveHistory();
          [state.fields[idx], state.fields[idx + 1]] = [state.fields[idx + 1], state.fields[idx]];
          const el = document.querySelector('.fb-field[data-field-id="' + fieldId + '"]');
          const nextEl = el.nextElementSibling;
          if (el && nextEl && nextEl.classList.contains('fb-field')) el.parentNode.insertBefore(nextEl, el);
          saveState();
          renderProperties();
        }
        return;
      }

      if (action === 'moveBottom') {
        const idx = state.fields.findIndex((f) => f.id === fieldId);
        if (idx >= 0 && idx < state.fields.length - 1) {
          saveHistory();
          const [field] = state.fields.splice(idx, 1);
          state.fields.push(field);
          renderCanvas();
          renderProperties();
          saveState();
        }
        return;
      }

      if (action === 'duplicate') {
        const idx = state.fields.findIndex((f) => f.id === fieldId);
        if (idx >= 0) {
          const copy = JSON.parse(JSON.stringify(state.fields[idx]));
          copy.id = makeId();
          copy.label = state.fields[idx].label + ' (Copy)';
          state.fields.splice(idx + 1, 0, copy);
          state.selectedFieldId = copy.id;
          renderAll();
        }
        return;
      }

      if (action === 'copy') {
        const idx = state.fields.findIndex((f) => f.id === fieldId);
        if (idx >= 0) {
          const f = state.fields[idx];
          const text = JSON.stringify({ type: f.type, label: f.label, placeholder: f.placeholder, required: f.required, validation: f.validation, options: f.options });
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => showToast('Field copied!', 'success'));
          } else {
            const ta = document.createElement('textarea');
            ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select(); document.execCommand('copy');
            document.body.removeChild(ta);
            showToast('Field copied!', 'success');
          }
        }
        return;
      }

      if (action === 'hide') {
        const field = state.fields.find((f) => f.id === fieldId);
        if (field) { field.hidden = !field.hidden; renderCanvas(); saveState(); }
        return;
      }

      if (action === 'delete') {
        const fieldEl2 = document.querySelector('.fb-field[data-field-id="' + fieldId + '"]');
        if (fieldEl2) fieldEl2.classList.add('fb-field--removing');
        setTimeout(() => {
          state.fields = state.fields.filter((f) => f.id !== fieldId);
          if (state.selectedFieldId === fieldId) state.selectedFieldId = null;
          renderAll();
        }, 250);
        return;
      }
    }

    if (actionBtn) {
      e.stopPropagation();
      const action = actionBtn.dataset.action;

      if (action === 'menu') {
        const wrap = actionBtn.closest('.fb-field__menu-wrap');
        if (wrap) {
          const menu = wrap.querySelector('.fb-field__menu');
          if (menu) menu.classList.toggle('fb-field__menu--open');
        }
        return;
      }

      if (action === 'delete') {
        const fieldEl2 = document.querySelector('.fb-field[data-field-id="' + fieldId + '"]');
        if (fieldEl2) fieldEl2.classList.add('fb-field--removing');
        setTimeout(() => {
          state.fields = state.fields.filter((f) => f.id !== fieldId);
          if (state.selectedFieldId === fieldId) state.selectedFieldId = null;
          renderAll();
        }, 250);
        return;
      }

      if (action === 'duplicate') {
        const idx = state.fields.findIndex((f) => f.id === fieldId);
        if (idx >= 0) {
          const copy = JSON.parse(JSON.stringify(state.fields[idx]));
          copy.id = makeId();
          copy.label = state.fields[idx].label + ' (Copy)';
          state.fields.splice(idx + 1, 0, copy);
          state.selectedFieldId = copy.id;
          renderAll();
        }
        return;
      }

      if (action === 'collapse') {
        const field = state.fields.find((f) => f.id === fieldId);
        if (field) { field.collapsed = !field.collapsed; renderCanvas(); saveState(); }
        return;
      }
    }

    // Close menus, select field
    document.querySelectorAll('.fb-field__menu--open').forEach((m) => m.classList.remove('fb-field__menu--open'));
    state.selectedFieldId = fieldId;
    renderCanvas();
    renderProperties();
  });

  // Close menus on outside click
  document.addEventListener('click', () => {
    document.querySelectorAll('.fb-field__menu--open').forEach((m) => m.classList.remove('fb-field__menu--open'));
  });

  // Toolbar buttons
  document.getElementById('undoBtn').addEventListener('click', undo);
  document.getElementById('redoBtn').addEventListener('click', redo);
  document.getElementById('resetBtn').addEventListener('click', resetBuilder);
  document.getElementById('importBtn').addEventListener('click', () => { document.getElementById('jsonInput').click(); });
  document.getElementById('jsonInput').addEventListener('change', (e) => { if (e.target.files[0]) { importJSON(e.target.files[0]); e.target.value = ''; } });
  document.getElementById('exportBtn').addEventListener('click', exportJSON);
  document.getElementById('previewBtn').addEventListener('click', openPreview);
  document.getElementById('previewClose').addEventListener('click', closePreview);
  document.getElementById('previewCloseBtn').addEventListener('click', closePreview);
  document.getElementById('previewOverlay').addEventListener('click', closePreview);
  document.getElementById('publishBtn').addEventListener('click', publishForm);
  document.getElementById('publishConfirm').addEventListener('click', confirmPublish);
  document.getElementById('publishCancel').addEventListener('click', closePublishModal);
  document.getElementById('publishClose').addEventListener('click', closePublishModal);
  document.getElementById('publishOverlay').addEventListener('click', closePublishModal);
  document.getElementById('saveDraftBtn').addEventListener('click', saveDraft);

  function closePublishModal() {
    document.getElementById('publishOverlay').classList.remove('fb-overlay--visible');
    document.getElementById('publishModal').classList.remove('fb-modal--visible');
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); saveDraft(); }
    if (e.key === 'Escape') {
      closePreview();
      state.selectedFieldId = null;
      renderCanvas();
      renderProperties();
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedFieldId && !e.target.closest('input,textarea,select')) {
      state.fields = state.fields.filter((f) => f.id !== state.selectedFieldId);
      state.selectedFieldId = null;
      renderAll();
    }
  });
}

/* ============================================
   UNDO / REDO
   ============================================ */
const undoStack = [];
let redoStack = [];

function saveHistory() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 50) undoStack.shift();
  redoStack = [];
  updateUndoButtons();
}

function undo() {
  if (undoStack.length === 0) return;
  redoStack.push(JSON.stringify(state));
  state = JSON.parse(undoStack.pop());
  renderAll();
  updateUndoButtons();
}

function redo() {
  if (redoStack.length === 0) return;
  undoStack.push(JSON.stringify(state));
  state = JSON.parse(redoStack.pop());
  renderAll();
  updateUndoButtons();
}

function updateUndoButtons() {
  document.getElementById('undoBtn').disabled = undoStack.length === 0;
  document.getElementById('redoBtn').disabled = redoStack.length === 0;
}

// Track whether this is the first render (skip history save for initial load)
let _isFirstRender = true;

let _baseRender = renderAll;
renderAll = () => {
  _baseRender();
  if (_isFirstRender) {
    _isFirstRender = false;
    updateUndoButtons();
  } else {
    saveHistory();
    updateUndoButtons();
  }
};

/* ============================================
   START
   ============================================ */
document.addEventListener('DOMContentLoaded', init);
