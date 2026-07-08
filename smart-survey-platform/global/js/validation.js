/* ============================================
   Validation Helpers
   ============================================ */

const Validation = (() => {
  const isFilled = (value) => {
    if (Array.isArray(value)) return value.length > 0;
    return value !== undefined && value !== null && String(value).trim() !== '';
  };

  const email = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ''));

  const url = (value) => {
    if (!value) return true;
    try {
      new URL(value);
      return true;
    } catch (e) {
      return false;
    }
  };

  const validateFormConfig = (form, fields, mode = 'publish') => {
    const errors = [];
    if (!form || !String(form.name || '').trim() || form.name === 'Untitled Form') {
      errors.push('Form name is required.');
    }
    if (mode === 'publish' && (!fields || fields.length === 0)) {
      errors.push('Add at least one field.');
    }
    (fields || []).forEach((field, index) => {
      const label = field.label || field.name;
      if (!label || !String(label).trim()) {
        errors.push(`Field #${index + 1} has an empty label.`);
      }
      if (['dropdown', 'radio', 'checkbox', 'multi_select'].includes(field.type)) {
        const options = field.options || [];
        if (mode === 'publish' && (options.length === 0 || options.every(option => !String(option).trim()))) {
          errors.push(`"${label || `Field #${index + 1}`}" needs at least one option.`);
        }
      }
    });
    return errors;
  };

  const validateFieldValue = (field, value) => {
    const errors = [];
    if (field.hidden || field.disabled) return errors;
    if (field.required && !isFilled(value)) {
      errors.push(`${field.label || 'This field'} is required.`);
      return errors;
    }
    if (!isFilled(value)) return errors;
    const validation = field.validation || {};
    const text = Array.isArray(value) ? value.join(', ') : String(value);
    if (validation.minLength !== null && validation.minLength !== undefined && text.length < Number(validation.minLength)) {
      errors.push(`${field.label || 'This field'} must be at least ${validation.minLength} characters.`);
    }
    if (validation.maxLength !== null && validation.maxLength !== undefined && text.length > Number(validation.maxLength)) {
      errors.push(`${field.label || 'This field'} must be at most ${validation.maxLength} characters.`);
    }
    if (validation.regex) {
      try {
        if (!new RegExp(validation.regex).test(text)) {
          errors.push(validation.errorMessage || `${field.label || 'This field'} format is invalid.`);
        }
      } catch (e) {
        errors.push(`${field.label || 'This field'} has an invalid regex rule.`);
      }
    }
    if (field.type === 'email' && !email(text)) errors.push(`${field.label || 'Email'} must be a valid email address.`);
    if (field.type === 'url' && !url(text)) errors.push(`${field.label || 'URL'} must be a valid URL.`);
    if (['number', 'range', 'slider'].includes(field.type)) {
      const number = Number(value);
      if (validation.min !== null && validation.min !== undefined && number < Number(validation.min)) errors.push(`${field.label || 'Value'} must be at least ${validation.min}.`);
      if (validation.max !== null && validation.max !== undefined && number > Number(validation.max)) errors.push(`${field.label || 'Value'} must be at most ${validation.max}.`);
    }
    return errors;
  };

  const validatePollConfig = (poll, options, mode = 'publish') => {
    const errors = [];
    if (!poll || !String(poll.question || '').trim()) errors.push('Poll question is required.');
    const clean = (options || []).filter(option => String(option.label || option).trim());
    if (mode === 'publish' && clean.length < 2) errors.push('Add at least two poll options.');
    if (poll.startsAt && poll.endsAt && new Date(poll.startsAt) > new Date(poll.endsAt)) {
      errors.push('Start date must be before end date.');
    }
    if (poll.maxVotes !== null && poll.maxVotes !== undefined && poll.maxVotes !== '' && Number(poll.maxVotes) < 1) {
      errors.push('Maximum votes must be at least 1.');
    }
    return errors;
  };

  const completionPercent = (fields, answers) => {
    const answerable = (fields || []).filter(field => !field.hidden && !['divider', 'section_title', 'paragraph', 'spacer'].includes(field.type));
    if (answerable.length === 0) return 100;
    const filled = answerable.filter(field => isFilled((answers || {})[field.id])).length;
    return Math.round((filled / answerable.length) * 100);
  };

  return {
    isFilled,
    email,
    url,
    validateFormConfig,
    validateFieldValue,
    validatePollConfig,
    completionPercent,
  };
})();
