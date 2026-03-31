'use client';

import { useState, useEffect, useCallback } from 'react';
import { managerApi } from '@/lib/api';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { useProject } from '@/lib/ProjectContext';
import { ManagerHeader } from '@/components/ManagerHeader';

type Project = { _id: string; name: string; location: string };
type ConfigItem = {
  _id: string;
  type: string;
  value: string;
  code?: string;
  currentSequence?: number;
  createdAt: string;
};
type Pagination = { page: number; limit: number; total: number; totalPages: number };

type ConfigType = 'plot' | 'contractor' | 'tower';

const SECTIONS: { type: ConfigType; label: string; icon: string; color: string }[] = [
  { type: 'plot', label: 'Plot Configuration', icon: '📍', color: 'blue' },
  { type: 'contractor', label: 'Contractor Configuration', icon: '🏗️', color: 'orange' },
  { type: 'tower', label: 'Tower Configuration', icon: '🏢', color: 'purple' },
];

function ConfigSection({
  section,
  projectId,
}: {
  section: typeof SECTIONS[0];
  projectId: string;
}) {
  const [items, setItems] = useState<ConfigItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editItem, setEditItem] = useState<ConfigItem | null>(null);
  const [formValue, setFormValue] = useState('');
  const [formCode, setFormCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchItems = useCallback(async (page = 1) => {
    if (!projectId) return;
    setLoading(true);
    try {
      const result = await managerApi.getReportConfigs(section.type, projectId, page, 10);
      setItems(result.data || []);
      setPagination(result.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch {
      toast.error(`Failed to load ${section.type}s`);
    } finally {
      setLoading(false);
    }
  }, [projectId, section.type]);

  useEffect(() => {
    fetchItems(1);
  }, [fetchItems]);

  const openAddModal = () => {
    setModalMode('add');
    setEditItem(null);
    setFormValue('');
    setFormCode('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: ConfigItem) => {
    setModalMode('edit');
    setEditItem(item);
    setFormValue(item.value);
    setFormCode(item.code || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (modalMode === 'add') {
        await managerApi.createReportConfig({
          type: section.type,
          value: formValue,
          code: section.type === 'tower' ? formCode : undefined,
          projectId,
        });
        toast.success(`${section.label.replace(' Configuration', '')} added`);
      } else if (editItem) {
        await managerApi.updateReportConfig(editItem._id, {
          value: formValue,
          code: section.type === 'tower' ? formCode : undefined,
        });
        toast.success(`${section.label.replace(' Configuration', '')} updated`);
      }
      setIsModalOpen(false);
      fetchItems(pagination.page);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    try {
      await managerApi.deleteReportConfig(id);
      toast.success('Deleted successfully');
      fetchItems(pagination.page);
    } catch {
      toast.error('Delete failed');
    }
  };

  const colorMap: Record<string, { bg: string; border: string; text: string; hoverBg: string }> = {
    blue: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', hoverBg: 'hover:bg-blue-100' },
    orange: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', hoverBg: 'hover:bg-orange-100' },
    purple: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', hoverBg: 'hover:bg-purple-100' },
  };

  const colors = colorMap[section.color] || colorMap.blue;

  return (
    <div className={`bg-white rounded-xl shadow-sm border ${colors.border} overflow-hidden`}>
      {/* Header */}
      <div className={`px-6 py-4 ${colors.bg} border-b ${colors.border} flex justify-between items-center`}>
        <h3 className={`text-lg font-semibold ${colors.text} flex items-center gap-2`}>
          <span className="text-xl">{section.icon}</span> {section.label}
        </h3>
        <button
          onClick={openAddModal}
          className={`px-4 py-2 bg-white ${colors.text} border ${colors.border} rounded-lg ${colors.hoverBg} transition text-sm font-medium`}
        >
          + Add
        </button>
      </div>

      {/* Content */}
      <div className="p-0">
        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading...</div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-gray-400 mb-2">No {section.type}s configured yet.</p>
            <button onClick={openAddModal} className={`${colors.text} font-medium underline text-sm`}>
              Add your first {section.type}
            </button>
          </div>
        ) : (
          <>
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Value</th>
                  {section.type === 'tower' && (
                    <>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Code</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Sequence</th>
                    </>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Created</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.value}</td>
                    {section.type === 'tower' && (
                      <>
                        <td className="px-6 py-4 text-sm text-gray-500 font-mono">{item.code}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">{item.currentSequence}</td>
                      </>
                    )}
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-right space-x-3">
                      <button onClick={() => openEditModal(item)} className="text-blue-600 hover:text-blue-800 font-medium">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(item._id)} className="text-red-600 hover:text-red-800 font-medium">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="px-6 py-3 border-t border-gray-200 flex justify-between items-center">
                <span className="text-sm text-gray-500">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => fetchItems(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="px-3 py-1 border rounded text-sm disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    onClick={() => fetchItems(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                    className="px-3 py-1 border rounded text-sm disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 capitalize">
              {modalMode === 'add' ? 'Add' : 'Edit'} {section.type}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 flex justify-between">
                  <span>{section.type === 'plot' ? 'Plot Name/Number' : section.type === 'contractor' ? 'Contractor Name' : 'Tower Name'}</span>
                  <span className="text-gray-400 font-normal text-xs">{formValue.length}/35</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={35}
                  className="w-full px-4 py-2.5 border-2 border-gray-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 bg-white placeholder:text-gray-400"
                  value={formValue}
                  onChange={(e) => setFormValue(e.target.value)}
                  placeholder={section.type === 'plot' ? 'e.g. Plot 12' : section.type === 'contractor' ? 'e.g. ABC Constructors' : 'e.g. Tower A'}
                />
              </div>

              {section.type === 'tower' && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 flex justify-between">
                    <span>Tower Code</span>
                    <span className="text-gray-400 font-normal text-xs">{formCode.length}/10</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    className="w-full px-4 py-2.5 border-2 border-gray-400 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none uppercase text-gray-900 bg-white placeholder:text-gray-400"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    placeholder="e.g. TA, TB"
                  />
                  <p className="text-xs text-gray-400 mt-1">Short code used for identification (e.g., TA, TB)</p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-60"
                >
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

function ReportConfigContent() {
  const router = useRouter();
  const { activeProject, isLoading } = useProject();

  // while project context is initializing
  if (isLoading) return <div className="py-20 text-center text-gray-400">Loading...</div>;

  if (!activeProject) {
    // redirect managers without an active project to selection
    router.push('/dashboard/manager/select-project');
    return null;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Report Configuration</h2>
          <p className="text-gray-600">Manage predefined values for inspection reports.</p>
        </div>
      </div>

      <div className="space-y-6">
        {SECTIONS.map((section) => (
          <ConfigSection key={section.type} section={section} projectId={activeProject._id} />
        ))}
      </div>
    </div>
  );
}

export default function ReportConfigPage() {
  return (
    <ProtectedRoute allowedRoles={['manager']}>
      <div className="min-h-screen bg-gray-50">
        <ManagerHeader />
        <main className="max-w-7xl mx-auto px-4 py-8">
          <ReportConfigContent />
        </main>
      </div>
    </ProtectedRoute>
  );
}
