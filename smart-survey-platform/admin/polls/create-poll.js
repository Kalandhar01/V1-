const POLL_BUILDER_KEY = 'ssp_poll_builder';
let editingPollId = new URLSearchParams(window.location.search).get('id');
let currentUser = null;

function nowDate() { const d = new Date(); return d.toISOString().slice(0, 10); }
function nowTime() { const d = new Date(); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); }
function esc(value) { return Utils.escapeHtml(value); }
function ts() { return new Date().toISOString(); }

const POLL_CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'feedback', label: 'Feedback' },
  { value: 'event', label: 'Event' },
  { value: 'hr', label: 'HR' },
  { value: 'education', label: 'Education' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'product', label: 'Product' },
  { value: 'survey', label: 'Survey' },
  { value: '__custom__', label: 'Custom' },
];

const OPTION_TEMPLATES = [
  { cat: 'basic',   icon: 'fa-list',       label: 'Normal Option',         desc: 'Blank option',             action: 'normal' },
  { cat: 'basic',   icon: 'fa-align-left', label: 'Option with Description', desc: 'Option + desc field',    action: 'withDesc' },
  { cat: 'basic',   icon: 'fa-image',      label: 'Option with Image',     desc: 'Option + image upload',    action: 'withImage' },
  { cat: 'binary',  icon: 'fa-check',      label: 'Yes / No',              desc: 'Two binary options',      action: 'yesNo' },
  { cat: 'binary',  icon: 'fa-toggle-on',  label: 'True / False',          desc: 'True or false',           action: 'trueFalse' },
  { cat: 'three',   icon: 'fa-ellipsis-h', label: 'Yes / No / Maybe',      desc: 'Three-way choice',        action: 'yesNoMaybe' },
  { cat: 'three',   icon: 'fa-balance-scale', label: 'Agree / Neutral / Disagree', desc: 'Likert style', action: 'agree' },
  { cat: 'rating',  icon: 'fa-star',       label: 'Rating 1-5',            desc: '5 star rating',           action: 'rating5' },
  { cat: 'rating',  icon: 'fa-star-half-alt', label: 'Rating 1-10',        desc: '10 star rating',          action: 'rating10' },
  { cat: 'rating',  icon: 'fa-smile',      label: 'Emoji Rating',          desc: '😊 😐 😞',               action: 'emoji' },
  { cat: 'rating',  icon: 'fa-chart-bar',  label: 'NPS 0-10',              desc: 'Net Promoter Score',      action: 'nps' },
  { cat: 'custom',  icon: 'fa-plus-circle',label: 'Custom Option',         desc: 'Start from scratch',      action: 'custom' },
];

const TEMPLATE_CATEGORIES = [
  { key: 'basic',  label: 'Basic',  icon: 'fa-cube' },
  { key: 'binary', label: 'Binary', icon: 'fa-adjust' },
  { key: 'three',  label: 'Three-Way', icon: 'fa-arrows-alt-h' },
  { key: 'rating', label: 'Rating', icon: 'fa-star' },
  { key: 'custom', label: 'Custom', icon: 'fa-edit' },
];

let state = {
  poll: {
    id: null,
    question: '',
    description: '',
    category: 'general',
    tags: [],
    status: 'draft',
    createdAt: '',
    updatedAt: '',
    startDate: nowDate(),
    startTime: nowTime(),
    endDate: '',
    endTime: '',
    noExpiry: true,
    visibility: 'public',
    anonymous: false,
    choiceType: 'single',
    minChoices: 1,
    maxChoices: '',
    allowVoteChange: true,
    allowSkip: false,
    optionRandomization: false,
    confirmationEnabled: false,
    autoCloseAfterExpiry: true,
    showRemainingTime: true,
    showThankYou: true,
    redirectAfterVote: false,
    showResults: 'immediately',
    showPercentage: true,
    showVoteCount: true,
    hideTotalVotes: false,
    showOptionImages: true,
    showPollDescription: true,
    compactMode: false,
    largeCards: false,
  },
  options: [],
  selectedOptionId: null,
};

const undoStack = [];
let redoStack = [];

function builderKey() {
  return editingPollId ? POLL_BUILDER_KEY + '_' + editingPollId : POLL_BUILDER_KEY;
}

function defaultState() {
  return {
    poll: {
      id: null,
      question: '',
      description: '',
      category: 'general',
      tags: [],
      status: 'draft',
      createdAt: '',
      updatedAt: '',
      startDate: nowDate(),
      startTime: nowTime(),
      endDate: '',
      endTime: '',
      noExpiry: true,
      visibility: 'public',
      anonymous: false,
      choiceType: 'single',
      minChoices: 1,
      maxChoices: '',
      allowVoteChange: true,
      allowSkip: false,
      optionRandomization: false,
      confirmationEnabled: false,
      autoCloseAfterExpiry: true,
      showRemainingTime: true,
      showThankYou: true,
      redirectAfterVote: false,
      showResults: 'immediately',
      showPercentage: true,
      showVoteCount: true,
      hideTotalVotes: false,
      showOptionImages: true,
      showPollDescription: true,
      compactMode: false,
      largeCards: false,
    },
    options: [],
    selectedOptionId: null,
  };
}

function makeOption() {
  return {
    id: Utils.makeId('opt'),
    label: '',
    description: '',
    image: '',
    icon: '',
    color: '',
    disabled: false,
    defaultOption: false,
  };
}

function normalizeOption(option) {
  if (typeof option === 'string') return { ...makeOption(), label: option };
  return {
    id: option.id || Utils.makeId('opt'),
    label: option.label || option.title || '',
    description: option.description || '',
    image: option.image || '',
    icon: option.icon || '',
    color: option.color || '',
    disabled: !!option.disabled,
    defaultOption: !!option.defaultOption,
  };
}

function loadState() {
  try {
    const draft = localStorage.getItem(builderKey());
    if (draft) {
      const parsed = JSON.parse(draft);
      if (parsed && parsed.poll && Array.isArray(parsed.options)) {
        state = {
          poll: { ...defaultState().poll, ...parsed.poll },
          options: (parsed.options || []).map(normalizeOption),
          selectedOptionId: parsed.selectedOptionId || null,
        };
        if (!Array.isArray(state.poll.tags)) state.poll.tags = [];
        return;
      }
    }
  } catch (e) {}

  if (editingPollId) {
    const poll = Storage.getById('polls', editingPollId);
    if (poll) {
      state = {
        poll: {
          id: poll.id,
          question: poll.question || '',
          description: poll.description || '',
          category: poll.category || 'general',
          tags: Array.isArray(poll.tags) ? poll.tags : [],
          status: poll.status === 'active' ? 'published' : poll.status === 'archived' ? 'archived' : 'draft',
          createdAt: poll.createdAt || '',
          updatedAt: poll.updatedAt || '',
          startDate: poll.startDate || (poll.startsAt || '').slice(0,10) || nowDate(),
          startTime: poll.startTime || (poll.startsAt || '').slice(11,16) || nowTime(),
          endDate: poll.endDate || (poll.endsAt || '').slice(0,10) || '',
          endTime: poll.endTime || (poll.endsAt || '').slice(11,16) || '',
          noExpiry: poll.noExpiry !== undefined ? poll.noExpiry : true,
          visibility: poll.visibility || 'public',
          anonymous: !!poll.anonymous,
          choiceType: poll.choiceType || 'single',
          minChoices: poll.minChoices || 1,
          maxChoices: poll.maxChoices || '',
          allowVoteChange: poll.allowVoteChange !== undefined ? poll.allowVoteChange : true,
          allowSkip: !!poll.allowSkip,
          optionRandomization: !!poll.optionRandomization,
          confirmationEnabled: !!poll.confirmationEnabled,
          autoCloseAfterExpiry: poll.autoCloseAfterExpiry !== undefined ? poll.autoCloseAfterExpiry : true,
          showRemainingTime: poll.showRemainingTime !== undefined ? poll.showRemainingTime : true,
          showThankYou: poll.showThankYou !== undefined ? poll.showThankYou : true,
          redirectAfterVote: !!poll.redirectAfterVote,
          showResults: poll.showResults || 'immediately',
          showPercentage: poll.showPercentage !== undefined ? poll.showPercentage : true,
          showVoteCount: poll.showVoteCount !== undefined ? poll.showVoteCount : true,
          hideTotalVotes: !!poll.hideTotalVotes,
          showOptionImages: poll.showOptionImages !== undefined ? poll.showOptionImages : true,
          showPollDescription: poll.showPollDescription !== undefined ? poll.showPollDescription : true,
          compactMode: !!poll.compactMode,
          largeCards: !!poll.largeCards,
        },
        options: (poll.options || []).map(normalizeOption),
        selectedOptionId: null,
      };
      return;
    }
  }
  state = defaultState();
}

function saveState() {
  localStorage.setItem(builderKey(), JSON.stringify(state));
}

function clearState() {
  localStorage.removeItem(builderKey());
}

function saveHistory() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 50) undoStack.shift();
  redoStack = [];
  updateUndoButtons();
}

function updateUndoButtons() {
  document.getElementById('undoBtn').disabled = undoStack.length === 0;
  document.getElementById('redoBtn').disabled = redoStack.length === 0;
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

function init() {
  if (!Auth.requireAuth()) return;
  if (!Auth.requireRole('admin')) return;
  currentUser = Auth.getCurrentUser();
  loadState();
  Header.load();
  Sidebar.load();
  Header.setLeft('<h1 class="top-title">' + (editingPollId ? 'Edit Poll' : 'Create Poll') + '</h1><p class="top-sub">Create polls with dynamic options and advanced settings.</p>');
  Header.prependRight('<a href="manage-polls.html" class="top-btn top-btn--ghost"><i class="fas fa-arrow-left"></i> Back</a>');
  renderAll();
  bindEvents();
}

function renderAll() {
  renderToolbox();
  renderCanvas();
  renderProperties();
  renderPreview();
  saveState();
}

/* ============================================
   TOOLBOX — OPTION TEMPLATES
   ============================================ */
function renderToolbox() {
  const search = (document.getElementById('optionSearch').value || '').toLowerCase();
  let html = '';

  TEMPLATE_CATEGORIES.forEach((cat) => {
    let items = OPTION_TEMPLATES.filter(t => t.cat === cat.key);
    if (search) {
      items = items.filter(t => t.label.toLowerCase().includes(search) || t.desc.toLowerCase().includes(search));
      if (items.length === 0) return;
    }

    html += '<div class="fb-cat">';
    html += '<div class="fb-cat__header"><i class="fas ' + cat.icon + '"></i> ' + cat.label + '</div>';
    html += '<div class="fb-cat__fields">';

    items.forEach((t) => {
      html += '<div class="fb-field-card poll-template-btn" data-action="' + t.action + '" style="cursor:pointer">';
      html += '<div class="fb-field-card__icon"><i class="fas ' + t.icon + '" style="color:var(--accent)"></i></div>';
      html += '<div class="fb-field-card__info">';
      html += '<div class="fb-field-card__name">' + t.label + '</div>';
      html += '<div class="fb-field-card__desc">' + t.desc + '</div>';
      html += '</div>';
      html += '</div>';
    });

    html += '</div></div>';
  });

  if (!html) {
    html = '<div class="fb-empty" style="padding:30px 10px;min-height:auto"><p style="font-size:14px;font-weight:600;color:var(--t2)">No templates found</p><p style="font-size:12px;color:var(--t3)">Try a different search term.</p></div>';
  }

  document.getElementById('toolboxBody').innerHTML = html;
  document.getElementById('optionCount').textContent = state.options.length;
}

/* ============================================
   CANVAS
   ============================================ */
function updateToggles() {
  document.querySelectorAll('#choiceToggle .fb-toggle__btn').forEach(btn => {
    btn.classList.toggle('fb-toggle__btn--active', btn.dataset.value === state.poll.choiceType);
  });
  document.querySelectorAll('#statusToggle .fb-toggle__btn').forEach(btn => {
    btn.classList.toggle('fb-toggle__btn--active', btn.dataset.value === state.poll.status);
  });
}

function updateAvailStatus() {
  const statusEl = document.getElementById('pollAvailStatus');
  const noExpiry = !!state.poll.noExpiry;
  const hasStart = !!(state.poll.startDate);
  const hasEnd = !!(state.poll.endDate);

  if (noExpiry) {
    statusEl.textContent = 'No Expiry';
    statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--green';
    return;
  }
  if (hasEnd) {
    const endStr = state.poll.endDate + (state.poll.endTime ? 'T' + state.poll.endTime : 'T23:59');
    const endDt = new Date(endStr);
    if (isNaN(endDt.getTime())) { /* invalid */ }
    else if (endDt < new Date()) {
      statusEl.textContent = 'Expired';
      statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--red';
      return;
    } else {
      const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fmtTime = (t) => t ? ' ' + t.slice(0, 5) : '';
      const startLabel = hasStart ? fmt(new Date(state.poll.startDate + 'T12:00:00')) + fmtTime(state.poll.startTime) : 'Start';
      const endLabel = fmt(endDt) + fmtTime(state.poll.endTime);
      statusEl.textContent = startLabel + ' \u2192 ' + endLabel;
      statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--blue';
      return;
    }
  }
  if (hasStart) {
    const d = new Date(state.poll.startDate + 'T12:00:00');
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    statusEl.textContent = 'Available ' + label + (state.poll.startTime ? ' ' + state.poll.startTime.slice(0, 5) : '');
    statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--green';
    return;
  }
  statusEl.textContent = 'No Expiry';
  statusEl.className = 'poll-avail-chip__trigger-status poll-avail-chip__trigger-status--gray';
}

function renderTags() {
  const list = document.getElementById('pollTagsList');
  if (!list) return;
  list.innerHTML = state.poll.tags.map(tag =>
    '<span class="poll-tag-chip" data-tag="' + esc(tag) + '">' + esc(tag) + '<button class="poll-tag-remove" data-tag="' + esc(tag) + '"><i class="fas fa-times"></i></button></span>'
  ).join('');
}

function renderCanvas() {
  const catEl = document.getElementById('pollCategory');
  if (catEl) catEl.value = state.poll.category === '__custom__' ? 'custom' : state.poll.category;
  renderTags();
  document.getElementById('pollQuestion').value = state.poll.question;
  document.getElementById('pollDescription').value = state.poll.description;
  document.getElementById('pollStartDate').value = state.poll.startDate || '';
  document.getElementById('pollStartTime').value = state.poll.startTime || '';
  document.getElementById('pollEndDate').value = state.poll.endDate || '';
  document.getElementById('pollEndTime').value = state.poll.endTime || '';
  document.getElementById('pollNoExpiry').checked = !!state.poll.noExpiry;
  document.getElementById('pollAutoClose').checked = !!state.poll.autoCloseAfterExpiry;
  const pollEndGroup = document.getElementById('pollEndGroup');
  if (pollEndGroup) {
    pollEndGroup.classList.toggle('poll-avail-chip__block--hidden', !!state.poll.noExpiry);
    pollEndGroup.querySelectorAll('input').forEach(el => el.disabled = !!state.poll.noExpiry);
  }
  updateAvailStatus();
  const empty = document.getElementById('canvasEmpty');
  const list = document.getElementById('optionList');
  updateToggles();

  if (state.options.length === 0) {
    empty.style.display = 'flex';
    list.innerHTML = '';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = state.options.map((option, index) => {
    const selected = option.id === state.selectedOptionId ? 'fb-field--selected' : '';
    const disabledCls = option.disabled ? 'poll-opt--disabled' : '';
    const optIconHtml = option.icon ? '<i class="fas ' + esc(option.icon) + '" style="font-size:16px;' + (option.color ? 'color:' + option.color : '') + '"></i>' : '';
    return '<div class="fb-field ' + selected + ' ' + disabledCls + '" data-option-id="' + option.id + '">' +
      '<div class="fb-field__header" style="flex-direction:column;align-items:stretch;gap:10px">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          '<div class="fb-field__drag" draggable="true" style="cursor:grab"><i class="fas fa-grip-vertical"></i></div>' +
          '<div class="fb-field__icon" style="' + (option.color ? 'background:' + option.color + '22;color:' + option.color : '') + '">' +
            (optIconHtml || '<i class="fas fa-list-ol"></i>') +
          '</div>' +
          '<div class="fb-field__info" style="flex:1">' +
            '<div class="fb-field__type">Option ' + (index + 1) +
              (option.defaultOption ? ' <span style="color:var(--accent);font-size:10px;font-weight:700">★ Default</span>' : '') +
              (option.disabled ? ' <span style="color:var(--red);font-size:10px;font-weight:700">Disabled</span>' : '') +
            '</div>' +
          '</div>' +
          '<div class="fb-field__actions">' +
            '<div class="fb-field__menu-wrap">' +
              '<button class="fb-field__action fb-field__action--menu" data-action="menu"><i class="fas fa-ellipsis-v"></i></button>' +
              '<div class="fb-field__menu">' +
                '<button class="fb-field__menu-item" data-action="moveTop"><i class="fas fa-angle-double-up"></i> Move Top</button>' +
                '<button class="fb-field__menu-item" data-action="moveUp"><i class="fas fa-chevron-up"></i> Move Up</button>' +
                '<button class="fb-field__menu-item" data-action="moveDown"><i class="fas fa-chevron-down"></i> Move Down</button>' +
                '<button class="fb-field__menu-item" data-action="moveBottom"><i class="fas fa-angle-double-down"></i> Move Bottom</button>' +
                '<button class="fb-field__menu-item" data-action="duplicate"><i class="fas fa-copy"></i> Duplicate</button>' +
                '<div class="fb-field__menu-divider"></div>' +
                '<button class="fb-field__menu-item" data-action="toggleDefault"><i class="fas fa-star"></i> ' + (option.defaultOption ? 'Remove Default' : 'Mark as Default') + '</button>' +
                '<button class="fb-field__menu-item" data-action="toggleDisable"><i class="fas fa-ban"></i> ' + (option.disabled ? 'Enable' : 'Disable') + '</button>' +
                '<div class="fb-field__menu-divider"></div>' +
                '<button class="fb-field__menu-item fb-field__menu-item--danger" data-action="delete"><i class="fas fa-trash-alt"></i> Delete</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="padding-left:56px;display:flex;flex-direction:column;gap:6px">' +
          '<div style="display:flex;gap:6px;align-items:center">' +
            '<input class="prop-input poll-opt-title" value="' + esc(option.label) + '" placeholder="Option Title *" data-opt-id="' + option.id + '" style="font-weight:600;flex:1">' +
            '<input type="color" class="poll-opt-color" value="' + (option.color || '#6D5DF6') + '" data-opt-id="' + option.id + '" title="Option Color" style="width:30px;height:30px;padding:2px;border:1px solid var(--b);border-radius:6px;cursor:pointer;background:none">' +
            '<input class="prop-input poll-opt-icon" value="' + esc(option.icon) + '" placeholder="Icon (e.g. fa-star)" data-opt-id="' + option.id + '" style="width:110px;font-size:11px;font-family:monospace">' +
          '</div>' +
          '<input class="prop-input poll-opt-desc" value="' + esc(option.description) + '" placeholder="Option Description (optional)" data-opt-id="' + option.id + '">' +
          '<div style="display:flex;align-items:center;gap:10px">' +
            '<label class="poll-img-btn" data-opt-id="' + option.id + '" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;border:1px solid var(--b);background:var(--b2);font-size:12px;cursor:pointer;color:var(--t2)"><i class="fas fa-image"></i> ' + (option.image ? 'Change Image' : 'Add Image') + '</label>' +
            (option.image ? '<img src="' + esc(option.image) + '" class="poll-opt-thumb" data-opt-id="' + option.id + '" style="width:36px;height:36px;border-radius:6px;object-fit:cover;cursor:pointer">' : '') +
            (option.image ? '<button class="poll-img-remove" data-opt-id="' + option.id + '" style="border:none;background:none;color:var(--red,#ef4444);cursor:pointer;font-size:13px"><i class="fas fa-times"></i></button>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

/* ============================================
   PROPERTIES PANEL
   ============================================ */
function renderProperties() {
  const p = state.poll;
  let html = '';

  // ── POLL SETTINGS ──
  html += '<div class="prop-section">';
  html += '<div class="prop-section__header"><i class="fas fa-cog"></i> General</div>';

  html += '<div class="prop-group"><label class="prop-label">Category</label>' +
    '<select class="prop-input" id="prop-category">' +
    POLL_CATEGORIES.map(c => '<option value="' + c.value + '" ' + (p.category === c.value ? 'selected' : '') + '>' + c.label + '</option>').join('') +
    '</select></div>';

  html += '<div class="prop-group"><label class="prop-label">Tags <span class="prop-label__hint">(comma separated)</span></label>' +
    '<input class="prop-input" id="prop-tags" value="' + esc(p.tags.join(', ')) + '" placeholder="e.g. marketing, Q3"></div>';

  html += '<div class="prop-row">';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-anonymous-toggle"><span class="prop-toggle__track ' + (p.anonymous ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Anonymous</span></label></div>';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-public-toggle"><span class="prop-toggle__track ' + (p.visibility === 'public' ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Public</span></label></div>';
  html += '</div>';

  html += '<div class="prop-row"><div class="prop-group"><label class="prop-label">Max Votes</label><input class="prop-input" id="prop-maxVotes" type="number" min="1" value="' + esc(p.maxVotes) + '" placeholder="No limit"></div>' +
    '<div class="prop-group"><label class="prop-label">Min Choices</label><input class="prop-input" id="prop-minChoices" type="number" min="1" value="' + esc(p.minChoices) + '"></div></div>';

  html += '</div>';

  // ── VOTING SETTINGS ──
  html += '<div class="prop-section">';
  html += '<div class="prop-section__header"><i class="fas fa-vote-yea"></i> Voting</div>';

  html += '<div class="prop-row"><div class="prop-group"><label class="prop-label">Max Choices</label><input class="prop-input" id="prop-maxChoices" type="number" min="1" value="' + esc(p.maxChoices) + '" placeholder="Same as options"></div>' +
    '<div class="prop-group"><label class="prop-label">Min Choices</label><input class="prop-input" id="prop-minChoices2" type="number" min="1" value="' + esc(p.minChoices) + '"></div></div>';

  html += '<div class="prop-row">';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-allowChange-toggle"><span class="prop-toggle__track ' + (p.allowVoteChange ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Allow Vote Change</span></label></div>';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-allowSkip-toggle"><span class="prop-toggle__track ' + (p.allowSkip ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Allow Skip</span></label></div>';
  html += '</div>';

  html += '<div class="prop-row">';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-randomize-toggle"><span class="prop-toggle__track ' + (p.optionRandomization ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Randomize Order</span></label></div>';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-confirm-toggle"><span class="prop-toggle__track ' + (p.confirmationEnabled ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Require Confirmation</span></label></div>';
  html += '</div>';

  html += '<div class="prop-row">';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-autoClose-toggle"><span class="prop-toggle__track ' + (p.autoCloseAfterExpiry ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Auto Close After Expiry</span></label></div>';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-showRemaining-toggle"><span class="prop-toggle__track ' + (p.showRemainingTime ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Show Remaining Time</span></label></div>';
  html += '</div>';

  html += '</div>';

  // ── RESULT SETTINGS ──
  html += '<div class="prop-section">';
  html += '<div class="prop-section__header"><i class="fas fa-chart-pie"></i> Results</div>';

  html += '<div class="prop-group"><label class="prop-label">Show Results</label>' +
    '<select class="prop-input" id="prop-showResults">' +
    '<option value="immediately"' + (p.showResults === 'immediately' ? ' selected' : '') + '>Show Immediately</option>' +
    '<option value="after_end"' + (p.showResults === 'after_end' ? ' selected' : '') + '>Hide Until Poll Ends</option>' +
    '<option value="hidden"' + (p.showResults === 'hidden' ? ' selected' : '') + '>Hide Results</option>' +
    '</select></div>';

  html += '<div class="prop-row">';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-showThankYou-toggle"><span class="prop-toggle__track ' + (p.showThankYou ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Thank You Message</span></label></div>';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-redirect-toggle"><span class="prop-toggle__track ' + (p.redirectAfterVote ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Redirect to Dashboard</span></label></div>';
  html += '</div>';

  html += '<div class="prop-row">';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-showPct-toggle"><span class="prop-toggle__track ' + (p.showPercentage ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Show %</span></label></div>';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-showCount-toggle"><span class="prop-toggle__track ' + (p.showVoteCount ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Show Vote Count</span></label></div>';
  html += '</div>';

  html += '<div class="prop-group"><label class="prop-toggle" id="prop-hideTotal-toggle"><span class="prop-toggle__track ' + (p.hideTotalVotes ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Hide Total Votes</span></label></div>';

  html += '</div>';

  // ── DISPLAY SETTINGS ──
  html += '<div class="prop-section">';
  html += '<div class="prop-section__header"><i class="fas fa-palette"></i> Display</div>';

  html += '<div class="prop-row">';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-showImages-toggle"><span class="prop-toggle__track ' + (p.showOptionImages ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Show Option Images</span></label></div>';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-showDesc-toggle"><span class="prop-toggle__track ' + (p.showPollDescription ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Show Description</span></label></div>';
  html += '</div>';

  html += '<div class="prop-row">';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-compact-toggle"><span class="prop-toggle__track ' + (p.compactMode ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Compact Mode</span></label></div>';
  html += '<div class="prop-group"><label class="prop-toggle" id="prop-largeCards-toggle"><span class="prop-toggle__track ' + (p.largeCards ? 'prop-toggle__track--on' : '') + '"><span class="prop-toggle__thumb"></span></span><span class="prop-toggle__label">Large Cards</span></label></div>';
  html += '</div>';

  html += '</div>';

  document.getElementById('propsBody').innerHTML = html;
  bindPropertyEvents();
}

function bindPropertyEvents() {
  const bindVal = (id, setter) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => { setter(el.value); saveState(); });
  };

  bindVal('prop-maxVotes', v => state.poll.maxVotes = v);
  bindVal('prop-minChoices', v => state.poll.minChoices = parseInt(v) || 1);
  bindVal('prop-minChoices2', v => { state.poll.minChoices = parseInt(v) || 1; document.getElementById('prop-minChoices').value = v; });

  document.getElementById('prop-category')?.addEventListener('change', e => {
    const val = e.target.value;
    state.poll.category = val;
    const catEl = document.getElementById('pollCategory');
    if (catEl) catEl.value = val;
    saveState();
  });

  document.getElementById('prop-tags')?.addEventListener('input', e => {
    state.poll.tags = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
    renderTags();
    saveState();
  });

  document.getElementById('prop-maxChoices')?.addEventListener('input', e => {
    state.poll.maxChoices = e.target.value;
    saveState();
  });

  const bindToggle = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', () => {
      state.poll[key] = !state.poll[key];
      el.querySelector('.prop-toggle__track').classList.toggle('prop-toggle__track--on');
      saveState();
    });
  };

  bindToggle('prop-anonymous-toggle', 'anonymous');
  bindToggle('prop-public-toggle', 'visibility');
  bindToggle('prop-allowChange-toggle', 'allowVoteChange');
  bindToggle('prop-allowSkip-toggle', 'allowSkip');
  bindToggle('prop-randomize-toggle', 'optionRandomization');
  bindToggle('prop-confirm-toggle', 'confirmationEnabled');
  bindToggle('prop-autoClose-toggle', 'autoCloseAfterExpiry');
  bindToggle('prop-showRemaining-toggle', 'showRemainingTime');
  bindToggle('prop-showThankYou-toggle', 'showThankYou');
  bindToggle('prop-redirect-toggle', 'redirectAfterVote');
  bindToggle('prop-showPct-toggle', 'showPercentage');
  bindToggle('prop-showCount-toggle', 'showVoteCount');
  bindToggle('prop-hideTotal-toggle', 'hideTotalVotes');
  bindToggle('prop-showImages-toggle', 'showOptionImages');
  bindToggle('prop-showDesc-toggle', 'showPollDescription');
  bindToggle('prop-compact-toggle', 'compactMode');
  bindToggle('prop-largeCards-toggle', 'largeCards');

  // visibility toggle is special — it toggles between public/private
  const pubToggle = document.getElementById('prop-public-toggle');
  if (pubToggle) {
    pubToggle.addEventListener('click', () => {
      state.poll.visibility = state.poll.visibility === 'public' ? 'private' : 'public';
      pubToggle.querySelector('.prop-toggle__track').classList.toggle('prop-toggle__track--on', state.poll.visibility === 'public');
      saveState();
    });
  }

  document.getElementById('prop-showResults')?.addEventListener('change', e => {
    state.poll.showResults = e.target.value;
    saveState();
  });
}

/* ============================================
   PREVIEW
   ============================================ */
function renderPreview() {
  const preview = document.getElementById('previewBody');
  if (!preview) return;
  const poll = generatePoll();
  if (!poll.question && state.options.length === 0) {
    preview.innerHTML = '<div class="preview-form" style="text-align:center;padding:40px 20px;color:var(--t3)"><i class="fas fa-poll" style="font-size:36px;opacity:0.25;margin-bottom:10px;display:block"></i><p style="font-size:13px">Fill in the poll details to see a live preview</p></div>';
    return;
  }
  const type = poll.choiceType === 'multiple' ? 'checkbox' : 'radio';
  const activeOptions = poll.options.filter(o => !o.disabled);
  const optionsHtml = activeOptions.map(option => {
    const iconHtml = option.icon ? '<i class="fas ' + esc(option.icon) + '" style="font-size:16px;margin-right:4px;' + (option.color ? 'color:' + option.color : '') + '"></i> ' : '';
    return '<label class="poll-preview-option"' + (option.color ? ' style="border-left:3px solid ' + option.color + '"' : '') + '>' +
      '<input type="' + type + '" name="pollPreview" disabled>' +
      (option.image && state.poll.showOptionImages ? '<img src="' + esc(option.image) + '" style="width:36px;height:36px;border-radius:8px;object-fit:cover;flex-shrink:0">' : '') +
      '<span style="flex:1;min-width:0">' +
        '<span style="display:block;font-weight:500;color:var(--t)">' + iconHtml + esc(option.label || 'Untitled') + '</span>' +
        (option.description && state.poll.showPollDescription ? '<span style="display:block;font-size:12px;color:var(--t3);margin-top:2px">' + esc(option.description) + '</span>' : '') +
      '</span>' +
    '</label>';
  }).join('');

  let statusBadge = '';
  if (poll.status === 'archived') statusBadge = '<span style="display:inline-block;padding:2px 10px;border-radius:6px;font-size:11px;font-weight:600;background:rgba(100,100,100,0.1);color:var(--t3);margin-left:8px"><i class="fas fa-archive"></i> Archived</span>';

  preview.innerHTML = '<div class="preview-form">' +
    '<h2 class="preview-form__title">' + esc(poll.question || 'Untitled Poll') + statusBadge + '</h2>' +
    (poll.description ? '<p class="preview-form__desc">' + esc(poll.description) + '</p>' : '') +
    (optionsHtml || '<p style="color:var(--t3);font-size:13px;text-align:center;padding:20px 0">No active options</p>') +
    '<div style="margin-top:20px"><button disabled style="width:100%;padding:14px;border-radius:12px;font-size:15px;font-weight:600;background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border:none;cursor:default;font-family:inherit;opacity:0.7">Submit Vote</button></div>' +
  '</div>';
}

/* ============================================
   TEMPLATE FUNCTIONS
   ============================================ */
function applyTemplate(action) {
  saveHistory();
  let newOptions = [];
  switch (action) {
    case 'normal':
      newOptions = [makeOption()];
      break;
    case 'withDesc':
      newOptions = [{ ...makeOption(), description: 'Description here' }];
      break;
    case 'withImage':
      newOptions = [{ ...makeOption(), image: '' }];
      break;
    case 'yesNo':
      newOptions = ['Yes', 'No'].map(l => ({ ...makeOption(), label: l }));
      break;
    case 'trueFalse':
      newOptions = ['True', 'False'].map(l => ({ ...makeOption(), label: l }));
      break;
    case 'yesNoMaybe':
      newOptions = ['Yes', 'No', 'Maybe'].map(l => ({ ...makeOption(), label: l }));
      break;
    case 'agree':
      newOptions = ['Agree', 'Neutral', 'Disagree'].map(l => ({ ...makeOption(), label: l }));
      break;
    case 'rating5':
      for (let i = 1; i <= 5; i++) newOptions.push({ ...makeOption(), label: String(i), icon: 'fa-star' });
      break;
    case 'rating10':
      for (let i = 1; i <= 10; i++) newOptions.push({ ...makeOption(), label: String(i), icon: 'fa-star' });
      break;
    case 'emoji':
      newOptions = [{ ...makeOption(), label: '😊 Happy', icon: 'fa-smile' }, { ...makeOption(), label: '😐 Neutral', icon: 'fa-meh' }, { ...makeOption(), label: '😞 Unhappy', icon: 'fa-frown' }];
      break;
    case 'nps':
      for (let i = 0; i <= 10; i++) newOptions.push({ ...makeOption(), label: String(i) });
      break;
    case 'custom':
      newOptions = [makeOption()];
      break;
  }
  state.options = state.options.concat(newOptions);
  state.selectedOptionId = state.options.length > 0 ? state.options[state.options.length - 1].id : null;
  renderAll();
  showToast('Added ' + newOptions.length + ' option(s)', 'success');
}

function addOption() {
  saveHistory();
  state.options.push(makeOption());
  state.selectedOptionId = state.options[state.options.length - 1].id;
  renderAll();
}

function moveOption(id, action) {
  const index = state.options.findIndex(option => option.id === id);
  if (index < 0) return;
  saveHistory();
  const [option] = state.options.splice(index, 1);
  if (action === 'moveTop') state.options.unshift(option);
  if (action === 'moveBottom') state.options.push(option);
  if (action === 'moveUp') state.options.splice(Math.max(0, index - 1), 0, option);
  if (action === 'moveDown') state.options.splice(Math.min(state.options.length, index + 1), 0, option);
  renderAll();
}

function duplicateOption(id) {
  const index = state.options.findIndex(option => option.id === id);
  if (index < 0) return;
  saveHistory();
  const copy = { ...state.options[index], id: Utils.makeId('opt'), label: state.options[index].label + ' (Copy)' };
  state.options.splice(index + 1, 0, copy);
  state.selectedOptionId = copy.id;
  renderAll();
}

function deleteOption(id) {
  saveHistory();
  state.options = state.options.filter(option => option.id !== id);
  if (state.selectedOptionId === id) state.selectedOptionId = null;
  renderAll();
}

function toggleOptionDefault(id) {
  saveHistory();
  state.options = state.options.map(o => ({ ...o, defaultOption: o.id === id ? !o.defaultOption : false }));
  renderAll();
}

function toggleOptionDisable(id) {
  saveHistory();
  state.options = state.options.map(o => ({ ...o, disabled: o.id === id ? !o.disabled : o.disabled }));
  renderAll();
}

/* ============================================
   GENERATE POLL CONFIG
   ============================================ */
function generatePoll() {
  return {
    question: state.poll.question.trim(),
    description: state.poll.description.trim(),
    choiceType: state.poll.choiceType,
    status: state.poll.status,
    category: state.poll.category || 'general',
    tags: state.poll.tags.slice(),
    createdAt: state.poll.createdAt || ts(),
    updatedAt: ts(),
    startDate: state.poll.startDate || '',
    startTime: state.poll.startTime || '',
    endDate: state.poll.endDate || '',
    endTime: state.poll.endTime || '',
    noExpiry: !!state.poll.noExpiry,
    visibility: state.poll.visibility || 'public',
    anonymous: !!state.poll.anonymous,
    minChoices: parseInt(state.poll.minChoices) || 1,
    maxChoices: state.poll.maxChoices ? parseInt(state.poll.maxChoices) : null,
    allowVoteChange: !!state.poll.allowVoteChange,
    allowSkip: !!state.poll.allowSkip,
    optionRandomization: !!state.poll.optionRandomization,
    confirmationEnabled: !!state.poll.confirmationEnabled,
    autoCloseAfterExpiry: !!state.poll.autoCloseAfterExpiry,
    showRemainingTime: !!state.poll.showRemainingTime,
    showThankYou: !!state.poll.showThankYou,
    redirectAfterVote: !!state.poll.redirectAfterVote,
    showResults: state.poll.showResults || 'immediately',
    showPercentage: !!state.poll.showPercentage,
    showVoteCount: !!state.poll.showVoteCount,
    hideTotalVotes: !!state.poll.hideTotalVotes,
    showOptionImages: !!state.poll.showOptionImages,
    showPollDescription: !!state.poll.showPollDescription,
    compactMode: !!state.poll.compactMode,
    largeCards: !!state.poll.largeCards,
    isExpired: false,
    options: state.options.map((option, idx) => ({
      id: option.id,
      title: option.label.trim(),
      label: option.label.trim(),
      description: option.description || '',
      image: option.image || '',
      icon: option.icon || '',
      color: option.color || '',
      disabled: !!option.disabled,
      defaultOption: !!option.defaultOption,
      order: idx,
      votes: 0,
    })),
  };
}

/* ============================================
   EXPORT / IMPORT
   ============================================ */
function exportPollJSON() {
  const data = generatePoll();
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (state.poll.question || 'poll').replace(/\s+/g, '_').toLowerCase() + '.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Poll exported!', 'success');
}

function importPollJSON(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.options || !Array.isArray(data.options)) throw new Error('Invalid poll file');
      const def = defaultState();
      state.poll = {
        ...def.poll,
        question: data.question || data.formName || 'Imported Poll',
        description: data.description || '',
        choiceType: data.choiceType || data.singleOrMultiple || 'single',
        status: data.status || 'draft',
        category: data.category || 'general',
        tags: Array.isArray(data.tags) ? data.tags : [],
        startDate: data.startDate || '',
        startTime: data.startTime || '',
        endDate: data.endDate || '',
        endTime: data.endTime || '',
        noExpiry: data.noExpiry !== undefined ? data.noExpiry : true,
        visibility: data.visibility || 'public',
        anonymous: !!data.anonymous,
        minChoices: data.minChoices || 1,
        maxChoices: data.maxChoices || '',
        allowVoteChange: data.allowVoteChange !== undefined ? data.allowVoteChange : true,
        allowSkip: !!data.allowSkip,
        optionRandomization: !!data.optionRandomization,
        confirmationEnabled: !!data.confirmationEnabled,
        autoCloseAfterExpiry: data.autoCloseAfterExpiry !== undefined ? data.autoCloseAfterExpiry : true,
        showRemainingTime: data.showRemainingTime !== undefined ? data.showRemainingTime : true,
        showThankYou: data.showThankYou !== undefined ? data.showThankYou : true,
        redirectAfterVote: !!data.redirectAfterVote,
        showResults: data.showResults || 'immediately',
        showPercentage: data.showPercentage !== undefined ? data.showPercentage : true,
        showVoteCount: data.showVoteCount !== undefined ? data.showVoteCount : true,
        hideTotalVotes: !!data.hideTotalVotes,
        showOptionImages: data.showOptionImages !== undefined ? data.showOptionImages : true,
        showPollDescription: data.showPollDescription !== undefined ? data.showPollDescription : true,
        compactMode: !!data.compactMode,
        largeCards: !!data.largeCards,
      };
      state.options = data.options.map(o => normalizeOption(o));
      state.selectedOptionId = null;
      renderAll();
      showToast('Poll imported!', 'success');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  };
  reader.readAsText(file);
}

/* ============================================
   SAVE / PUBLISH
   ============================================ */
function validate() {
  const errors = [];
  if (!state.poll.question.trim()) errors.push('Poll question is required');
  if (state.options.length < 2) errors.push('At least 2 options are required');
  const labels = state.options.map(o => o.label.trim().toLowerCase());
  const uniqueLabels = new Set(labels);
  if (labels.length !== uniqueLabels.size) errors.push('Duplicate option titles are not allowed');
  const enabledCount = state.options.filter(o => !o.disabled).length;
  if (enabledCount < 2) errors.push('At least 2 options must be enabled');
  if (!state.poll.noExpiry) {
    if (!state.poll.endDate) errors.push('End date is required when expiry is enabled');
    else {
      const startStr = state.poll.startDate && state.poll.startTime ? state.poll.startDate + 'T' + state.poll.startTime : state.poll.startDate + 'T00:00';
      const endStr = state.poll.endDate && state.poll.endTime ? state.poll.endDate + 'T' + state.poll.endTime : state.poll.endDate + 'T23:59';
      if (new Date(endStr) <= new Date(startStr)) errors.push('End date must be after start date');
      if (new Date(endStr) < new Date()) errors.push('End date cannot be in the past');
    }
  }
  return errors;
}

function savePoll(mode) {
  const errors = validate();
  if (errors.length > 0) { showToast(errors[0], 'error'); return; }

  const poll = generatePoll();
  const status = mode === 'publish' ? 'active' : mode === 'archive' ? 'archived' : 'draft';
  const payload = { ...poll, status, createdBy: currentUser.id };
  const saved = editingPollId
    ? Storage.update('polls', editingPollId, payload)
    : Storage.add('polls', Object.assign({ id: 'p_' + Date.now() }, payload));
  editingPollId = saved ? saved.id : editingPollId;
  state.poll.id = editingPollId;
  state.poll.status = mode === 'publish' ? 'published' : mode === 'archive' ? 'archived' : 'draft';
  clearState();
  Storage.log(mode === 'publish' ? 'publish' : mode === 'archive' ? 'archive' : 'save_draft', 'poll', editingPollId, '"' + poll.question + '" ' + (mode === 'publish' ? 'published' : mode === 'archive' ? 'archived' : 'saved as draft'));
  updateToggles();
  showToast(mode === 'publish' ? 'Poll published successfully' : mode === 'archive' ? 'Poll archived' : 'Draft saved', 'success');
  if (mode === 'publish') {
    state = defaultState();
    setTimeout(() => { window.location.href = 'manage-polls.html'; }, 400);
  }
}

function resetBuilder() {
  if (!confirm('Clear this poll builder?')) return;
  saveHistory();
  state = defaultState();
  clearState();
  renderAll();
}

function showToast(message, type) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast toast--' + type + ' toast--visible';
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('toast--visible'), 2400);
}

function readFileAsDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}

/* ============================================
   EVENTS
   ============================================ */
function bindEvents() {
  // Accordion — Availability Chip
  const trigger = document.getElementById('pollAvailTrigger');
  const body = document.getElementById('pollAvailBody');
  const chevron = document.getElementById('pollAvailChevron');
  let availOpen = false;
  if (trigger && body) {
    trigger.addEventListener('click', () => {
      availOpen = !availOpen;
      body.classList.toggle('poll-avail-chip__body--open', availOpen);
      if (chevron) chevron.classList.toggle('poll-avail-chip__chevron--open', availOpen);
    });
  }

  // Category dropdown in canvas
  document.getElementById('pollCategory')?.addEventListener('change', e => {
    state.poll.category = e.target.value === 'custom' ? '__custom__' : e.target.value;
    const propCat = document.getElementById('prop-category');
    if (propCat) propCat.value = e.target.value;
    saveState();
  });

  // Tags input
  const tagsInput = document.getElementById('pollTagsInput');
  if (tagsInput) {
    tagsInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        const val = tagsInput.value.trim();
        if (val && !state.poll.tags.includes(val)) {
          state.poll.tags.push(val);
          renderTags();
          saveState();
        }
        tagsInput.value = '';
      }
      if (e.key === 'Backspace' && tagsInput.value === '' && state.poll.tags.length > 0) {
        state.poll.tags.pop();
        renderTags();
        saveState();
      }
    });
    tagsInput.addEventListener('blur', () => {
      const val = tagsInput.value.trim();
      if (val && !state.poll.tags.includes(val)) {
        state.poll.tags.push(val);
        renderTags();
        saveState();
      }
      tagsInput.value = '';
    });
  }

  // Tag remove (delegated)
  document.getElementById('pollTagsList')?.addEventListener('click', e => {
    const btn = e.target.closest('.poll-tag-remove');
    if (btn) {
      const tag = btn.dataset.tag;
      state.poll.tags = state.poll.tags.filter(t => t !== tag);
      renderTags();
      saveState();
    }
  });

  // Question & Description
  document.getElementById('pollQuestion').addEventListener('input', e => {
    state.poll.question = e.target.value; saveState(); renderPreview();
  });
  document.getElementById('pollDescription').addEventListener('input', e => {
    state.poll.description = e.target.value; saveState(); renderPreview();
  });

  // Availability
  const bindAvailPoll = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => { state.poll[key] = el.value; updateAvailStatus(); saveState(); });
    el.addEventListener('change', () => { state.poll[key] = el.value; updateAvailStatus(); saveState(); });
  };
  bindAvailPoll('pollStartDate', 'startDate');
  bindAvailPoll('pollStartTime', 'startTime');
  bindAvailPoll('pollEndDate', 'endDate');
  bindAvailPoll('pollEndTime', 'endTime');
  const noExpiryEl = document.getElementById('pollNoExpiry');
  if (noExpiryEl) {
    noExpiryEl.addEventListener('change', () => {
      state.poll.noExpiry = noExpiryEl.checked;
      const group = document.getElementById('pollEndGroup');
      if (group) {
        group.classList.toggle('poll-avail-chip__block--hidden', !!state.poll.noExpiry);
        group.querySelectorAll('input').forEach(el => el.disabled = !!state.poll.noExpiry);
      }
      updateAvailStatus();
      saveState();
    });
  }

  // Auto Close toggle
  const pollAutoClose = document.getElementById('pollAutoClose');
  if (pollAutoClose) {
    pollAutoClose.addEventListener('change', () => {
      state.poll.autoCloseAfterExpiry = pollAutoClose.checked;
      saveState();
    });
  }

  // Timezone display
  const tzEl = document.getElementById('pollTzOffset');
  if (tzEl) {
    const offset = -new Date().getTimezoneOffset();
    const sign = offset >= 0 ? '+' : '';
    tzEl.textContent = sign + String(Math.floor(offset / 60)).padStart(2, '0') + ':' + String(offset % 60).padStart(2, '0');
  }

  // Choice toggle
  document.querySelectorAll('#choiceToggle .fb-toggle__btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.poll.choiceType = btn.dataset.value; updateToggles(); saveState();
      renderPreview();
    });
  });

  // Status toggle (Draft / Published / Archived)
  document.querySelectorAll('#statusToggle .fb-toggle__btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.poll.status = btn.dataset.value; updateToggles(); saveState();
      renderPreview();
    });
  });

  // Toolbox — template clicks
  document.getElementById('toolboxBody').addEventListener('click', e => {
    const card = e.target.closest('.poll-template-btn');
    if (card) { applyTemplate(card.dataset.action); return; }
    const addBtn = e.target.closest('#addOptionBtn');
    if (addBtn) addOption();
  });

  // Toolbox search
  document.getElementById('optionSearch').addEventListener('input', renderToolbox);

  // Option inline edits (title, description, color, icon)
  document.getElementById('optionList').addEventListener('input', e => {
    const title = e.target.closest('.poll-opt-title');
    const desc = e.target.closest('.poll-opt-desc');
    const icon = e.target.closest('.poll-opt-icon');
    const color = e.target.closest('.poll-opt-color');
    if (title) {
      const opt = state.options.find(o => o.id === title.dataset.optId);
      if (opt) { opt.label = title.value; saveState(); renderPreview(); }
    }
    if (desc) {
      const opt = state.options.find(o => o.id === desc.dataset.optId);
      if (opt) { opt.description = desc.value; saveState(); }
    }
    if (icon) {
      const opt = state.options.find(o => o.id === icon.dataset.optId);
      if (opt) { opt.icon = icon.value; renderCanvas(); saveState(); renderPreview(); }
    }
    if (color) {
      const opt = state.options.find(o => o.id === color.dataset.optId);
      if (opt) { opt.color = color.value; renderCanvas(); saveState(); renderPreview(); }
    }
  });

  // Option list clicks (image, menu actions, etc.)
  document.getElementById('optionList').addEventListener('click', e => {
    const removeBtn = e.target.closest('.poll-img-remove');
    if (removeBtn) {
      const opt = state.options.find(o => o.id === removeBtn.dataset.optId);
      if (opt) { opt.image = ''; renderAll(); }
      return;
    }
    const imgLabel = e.target.closest('.poll-img-btn');
    if (imgLabel) {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async () => {
        if (input.files && input.files[0]) {
          const dataUrl = await readFileAsDataURL(input.files[0]);
          const opt = state.options.find(o => o.id === imgLabel.dataset.optId);
          if (opt) { opt.image = dataUrl; renderAll(); }
        }
      };
      input.click();
      return;
    }
    const menuItem = e.target.closest('.fb-field__menu-item');
    if (menuItem) {
      e.stopPropagation();
      const optionEl = menuItem.closest('.fb-field');
      if (!optionEl) return;
      const id = optionEl.dataset.optionId;
      const action = menuItem.dataset.action;
      if (['moveTop', 'moveUp', 'moveDown', 'moveBottom'].includes(action)) moveOption(id, action);
      if (action === 'duplicate') duplicateOption(id);
      if (action === 'delete') deleteOption(id);
      if (action === 'toggleDefault') toggleOptionDefault(id);
      if (action === 'toggleDisable') toggleOptionDisable(id);
      return;
    }
    const menuBtn = e.target.closest('.fb-field__action--menu');
    if (menuBtn) {
      e.stopPropagation();
      menuBtn.closest('.fb-field__menu-wrap')?.querySelector('.fb-field__menu')?.classList.toggle('fb-field__menu--open');
      return;
    }
    // Select option
    const fieldEl = e.target.closest('.fb-field');
    if (fieldEl) {
      state.selectedOptionId = fieldEl.dataset.optionId;
      renderCanvas();
    }
  });

  // Close menus on outside click
  document.addEventListener('click', e => {
    if (!e.target.closest('.fb-field__menu-wrap')) {
      document.querySelectorAll('.fb-field__menu--open').forEach(menu => menu.classList.remove('fb-field__menu--open'));
    }
  });

  // Drag & Drop reorder
  let draggingOptionId = null;
  document.getElementById('optionList').addEventListener('dragstart', e => {
    const handle = e.target.closest('.fb-field__drag');
    if (!handle) return;
    draggingOptionId = handle.closest('.fb-field').dataset.optionId;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', draggingOptionId);
  });
  document.getElementById('optionList').addEventListener('dragover', e => e.preventDefault());
  document.getElementById('optionList').addEventListener('drop', e => {
    e.preventDefault();
    const target = e.target.closest('.fb-field');
    if (!target || !draggingOptionId) return;
    const from = state.options.findIndex(option => option.id === draggingOptionId);
    const to = state.options.findIndex(option => option.id === target.dataset.optionId);
    if (from < 0 || to < 0 || from === to) return;
    saveHistory();
    const [option] = state.options.splice(from, 1);
    state.options.splice(to, 0, option);
    draggingOptionId = null;
    renderAll();
  });

  // Toolbar
  document.getElementById('undoBtn').addEventListener('click', undo);
  document.getElementById('redoBtn').addEventListener('click', redo);
  document.getElementById('resetBtn').addEventListener('click', resetBuilder);
  document.getElementById('importPollBtn').addEventListener('click', () => { document.getElementById('pollJsonInput').click(); });
  document.getElementById('pollJsonInput').addEventListener('change', (e) => { if (e.target.files[0]) { importPollJSON(e.target.files[0]); e.target.value = ''; } });
  document.getElementById('exportPollBtn').addEventListener('click', exportPollJSON);
  document.getElementById('previewBtn').addEventListener('click', () => {
    document.getElementById('previewOverlay').classList.add('fb-overlay--visible');
    document.getElementById('previewModal').classList.add('fb-modal--visible');
  });
  document.getElementById('publishBtn').addEventListener('click', () => savePoll('publish'));
  document.getElementById('saveDraftBtn').addEventListener('click', () => savePoll('draft'));
  document.getElementById('previewClose').addEventListener('click', () => {
    document.getElementById('previewOverlay').classList.remove('fb-overlay--visible');
    document.getElementById('previewModal').classList.remove('fb-modal--visible');
  });
  document.getElementById('previewCloseBtn').addEventListener('click', () => {
    document.getElementById('previewOverlay').classList.remove('fb-overlay--visible');
    document.getElementById('previewModal').classList.remove('fb-modal--visible');
  });
  document.getElementById('previewOverlay').addEventListener('click', () => {
    document.getElementById('previewOverlay').classList.remove('fb-overlay--visible');
    document.getElementById('previewModal').classList.remove('fb-modal--visible');
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); savePoll('draft'); }
    if (e.key === 'Escape') {
      document.getElementById('previewOverlay').classList.remove('fb-overlay--visible');
      document.getElementById('previewModal').classList.remove('fb-modal--visible');
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
