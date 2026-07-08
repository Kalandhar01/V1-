/* ============================================
   Global Constants & Configuration
   ============================================ */

const APP = {
  name: 'Smart Survey Platform',
  version: '1.0.0',
  year: 2026,
};

const STORAGE_KEYS = {
  forms: 'forms',
  polls: 'polls',
  users: 'users',
  responses: 'responses',
  pollResponses: 'pollResponses',
  settings: 'settings',
  activityLogs: 'activityLogs',
  analytics: 'analytics',
};

const STORAGE_COLLECTIONS = [
  STORAGE_KEYS.forms,
  STORAGE_KEYS.polls,
  STORAGE_KEYS.users,
  STORAGE_KEYS.responses,
  STORAGE_KEYS.pollResponses,
  STORAGE_KEYS.activityLogs,
];

const STORAGE_OBJECTS = [
  STORAGE_KEYS.settings,
  STORAGE_KEYS.analytics,
];

const ROUTES = {
  landing: '../index.html',
  login: '../auth/login.html',
  auth: {
    login: '../auth/login.html',
    forgotPassword: '../auth/forgot-password.html',
  },
  admin: {
    dashboard: '../admin/dashboard/dashboard.html',
    forms: {
      create: '../admin/forms/create-form.html',
      manage: '../admin/forms/manage-forms.html',
      edit: '../admin/forms/edit-form.html',
      preview: '../admin/forms/preview-form.html',
    },
    polls: {
      create: '../admin/polls/create-poll.html',
      manage: '../admin/polls/manage-polls.html',
      edit: '../admin/polls/edit-poll.html',
      results: '../admin/polls/poll-results.html',
    },
    responses: '../admin/responses/form-responses.html',
    settings: '../admin/settings/settings.html',
  },
  user: {
    dashboard: '../user/dashboard/dashboard.html',
    forms: '../user/forms/forms.html',
    formDetails: '../user/forms/form-details.html',
    polls: '../user/polls/polls.html',
    pollDetails: '../user/polls/poll-details.html',
    history: '../user/history/history.html',
    profile: '../user/profile/profile.html',
  },
};

const FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'password', label: 'Password' },
  { value: 'number', label: 'Number' },
  { value: 'textarea', label: 'Textarea' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
  { value: 'time', label: 'Time' },
  { value: 'file', label: 'File Upload' },
  { value: 'rating', label: 'Rating' },
  { value: 'range', label: 'Range Slider' },
  { value: 'url', label: 'URL' },
  { value: 'search', label: 'Search' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'color', label: 'Color' },
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'section_title', label: 'Section Title' },
  { value: 'divider', label: 'Divider' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'image', label: 'Image' },
  { value: 'signature', label: 'Signature' },
];

const SUBMISSION_TYPES = {
  single: 'Single Submission',
  multiple: 'Multiple Submission',
};

const POLL_CHOICE_TYPES = {
  single: 'Single Choice',
  multiple: 'Multiple Choice',
};

const STATUS = {
  active: 'Active',
  inactive: 'Inactive',
  draft: 'Draft',
  closed: 'Closed',
};

const FORM_STATUS = {
  draft: 'draft',
  active: 'active',
  inactive: 'inactive',
};

const POLL_STATUS = {
  draft: 'draft',
  active: 'active',
  inactive: 'inactive',
  closed: 'closed',
};

const FIELD_WIDTHS = {
  full: 'Full',
  half: 'Half',
  third: 'One Third',
  twoThird: 'Two Third',
};
