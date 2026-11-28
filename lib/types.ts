export type SewaRole = 'SK' | 'Pathi' | 'SR' | 'BSK';

export interface HistoryRecord {
  id: string;
  centre: string;
  area: string;
  designation: SewaRole;
  status: 'Appointed' | 'Extension' | 'Completed' | 'Under Review';
  letterId: string;
  dateOfApproval: string; // Date when appointment/extension was issued
  fromDate: string;
  tillDate: string;
  remarks: string;
}

export interface Sewadar {
  srNo: number;
  idNo: string; // Renamed from iNo
  name: string;
  satsangPoint?: string; // New
  subCenter?: string;    // New
  centre: string;
  area: string;
  sewa: SewaRole;
  dateOfJoining: string;
  category: 'Regular' | 'Baal Satsang';
  history: HistoryRecord[];

  // Optional personal dossier fields
  beasId?: string;
  photoUrl?: string;
  gender?: 'Male' | 'Female' | 'Other';
  dob?: string;
  age?: number;
  fatherName?: string;
  motherName?: string;
  marriageStatus?: 'Married' | 'Unmarried' | 'Widowed' | 'Divorced';
  spouseName?: string;
  aadharNumber?: string;
  address?: string;
  phone?: string;
  email?: string;
  initiationDate?: string;
  status?: 'Active' | 'Inactive' | 'On Leave' | 'Transferred';
  qualification?: string;
  profession?: string;
  professionDetail?: string;
  retirementDate?: string; // Renamed from exitDate
  remarks?: string;
}