/* ============================================
   Utility Helpers
   ============================================ */

const Utils = (() => {
  const escapeHtml = (value) => {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  const makeId = (prefix = 'id') => {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  };

  const getQueryParam = (name) => new URLSearchParams(window.location.search).get(name);

  const todayKey = (date = new Date()) => {
    return new Date(date).toISOString().slice(0, 10);
  };

  const timeAgo = (dateStr) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isSameDay = (dateStr, date = new Date()) => {
    if (!dateStr) return false;
    return todayKey(dateStr) === todayKey(date);
  };

  const toCsv = (rows) => {
    return rows.map(row => row.map(cell => {
      const value = cell === null || cell === undefined ? '' : String(cell);
      return `"${value.replace(/"/g, '""')}"`;
    }).join(',')).join('\n');
  };

  const downloadFile = (filename, content, type = 'text/plain;charset=utf-8;') => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadCsv = (filename, rows) => {
    downloadFile(filename, toCsv(rows), 'text/csv;charset=utf-8;');
  };

  const copyText = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    const input = document.createElement('textarea');
    input.value = text;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    return Promise.resolve();
  };

  const sum = (items, mapper) => {
    return items.reduce((total, item) => total + Number(mapper(item) || 0), 0);
  };

  const pollVoteCount = (poll, pollResponses = []) => {
    return pollResponses.filter(v => v.pollId === poll.id).length;
  };

  const optionVoteCount = (pollId, optionLabel, pollResponses = []) => {
    return pollResponses.filter(v => {
      return v.pollId === pollId && Array.isArray(v.selectedOptions) && v.selectedOptions.includes(optionLabel);
    }).length;
  };

  const normalizeOptionLabel = (option) => {
    return typeof option === 'string' ? option : (option && option.label) || '';
  };

  const checkExpiredItems = () => {
    const now = new Date();
    const notifications = [];

    ['forms', 'polls'].forEach(collection => {
      const items = Storage.get(collection);
      let changed = false;

      items.forEach(item => {
        if (item.noExpiry) return;
        const endDate = item.endDate;
        if (!endDate) return;

        const endStr = item.endTime ? `${endDate}T${item.endTime}` : `${endDate}T23:59:59`;
        const endDateTime = new Date(endStr);
        if (isNaN(endDateTime.getTime())) return;

        if (now > endDateTime && !item.isExpired) {
          item.isExpired = true;
          item.status = 'expired';
          changed = true;
          const name = item.name || item.question || 'Unknown';
          notifications.push({ type: collection, name });
        }
      });

      if (changed) Storage.save(collection, items);
    });

    return notifications;
  };

  return {
    escapeHtml,
    makeId,
    getQueryParam,
    todayKey,
    timeAgo,
    formatDate,
    isSameDay,
    toCsv,
    downloadFile,
    downloadCsv,
    copyText,
    sum,
    pollVoteCount,
    optionVoteCount,
    normalizeOptionLabel,
    checkExpiredItems,
  };
})();
