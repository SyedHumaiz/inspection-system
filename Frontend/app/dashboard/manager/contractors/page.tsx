'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { managerApi } from '@/lib/api';
import { toast } from 'react-hot-toast';
import { useProject } from '@/lib/ProjectContext';
import { ManagerHeader } from '@/components/ManagerHeader';

type Contractor = {
  _id: string;
  name: string;
  createdAt: string;
};

function ManagerContractorsContent() {
  const router = useRouter();
  const { activeProject } = useProject();
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!activeProject) {
      router.push('/dashboard/manager/select-project');
      return;
    }
    fetchContractors();
  }, [activeProject, router]);

  const fetchContractors = async () => {
    try {
      const data = await managerApi.getContractors(activeProject?._id);
      setContractors(data || []);
    } catch (error) {
      toast.error('Failed to load contractors');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        await managerApi.updateContractor(editingId, { name });
        toast.success('Contractor updated successfully');
      } else {
        await managerApi.createContractor({ name, projectId: activeProject?._id });
        toast.success('Contractor added successfully');
      }
      setShowModal(false);
      setName('');
      setEditingId(null);
      fetchContractors();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to save contractor');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this contractor?')) return;
    try {
      await managerApi.deleteContractor(id);
      toast.success('Contractor deleted successfully');
      fetchContractors();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete contractor');
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setShowModal(true);
  };

  const openEditModal = (contractor: Contractor) => {
    setEditingId(contractor._id);
    setName(contractor.name);
    setShowModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ManagerHeader />

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Contractors ({contractors.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Added On</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {contractors.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{c.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-right space-x-3">
                      <button onClick={() => openEditModal(c)} className="text-orange-600 hover:text-orange-900 font-medium">Edit</button>
                      <button onClick={() => handleDelete(c._id)} className="text-red-600 hover:text-red-900 font-medium">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {contractors.length === 0 && (
              <div className="text-center py-10 text-gray-500">
                No contractors found. Add one to get started.
              </div>
            )}
          </div>
        </div>
      </main>

      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-medium text-gray-900">{editingId ? 'Edit Contractor' : 'Add Contractor'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-500">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Contractor Name</label>
                <input
                  type="text" required value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-orange-500 focus:border-orange-500"
                  placeholder="e.g. ABC Construction"
                />
              </div>
              <div className="mt-6 flex justify-end space-x-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 transition disabled:opacity-50">
                  {submitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ManagerContractorsPage() {
  return (
    <ProtectedRoute allowedRoles={['manager']}>
      <ManagerContractorsContent />
    </ProtectedRoute>
  );
}
