'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { userApi } from '@/lib/api';
import toast from 'react-hot-toast';
import DownloadPDFButton from '@/components/pdf/DownloadPDFButton';
import { inspectionReportToPdfData } from '@/lib/pdfReportMap';
import { UserHeader } from '@/components/UserHeader';
import { generatePDF } from '@/lib/pdfGenerator';

export default function MyReports() {
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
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
  const [filters, setFilters] = useState({
    dateFrom: '',
    dateTo: ''
  });

  useEffect(() => {
    fetchReports(1);
  }, [filters]);

  const fetchReports = async (page: number) => {
    setLoading(true);
    try {
      const res = await userApi.getReports(page, pagination.limit, {
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo
      });
      console.log('[REPORTS] Fetched reports:', {
        count: res.data?.length,
        firstReportHasSigs: res.data?.[0]?.signatures ? 'YES' : 'NO',
        firstReportSigKeys: res.data?.[0]?.signatures ? Object.keys(res.data[0].signatures) : [],
        firstReportHasContractor: res.data?.[0]?.signatures?.contractor ? 'YES' : 'NO',
        allReportSignatures: res.data?.map((r: any) => ({
          irNumber: r.irNumber,
          hasSigs: !!r.signatures,
          hasContractor: !!r.signatures?.contractor,
        })) || []
      });
      setReports(res.data);
      setPagination(prev => ({ 
        ...prev, 
        page,
        total: res.pagination.total,
        totalPages: Math.ceil(res.pagination.total / pagination.limit)
      }));
    } catch (error) {
      console.error('[REPORTS] Failed to load reports:', error);
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestEdit = async (id: string) => {
    try {
      await userApi.requestEditApproval(id);
      toast.success('Edit request sent for approval');
      fetchReports(pagination.page);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Request failed');
    }
  };

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const resetFilters = () => {
    setFilters({ dateFrom: '', dateTo: '' });
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      'submitted': 'SUBMITTED',
      'pending': 'PENDING APPROVAL',
      'edit_approved': 'EDIT APPROVED'
    };
    return labels[status] || status.toUpperCase();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-amber-100 text-amber-800';
      case 'edit_approved': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <UserHeader />

      <main className="max-w-7xl mx-auto px-4 py-8 w-full">
        {/* Page Title & primary action */}
        <div className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-4xl font-black text-gray-900 uppercase tracking-tighter">My Reports</h2>
            <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.2em] mt-1">Inspection Registry • {pagination.total} Total Records</p>
          </div>
          <button
            onClick={() => router.push('/dashboard/user/reports/create')}
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-black text-sm tracking-wide hover:bg-blue-700 transition shadow-lg flex items-center gap-2 border-b-4 border-blue-800 active:border-b-0 active:translate-y-1"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create Report
          </button>
        </div>
        
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-lg font-black text-gray-900 uppercase tracking-tight mb-4">Filters</h2>
          <div className="flex flex-col md:flex-row gap-4 items-end">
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
            <p className="text-gray-500 text-sm mt-2 uppercase tracking-wide font-bold">Start by creating your first inspection report</p>
            <button
              onClick={() => router.push('/dashboard/user/reports/create')}
              className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-lg font-black text-sm hover:bg-blue-700 transition uppercase tracking-wide"
            >
              Create First Report
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reports.map((report) => (
            <div key={report._id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all overflow-hidden group">
              {/* Status Badge */}
              <div className={`px-4 py-2 border-b-2 border-gray-100 ${getStatusColor(report.status)}`}>
                <span className="text-[11px] font-black uppercase tracking-wider">
                  {getStatusLabel(report.status)}
                </span>
              </div>

              {/* Content */}
              <div className="p-5 space-y-4">
                {/* IR Number */}
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">IR Reference</p>
                  <p className="font-mono text-lg font-black text-gray-900">{report.IRNumber}</p>
                </div>

                {/* Title & Description */}
                <div className="border-t border-gray-100 pt-3">
                  <h3 className="text-sm font-black text-gray-900 uppercase tracking-tight line-clamp-2 mb-1">{report.title}</h3>
                  <p className="text-xs text-gray-500 line-clamp-2 font-semibold">{report.description}</p>
                </div>

                {/* Details */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500 uppercase font-bold tracking-wide">Date</span>
                    <span className="text-gray-900 font-semibold">{new Date(report.inspectionDate || report.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 uppercase font-bold tracking-wide">Contractor</span>
                    <span className="text-gray-900 font-semibold line-clamp-1">{report.contractorName || 'N/A'}</span>
                  </div>
                  {report.plotNo && (
                    <div className="flex justify-between">
                      <span className="text-gray-500 uppercase font-bold tracking-wide">Plot</span>
                      <span className="text-gray-900 font-semibold">{report.plotNo}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="border-t border-gray-100 pt-3 space-y-2">
                  {report.status === 'submitted' && (
                    <button
                      onClick={() => handleRequestEdit(report._id)}
                      className="w-full px-4 py-2 bg-amber-50 border-2 border-amber-500 text-amber-700 hover:bg-amber-500 hover:text-white rounded-lg text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      Request Edit
                    </button>
                  )}
                  
                  {report.status === 'edit_approved' && (
                    <button
                      onClick={() => router.push(`/dashboard/user/reports/edit/${report._id}`)}
                      className="w-full px-4 py-2 bg-green-50 border-2 border-green-600 text-green-700 hover:bg-green-600 hover:text-white rounded-lg text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      Edit Report
                    </button>
                  )}

                  {report.status === 'pending' && (
                    <div className="w-full px-4 py-2 bg-amber-50 border border-amber-200 rounded-lg text-[10px] font-black text-amber-700 uppercase tracking-widest text-center animate-pulse">
                      ⏳ Awaiting Approval
                    </div>
                  )}

                  {report.status !== 'submitted' && report.status !== 'edit_approved' && report.status !== 'pending' && (
                    <div className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">
                      Read-Only
                    </div>
                  )}

                  <div className="flex flex-row items-center gap-2">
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
                      className="w-full px-4 py-2.5 bg-gray-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
            </div>

            {/* Pagination */}
            <div className="mt-8 flex items-center justify-between">
              <div className="text-sm font-black text-gray-500 uppercase tracking-wide">
                Showing {reports.length} of {pagination.total} reports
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
