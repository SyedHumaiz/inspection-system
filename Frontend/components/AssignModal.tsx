'use client';

import { useState } from 'react';
import { Project, Manager, AppUser, Admin } from '@/lib/types';

interface AssignModalProps {
  isOpen: boolean;
  project?: Project;
  managers: Manager[];
  users: AppUser[];
  admins: Admin[];
  onClose: () => void;
  onSubmit: (adminIds: string[], managerIds: string[], userIds: string[]) => Promise<void>;
  isLoading?: boolean;
}

export function AssignModal({
  isOpen,
  project,
  managers,
  users,
  admins,
  onClose,
  onSubmit,
  isLoading = false,
}: AssignModalProps) {
  const [selectedAdmins, setSelectedAdmins] = useState<string[]>(project?.adminIds || []);
  const [selectedManagers, setSelectedManagers] = useState<string[]>(project?.managerIds || []);
  const [selectedUsers, setSelectedUsers] = useState<string[]>(project?.userIds || []);
  const [error, setError] = useState('');

  const toggleAdmin = (adminId: string) => {
    setSelectedAdmins((prev) => {
      // Don't allow removing if it's the last admin
      if (prev.includes(adminId) && prev.length === 1) {
        setError('A project must have at least one admin');
        setTimeout(() => setError(''), 3000);
        return prev;
      }
      setError('');
      return prev.includes(adminId) ? prev.filter((id) => id !== adminId) : [...prev, adminId];
    });
  };

  const toggleManager = (managerId: string) => {
    setSelectedManagers((prev) =>
      prev.includes(managerId) ? prev.filter((id) => id !== managerId) : [...prev, managerId]
    );
  };

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedAdmins.length === 0) {
      setError('A project must have at least one admin');
      return;
    }

    try {
      await onSubmit(selectedAdmins, selectedManagers, selectedUsers);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'An error occurred');
    }
  };

  if (!isOpen || !project) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full my-8">
        <div className="bg-linear-to-r from-green-600 to-green-700 px-6 py-4">
          <h2 className="text-xl font-bold text-white">Assign Team Members</h2>
          <p className="text-green-100 text-sm mt-1">{project.name}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {/* Admins Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-xs font-bold">
                A
              </span>
              Assign Admins
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-blue-50 p-4 rounded-lg">
              {admins.length === 0 ? (
                <p className="text-gray-500 text-sm">No admins available</p>
              ) : (
                admins.map((admin) => (
                  <label key={admin._id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedAdmins.includes(admin._id)}
                      onChange={() => toggleAdmin(admin._id)}
                      disabled={isLoading}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">{admin.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Managers Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center text-green-600 text-xs font-bold">
                M
              </span>
              Assign Managers
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-green-50 p-4 rounded-lg">
              {managers.length === 0 ? (
                <p className="text-gray-500 text-sm">No managers available</p>
              ) : (
                managers.map((manager) => (
                  <label key={manager._id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedManagers.includes(manager._id)}
                      onChange={() => toggleManager(manager._id)}
                      disabled={isLoading}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">{manager.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Users Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 text-xs font-bold">
                U
              </span>
              Assign Users (Site Engineers)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-purple-50 p-4 rounded-lg">
              {users.length === 0 ? (
                <p className="text-gray-500 text-sm">No users available</p>
              ) : (
                users.map((user) => (
                  <label key={user._id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user._id)}
                      onChange={() => toggleUser(user._id)}
                      disabled={isLoading}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">{user.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h4 className="text-sm font-semibold text-gray-900 mb-2">Current Selection</h4>
            <div className="text-sm text-gray-600 space-y-1">
              <p>✓ Admins: {selectedAdmins.length}</p>
              <p>✓ Managers: {selectedManagers.length}</p>
              <p>✓ Users: {selectedUsers.length}</p>
            </div>
          </div>

          <div className="flex gap-2 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || selectedAdmins.length === 0}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : 'Assign Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
