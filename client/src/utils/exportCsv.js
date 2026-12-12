const columns = ['Title', 'Type', 'Provider', 'Amount', 'Currency', 'Deadline', 'Status', 'Outcome'];
const typeLabels = {
  trial: 'Free trial',
  return: 'Return window',
  gift_card: 'Gift card',
  warranty: 'Warranty'
};

function escapeCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function dateOnly(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? '').slice(0, 10);
}

export function exportItemsToCsv(items) {
  const rows = items.map(item => [
    item.title,
    typeLabels[item.type] || item.type,
    item.provider,
    item.amount,
    item.currency,
    dateOnly(item.deadline),
    item.status,
    item.handledOutcome
  ]);
  return [columns.join(','), ...rows.map(row => row.map(escapeCell).join(','))].join('\r\n');
}

export function downloadCsv(csv, filename = 'nummus-deadlines.csv') {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
