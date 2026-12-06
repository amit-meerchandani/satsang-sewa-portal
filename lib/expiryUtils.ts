import { Sewadar } from '@/lib/types';

export type ExpiryStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'NO_DATE';

export interface ExpiryInfo {
  tillDate: string;
  daysRemaining: number | null;
  status: ExpiryStatus;
  label: string;
}

export function getSewadarExpiryInfo(sewadar: Sewadar): ExpiryInfo {
  if (!sewadar.history || sewadar.history.length === 0) {
    return { tillDate: '-', daysRemaining: null, status: 'NO_DATE', label: 'No Log' };
  }

  // Pick the record with the latest valid YYYY-MM-DD tillDate (fallback to latest entry)
  const validLogs = sewadar.history.filter(
    (h) => h.tillDate && /^\d{4}-\d{2}-\d{2}$/.test(h.tillDate.trim())
  );

  if (validLogs.length === 0) {
    const fallbackTill = sewadar.history[0]?.tillDate || '-';
    return { tillDate: fallbackTill, daysRemaining: null, status: 'NO_DATE', label: fallbackTill };
  }

  const latestLog = [...validLogs].sort((a, b) => b.tillDate.localeCompare(a.tillDate))[0];
  const tillDateStr = latestLog.tillDate.trim();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [year, month, day] = tillDateStr.split('-').map(Number);
  const targetDate = new Date(year, month - 1, day);
  targetDate.setHours(0, 0, 0, 0);

  const diffMs = targetDate.getTime() - today.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysRemaining < 0) {
    return {
      tillDate: tillDateStr,
      daysRemaining,
      status: 'EXPIRED',
      label: `Expired (${Math.abs(daysRemaining)}d ago)`,
    };
  }

  if (daysRemaining <= 90) {
    return {
      tillDate: tillDateStr,
      daysRemaining,
      status: 'EXPIRING_SOON',
      label: daysRemaining === 0 ? 'Expires Today' : `In ${daysRemaining}d`,
    };
  }

  
  return {
    tillDate: tillDateStr,
    daysRemaining,
    status: 'ACTIVE',
    label: 'Valid',
  };
}