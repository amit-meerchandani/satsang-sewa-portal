const ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DMY_REGEX = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/**
 * Converts stored YYYY-MM-DD (or Excel serial) -> DD/MM/YYYY for display.
 */
export function formatDateDMY(value?: string | null): string {
  if (!value || value.trim() === '' || value.trim() === '-') return '-';
  const trimmed = value.trim();

  // Already DD/MM/YYYY
  if (DMY_REGEX.test(trimmed)) return trimmed;

  // Standard YYYY-MM-DD -> DD/MM/YYYY
  if (ISO_REGEX.test(trimmed)) {
    const [y, m, d] = trimmed.split('-');
    return `${d}/${m}/${y}`;
  }

  // Legacy Excel serial number (e.g. "42752") -> DD/MM/YYYY
  if (/^\d{4,6}$/.test(trimmed)) {
    const serial = Number(trimmed);
    const utcDays = Math.floor(serial - 25569);
    const dt = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(dt.getTime())) {
      const dd = String(dt.getUTCDate()).padStart(2, '0');
      const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const yyyy = dt.getUTCFullYear();
      return `${dd}/${mm}/${yyyy}`;
    }
  }

  return trimmed;
}

/**
 * Normalizes DD/MM/YYYY or YYYY-MM-DD -> YYYY-MM-DD for <input type="date"> and DB storage.
 */
export function toIsoDate(value?: string | null): string {
  if (!value || value.trim() === '' || value.trim() === '-') return '';
  const trimmed = value.trim();

  if (ISO_REGEX.test(trimmed)) return trimmed;

  const dmyMatch = trimmed.match(DMY_REGEX);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return `${yyyy}-${mm}-${dd}`;
  }

  return '';
}