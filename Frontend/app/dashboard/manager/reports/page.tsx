'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { managerApi } from '@/lib/api';
import { useProject } from '@/lib/ProjectContext';
import { ManagerHeader } from '@/components/ManagerHeader';
import { toast } from 'react-hot-toast';
import DownloadPDFButton from '@/components/pdf/DownloadPDFButton';
import { inspectionReportToPdfData } from '@/lib/pdfReportMap';
import { generatePDF } from '@/lib/pdfGenerator';

type Report = {
  _id: string;
  IRNumber: string;
  projectId: { _id: string; name: string; location?: string };
  userId: { _id: string; name: string; email: string };
  title: string;
  plotNo: string;
  location: string;
  contractorName?: string;
  clientName?: string;
  drawingRef?: string;
  levelStage?: string;
  consultantName?: string;
  consultantRep?: string;
  consultantCell?: string;
  remarks?: string;
  description?: string;
  status: 'pending' | 'approved' | 'rejected' | 'submitted' | 'edit_approved';
  signatures?: any;
  createdAt: string;
};

type Pagination = {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
};

function ManagerReportsContent() {
  const router = useRouter();
  const { activeProject, isLoading: isProjectLoading } = useProject();
  const [reports, setReports] = useState<Report[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, totalCount: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [viewingId, setViewingId] = useState<string | null>(null);

  const handleViewPDF = async (report: any) => {
    try {
      setViewingId(report._id);
      await generatePDF(inspectionReportToPdfData(report), 'view');
    } catch (error: any) {
      console.error('[PDF-VIEW] Error:', error);
      toast.error('Failed to generate PDF view');
    } finally {
      setViewingId(null);
    }
  };
  
  const [contractors, setContractors] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    projectId: '',
    contractorName: '',
    dateFrom: '',
    dateTo: ''
  });

  const fetchMetadata = async (projectId?: string) => {
    try {
      const contData = await managerApi.getContractors(projectId);
      setContractors(contData);
    } catch (error) {
      toast.error('Failed to load filters metadata');
    }
  };

  const fetchReports = async (page: number, overrideFilters?: any) => {
    setLoading(true);
    try {
      const currentFilters = overrideFilters || filters;
      const params = {
        page,
        limit: pagination.limit,
        ...(currentFilters.projectId && { projectId: currentFilters.projectId }),
        ...(currentFilters.contractorName && { contractorName: currentFilters.contractorName }),
        ...(currentFilters.dateFrom && { dateFrom: currentFilters.dateFrom }),
        ...(currentFilters.dateTo && { dateTo: currentFilters.dateTo }),
      };
      const response = await managerApi.getReports(params);
      setReports(response.data);
      setPagination(response.pagination);
    } catch (error) {
      toast.error('Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Wait for project context to load
    if (isProjectLoading) return;

    // Redirect if no project selected
    if (!activeProject) {
      router.push('/dashboard/manager/select-project');
      return;
    }

    // Set initial project filter from context
    const initialFilters = { ...filters, projectId: activeProject._id };
    setFilters(initialFilters);
    
    fetchMetadata(activeProject._id);
    fetchReports(1, initialFilters);
  }, [isProjectLoading, activeProject]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    const newFilters = { ...filters, [name]: value };
    setFilters(newFilters);
    fetchReports(1, newFilters); // Trigger refresh on change
  };

  const resetFilters = () => {
    const reset = { projectId: activeProject?._id || '', contractorName: '', dateFrom: '', dateTo: '' };
    setFilters(reset);
    fetchReports(1, reset);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <ManagerHeader />

      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-lg font-black text-gray-900 uppercase tracking-tight mb-4">Filters</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Project</label>
              <div className="w-full px-4 py-2.5 border border-gray-100 rounded-lg bg-gray-50 text-gray-500 font-bold text-sm truncate" title={activeProject?.name}>
                {activeProject?.name || 'Selected Project'}
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Contractor</label>
              <select
                name="contractorName"
                value={filters.contractorName}
                onChange={handleFilterChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900 font-bold text-sm outline-none transition"
              >
                <option value="">All Contractors</option>
                {contractors.map(c => (
                  <option key={c._id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Date From</label>
              <input
                type="date"
                name="dateFrom"
                value={filters.dateFrom}
                onChange={handleFilterChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900 font-bold text-sm outline-none transition"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 mb-2 uppercase tracking-[0.2em]">Date To</label>
              <input
                type="date"
                name="dateTo"
                value={filters.dateTo}
                onChange={handleFilterChange}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900 font-bold text-sm outline-none transition"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-1">
              <button
                onClick={resetFilters}
                className="w-full px-6 py-2.5 bg-gray-50 text-gray-600 border border-gray-200 rounded-lg hover:bg-white hover:text-indigo-600 hover:border-indigo-600 transition font-black uppercase tracking-widest text-[10px] shadow-sm"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Reports Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : reports.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-16 text-center">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-xl font-black text-gray-900 uppercase">No Reports Found</h3>
            <p className="text-gray-500 text-sm mt-2 uppercase tracking-wide font-bold">No reports match your filter criteria</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reports.map((report) => (
                <div key={report._id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all overflow-hidden group">
                  {/* Status Badge */}
                  <div className={`px-4 py-2 border-b-2 border-gray-100 ${
                    report.status === 'approved' ? 'bg-green-100 text-green-800' :
                    report.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-amber-100 text-amber-800'
                  }`}>
                    <span className="text-[11px] font-black uppercase tracking-wider">
                      {report.status}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="p-5 space-y-4">
                    {/* IR Number */}
                    <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">IR Reference</p>
                      <p className="font-mono text-lg font-black text-gray-900">{report.IRNumber}</p>
                    </div>

                    {/* Title & Project */}
                    <div className="border-t border-gray-100 pt-3">
                      <h3 className="text-sm font-black text-gray-900 uppercase tracking-tight mb-1 line-clamp-2">{report.title}</h3>
                      <p className="text-xs text-gray-500 lowercase">{report.projectId?.name}</p>
                    </div>

                    {/* Details */}
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-500 uppercase font-bold tracking-wide">Contractor</span>
                        <span className="text-gray-900 font-semibold line-clamp-1">{report.contractorName || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500 uppercase font-bold tracking-wide">Plot</span>
                        <span className="text-gray-900 font-semibold">{report.plotNo}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500 uppercase font-bold tracking-wide">Location</span>
                        <span className="text-gray-900 font-semibold line-clamp-1 text-right">{report.location}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500 uppercase font-bold tracking-wide">Date</span>
                        <span className="text-gray-900 font-semibold">{new Date(report.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="border-t border-gray-100 pt-4 flex flex-row items-center justify-end gap-2">
                       <button
                        type="button"
                        onClick={() => handleViewPDF(report)}
                        disabled={!!viewingId}
                        className="flex-1 min-w-[120px] px-4 py-2.5 bg-gray-900 text-white hover:bg-black rounded-lg text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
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
                        className="w-full px-4 py-2.5 bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-black transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="mt-8 flex items-center justify-between">
              <div className="text-sm font-black text-gray-500 uppercase tracking-wide">
                Showing {reports.length} of {pagination.totalCount} reports
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => fetchReports(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-black disabled:opacity-50 disabled:cursor-not-allowed hover:border-black transition uppercase tracking-wide"
                >
                  ← Previous
                </button>
                <span className="px-4 py-2 text-sm font-black text-gray-600 uppercase">
                  Page {pagination.page} / {pagination.totalPages || 1}
                </span>
                <button
                  onClick={() => fetchReports(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-black disabled:opacity-50 disabled:cursor-not-allowed hover:border-black transition uppercase tracking-wide"
                >
                  Next →
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function ManagerReportsPage() {
  return (
    <ProtectedRoute allowedRoles={['manager']}>
      <ManagerReportsContent />
    </ProtectedRoute>
  );
}
