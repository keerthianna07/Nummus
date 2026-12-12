export function todayString() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
}
export function parseDateOnly(value) {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(parseDateOnly(value));
}
export function calculateDeadlineDate(startDate, durationValue, durationUnit) {
  if (!startDate || !Number.isInteger(Number(durationValue)) || Number(durationValue) < 1) return '';
  const [year, month, day] = startDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return '';

  const value = Number(durationValue);
  if (durationUnit === 'days') {
    date.setUTCDate(date.getUTCDate() + value);
  } else if (durationUnit === 'months') {
    const monthIndex = year * 12 + month - 1 + value;
    const targetYear = Math.floor(monthIndex / 12);
    const targetMonth = monthIndex % 12;
    const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
    date.setUTCFullYear(targetYear, targetMonth, Math.min(day, lastDay));
  } else if (durationUnit === 'years') {
    const targetYear = year + value;
    const lastDay = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
    date.setUTCFullYear(targetYear, month - 1, Math.min(day, lastDay));
  } else {
    return '';
  }
  return date.toISOString().slice(0, 10);
}
export function urgency(item) {
  const today = parseDateOnly(todayString());
  const deadline = parseDateOnly(item.deadline);
  const diff = Math.round((deadline - today) / 86400000);
  if (diff < 0) return { key: 'overdue', label: 'Overdue', days: Math.abs(diff) };
  if (diff === 0) return { key: '3', label: 'Due today', days: 0 };
  if (diff <= 3) return { key: '3', label: `Due in ${diff} days`, days: diff };
  if (diff <= 7) return { key: '7', label: `Due in ${diff} days`, days: diff };
  return { key: 'later', label: `Due in ${diff} days`, days: diff };
}
