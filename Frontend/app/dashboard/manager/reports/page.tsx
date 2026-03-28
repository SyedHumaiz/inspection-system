'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { managerApi } from '@/lib/api';
import { useProject } from '@/lib/ProjectContext';
import { toast } from 'react-hot-toast';
import DownloadPDFButton from '@/components/pdf/DownloadPDFButton';
import { inspectionReportToPdfData } from '@/lib/pdfReportMap';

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
  
  const [projects, setProjects] = useState<any[]>([]);
  const [contractors, setContractors] = useState<any[]>([]);
  
  const [filters, setFilters] = useState({
    projectId: '',
    contractorName: '',
    dateFrom: '',
    dateTo: ''
  });

  useEffect(() => {
    // Wait for project context to load
    if (isProjectLoading) return;

    // Redirect if no project selected
    if (!activeProject) {
      router.push('/dashboard/manager/select-project');
      return;
    }

    fetchMetadata();
    fetchReports(1);
  }, [isProjectLoading, activeProject]);

  const fetchMetadata = async () => {
    try {
      const [projData, contData] = await Promise.all([
        managerApi.getProjects(),
        managerApi.getContractors()
      ]);
      setProjects(projData);
      setContractors(contData);
    } catch (error) {
      toast.error('Failed to load filters metadata');
    }
  };

  const fetchReports = async (page: number) => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: pagination.limit,
        ...(filters.projectId && { projectId: filters.projectId }),
        ...(filters.contractorName && { contractorName: filters.contractorName }),
        ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
        ...(filters.dateTo && { dateTo: filters.dateTo }),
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

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const resetFilters = () => {
    setFilters({ projectId: '', contractorName: '', dateFrom: '', dateTo: '' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black text-gray-900 uppercase tracking-tighter">Inspection Reports</h1>
            <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-1">Manager Review Panel • {pagination.totalCount} Total</p>
          </div>
          <button
            onClick={() => router.push('/dashboard/manager')}
            className="px-6 py-2 bg-white border-2 border-gray-300 text-gray-700 rounded-lg hover:border-black transition font-black uppercase tracking-wide text-sm"
          >
            ← Back
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-lg font-black text-gray-900 uppercase tracking-tight mb-4">Filters</h2>
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-black text-gray-600 mb-2 uppercase tracking-wide">Project</label>
              <select
                name="projectId"
                value={filters.projectId}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">All Projects</option>
                {projects.map(p => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-black text-gray-600 mb-2 uppercase tracking-wide">Contractor</label>
              <select
                name="contractorName"
                value={filters.contractorName}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">All Contractors</option>
                {contractors.map(c => (
                  <option key={c._id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-black text-gray-600 mb-2 uppercase tracking-wide">Date From</label>
              <input
                type="date"
                name="dateFrom"
                value={filters.dateFrom}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-black text-gray-600 mb-2 uppercase tracking-wide">Date To</label>
              <input
                type="date"
                name="dateTo"
                value={filters.dateTo}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div>
              <button
                onClick={resetFilters}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-black uppercase tracking-wide text-sm"
              >
                Clear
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
                    <div className="border-t border-gray-100 pt-3 space-y-2">
                       <button
                        onClick={() => alert('View details - Feature coming soon')}
                        className="w-full px-4 py-2 bg-blue-50 border-2 border-blue-600 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-black uppercase tracking-widest transition-all"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => alert('Download PDF - Feature coming soon')}
                        className="w-full px-4 py-2 bg-gray-900 text-white hover:bg-black rounded-lg text-[10px] font-black uppercase tracking-widest transition-all"
                      >
                        Download PDF
                      </button>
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
