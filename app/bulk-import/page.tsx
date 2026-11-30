'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  downloadBulkImportTemplate,
  parseBulkExcelFile,
  ParsedBulkRow,
} from '@/lib/exportToExcel';
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  X,
  Info,
  Trash2,
} from 'lucide-react';

export default function BulkImportPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedBulkRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isImported, setIsImported] = useState(false);
  const [importedCount, setImportedCount] = useState(0);

  const processExcelFile = async (file: File) => {
    setFileName(file.name);
    setIsImported(false);

    const [buffer, res] = await Promise.all([
      file.arrayBuffer(),
      fetch('/api/sewadars', { cache: 'no-store' }),
    ]);

    const existingRecords: Array<{ idNo: string }> = res.ok ? await res.json() : [];
    const existingIdNos = new Set(existingRecords.map((s) => s.idNo.toUpperCase()));

    const results = parseBulkExcelFile(buffer, existingIdNos);
    setParsedRows(results);
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processExcelFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const lowerName = file.name.toLowerCase();
    if (!validExtensions.some((ext) => lowerName.endsWith(ext))) {
      alert('Please upload a valid .xlsx, .xls, or .csv file.');
      return;
    }

    await processExcelFile(file);
  };

  const handleClear = () => {
    setFileName('');
    setParsedRows([]);
    setIsImported(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validRows = parsedRows.filter((r) => r.isValid);
  const invalidRows = parsedRows.filter((r) => !r.isValid);

  const handleConfirmImport = async () => {
    if (validRows.length === 0 || isImporting) return;
    setIsImporting(true);

    try {
      const res = await fetch('/api/sewadars/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: validRows.map((r) => r.data) }),
      });

      const result = await res.json();
      if (!res.ok) {
        alert(result.error || 'Bulk import failed.');
        setIsImporting(false);
        return;
      }

      setImportedCount(result.imported);
      setIsImported(true);

      setTimeout(() => {
        router.push('/');
      }, 1200);
    } catch {
      alert('Network error during bulk import.');
      setIsImporting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-6 space-y-6">
      {/* Success Alert Banner */}
      {isImported && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-2xs">
          <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
          <span>
            Successfully imported <strong>{importedCount}</strong> sewadar record
            {importedCount !== 1 ? 's' : ''} to database! Redirecting to dashboard...
          </span>
        </div>
      )}

      {/* CENTERED BULK IMPORT CARD */}
      <div className="max-w-2xl mx-auto bg-white border border-[#D1D5DB] rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 pt-6 pb-4 flex items-start justify-between">
          <div>
            <h1 className="text-lg font-bold text-[#1F2937]">Bulk Import</h1>
            <p className="text-xs text-[#6B7280] mt-1">
              Upload Excel spreadsheet to import sewadar dossiers and appointment logs.
            </p>
          </div>

          <Link
            href="/"
            title="Close and return to Dashboard"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            <X size={18} />
          </Link>
        </div>

        <div className="px-6 pb-6 space-y-5">
          {/* Dashed Drag & Drop Area */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`rounded-lg border-2 border-dashed px-6 py-10 text-center transition-all ${
              isDragging
                ? 'border-[#7A1315] bg-[#F8EBEB]/60'
                : fileName
                ? 'border-[#7A1315]/60 bg-[#F8EBEB]/25'
                : 'border-[#7A1315]/40 bg-[#FAFAFA] hover:border-[#7A1315] hover:bg-[#F8EBEB]/20'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileInputChange}
              className="hidden"
              id="bulk-excel-dropzone"
            />

            {!fileName ? (
              <div className="flex flex-col items-center justify-center space-y-3">
                <p className="text-sm font-bold text-[#1F2937]">
                  Drag Excel or CSV file to import
                </p>

                <label
                  htmlFor="bulk-excel-dropzone"
                  className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold bg-[#7A1315] text-white hover:bg-[#630F11] shadow-xs transition-colors"
                >
                  <Upload size={14} />
                  <span>Browse Files</span>
                </label>

                <p className="text-[11px] text-[#6B7280] pt-1">
                  Max file size: 25MB. Supported file types:{' '}
                  <span className="font-semibold text-[#374151]">.xlsx, .xls, .csv</span>
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="w-11 h-11 rounded-full bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/20 flex items-center justify-center">
                  <FileSpreadsheet size={22} />
                </div>

                <div>
                  <p className="text-sm font-bold text-[#111827]">{fileName}</p>
                  <p className="text-xs text-[#4B5563] mt-0.5">
                    {parsedRows.length} row{parsedRows.length !== 1 ? 's' : ''} detected &bull;{' '}
                    <span className="text-emerald-700 font-bold">{validRows.length} valid</span>
                    {invalidRows.length > 0 && (
                      <>
                        {' '}
                        &bull;{' '}
                        <span className="text-rose-700 font-bold">
                          {invalidRows.length} with errors
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <label
                    htmlFor="bulk-excel-dropzone"
                    className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#ECECEC] transition-colors"
                  >
                    <Upload size={13} />
                    <span>Replace File</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
                  >
                    <Trash2 size={13} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#E5E7EB] w-full" />
            <span className="bg-white px-3 text-[10px] font-bold uppercase tracking-widest text-[#9CA3AF]">
              OR
            </span>
            <div className="border-t border-[#E5E7EB] w-full" />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-1.5">
              Need the Standard Format?
            </label>
            <div className="flex items-center justify-between gap-2 p-1.5 pl-3 rounded-md bg-[#F9FAFB] border border-[#E5E7EB]">
              <span className="text-xs text-[#4B5563] truncate">
                Sewadar_Bulk_Import_Template.xlsx{' '}
                <span className="text-[#9CA3AF]">(2 Sheets: Dossiers + History)</span>
              </span>
              <button
                type="button"
                onClick={downloadBulkImportTemplate}
                className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold bg-white text-[#107C41] border border-[#D1D5DB] hover:bg-[#107C41] hover:text-white hover:border-[#107C41] transition-colors shadow-2xs"
              >
                <Download size={13} />
                <span>Download Template</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#FAFAFA] border-t border-[#E5E7EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280]">
            <Info size={14} className="text-[#7A1315]" />
            <span>
              Link multiple history rows using <strong className="text-[#374151]">ID No.</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="px-4 py-2 rounded-md border border-[#D1D5DB] text-xs font-semibold text-[#374151] bg-white hover:bg-[#ECECEC] transition-colors"
            >
              Cancel
            </Link>

            <button
              type="button"
              disabled={validRows.length === 0 || isImporting || isImported}
              onClick={handleConfirmImport}
              className="px-5 py-2 rounded-md text-xs font-bold bg-[#7A1315] text-white hover:bg-[#630F11] disabled:opacity-40 disabled:cursor-not-allowed shadow-xs transition-colors"
            >
              {isImporting
                ? 'Importing...'
                : `Import${validRows.length > 0 ? ` (${validRows.length})` : ''}`}
            </button>
          </div>
        </div>
      </div>

      {/* VALIDATION & PREVIEW TABLE */}
      {parsedRows.length > 0 && (
        <div className="bg-white border border-[#D1D5DB] rounded-lg shadow-xs overflow-hidden">
          <div className="px-5 py-3 bg-[#FAFAFA] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A1315]">
              Preview & Row Validation ({parsedRows.length} Total)
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                Ready: {validRows.length}
              </span>
              {invalidRows.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 font-bold">
                  Errors: {invalidRows.length}
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[780px]">
              <thead>
                <tr className="bg-[#ECECEC] border-b border-[#D1D5DB] text-[#1F2937] font-bold uppercase">
                  <th className="py-2.5 px-3">Row</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">ID No.</th>
                  <th className="py-2.5 px-3">Full Name</th>
                  <th className="py-2.5 px-3">Centre</th>
                  <th className="py-2.5 px-3">Area</th>
                  <th className="py-2.5 px-3">Sewa</th>
                  <th className="py-2.5 px-3">Joining Date</th>
                  <th className="py-2.5 px-3">History Logs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {parsedRows.map((row) => (
                  <tr
                    key={row.rowNumber}
                    className={row.isValid ? 'hover:bg-[#F9FAFB]' : 'bg-rose-50/50'}
                  >
                    <td className="py-2.5 px-3 font-semibold text-[#4B5563]">
                      #{row.rowNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      {row.isValid ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle2 size={14} /> Ready
                        </span>
                      ) : (
                        <div className="text-rose-700 font-semibold flex items-start gap-1">
                          <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                          <span>{row.errors.join('; ')}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#7A1315]">{row.data.idNo || '-'}</td>
                    <td className="py-2.5 px-3 font-bold text-[#111827]">{row.data.name || '-'}</td>
                    <td className="py-2.5 px-3 text-[#374151]">{row.data.centre || '-'}</td>
                    <td className="py-2.5 px-3 text-[#374151]">{row.data.area || '-'}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded font-bold bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/20">
                        {row.data.sewa}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#374151]">{row.data.dateOfJoining}</td>
                    <td className="py-2.5 px-3 font-semibold text-[#374151]">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                        {row.data.history.length} log{row.data.history.length !== 1 ? 's' : ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}