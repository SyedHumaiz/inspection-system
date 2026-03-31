'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { managerApi } from '@/lib/api';
import { toast } from 'react-hot-toast';
import { useProject } from '@/lib/ProjectContext';
import { ManagerHeader } from '@/components/ManagerHeader';

type ReviewRequest = {
  _id: string;
  reportId: { _id: string; IRNumber: string; title: string, status: string };
  requestedBy: { _id: string; name: string; email: string };
  requestedChanges: string;
  status: 'pending' | 'approved' | 'rejected';
  type: 'review' | 'edit_request';
  createdAt: string;
};

function ManagerReviewRequestsContent() {
  const router = useRouter();
  const { activeProject } = useProject();
  const [requests, setRequests] = useState<ReviewRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeProject) {
      router.push('/dashboard/manager/select-project');
      return;
    }
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      if (!activeProject?._id) return;
      const data = await managerApi.getReviewRequests(activeProject._id);
      setRequests(data);
    } catch (error) {
      toast.error('Failed to load review requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    if (!window.confirm(`Are you sure you want to ${action} this request?`)) return;
    try {
      await managerApi.handleReviewRequest(id, action);
      toast.success(`Request ${action}d successfully`);
      fetchRequests();
    } catch (error: any) {
      toast.error(error.response?.data?.message || `Failed to ${action} request`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ManagerHeader />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100 font-medium">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Type</th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Report Ref</th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Requested By</th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Message</th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {requests.map((req) => (
                  <tr key={req._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 text-[10px] font-black uppercase rounded-lg border ${
                        req.type === 'edit_request' 
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-100' 
                          : 'bg-amber-50 text-amber-700 border-amber-100'
                      }`}>
                        {req.type === 'edit_request' ? 'Edit Request' : 'Standard Review'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-sky-900 underline decoration-sky-200">{req.reportId?.IRNumber || 'N/A'}</div>
                      <div className="text-[11px] text-gray-400 truncate max-w-[150px]">{req.reportId?.title}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-bold">{req.requestedBy?.name}</div>
                      <div className="text-[11px] text-gray-400 uppercase tracking-tight font-black">{req.requestedBy?.email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 min-w-[200px]">
                      <p className="line-clamp-2 italic" title={req.requestedChanges}>"{req.requestedChanges}"</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-[10px] font-black uppercase rounded-full border 
                        ${req.status === 'approved' ? 'bg-emerald-100 text-emerald-900 border-emerald-500 font-black' : 
                          req.status === 'rejected' ? 'bg-rose-100 text-rose-900 border-rose-500 font-black' : 
                          'bg-amber-100 text-amber-900 border-amber-500 animate-pulse font-black shadow-sm'}`}>
                        {req.status === 'pending' ? 'AWAITING ACTION' : req.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {req.status === 'pending' || (req.type === 'edit_request' && req.reportId.status === 'pending_approval') ? (
                        <div className="space-x-2">
                          <button
                            onClick={() => handleAction(req._id, 'approve')}
                            className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-black text-[10px] uppercase shadow-sm"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleAction(req._id, 'reject')}
                            className="px-4 py-1.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition font-black text-[10px] uppercase shadow-sm"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black text-gray-400 uppercase italic">Archived</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {requests.length === 0 && (
            <div className="text-center py-20 text-gray-400 font-bold uppercase tracking-widest text-xs">
              All clear. No pending requests.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function ManagerReviewRequestsPage() {
  return (
    <ProtectedRoute allowedRoles={['manager']}>
      <ManagerReviewRequestsContent />
    </ProtectedRoute>
  );
}
