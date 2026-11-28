import * as XLSX from 'xlsx';
import { Sewadar, SewaRole, HistoryRecord } from './types';
import { getLatestApprovalDate } from '@/data/mockSewadars';

export interface ParsedBulkRow {
  rowNumber: number;
  isValid: boolean;
  errors: string[];
  data: Omit<Sewadar, 'srNo'>;
}

// 1. Export existing or filtered sewadar records & appointment logs to Excel
export function exportSewadarsToExcel(data: Sewadar[], filenamePrefix = 'Sewadar_Records') {
  if (!data || data.length === 0) {
    alert('No records available to export.');
    return;
  }

  // Sheet 1: Personal & Sewa Dossiers
  const dossierRows = data.map((item) => ({
    'SR No.': item.srNo,
    'ID No.': item.idNo,
    'Beas ID': item.beasId || '-',
    'Full Name': item.name,
    'Gender': item.gender || '-',
    'DOB': item.dob || '-',
    'Age': item.age || '-',
    'Father Name': item.fatherName || '-',
    'Mother Name': item.motherName || '-',
    'Marital Status': item.marriageStatus || '-',
    'Spouse Name': item.spouseName || '-',
    'Aadhar Number': item.aadharNumber || '-',
    'Address': item.address || '-',
    'Phone Number': item.phone || '-',
    'Email': item.email || '-',
    'Satsang Point': item.satsangPoint || '-',
    'Sub Center': item.subCenter || '-',
    'Centre': item.centre,
    'Area': item.area,
    'Sewa Role': item.sewa,
    'Category': item.category,
    'Initiation Date': item.initiationDate || '-',
    'Status': item.status || 'Active',
    'Qualification': item.qualification || '-',
    'Profession': item.profession || '-',
    'Latest Date of Approval': getLatestApprovalDate(item),
    'Joining Date': item.dateOfJoining,
    'Retirement Date': item.retirementDate || '-',
    'Remarks': item.remarks || '-',
  }));

  // Sheet 2: Appointment & Extension History Logs
  const historyRows: Array<Record<string, string | number>> = [];
  data.forEach((item) => {
    if (item.history && item.history.length > 0) {
      item.history.forEach((h) => {
        historyRows.push({
          'SR No.': item.srNo,
          'ID No.': item.idNo,
          'Name': item.name,
          'Centre': h.centre,
          'Area': h.area,
          'Designation': h.designation,
          'Status': h.status,
          'Letter ID': h.letterId,
          'Date of Approval': h.dateOfApproval || h.fromDate,
          'From Date': h.fromDate,
          'Till Date': h.tillDate,
          'Remarks': h.remarks,
        });
      });
    }
  });

  const wb = XLSX.utils.book_new();

  const wsDossiers = XLSX.utils.json_to_sheet(dossierRows);
  XLSX.utils.book_append_sheet(wb, wsDossiers, 'Sewadar Dossiers');

  const wsHistory = XLSX.utils.json_to_sheet(
    historyRows.length > 0
      ? historyRows
      : [{ 'Note': 'No appointment logs recorded for selected sewadars' }]
  );
  XLSX.utils.book_append_sheet(wb, wsHistory, 'Appointment History');

  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${filenamePrefix}_${dateStr}.xlsx`);
}

// 2. Download a 2-sheet Excel template supporting multiple history logs per person
export function downloadBulkImportTemplate() {
  const dossierSampleRows = [
    {
      'ID No.': 'SK-201',
      'Beas ID': 'B-90112',
      'Full Name': 'Rameshwar Dayal Sharma',
      'Gender': 'Male',
      'DOB': '1978-05-14',
      'Age': 48,
      'Father Name': 'Sh. Hari Narayan Sharma',
      'Mother Name': 'Smt. Kamla Devi',
      'Marital Status': 'Married',
      'Spouse Name': 'Sunita Sharma',
      'Aadhar Number': 'XXXX-XXXX-4102',
      'Address': '14, Shanti Path, Jhotwara, Jaipur, Rajasthan - 302012',
      'Phone Number': '+91 98290 55112',
      'Email': 'rameshwar.sharma@example.com',
      'Satsang Point': 'Kardhani Point',
      'Sub Center': 'Govindpura',
      'Centre': 'Jhotwara',
      'Area': 'Jaipur',
      'Sewa Role': 'SK',
      'Initiation Date': '2005-03-19',
      'Status': 'Active',
      'Qualification': 'M.A., B.Ed',
      'Profession': 'Teacher',
      'Joining Date': '2014-04-01',
      'Retirement Date': '-',
      'Remarks': 'Senior discourse speaker with multiple extensions.',
    },
    {
      'ID No.': 'BSK-301',
      'Beas ID': 'B-90455',
      'Full Name': 'Neha Kapoor',
      'Gender': 'Female',
      'DOB': '1994-09-22',
      'Age': 32,
      'Father Name': 'Sh. Rajendra Kapoor',
      'Mother Name': 'Smt. Seema Kapoor',
      'Marital Status': 'Unmarried',
      'Spouse Name': '',
      'Aadhar Number': 'XXXX-XXXX-7821',
      'Address': 'Sector 4, Vaishali Nagar, Jaipur, Rajasthan - 302021',
      'Phone Number': '+91 94140 88210',
      'Email': 'neha.kapoor@example.com',
      'Satsang Point': 'Chitrakoot Point',
      'Sub Center': 'Nirman Nagar',
      'Centre': 'Vaishali Nagar',
      'Area': 'Jaipur',
      'Sewa Role': 'BSK',
      'Initiation Date': '2019-11-10',
      'Status': 'Active',
      'Qualification': 'M.Sc (Psychology)',
      'Profession': 'Counselor',
      'Joining Date': '2024-06-01',
      'Retirement Date': '-',
      'Remarks': 'Conducts Sunday Baal Satsang.',
    },
  ];

  const historySampleRows = [
    {
      'ID No.': 'SK-201',
      'Centre': 'Jhotwara',
      'Area': 'Jaipur',
      'Designation': 'SK',
      'Status': 'Extension',
      'Letter ID': 'SCI/RAJ/2024/301',
      'Date of Approval': '2024-03-20',
      'From Date': '2024-04-01',
      'Till Date': '2029-03-31',
      'Remarks': 'Extension for 5 Years by SCI',
    },
    {
      'ID No.': 'SK-201',
      'Centre': 'Jhotwara',
      'Area': 'Jaipur',
      'Designation': 'SK',
      'Status': 'Appointed',
      'Letter ID': 'SCI/RAJ/2014/042',
      'Date of Approval': '2014-03-18',
      'From Date': '2014-04-01',
      'Till Date': '2019-03-31',
      'Remarks': 'Appointed for 5 Years by SCI',
    },
    {
      'ID No.': 'BSK-301',
      'Centre': 'Vaishali Nagar',
      'Area': 'Jaipur',
      'Designation': 'BSK',
      'Status': 'Appointed',
      'Letter ID': 'SCI/RAJ/2024/412',
      'Date of Approval': '2024-05-24',
      'From Date': '2024-06-01',
      'Till Date': '2026-05-31',
      'Remarks': 'Appointed for 2 Years by SCI',
    },
  ];

  const wb = XLSX.utils.book_new();

  const wsDossiers = XLSX.utils.json_to_sheet(dossierSampleRows);
  XLSX.utils.book_append_sheet(wb, wsDossiers, 'Sewadar Dossiers');

  const wsHistory = XLSX.utils.json_to_sheet(historySampleRows);
  XLSX.utils.book_append_sheet(wb, wsHistory, 'Appointment History');

  XLSX.writeFile(wb, 'Sewadar_Bulk_Import_Template.xlsx');
}

// 3. Parse and validate both sheets, grouping multiple history logs under each ID No.
export function parseBulkExcelFile(
  fileBuffer: ArrayBuffer,
  existingIdNos: Set<string>
): ParsedBulkRow[] {
  const wb = XLSX.read(fileBuffer, { type: 'array' });

  const dossierSheetName = wb.SheetNames[0];
  const dossierSheet = wb.Sheets[dossierSheetName];
  const rawDossiers = XLSX.utils.sheet_to_json<Record<string, unknown>>(dossierSheet, {
    defval: '',
  });

  const validRoles: SewaRole[] = ['SK', 'Pathi', 'SR', 'BSK'];
  const validStatuses: HistoryRecord['status'][] = [
    'Appointed',
    'Extension',
    'Completed',
    'Under Review',
  ];

  const historyMap = new Map<string, HistoryRecord[]>();
  const historySheetName =
    wb.SheetNames.find(
      (name) => name.toLowerCase().includes('history') || name.toLowerCase().includes('appointment')
    ) || wb.SheetNames[1];

  if (historySheetName && wb.Sheets[historySheetName]) {
    const rawHistory = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets[historySheetName],
      { defval: '' }
    );

    rawHistory.forEach((hRow, hIdx) => {
      const hIdNo = String(hRow['ID No.'] || hRow['I No.'] || '').trim().toUpperCase();
      if (!hIdNo) return;

      const rawDesig = String(hRow['Designation'] || '').trim() as SewaRole;
      const rawStatus = String(hRow['Status'] || 'Appointed').trim() as HistoryRecord['status'];
      const fromDate =
        String(hRow['From Date'] || '').trim() || new Date().toISOString().split('T')[0];

      const record: HistoryRecord = {
        id: `h-bulk-${Date.now()}-${hIdx}`,
        centre: String(hRow['Centre'] || '').trim(),
        area: String(hRow['Area'] || '').trim(),
        designation: validRoles.includes(rawDesig) ? rawDesig : 'SK',
        status: validStatuses.includes(rawStatus) ? rawStatus : 'Appointed',
        letterId:
          String(hRow['Letter ID'] || '').trim() ||
          `SCI/RAJ/${new Date().getFullYear()}/${100 + hIdx}`,
        dateOfApproval: String(hRow['Date of Approval'] || '').trim() || fromDate,
        fromDate,
        tillDate: String(hRow['Till Date'] || '').trim() || '-',
        remarks: String(hRow['Remarks'] || '').trim() || 'Appointed by SCI',
      };

      const existingList = historyMap.get(hIdNo) || [];
      existingList.push(record);
      historyMap.set(hIdNo, existingList);
    });
  }

  const seenInFile = new Set<string>();

  return rawDossiers.map((row, idx) => {
    const rowNumber = idx + 2;
    const errors: string[] = [];

    const idNo = String(row['ID No.'] || row['I No.'] || '').trim().toUpperCase();
    const name = String(row['Full Name'] || '').trim();
    const satsangPoint = String(row['Satsang Point'] || '').trim() || '-';
    const subCenter = String(row['Sub Center'] || '').trim() || '-';
    const centre = String(row['Centre'] || '').trim();
    const area = String(row['Area'] || '').trim();
    const rawSewa = String(row['Sewa Role'] || '').trim() as SewaRole;
    const joiningDate =
      String(row['Joining Date'] || '').trim() || new Date().toISOString().split('T')[0];

    if (!idNo) errors.push('Missing ID No.');
    if (!name) errors.push('Missing Full Name');
    if (!centre) errors.push('Missing Centre');
    if (!area) errors.push('Missing Area');
    if (!validRoles.includes(rawSewa)) {
      errors.push(`Invalid Sewa Role "${rawSewa}" (must be SK, Pathi, SR, or BSK)`);
    }

    if (idNo && existingIdNos.has(idNo)) {
      errors.push(`Duplicate ID No. (${idNo} already exists in portal)`);
    }
    if (idNo && seenInFile.has(idNo)) {
      errors.push(`Duplicate ID No. (${idNo} repeated in Sheet 1)`);
    }
    if (idNo) seenInFile.add(idNo);

    const sewa: SewaRole = validRoles.includes(rawSewa) ? rawSewa : 'SK';
    const category = sewa === 'BSK' ? 'Baal Satsang' : 'Regular';
    const remarks = String(row['Remarks'] || '').trim() || 'Appointed by SCI';

    let attachedHistory = historyMap.get(idNo) || [];
    if (attachedHistory.length > 0) {
      attachedHistory = attachedHistory.map((h) => ({
        ...h,
        centre: h.centre || centre,
        area: h.area || area,
        designation: h.designation || sewa,
      }));
    } else {
      attachedHistory = [
        {
          id: `h-bulk-${Date.now()}-${idx}`,
          centre,
          area,
          designation: sewa,
          status: 'Appointed',
          letterId:
            String(row['Letter ID'] || '').trim() ||
            `SCI/RAJ/${new Date().getFullYear()}/${100 + idx}`,
          dateOfApproval: String(row['Date of Approval'] || '').trim() || joiningDate,
          fromDate: joiningDate,
          tillDate: String(row['Till Date'] || '').trim() || joiningDate,
          remarks,
        },
      ];
    }

    const parsedData: Omit<Sewadar, 'srNo'> = {
      idNo,
      beasId: String(row['Beas ID'] || '').trim() || '-',
      name,
      gender: (String(row['Gender'] || 'Male').trim() as Sewadar['gender']) || 'Male',
      dob: String(row['DOB'] || '').trim() || '-',
      age: Number(row['Age']) || 0,
      fatherName: String(row['Father Name'] || '').trim() || '-',
      motherName: String(row['Mother Name'] || '').trim() || '-',
      marriageStatus:
        (String(row['Marital Status'] || 'Married').trim() as Sewadar['marriageStatus']) ||
        'Married',
      spouseName: String(row['Spouse Name'] || '').trim(),
      aadharNumber: String(row['Aadhar Number'] || '').trim() || '-',
      address: String(row['Address'] || '').trim() || `${centre}, ${area}`,
      phone: String(row['Phone Number'] || '').trim() || '-',
      email: String(row['Email'] || '').trim() || '-',
      satsangPoint,
      subCenter,
      centre,
      area,
      sewa,
      category,
      initiationDate: String(row['Initiation Date'] || '').trim() || joiningDate,
      status: (String(row['Status'] || 'Active').trim() as Sewadar['status']) || 'Active',
      qualification: String(row['Qualification'] || '').trim() || '-',
      profession: String(row['Profession'] || '').trim() || '-',
      dateOfJoining: joiningDate,
      retirementDate: String(row['Retirement Date'] || '').trim() || '-',
      remarks,
      history: attachedHistory,
    };

    return {
      rowNumber,
      isValid: errors.length === 0,
      errors,
      data: parsedData,
    };
  });
}