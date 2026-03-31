'use client';

import { useState } from 'react';
import { Project } from '@/lib/types';

interface ProjectModalProps {
  isOpen: boolean;
  mode: 'add' | 'edit';
  project?: Project;
  onClose: () => void;
  onSubmit: (name: string, location: string) => Promise<void>;
  isLoading?: boolean;
}

export function ProjectModal({
  isOpen,
  mode,
  project,
  onClose,
  onSubmit,
  isLoading = false,
}: ProjectModalProps) {
  const [name, setName] = useState(project?.name || '');
  const [location, setLocation] = useState(project?.location || '');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Project name is required');
      return;
    }

    if (!location.trim()) {
      setError('Location is required');
      return;
    }

    try {
      await onSubmit(name, location);
      resetForm();
    } catch (err: any) {
      setError(err.response?.data?.message || 'An error occurred');
    }
  };

  const resetForm = () => {
    setName('');
    setLocation('');
    setError('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        <div className="bg-linear-to-r from-blue-600 to-blue-700 px-6 py-4">
          <h2 className="text-xl font-bold text-white">
            {mode === 'add' ? 'Create New Project' : 'Edit Project'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          <div>
            <label htmlFor="name" className="text-sm font-medium text-gray-700 mb-1 flex justify-between">
              <span>Project Name</span>
              <span className="text-gray-400 font-normal text-xs">{name.length}/100</span>
            </label>
            <input
              type="text"
              id="name"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Downtown Construction"
              disabled={isLoading}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition disabled:bg-gray-50 text-gray-900 font-medium placeholder:text-gray-500"
            />
          </div>

          <div>
            <label htmlFor="location" className="text-sm font-medium text-gray-700 mb-1 flex justify-between">
              <span>Location</span>
              <span className="text-gray-400 font-normal text-xs">{location.length}/100</span>
            </label>
            <input
              type="text"
              id="location"
              maxLength={100}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., 123 Main Street, City, State"
              disabled={isLoading}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition disabled:bg-gray-50 text-gray-900 font-medium placeholder:text-gray-500"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : mode === 'add' ? 'Create' : 'Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
