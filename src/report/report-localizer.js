// Keep zero distinct from an absent measurement throughout the report.
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

export function hasReading(value) {
  return (
    (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) &&
    Number.isFinite(Number(value))
  );
}

export function formatReading(value, unit = '') {
  return hasReading(value) ? number.format(Number(value)) + unit : '—';
}
