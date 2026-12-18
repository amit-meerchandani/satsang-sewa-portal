'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Sewadar, SewaRole, HistoryRecord } from '@/lib/types';
import { getLatestApprovalDate } from '@/data/mockSewadars';
import EditSewadarModal from './EditSewadarModal';
import { getSewadarExpiryInfo } from '@/lib/expiryUtils';
import { validateHistoryEntry } from '@/lib/validation';
import { formatDateDMY, toIsoDate } from '@/lib/dateFormat';
import {
  Plus,
  Minus,
  Edit3,
  PlusCircle,
  History,
  UserCheck,
  Trash2,
  Check,
  X,
  User,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

interface SewadarTableProps {
  data: Sewadar[];
  onDataRefresh: () => void;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100, 200];

export default function SewadarTable({ data, onDataRefresh }: SewadarTableProps) {
  const [expandedSrNos, setExpandedSrNos] = useState<number[]>([]);
  const [editingSewadar, setEditingSewadar] = useState<Sewadar | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const totalItems = data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  // Reset to page 1 when filtered data size or page size changes
  useEffect(() => {
    setCurrentPage(1);
  }, [totalItems, pageSize]);

  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const paginatedData = useMemo(
    () => data.slice(startIndex, endIndex),
    [data, startIndex, endIndex]
  );

  // Add New History Log State
  const [addingHistorySrNo, setAddingHistorySrNo] = useState<number | null>(null);
  const [newLogCentre, setNewLogCentre] = useState('');
  const [newLogArea, setNewLogArea] = useState('');
  const [newLogDesignation, setNewLogDesignation] = useState<SewaRole>('SK');
  const [newLogStatus, setNewLogStatus] = useState<HistoryRecord['status']>('Extension');
  const [newLogLetterId, setNewLogLetterId] = useState('');
  const [newLogApprovalDate, setNewLogApprovalDate] = useState('');
  const [newLogFromDate, setNewLogFromDate] = useState('');
  const [newLogTillDate, setNewLogTillDate] = useState('');
  const [newLogRemarks, setNewLogRemarks] = useState('');

  // Inline Edit History Log State
  const [editingHistoryId, setEditingHistoryId] = useState<string | null>(null);
  const [editLogCentre, setEditLogCentre] = useState('');
  const [editLogArea, setEditLogArea] = useState('');
  const [editLogDesignation, setEditLogDesignation] = useState<SewaRole>('SK');
  const [editLogStatus, setEditLogStatus] = useState<HistoryRecord['status']>('Appointed');
  const [editLogLetterId, setEditLogLetterId] = useState('');
  const [editLogApprovalDate, setEditLogApprovalDate] = useState('');
  const [editLogFromDate, setEditLogFromDate] = useState('');
  const [editLogTillDate, setEditLogTillDate] = useState('');
  const [editLogRemarks, setEditLogRemarks] = useState('');

  const persistSewadarUpdate = async (updatedSewadar: Sewadar) => {
    try {
      const res = await fetch(`/api/sewadars/${updatedSewadar.srNo}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSewadar),
      });
      const responseData = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(responseData.error || 'Failed to save changes to the database.');
        return;
      }
      onDataRefresh();
    } catch {
      alert('Network error while saving changes.');
    }
  };

  const toggleExpand = (srNo: number) => {
    setExpandedSrNos((prev) =>
      prev.includes(srNo) ? prev.filter((id) => id !== srNo) : [...prev, srNo]
    );
  };

  const openAddHistoryForm = (sewadar: Sewadar) => {
    setAddingHistorySrNo(sewadar.srNo);
    setEditingHistoryId(null);
    setNewLogCentre(sewadar.centre);
    setNewLogArea(sewadar.area);
    setNewLogDesignation(sewadar.sewa);
    setNewLogStatus('Extension');
    setNewLogLetterId('');
    const today = new Date().toISOString().split('T')[0];
    setNewLogApprovalDate(today);
    setNewLogFromDate(today);
    setNewLogTillDate('');
    setNewLogRemarks('Extension for 5 Years by SCI');
  };

  const handleSaveNewHistoryLog = async (sewadar: Sewadar) => {
    const newRecord: HistoryRecord = {
      id: `h-${sewadar.srNo}-${Date.now()}`,
      centre: newLogCentre.trim(),
      area: newLogArea.trim(),
      designation: newLogDesignation,
      status: newLogStatus,
      letterId: newLogLetterId.trim() || 'N/A',
      dateOfApproval: newLogApprovalDate || newLogFromDate,
      fromDate: newLogFromDate,
      tillDate: newLogTillDate || '-',
      remarks: newLogRemarks.trim() || 'No remarks',
    };

    const validationError = validateHistoryEntry(newRecord, true);
    if (validationError) {
      alert(validationError);
      return;
    }

    setAddingHistorySrNo(null);
    await persistSewadarUpdate({
      ...sewadar,
      history: [newRecord, ...sewadar.history],
    });
  };

  const startEditHistory = (record: HistoryRecord) => {
    setEditingHistoryId(record.id);
    setAddingHistorySrNo(null);
    setEditLogCentre(record.centre);
    setEditLogArea(record.area);
    setEditLogDesignation(record.designation);
    setEditLogStatus(record.status);
    setEditLogLetterId(record.letterId);
    setEditLogApprovalDate(toIsoDate(record.dateOfApproval || record.fromDate));
    setEditLogFromDate(toIsoDate(record.fromDate));
    setEditLogTillDate(toIsoDate(record.tillDate));
    setEditLogRemarks(record.remarks);
  };

  const handleSaveEditHistory = async (sewadar: Sewadar, historyId: string) => {
    const editedEntry = {
      centre: editLogCentre.trim(),
      area: editLogArea.trim(),
      designation: editLogDesignation,
      status: editLogStatus,
      letterId: editLogLetterId.trim(),
      dateOfApproval: editLogApprovalDate,
      fromDate: editLogFromDate,
      tillDate: editLogTillDate || '-',
      remarks: editLogRemarks.trim(),
    };

    const validationError = validateHistoryEntry(editedEntry, false);
    if (validationError) {
      alert(validationError);
      return;
    }

    const updatedHistory = sewadar.history.map((h) =>
      h.id === historyId
        ? {
            ...h,
            ...editedEntry,
          }
        : h
    );
    setEditingHistoryId(null);
    await persistSewadarUpdate({ ...sewadar, history: updatedHistory });
  };

  const handleDeleteHistory = async (sewadar: Sewadar, historyId: string) => {
    const updatedHistory = sewadar.history.filter((h) => h.id !== historyId);
    await persistSewadarUpdate({ ...sewadar, history: updatedHistory });
  };

  const getStatusBadgeStyle = (status: HistoryRecord['status']) => {
    switch (status) {
      case 'Extension':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Appointed':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Completed':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'Under Review':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (data.length === 0) {
    return (
      <div className="bg-white border border-[#D1D5DB] rounded p-12 text-center shadow-xs">
        <p className="text-sm font-semibold text-[#1F2937]">No matching sewadar records found</p>
        <p className="text-xs text-[#6B7280] mt-1">
          Try clearing your search filters or adding a new record.
        </p>
      </div>
    );
  }

  // Generate compact page numbers with ellipsis
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safeCurrentPage > 3) pages.push('...');
      const start = Math.max(2, safeCurrentPage - 1);
      const end = Math.min(totalPages - 1, safeCurrentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (safeCurrentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <>
      <div className="bg-white border border-[#D1D5DB] rounded shadow-xs overflow-hidden">
        {/* Top Bar: Record Summary + Rows Selector */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-2.5 bg-[#FAFAFA] border-b border-[#D1D5DB] text-xs text-[#374151]">
          <span>
            Showing{' '}
            <span className="font-bold text-[#111827]">
              {totalItems === 0 ? 0 : startIndex + 1}–{endIndex}
            </span>{' '}
            of <span className="font-bold text-[#111827]">{totalItems}</span> records
          </span>

          <div className="flex items-center gap-1.5">
            <label htmlFor="sewadar-page-size" className="text-[#4B5563] font-medium">
              Rows per page:
            </label>
            <select
              id="sewadar-page-size"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-1 rounded border border-[#D1D5DB] bg-white text-[#111827] font-semibold focus:outline-none focus:border-[#7A1315]"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1060px]">
            <thead>
              <tr className="bg-[#ECECEC] border-b border-[#D1D5DB] text-[#1F2937] text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-2.5 w-12 text-center"></th>
                <th className="py-3 px-2.5 w-16">SR NO.</th>
                <th className="py-3 px-2.5 w-28">ID NO.</th>
                <th className="py-3 px-2.5">NAME</th>
                <th className="py-3 px-2.5">SATSANG POINT</th>
                <th className="py-3 px-2.5">SUB CENTER</th>
                <th className="py-3 px-2.5">CENTRE</th>
                <th className="py-3 px-2.5">AREA</th>
                <th className="py-3 px-2.5 w-20 text-center">SEWA</th>
                <th className="py-3 px-2.5 w-36">DATE OF APPROVAL</th>
                <th className="py-3 px-2.5 w-36">VALID TILL</th>
                <th className="py-3 px-2.5 w-20 text-center">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-xs text-[#1F2937]">
              {paginatedData.map((sewadar) => {
                const isExpanded = expandedSrNos.includes(sewadar.srNo);
                const isAddingHistory = addingHistorySrNo === sewadar.srNo;
                const latestApprovalDate = getLatestApprovalDate(sewadar);
                const expiryInfo = getSewadarExpiryInfo(sewadar);

                return (
                  <React.Fragment key={sewadar.srNo}>
                    {/* Main Sewadar Row */}
                    <tr
                      className={`transition-colors hover:bg-[#F9FAFB] ${
                        isExpanded ? 'bg-[#F8EBEB]/40' : 'bg-white'
                      }`}
                    >
                      <td className="py-3 px-2.5 text-center">
                        <button
                          onClick={() => toggleExpand(sewadar.srNo)}
                          aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                          className={`w-6 h-6 inline-flex items-center justify-center rounded border transition-colors ${
                            isExpanded
                              ? 'bg-[#7A1315] text-white border-[#7A1315]'
                              : 'bg-white text-[#4B5563] border-[#D1D5DB] hover:border-[#7A1315] hover:text-[#7A1315]'
                          }`}
                        >
                          {isExpanded ? <Minus size={13} /> : <Plus size={13} />}
                        </button>
                      </td>

                      <td className="py-3 px-2.5 font-medium text-[#4B5563]">{sewadar.srNo}</td>
                      <td className="py-3 px-2.5 font-bold text-[#7A1315]">{sewadar.idNo}</td>
                      <td className="py-3 px-2.5 font-bold text-[#111827]">{sewadar.name}</td>
                      <td className="py-3 px-2.5 text-[#374151]">{sewadar.satsangPoint || '-'}</td>
                      <td className="py-3 px-2.5 text-[#374151]">{sewadar.subCenter || '-'}</td>
                      <td className="py-3 px-2.5 font-medium text-[#374151]">{sewadar.centre}</td>
                      <td className="py-3 px-2.5 text-[#374151]">{sewadar.area}</td>
                      <td className="py-3 px-2.5 text-center">
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/25">
                          {sewadar.sewa}
                        </span>
                      </td>
                      <td className="py-3 px-2.5 font-semibold text-[#1F2937]">
                        {formatDateDMY(latestApprovalDate)}
                      </td>
                      <td className="py-3 px-2.5">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-[#1F2937]">
                            {formatDateDMY(expiryInfo.tillDate)}
                          </span>
                          {expiryInfo.status === 'EXPIRED' && (
                            <span className="inline-block w-fit px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              {expiryInfo.label}
                            </span>
                          )}
                          {expiryInfo.status === 'EXPIRING_SOON' && (
                            <span className="inline-block w-fit px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              {expiryInfo.label}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-2.5 text-center">
                        <button
                          onClick={() => setEditingSewadar(sewadar)}
                          title="Edit Sewadar Details"
                          className="p-1.5 rounded text-[#4B5563] hover:text-[#7A1315] hover:bg-[#F8EBEB] transition-colors"
                        >
                          <Edit3 size={15} />
                        </button>
                      </td>
                    </tr>

                    {/* Expanded Accordion Section */}
                    {isExpanded && (
                      <tr className="bg-[#F6F6F6]">
                        <td colSpan={12} className="p-2.5 sm:p-5 border-b border-[#D1D5DB]">
                          <div className="space-y-4">
                            {/* TOP SECTION: 75% Personal Details (with Photo) & 25% Sewa Details */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                              {/* LEFT 75% (9/12 columns): Personal & Contact Details */}
                              <div className="lg:col-span-9 bg-white border border-[#D1D5DB] rounded-lg p-3.5 sm:p-5 shadow-2xs flex flex-col">
                                <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#E5E7EB]">
                                  <UserCheck size={16} className="text-[#7A1315] flex-shrink-0" />
                                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A1315] leading-snug">
                                    Personal & Contact Dossier — {sewadar.name} ({sewadar.beasId || 'No Beas ID'})
                                  </h4>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-start">
                                  {/* Compact Photo Box */}
                                  <div className="flex-shrink-0 flex flex-row sm:flex-col items-center justify-start sm:justify-center gap-4 sm:gap-0 w-full sm:w-36 bg-[#F9FAFB] border-2 border-dashed border-[#D1D5DB] rounded-lg p-3 text-left sm:text-center">
                                    {sewadar.photoUrl ? (
                                      <img
                                        src={sewadar.photoUrl}
                                        alt={sewadar.name}
                                        className="w-20 h-24 sm:w-24 sm:h-28 object-cover rounded border border-[#D1D5DB] flex-shrink-0"
                                      />
                                    ) : (
                                      <div className="w-20 h-24 sm:w-24 sm:h-28 rounded bg-[#EFEFEF] border border-[#E5E7EB] flex flex-col items-center justify-center text-[#6B7280] flex-shrink-0">
                                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-[#D1D5DB] flex items-center justify-center mb-1 sm:mb-1.5 text-[#7A1315]">
                                          <User size={18} />
                                        </div>
                                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#4B5563]">
                                          Photo
                                        </span>
                                        <span className="text-[9px] text-[#6B7280] mt-0.5">
                                          Not Uploaded
                                        </span>
                                      </div>
                                    )}

                                    <div className="flex flex-col items-start sm:items-center">
                                      <span className="sm:mt-2.5 text-[10px] font-bold text-[#7A1315] bg-[#F8EBEB] px-2.5 py-0.5 rounded border border-[#7A1315]/20">
                                        {sewadar.idNo}
                                      </span>
                                      <span className="sm:hidden text-xs font-bold text-[#111827] mt-1.5">
                                        {sewadar.name}
                                      </span>
                                      <span className="sm:hidden text-[11px] text-[#6B7280] mt-0.5">
                                        {sewadar.centre}, {sewadar.area}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Tight 3x3 Details Grid */}
                                  <div className="w-full flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-xs">
                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Name & Beas ID
                                      </span>
                                      <p className="font-bold text-[#111827] mt-1">
                                        {sewadar.name}{' '}
                                        <span className="text-[#7A1315] font-semibold">
                                          ({sewadar.beasId || 'N/A'})
                                        </span>
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Gender
                                      </span>
                                      <p className="font-semibold text-[#111827] mt-1">
                                        {sewadar.gender || '-'}
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        DOB & Age
                                      </span>
                                      <p className="font-semibold text-[#111827] mt-1">
                                        {formatDateDMY(sewadar.dob)}{' '}
                                        {sewadar.age ? (
                                          <span className="text-[#4B5563] font-medium">
                                            ({sewadar.age} yrs)
                                          </span>
                                        ) : null}
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Father Name
                                      </span>
                                      <p className="font-semibold text-[#111827] mt-1">
                                        {sewadar.fatherName || '-'}
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Mother Name
                                      </span>
                                      <p className="font-semibold text-[#111827] mt-1">
                                        {sewadar.motherName || '-'}
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Marital Status & Spouse
                                      </span>
                                      <p className="font-semibold text-[#111827] mt-1">
                                        {sewadar.marriageStatus || '-'}
                                        {sewadar.spouseName ? ` (${sewadar.spouseName})` : ''}
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Aadhar Number
                                      </span>
                                      <p className="font-mono font-semibold text-[#111827] mt-1">
                                        {sewadar.aadharNumber || '-'}
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Phone Number
                                      </span>
                                      <p className="font-semibold text-[#111827] mt-1">
                                        {sewadar.phone || '-'}
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Email Address
                                      </span>
                                      <p className="font-semibold text-[#111827] mt-1 break-all">
                                        {sewadar.email || '-'}
                                      </p>
                                    </div>

                                    <div className="sm:col-span-3 p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Residential Address
                                      </span>
                                      <p className="font-semibold text-[#111827] mt-1">
                                        {sewadar.address || '-'}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* RIGHT 25% (3/12 columns): Sewa & Status */}
                              <div className="lg:col-span-3 bg-white border border-[#D1D5DB] rounded-lg p-3.5 sm:p-5 shadow-2xs flex flex-col">
                                <div className="flex items-center gap-2 pb-3 mb-4 border-b border-[#E5E7EB]">
                                  <span className="text-sm">📖</span>
                                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A1315]">
                                    Sewa & Status
                                  </h4>
                                </div>

                                <div className="space-y-2.5 text-xs">
                                  <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                    <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                      Initiation Date
                                    </span>
                                    <p className="font-bold text-[#111827] mt-0.5">
                                      {formatDateDMY(sewadar.initiationDate)}
                                    </p>
                                  </div>

                                  <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB] flex items-center justify-between">
                                    <div>
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Current Status
                                      </span>
                                      <p className="font-bold text-[#111827] mt-0.5">
                                        {sewadar.status || 'Active'}
                                      </p>
                                    </div>
                                    <span
                                      className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                                        (sewadar.status || 'Active') === 'Active'
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                          : 'bg-amber-50 text-amber-800 border-amber-200'
                                      }`}
                                    >
                                      {sewadar.status || 'Active'}
                                    </span>
                                  </div>

                                  <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                    <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                      Qualification
                                    </span>
                                    <p className="font-semibold text-[#111827] mt-0.5">
                                      {sewadar.qualification || '-'}
                                    </p>
                                  </div>

                                  <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                    <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                      Profession
                                    </span>
                                    <p className="font-semibold text-[#111827] mt-0.5">
                                      {sewadar.profession || '-'}
                                    </p>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2">
                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Joining Date
                                      </span>
                                      <p className="font-bold text-[#111827] mt-0.5">
                                        {formatDateDMY(sewadar.dateOfJoining)}
                                      </p>
                                    </div>
                                    <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                      <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                        Retirement Date
                                      </span>
                                      <p className="font-bold text-[#111827] mt-0.5">
                                        {formatDateDMY(sewadar.retirementDate)}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="p-2.5 rounded bg-[#FAFAFA] border border-[#E5E7EB]">
                                    <span className="text-[10px] font-bold uppercase text-[#4B5563] block">
                                      Remarks
                                    </span>
                                    <p className="text-[#1F2937] font-medium italic mt-0.5">
                                      &ldquo;{sewadar.remarks || 'No remarks'}&rdquo;
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* LOWER SECTION: Full Width History & Appointment Logs */}
                            <div className="bg-white border border-[#D1D5DB] rounded-lg p-3.5 sm:p-5 shadow-2xs">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E5E7EB]">
                                <div className="flex items-center gap-2">
                                  <History size={16} className="text-[#7A1315]" />
                                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A1315]">
                                    History & Appointment Logs ({sewadar.history.length})
                                  </h4>
                                </div>

                                <button
                                  onClick={() => openAddHistoryForm(sewadar)}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold bg-[#F8EBEB] text-[#7A1315] hover:bg-[#7A1315] hover:text-white border border-[#7A1315]/25 transition-colors self-start sm:self-auto"
                                >
                                  <PlusCircle size={13} />
                                  <span>+ Add Appointment / Extension</span>
                                </button>
                              </div>

                              {/* Add New Log Form */}
                              {isAddingHistory && (
                                <div className="mb-4 p-4 rounded-md bg-[#FAFAFA] border border-[#7A1315]/40 space-y-3">
                                  <p className="text-xs font-bold text-[#7A1315] uppercase tracking-wider">
                                    New Appointment / Extension Entry
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                                    <div>
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        Center *
                                      </label>
                                      <input
                                        type="text"
                                        value={newLogCentre}
                                        onChange={(e) => setNewLogCentre(e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        Area *
                                      </label>
                                      <input
                                        type="text"
                                        value={newLogArea}
                                        onChange={(e) => setNewLogArea(e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        Designation
                                      </label>
                                      <select
                                        value={newLogDesignation}
                                        onChange={(e) =>
                                          setNewLogDesignation(e.target.value as SewaRole)
                                        }
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      >
                                        <option value="SK">SK</option>
                                        <option value="SR">SR</option>
                                        <option value="Pathi">Pathi</option>
                                        <option value="BSK">BSK</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        Status
                                      </label>
                                      <select
                                        value={newLogStatus}
                                        onChange={(e) =>
                                          setNewLogStatus(e.target.value as HistoryRecord['status'])
                                        }
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      >
                                        <option value="Appointed">Appointed</option>
                                        <option value="Extension">Extension</option>
                                        <option value="Completed">Completed</option>
                                        <option value="Under Review">Under Review</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        Letter ID
                                      </label>
                                      <input
                                        type="text"
                                        placeholder="SCI/RAJ/2026/..."
                                        value={newLogLetterId}
                                        onChange={(e) => setNewLogLetterId(e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        Date of Approval *
                                      </label>
                                      <input
                                        type="date"
                                        value={newLogApprovalDate}
                                        onChange={(e) => setNewLogApprovalDate(e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        From *
                                      </label>
                                      <input
                                        type="date"
                                        value={newLogFromDate}
                                        onChange={(e) => setNewLogFromDate(e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        Till *
                                      </label>
                                      <input
                                        type="date"
                                        min={newLogFromDate || undefined}
                                        value={newLogTillDate}
                                        onChange={(e) => setNewLogTillDate(e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      />
                                    </div>
                                    <div className="sm:col-span-4">
                                      <label className="block font-bold text-[#1F2937] mb-1">
                                        Remarks
                                      </label>
                                      <input
                                        type="text"
                                        placeholder="e.g. Extension for 5 Years by SCI"
                                        value={newLogRemarks}
                                        onChange={(e) => setNewLogRemarks(e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-[#D1D5DB] rounded bg-white text-[#111827] font-medium"
                                      />
                                    </div>
                                  </div>
                                  <div className="flex justify-end gap-2 pt-2">
                                    <button
                                      onClick={() => setAddingHistorySrNo(null)}
                                      className="px-3 py-1.5 text-xs font-semibold rounded border border-[#D1D5DB] text-[#374151] bg-white hover:bg-[#ECECEC]"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      onClick={() => handleSaveNewHistoryLog(sewadar)}
                                      className="px-3.5 py-1.5 text-xs font-bold rounded bg-[#7A1315] text-white hover:bg-[#630F11]"
                                    >
                                      Save Log
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* History Table */}
                              <div className="overflow-x-auto border border-[#E5E7EB] rounded">
                                <table className="w-full text-left border-collapse text-xs min-w-[920px]">
                                  <thead>
                                    <tr className="bg-[#ECECEC] border-b border-[#D1D5DB] text-[#111827] text-[11px] font-bold uppercase tracking-wider">
                                      <th className="py-2.5 px-3">Center</th>
                                      <th className="py-2.5 px-3">Area</th>
                                      <th className="py-2.5 px-3">Designation</th>
                                      <th className="py-2.5 px-3">Status</th>
                                      <th className="py-2.5 px-3">Letter ID</th>
                                      <th className="py-2.5 px-3">Date of Approval</th>
                                      <th className="py-2.5 px-3">From</th>
                                      <th className="py-2.5 px-3">Till</th>
                                      <th className="py-2.5 px-3">Remarks</th>
                                      <th className="py-2.5 px-3 text-center w-20">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E5E7EB]">
                                    {sewadar.history.map((record) => {
                                      const isEditingRow = editingHistoryId === record.id;

                                      if (isEditingRow) {
                                        return (
                                          <tr key={record.id} className="bg-[#FFFBEB]">
                                            <td className="py-2 px-2">
                                              <input
                                                type="text"
                                                value={editLogCentre}
                                                onChange={(e) => setEditLogCentre(e.target.value)}
                                                className="w-24 px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              />
                                            </td>
                                            <td className="py-2 px-2">
                                              <input
                                                type="text"
                                                value={editLogArea}
                                                onChange={(e) => setEditLogArea(e.target.value)}
                                                className="w-24 px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              />
                                            </td>
                                            <td className="py-2 px-2">
                                              <select
                                                value={editLogDesignation}
                                                onChange={(e) =>
                                                  setEditLogDesignation(e.target.value as SewaRole)
                                                }
                                                className="px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              >
                                                <option value="SK">SK</option>
                                                <option value="SR">SR</option>
                                                <option value="Pathi">Pathi</option>
                                                <option value="BSK">BSK</option>
                                              </select>
                                            </td>
                                            <td className="py-2 px-2">
                                              <select
                                                value={editLogStatus}
                                                onChange={(e) =>
                                                  setEditLogStatus(
                                                    e.target.value as HistoryRecord['status']
                                                  )
                                                }
                                                className="px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              >
                                                <option value="Appointed">Appointed</option>
                                                <option value="Extension">Extension</option>
                                                <option value="Completed">Completed</option>
                                                <option value="Under Review">Under Review</option>
                                              </select>
                                            </td>
                                            <td className="py-2 px-2">
                                              <input
                                                type="text"
                                                value={editLogLetterId}
                                                onChange={(e) => setEditLogLetterId(e.target.value)}
                                                className="w-28 px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              />
                                            </td>
                                            <td className="py-2 px-2">
                                              <input
                                                type="date"
                                                value={editLogApprovalDate}
                                                onChange={(e) =>
                                                  setEditLogApprovalDate(e.target.value)
                                                }
                                                className="px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              />
                                            </td>
                                            <td className="py-2 px-2">
                                              <input
                                                type="date"
                                                value={editLogFromDate}
                                                onChange={(e) => setEditLogFromDate(e.target.value)}
                                                className="px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              />
                                            </td>
                                            <td className="py-2 px-2">
                                              <input
                                                type="date"
                                                min={editLogFromDate || undefined}
                                                value={editLogTillDate}
                                                onChange={(e) => setEditLogTillDate(e.target.value)}
                                                className="px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              />
                                            </td>
                                            <td className="py-2 px-2">
                                              <input
                                                type="text"
                                                value={editLogRemarks}
                                                onChange={(e) => setEditLogRemarks(e.target.value)}
                                                className="w-full min-w-[140px] px-1.5 py-1 border border-[#D1D5DB] rounded text-xs text-[#111827] bg-white font-medium"
                                              />
                                            </td>
                                            <td className="py-2 px-2 text-center">
                                              <div className="flex items-center justify-center gap-1">
                                                <button
                                                  onClick={() =>
                                                    handleSaveEditHistory(sewadar, record.id)
                                                  }
                                                  title="Save Changes"
                                                  className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                                                >
                                                  <Check size={13} />
                                                </button>
                                                <button
                                                  onClick={() => setEditingHistoryId(null)}
                                                  title="Cancel"
                                                  className="p-1 rounded bg-gray-200 text-gray-800 hover:bg-gray-300"
                                                >
                                                  <X size={13} />
                                                </button>
                                              </div>
                                            </td>
                                          </tr>
                                        );
                                      }

                                      return (
                                        <tr key={record.id} className="hover:bg-[#FAFAFA]">
                                          <td className="py-2.5 px-3 font-semibold text-[#111827]">
                                            {record.centre}
                                          </td>
                                          <td className="py-2.5 px-3 font-medium text-[#1F2937]">
                                            {record.area}
                                          </td>
                                          <td className="py-2.5 px-3">
                                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/20">
                                              {record.designation}
                                            </span>
                                          </td>
                                          <td className="py-2.5 px-3">
                                            <span
                                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${getStatusBadgeStyle(
                                                record.status
                                              )}`}
                                            >
                                              {record.status}
                                            </span>
                                          </td>
                                          <td className="py-2.5 px-3 font-mono font-semibold text-[#111827]">
                                            {record.letterId}
                                          </td>
                                          <td className="py-2.5 px-3 font-bold text-[#7A1315]">
                                            {formatDateDMY(record.dateOfApproval || record.fromDate)}
                                          </td>
                                          <td className="py-2.5 px-3 font-semibold text-[#111827]">
                                            {formatDateDMY(record.fromDate)}
                                          </td>
                                          <td className="py-2.5 px-3 font-semibold text-[#111827]">
                                            {formatDateDMY(record.tillDate)}
                                          </td>
                                          <td className="py-2.5 px-3 font-medium text-[#1F2937]">
                                            {record.remarks}
                                          </td>
                                          <td className="py-2.5 px-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                              <button
                                                onClick={() => startEditHistory(record)}
                                                title="Edit Row"
                                                className="p-1 rounded text-[#374151] hover:text-[#7A1315] hover:bg-[#F8EBEB] transition-colors"
                                              >
                                                <Edit3 size={14} />
                                              </button>
                                              <button
                                                onClick={() =>
                                                  handleDeleteHistory(sewadar, record.id)
                                                }
                                                title="Delete Row"
                                                className="p-1 rounded text-[#374151] hover:text-red-700 hover:bg-red-50 transition-colors"
                                              >
                                                <Trash2 size={14} />
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}

                                    {sewadar.history.length === 0 && (
                                      <tr>
                                        <td
                                          colSpan={10}
                                          className="py-4 text-center text-[#4B5563] font-medium"
                                        >
                                          No appointment or extension records logged yet.
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bottom Bar: Centered Pagination Controls */}
        <div className="flex items-center justify-center px-4 py-3 bg-[#FAFAFA] border-t border-[#D1D5DB] text-xs text-[#374151]">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={safeCurrentPage === 1}
              title="First Page"
              className="p-1.5 rounded border border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#ECECEC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronsLeft size={14} />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              title="Previous Page"
              className="p-1.5 rounded border border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#ECECEC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={14} />
            </button>

            {getPageNumbers().map((page, idx) =>
              page === '...' ? (
                <span key={`ellipsis-${idx}`} className="px-2 py-1 text-[#6B7280] font-semibold">
                  …
                </span>
              ) : (
                <button
                  key={page}
                  onClick={() => setCurrentPage(Number(page))}
                  className={`min-w-[28px] h-7 px-2 rounded border text-xs font-bold transition-colors ${
                    safeCurrentPage === page
                      ? 'bg-[#7A1315] text-white border-[#7A1315]'
                      : 'bg-white text-[#374151] border-[#D1D5DB] hover:bg-[#F8EBEB] hover:text-[#7A1315] hover:border-[#7A1315]/40'
                  }`}
                >
                  {page}
                </button>
              )
            )}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              title="Next Page"
              className="p-1.5 rounded border border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#ECECEC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={14} />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={safeCurrentPage === totalPages}
              title="Last Page"
              className="p-1.5 rounded border border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#ECECEC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Sewadar Modal */}
      {editingSewadar && (
        <EditSewadarModal
          sewadar={editingSewadar}
          isOpen={Boolean(editingSewadar)}
          onClose={() => setEditingSewadar(null)}
          onSave={(updated) => persistSewadarUpdate(updated)}
        />
      )}
    </>
  );
}