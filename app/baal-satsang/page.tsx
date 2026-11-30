'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Sewadar } from '@/lib/types';
import { getLatestApprovalDate } from '@/data/mockSewadars';
import SewadarTable from '@/components/dashboard/SewadarTable';
import { exportSewadarsToExcel } from '@/lib/exportToExcel';
import { Baby, Search, RotateCcw, Filter, SlidersHorizontal, FileDown, Loader2 } from 'lucide-react';

export default function BaalSatsangPage() {
  const [allBskMembers, setAllBskMembers] = useState<Sewadar[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filter States
  const [query, setQuery] = useState('');
  const [selectedCentre, setSelectedCentre] = useState<string>('ALL');
  const [selectedArea, setSelectedArea] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(true);

  const fetchBskMembers = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/sewadars?category=Baal%20Satsang', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load BSK records');
      const data: Sewadar[] = await res.json();
      setAllBskMembers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBskMembers();
  }, [fetchBskMembers]);

  const centres = useMemo(() => {
    return Array.from(new Set(allBskMembers.map((s) => s.centre)));
  }, [allBskMembers]);

  const areas = useMemo(() => {
    return Array.from(new Set(allBskMembers.map((s) => s.area)));
  }, [allBskMembers]);

  const filteredData = useMemo(() => {
    return allBskMembers.filter((item) => {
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
  }, [allBskMembers, query, selectedCentre, selectedArea, dateFrom, dateTo]);

  const handleResetFilters = () => {
    setQuery('');
    setSelectedCentre('ALL');
    setSelectedArea('ALL');
    setDateFrom('');
    setDateTo('');
  };

  const isAnyFilterActive = Boolean(
    query || selectedCentre !== 'ALL' || selectedArea !== 'ALL' || dateFrom || dateTo
  );

  const handleExport = () => {
    exportSewadarsToExcel(filteredData, 'Baal_Satsang_Karta');
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D1D5DB]">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-[#F8EBEB] text-[#7A1315]">
              <Baby size={18} />
            </span>
            <h1 className="text-xl font-bold text-[#1F2937]">Baal Satsang Karta (BSKs)</h1>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">
            Active roster of Baal Satsang Karta records
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-[#107C41] text-white hover:bg-[#0c6233] shadow-2xs transition-colors"
          >
            <FileDown size={14} />
            <span>Export Excel ({filteredData.length})</span>
          </button>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-white border border-[#D1D5DB] text-xs font-semibold text-[#1F2937] shadow-xs">
            <span>Total:</span>
            <span className="px-2 py-0.5 rounded-full bg-[#7A1315] text-white text-[11px] font-bold">
              {allBskMembers.length}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Card */}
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
                    placeholder="Type name or BSK ID No..."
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
                Showing <strong>{filteredData.length}</strong> BSK record{filteredData.length !== 1 ? 's' : ''}
              </span>
              {isAnyFilterActive && (
                <span className="text-[#7A1315] font-semibold">Active search filters applied</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Table */}
      {isLoading ? (
        <div className="bg-white border border-[#D1D5DB] rounded p-12 flex flex-col items-center justify-center text-xs text-[#6B7280] gap-2 shadow-xs">
          <Loader2 size={22} className="animate-spin text-[#7A1315]" />
          <span>Loading Baal Satsang records from database...</span>
        </div>
      ) : (
        <SewadarTable 
          data={filteredData} 
          onDataRefresh={fetchBskMembers} 
        />
      )}
    </div>
  );
}