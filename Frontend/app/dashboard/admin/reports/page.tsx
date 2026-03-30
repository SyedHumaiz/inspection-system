'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import reportApi, { InspectionReport, ReportFilters } from '@/lib/reportApi';
import projectApi from '@/lib/projectApi';
import type { Project } from '@/lib/types';
import DownloadPDFButton from '@/components/pdf/DownloadPDFButton';
import { inspectionReportToPdfData } from '@/lib/pdfReportMap';
import { generatePDF } from '@/lib/pdfGenerator';
import { AdminHeader } from '@/components/AdminHeader';

// Reusable formatting
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const STATUS_BADGE_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
};

// Skeleton Loader
function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-32"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-28"></div></td>
      <td className="px-4 py-3"><div className="h-5 bg-gray-200 rounded-full w-20"></div></td>
      <td className="px-4 py-3"><div className="h-8 bg-gray-200 rounded w-16"></div></td>
    </tr>
  );
}

// Detail Modal
function ReportDetailModal({ report, onClose }: { report: InspectionReport | null; onClose: () => void }) {
  if (!report) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-xl flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{report.title}</h2>
            <p className="text-sm text-gray-500 mt-1">Report ID: <span className="font-mono">{report._id}</span></p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition">
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-6 overflow-y-auto">
          {/* Main info grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Project</p>
              <p className="text-sm font-medium text-gray-900">{report.projectId?.name || 'Unknown'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Date</p>
              <p className="text-sm font-medium text-gray-900">{formatDate(report.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Status</p>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE_COLORS[report.status] || 'bg-gray-100 text-gray-800'}`}>
                {report.status}
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Inspector</p>
              <p className="text-sm font-medium text-gray-900">{report.userId?.name || 'Unknown'}</p>
              <p className="text-xs text-gray-500">{report.userId?.email}</p>
            </div>
            {report.contractorName && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Contractor</p>
                <p className="text-sm font-medium text-gray-900">{report.contractorName}</p>
              </div>
            )}
            {report.approvedBy && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Reviewed By</p>
                <p className="text-sm font-medium text-gray-900">{report.approvedBy.name}</p>
                {report.approvedAt && <p className="text-xs text-gray-500">{formatDate(report.approvedAt)}</p>}
              </div>
            )}
          </div>

          <hr className="border-gray-100" />

          {/* Details / Description */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Inspection Details & Remarks</p>
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                {report.description || report.remarks || '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-xl flex flex-wrap justify-end gap-3 shrink-0">
          <button onClick={onClose} className="px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition font-medium text-sm">
            Close
          </button>
          <DownloadPDFButton
            report={inspectionReportToPdfData(report)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium text-sm"
          />
        </div>
      </div>
    </div>
  );
}

function ReportsContent() {
  const router = useRouter();
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [isLoading, setIsLoading] = useState(true);
  
  // Available filter options fetched from backend
  const [availableContractors, setAvailableContractors] = useState<string[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedReport, setSelectedReport] = useState<InspectionReport | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);

  const handleViewPDF = async (report: InspectionReport) => {
    try {
      setViewingId(report._id);
      await generatePDF(inspectionReportToPdfData(report), 'view');
    } catch (error: any) {
      console.error('[PDF-VIEW] Error:', error);
    } finally {
      setViewingId(null);
    }
  };

  // Filters state
  const [projectFilter, setProjectFilter] = useState('all');
  const [contractorFilter, setContractorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Search Debounce
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 400);
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current); };
  }, [searchInput]);

  // Reset page to 1 when filters change natively
  useEffect(() => {
    setPage(1);
  }, [projectFilter, contractorFilter, statusFilter, startDate, endDate]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await projectApi.getAllProjects();
        if (!cancelled) setProjects(list);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchReports = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters: ReportFilters = {
        page,
        limit,
        projectId: projectFilter,
        contractorName: contractorFilter,
        status: statusFilter,
        search: debouncedSearch,
        startDate,
        endDate,
      };
      const result = await reportApi.getReports(filters);
      setReports(result.data || []);
      setTotal(result.total || 0);
      if (result.contractors?.length) {
        setAvailableContractors(result.contractors);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, projectFilter, contractorFilter, statusFilter, debouncedSearch, startDate, endDate]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const totalPages = Math.ceil(total / limit);

  const handleClearFilters = () => {
    setProjectFilter('all');
    setContractorFilter('all');
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const hasActiveFilters = projectFilter !== 'all' || contractorFilter !== 'all' || statusFilter !== 'all' || startDate || endDate || debouncedSearch;

  return (
    <div className="min-h-screen bg-gray-50 print-friendly">
      <AdminHeader 
        title="Inspection Reports" 
        subtitle="Review and download all system inspection reports" 
        showBack={true}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 print:hidden">
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Filters</h2>
            {hasActiveFilters && (
              <button onClick={handleClearFilters} className="text-xs text-blue-600 hover:text-blue-800 font-medium transition">
                Clear Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {/* Project */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Project</label>
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All projects</option>
                {[...projects]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </div>

            {/* Search */}
            <div className="xl:col-span-2">
              <label className="block text-xs font-medium text-gray-500 mb-1">Search Keywords</label>
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.1} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by IR Number or keyword..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-12 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
                />
              </div>
            </div>

            {/* Contractor */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Contractor</label>
              <select
                value={contractorFilter}
                onChange={(e) => setContractorFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Contractors</option>
                {availableContractors.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 capitalize"
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="pending">Pending review</option>
                <option value="edit_approved">Edit approved</option>
              </select>
            </div>

            {/* Dates */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Report</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Project & Contractor</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Inspector</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Date</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Status</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
                ) : reports.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <svg className="mx-auto h-12 w-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-gray-500 font-medium">No reports found</p>
                      <p className="text-gray-400 text-sm mt-1">Try adjusting your filters</p>
                    </td>
                  </tr>
                ) : (
                  reports.map((report) => (
                    <tr key={report._id} className="hover:bg-blue-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-gray-900 truncate max-w-[200px]" title={report.title}>{report.title}</p>
                        <p className="text-xs text-gray-500 font-mono mt-0.5">{report._id.substring(report._id.length - 8)}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">{report.projectId?.name || 'N/A'}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{report.contractorName || 'No contractor'}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-gray-900">{report.userId?.name || 'Unknown'}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-gray-900">{formatDate(report.createdAt)}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE_COLORS[report.status] || 'bg-gray-100 text-gray-800'}`}>
                          {report.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <div className="flex flex-row items-center gap-2 justify-center">
                          <button
                            type="button"
                            onClick={() => handleViewPDF(report)}
                            disabled={!!viewingId}
                            className="flex-1 min-w-[120px] inline-flex items-center justify-center px-4 py-2 bg-gray-900 text-white hover:bg-black rounded-lg text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50 gap-2 shadow-sm"
                          >
                            {viewingId === report._id ? (
                              <span className="animate-pulse">...</span>
                            ) : (
                              <>
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                                View
                              </>
                            )}
                          </button>
                          <DownloadPDFButton
                            report={inspectionReportToPdfData(report)}
                            containerClassName="flex-1 min-w-[120px]"
                            className="w-full inline-flex items-center justify-center px-4 py-2 bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-black transition-all disabled:opacity-50 gap-2 shadow-sm"
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!isLoading && total > 0 && (
            <div className="border-t border-gray-200 px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-4 bg-gray-50/50">
              <p className="text-sm text-gray-600">
                Showing <span className="font-semibold">{(page - 1) * limit + 1}</span>–<span className="font-semibold">{Math.min(page * limit, total)}</span> of{' '}
                <span className="font-semibold">{total?.toLocaleString() || '0'}</span> reports
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  ←
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) pageNum = i + 1;
                    else if (page <= 3) pageNum = i + 1;
                    else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                    else pageNum = page - 2 + i;
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition ${
                          page === pageNum
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  →
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal */}
      <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />
    </div>
  );
}

export default function ReportsPage() {
  return (
    <ProtectedRoute requiredRole="admin">
      <ReportsContent />
    </ProtectedRoute>
  );
}
