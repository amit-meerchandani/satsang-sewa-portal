const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_REGEX = /^[\d+\s()-]{7,16}$/;
const AADHAR_REGEX = /^(\d{4}[\s-]?\d{4}[\s-]?\d{4}|XXXX-XXXX-\d{4})$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidIsoDate(value?: string | null): boolean {
  if (!value || !ISO_DATE_REGEX.test(value.trim())) return false;
  const [y, m, d] = value.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export interface HistoryValidationInput {
  centre?: string;
  area?: string;
  status?: string;
  dateOfApproval?: string;
  fromDate?: string;
  tillDate?: string;
}

export function validateHistoryEntry(
  entry: HistoryValidationInput,
  requireTillDate = true
): string | null {
  if (!entry.centre?.trim()) return 'History entry Centre is required.';
  if (!entry.area?.trim()) return 'History entry Area is required.';

  // Allow legacy numeric Excel serials on existing records, but validate any YYYY-MM-DD string
  if (entry.dateOfApproval && entry.dateOfApproval !== '-' && !/^\d+$/.test(entry.dateOfApproval)) {
    if (!isValidIsoDate(entry.dateOfApproval)) {
      return 'Date of Approval must be a valid YYYY-MM-DD calendar date.';
    }
  }

  if (entry.fromDate && entry.fromDate !== '-' && !/^\d+$/.test(entry.fromDate)) {
    if (!isValidIsoDate(entry.fromDate)) {
      return 'Appointment From Date must be a valid YYYY-MM-DD calendar date.';
    }
  } else if (requireTillDate) {
    return 'Appointment From Date is required.';
  }

  if (requireTillDate) {
    if (!entry.tillDate || !isValidIsoDate(entry.tillDate)) {
      return 'Valid Till Date is required for new Appointed / Extension records.';
    }
    if (entry.fromDate && isValidIsoDate(entry.fromDate) && entry.tillDate <= entry.fromDate) {
      return 'Valid Till Date must be strictly after From Date.';
    }
  } else if (entry.tillDate && entry.tillDate !== '-' && !/^\d+$/.test(entry.tillDate)) {
    if (!isValidIsoDate(entry.tillDate)) {
      return 'Valid Till Date must be a valid YYYY-MM-DD calendar date.';
    }
    if (entry.fromDate && isValidIsoDate(entry.fromDate) && entry.tillDate <= entry.fromDate) {
      return 'Valid Till Date must be strictly after From Date.';
    }
  }

  return null;
}

export interface SewadarValidationInput {
  idNo?: string;
  name?: string;
  centre?: string;
  area?: string;
  sewa?: string;
  dateOfJoining?: string;
  dob?: string;
  age?: number | string | null;
  initiationDate?: string;
  phone?: string;
  email?: string;
  aadharNumber?: string;
  history?: HistoryValidationInput[];
}

export function validateSewadarPayload(
  data: SewadarValidationInput,
  options: { isCreate?: boolean } = {}
): string | null {
  if (options.isCreate || data.idNo !== undefined) {
    const id = String(data.idNo || '').trim();
    if (!id || id.length < 2) return 'ID No. is required (minimum 2 characters).';
    if (!/^[A-Za-z0-9\-/]+$/.test(id)) {
      return 'ID No. can only contain letters, numbers, hyphens (-), or slashes (/).';
    }
  }

  if (options.isCreate || data.name !== undefined) {
    const name = String(data.name || '').trim();
    if (!name || name.length < 2) return 'Full Name is required (minimum 2 characters).';
  }

  if (options.isCreate || data.centre !== undefined) {
    if (!String(data.centre || '').trim()) return 'Centre is required.';
  }

  if (options.isCreate || data.area !== undefined) {
    if (!String(data.area || '').trim()) return 'Area is required.';
  }

  if (options.isCreate) {
    if (!isValidIsoDate(data.dateOfJoining)) {
      return 'Date of Joining is required and must be a valid YYYY-MM-DD date.';
    }
  } else if (data.dateOfJoining && data.dateOfJoining !== '-' && !/^\d+$/.test(data.dateOfJoining)) {
    if (!isValidIsoDate(data.dateOfJoining)) {
      return 'Date of Joining must be a valid YYYY-MM-DD date.';
    }
  }

  if (data.dob && data.dob.trim() !== '' && data.dob.trim() !== '-') {
    if (!isValidIsoDate(data.dob)) {
      return 'Date of Birth must be a valid YYYY-MM-DD date.';
    }
    const today = new Date().toISOString().split('T')[0];
    if (data.dob >= today) {
      return 'Date of Birth must be in the past.';
    }
  }

  if (data.age !== undefined && data.age !== null && data.age !== '') {
    const numAge = Number(data.age);
    if (Number.isNaN(numAge) || numAge < 0 || numAge > 120) {
      return 'Age must be a valid number between 0 and 120.';
    }
  }

  if (data.initiationDate && data.initiationDate.trim() !== '' && data.initiationDate.trim() !== '-') {
    if (!isValidIsoDate(data.initiationDate)) {
      return 'Initiation Date must be a valid YYYY-MM-DD date.';
    }
  }

  if (data.phone && data.phone.trim() !== '' && data.phone.trim() !== '-') {
    if (!PHONE_REGEX.test(data.phone.trim())) {
      return 'Phone Number must be 7 to 16 digits (e.g. +91 98290 12345 or 82337-05900).';
    }
  }

  if (data.email && data.email.trim() !== '' && data.email.trim() !== '-') {
    if (!EMAIL_REGEX.test(data.email.trim())) {
      return 'Email address format is invalid.';
    }
  }

  if (data.aadharNumber && data.aadharNumber.trim() !== '' && data.aadharNumber.trim() !== '-') {
    if (!AADHAR_REGEX.test(data.aadharNumber.trim())) {
      return 'Aadhar Number must be 12 digits (e.g. 1234-5678-9012).';
    }
  }

  if (Array.isArray(data.history)) {
    for (let i = 0; i < data.history.length; i++) {
      const histError = validateHistoryEntry(data.history[i], options.isCreate ?? false);
      if (histError) {
        return `History row #${i + 1}: ${histError}`;
      }
    }
  }

  return null;
}