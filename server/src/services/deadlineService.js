export function normalizeDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('Invalid date');
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error('Invalid date');
  }
  return date;
}

export function calculateDeadline(mode, deadline, startDate, durationValue, durationUnit = 'days') {
  if (mode === 'fixed') return normalizeDateOnly(deadline);
  const start = normalizeDateOnly(startDate);
  const result = new Date(start);
  const amount = Number(durationValue);
  if (!Number.isInteger(amount) || amount < 1) throw new Error('Invalid duration');

  if (durationUnit === 'days') {
    result.setUTCDate(result.getUTCDate() + amount);
  } else if (durationUnit === 'months') {
    const targetMonth = result.getUTCMonth() + amount;
    const targetYear = result.getUTCFullYear() + Math.floor(targetMonth / 12);
    const month = targetMonth % 12;
    const lastDay = new Date(Date.UTC(targetYear, month + 1, 0)).getUTCDate();
    result.setUTCFullYear(targetYear, month, Math.min(result.getUTCDate(), lastDay));
  } else if (durationUnit === 'years') {
    const targetYear = result.getUTCFullYear() + amount;
    const lastDay = new Date(Date.UTC(targetYear, result.getUTCMonth() + 1, 0)).getUTCDate();
    result.setUTCFullYear(targetYear, result.getUTCMonth(), Math.min(result.getUTCDate(), lastDay));
  } else {
    throw new Error('Invalid duration unit');
  }

  return result;
}
