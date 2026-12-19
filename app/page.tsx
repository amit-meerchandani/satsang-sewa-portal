'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Sewadar } from '@/lib/types';
import { getLatestApprovalDate } from '@/data/mockSewadars';
import { getSewadarExpiryInfo } from '@/lib/expiryUtils';
import SewaTabs, { DashboardTab } from '@/components/dashboard/SewaTabs';
import SewadarTable from '@/components/dashboard/SewadarTable';
import { exportSewadarsToExcel } from '@/lib/exportToExcel';
import {
  Search,
  RotateCcw,
  Filter,
  SlidersHorizontal,
  FileDown,
  Loader2,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function DashboardPage() {
  const [regularSewadars, setRegularSewadars] = useState<Sewadar[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [activeTab, setActiveTab] = useState<DashboardTab>('ALL');

  // Filter States
  const [query, setQuery] = useState('');
  const [selectedCentre, setSelectedCentre] = useState<string>('ALL');
  const [selectedArea, setSelectedArea] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expiryFilter, setExpiryFilter] = useState<'ALL' | 'EXPIRING_SOON' | 'EXPIRED'>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(true);

  const fetchSewadars = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');
      const res = await fetch('/api/sewadars?category=Regular', { cache: 'no-store' });
      const payload = await res.json().catch(() => null);

      if (!res.ok) {
        const message =
          payload?.error || `Failed to load records (${res.status})`;
        throw new Error(message);
      }

      setRegularSewadars(Array.isArray(payload) ? payload : []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load records';
      console.error('Dashboard fetchSewadars error:', message);
      setError(message);
      setRegularSewadars([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSewadars();
  }, [fetchSewadars]);

  // Counts for the 4 Sewa tab buttons
  const counts = useMemo(() => {
    return {
      all: regularSewadars.length,
      sk: regularSewadars.filter((s) => s.sewa === 'SK').length,
      pathi: regularSewadars.filter((s) => s.sewa === 'Pathi').length,
      sr: regularSewadars.filter((s) => s.sewa === 'SR').length,
    };
  }, [regularSewadars]);

  // Counts for Renewal & Expiry summary strip
  const expiryCounts = useMemo(() => {
    let expired = 0;
    let expiringSoon = 0;
    let active = 0;
    for (const item of regularSewadars) {
      const info = getSewadarExpiryInfo(item);
      if (info.status === 'EXPIRED') expired++;
      else if (info.status === 'EXPIRING_SOON') expiringSoon++;
      else if (info.status === 'ACTIVE') active++;
    }
    return { expired, expiringSoon, active };
  }, [regularSewadars]);

  const centres = useMemo(() => {
    return Array.from(new Set(regularSewadars.map((s) => s.centre)));
  }, [regularSewadars]);

  const areas = useMemo(() => {
    return Array.from(new Set(regularSewadars.map((s) => s.area)));
  }, [regularSewadars]);

  const filteredData = useMemo(() => {
    return regularSewadars.filter((item) => {
      if (activeTab !== 'ALL' && item.sewa !== activeTab) {
        return false;
      }
      if (expiryFilter !== 'ALL') {
        const info = getSewadarExpiryInfo(item);
        if (info.status !== expiryFilter) return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase().trim();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesIdNo = item.idNo.toLowerCase().includes(q);
        if (!matchesName && !matchesIdNo) return false;
      }
      if (selectedCentre !== 'ALL' && item.centre !== selectedCentre) {
        return false;
      }
      if (selectedArea !== 'ALL' && item.area !== selectedArea) {
        return false;
      }
      const approvalDate = getLatestApprovalDate(item);
      if (dateFrom && approvalDate < dateFrom) {
        return false;
      }
      if (dateTo && approvalDate > dateTo) {
        return false;
      }
      return true;
    });
  }, [regularSewadars, activeTab, expiryFilter, query, selectedCentre, selectedArea, dateFrom, dateTo]);

  const handleResetFilters = () => {
    setQuery('');
    setSelectedCentre('ALL');
    setSelectedArea('ALL');
    setDateFrom('');
    setDateTo('');
    setExpiryFilter('ALL');
  };

  const isAnyFilterActive = Boolean(
    query ||
      selectedCentre !== 'ALL' ||
      selectedArea !== 'ALL' ||
      dateFrom ||
      dateTo ||
      expiryFilter !== 'ALL'
  );

  const handleExport = () => {
    const roleLabel = activeTab === 'ALL' ? 'All_Sewadars' : `${activeTab}_Records`;
    const expirySuffix = expiryFilter !== 'ALL' ? `_${expiryFilter}` : '';
    exportSewadarsToExcel(filteredData, `Satsang_${roleLabel}${expirySuffix}`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Section & 4 Sewa Buttons */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-[#D1D5DB]">
        <div>
          <h1 className="text-xl font-bold text-[#1F2937]">Dashboard</h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Maintain Satsang Karta (SK), Pathi, and Satsang Readers (SR) records
          </p>
        </div>

        {/* 4 Header Buttons: All Sewadars, SK, Pathi, SR */}
        <SewaTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          counts={counts}
        />
      </div>

      {/* API Error Alert */}
      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 text-xs text-rose-700">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={16} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchSewadars}
            className="px-3 py-1 rounded bg-white border border-rose-300 text-rose-700 font-semibold hover:bg-rose-100 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Renewal & Expiry Tracking Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setExpiryFilter(expiryFilter === 'EXPIRED' ? 'ALL' : 'EXPIRED')}
          className={`p-3.5 rounded-lg border text-left transition-all flex items-center justify-between ${
            expiryFilter === 'EXPIRED'
              ? 'bg-rose-50 border-rose-500 ring-1 ring-rose-500'
              : 'bg-white border-[#D1D5DB] hover:border-rose-300'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
              Expired / Renewal Overdue
            </p>
            <p className="text-xl font-extrabold text-[#111827] mt-0.5">{expiryCounts.expired}</p>
            <p className="text-[11px] text-[#6B7280] mt-0.5">
              {expiryFilter === 'EXPIRED' ? 'Click to show all' : 'Click to filter overdue'}
            </p>
          </div>
          <span className="p-2.5 rounded-full bg-rose-100 text-rose-700">
            <AlertTriangle size={18} />
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setExpiryFilter(expiryFilter === 'EXPIRING_SOON' ? 'ALL' : 'EXPIRING_SOON')
          }
          className={`p-3.5 rounded-lg border text-left transition-all flex items-center justify-between ${
            expiryFilter === 'EXPIRING_SOON'
              ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-500'
              : 'bg-white border-[#D1D5DB] hover:border-amber-300'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Expiring in 90 Days
            </p>
            <p className="text-xl font-extrabold text-[#111827] mt-0.5">
              {expiryCounts.expiringSoon}
            </p>
            <p className="text-[11px] text-[#6B7280] mt-0.5">
              {expiryFilter === 'EXPIRING_SOON' ? 'Click to show all' : 'Click to filter upcoming'}
            </p>
          </div>
          <span className="p-2.5 rounded-full bg-amber-100 text-amber-800">
            <Clock size={18} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setExpiryFilter('ALL')}
          className={`p-3.5 rounded-lg border text-left transition-all flex items-center justify-between ${
            expiryFilter === 'ALL'
              ? 'bg-white border-[#7A1315]/40'
              : 'bg-white border-[#D1D5DB] hover:border-emerald-300'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Active Valid Terms
            </p>
            <p className="text-xl font-extrabold text-[#111827] mt-0.5">{expiryCounts.active}</p>
            <p className="text-[11px] text-[#6B7280] mt-0.5">More than 90 days remaining</p>
          </div>
          <span className="p-2.5 rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 size={18} />
          </span>
        </button>
      </div>

      {/* Embedded Search & Filter Card */}
      <div className="bg-white border border-[#D1D5DB] rounded shadow-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-[#E5E7EB] bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#7A1315]">
            <Filter size={15} />
            <h2 className="text-xs font-bold uppercase tracking-wider">Search & Filters</h2>
            {isAnyFilterActive && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F8EBEB] text-[#7A1315]">
                Active
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* EXPORT TO EXCEL BUTTON */}
            <button
              onClick={handleExport}
              title="Download Excel spreadsheet of currently displayed records"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-[#107C41] text-white hover:bg-[#0c6233] shadow-2xs transition-colors"
            >
              <FileDown size={14} />
              <span>Export Excel ({filteredData.length})</span>
            </button>

            {isAnyFilterActive && (
              <button
                onClick={handleResetFilters}
                className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded text-[#7A1315] hover:bg-[#F8EBEB] transition-colors"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            )}

            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded border border-[#D1D5DB] text-[#4B5563] bg-white hover:bg-[#ECECEC] transition-colors"
            >
              <SlidersHorizontal size={12} />
              <span>{isFilterOpen ? 'Hide' : 'Show'} Filters</span>
            </button>
          </div>
        </div>

        {isFilterOpen && (
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#374151] mb-1.5">Search Name / ID No.</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Type name or ID No..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 border border-[#D1D5DB] rounded text-xs focus:outline-none focus:border-[#7A1315] text-[#1F2937]"
                  />
                  <Search size={14} className="absolute left-2.5 top-2.5 text-[#9CA3AF]" />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#374151] mb-1.5">Centre</label>
                <select
                  value={selectedCentre}
                  onChange={(e) => setSelectedCentre(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D1D5DB] rounded text-xs focus:outline-none focus:border-[#7A1315] text-[#1F2937] bg-white"
                >
                  <option value="ALL">All Centres</option>
                  {centres.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#374151] mb-1.5">Area</label>
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D1D5DB] rounded text-xs focus:outline-none focus:border-[#7A1315] text-[#1F2937] bg-white"
                >
                  <option value="ALL">All Areas</option>
                  {areas.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[#374151] mb-1.5">Approval From</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full px-2 py-1.5 border border-[#D1D5DB] rounded text-xs focus:outline-none focus:border-[#7A1315] text-[#1F2937] bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#374151] mb-1.5">Approval To</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full px-2 py-1.5 border border-[#D1D5DB] rounded text-xs focus:outline-none focus:border-[#7A1315] text-[#1F2937] bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 text-[11px] text-[#6B7280] flex justify-between items-center border-t border-[#F3F4F6]">
              <span>
                Showing <strong>{filteredData.length}</strong> record{filteredData.length !== 1 ? 's' : ''} under{' '}
                <strong className="text-[#7A1315]">
                  {activeTab === 'ALL' ? 'All Roles' : activeTab}
                </strong>
                {expiryFilter !== 'ALL' && (
                  <>
                    {' '}
                    &bull;{' '}
                    <strong className="text-[#7A1315]">
                      {expiryFilter === 'EXPIRED' ? 'Expired / Overdue' : 'Expiring in 90 Days'}
                    </strong>
                  </>
                )}
              </span>
              {isAnyFilterActive && (
                <span className="text-[#7A1315] font-semibold">Active search filters applied</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Sewadar List */}
      {isLoading ? (
        <div className="bg-white border border-[#D1D5DB] rounded p-12 flex flex-col items-center justify-center text-xs text-[#6B7280] gap-2 shadow-xs">
          <Loader2 size={22} className="animate-spin text-[#7A1315]" />
          <span>Loading sewadar records from database...</span>
        </div>
      ) : (
        <SewadarTable
          data={filteredData}
          onDataRefresh={fetchSewadars}
        />
      )}
    </div>
  );
}