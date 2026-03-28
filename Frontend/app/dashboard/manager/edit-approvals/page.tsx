'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { managerApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { useProject } from '@/lib/ProjectContext';

export default function EditApprovals() {
  const { activeProject, isLoading: projectLoading } = useProject();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = useCallback(async (projectId: string) => {
    try {
      const data = await managerApi.getReviewRequests(projectId);
      const editRequests = (data || []).filter((req: any) => req.type === 'edit_request');
      setRequests(editRequests);
    } catch (error) {
      toast.error('Failed to load edit requests');
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (projectLoading) return;
    if (!activeProject?._id) {
      setRequests([]);
      setLoading(false);
      return;
    }
    setRequests([]);
    setLoading(true);
    fetchRequests(activeProject._id);
  }, [activeProject, projectLoading, fetchRequests]);

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    if (!activeProject?._id) return;
    try {
      await managerApi.handleReviewRequest(id, action);
      toast.success(`Request ${action}d successfully`);
      setLoading(true);
      await fetchRequests(activeProject._id);
    } catch (error) {
      toast.error('Operation failed');
    } finally {
      setLoading(false);
    }
  };

  if (projectLoading) {
    return <div className="p-8 text-center animate-pulse">Loading...</div>;
  }

  if (!activeProject?._id) {
    return (
      <div className="p-8 max-w-7xl mx-auto text-center">
        <p className="text-gray-700 font-semibold mb-2">Select a project to view requests</p>
        <Link href="/dashboard/manager/select-project" className="text-blue-600 hover:underline text-sm">
          Choose project
        </Link>
      </div>
    );
  }

  if (loading) {
    return <div className="p-8 text-center animate-pulse">Loading requests...</div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Edit Approval Requests</h1>
        <p className="text-gray-500 text-sm">
          Project: <span className="font-semibold text-gray-800">{activeProject.name}</span> — review requests for this project only.
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Engineer</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Report</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Requested At</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-medium">
            {requests.map((request) => (
              <tr key={request._id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">{request.requestedBy?.name}</div>
                  <div className="text-xs text-gray-500">{request.requestedBy?.email}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-bold text-sky-700">{request.reportId?.IRNumber}</div>
                  <div className="text-xs text-gray-500">{request.reportId?.title}</div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {new Date(request.createdAt || request.updatedAt).toLocaleString()}
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => handleAction(request._id, 'approve')}
                    className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(request._id, 'reject')}
                    className="px-4 py-1.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition"
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {requests.length === 0 && (
          <div className="p-12 text-center text-gray-500 bg-gray-50/30">
            No pending edit requests for this project.
          </div>
        )}
      </div>
    </div>
  );
}
