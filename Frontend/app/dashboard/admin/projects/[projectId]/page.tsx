'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { Project, Manager, AppUser } from '@/lib/types';
import projectApi from '@/lib/projectApi';

function ProjectDetailContent() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;

  const [project, setProject] = useState<Project | null>(null);
  const [availableManagers, setAvailableManagers] = useState<Manager[]>([]);
  const [availableUsers, setAvailableUsers] = useState<AppUser[]>([]);
  const [editingName, setEditingName] = useState(false);
  const [editingLocation, setEditingLocation] = useState(false);
  const [tempName, setTempName] = useState('');
  const [tempLocation, setTempLocation] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    loadProjectData();
  }, [projectId]);

  const loadProjectData = async () => {
    try {
      setIsLoading(true);
      const [projectData, managersData, usersData] = await Promise.all([
        projectApi.getProjectById(projectId),
        projectApi.getAvailableManagers(projectId),
        projectApi.getAvailableUsers(projectId),
      ]);

      setProject(projectData);
      setAvailableManagers(managersData);
      setAvailableUsers(usersData);
      setTempName(projectData.name);
      setTempLocation(projectData.location);
    } catch (error) {
      console.error('Error loading project:', error);
      showToast('error', 'Failed to load project details');
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveName = async () => {
    if (!project || tempName === project.name) {
      setEditingName(false);
      return;
    }

    try {
      setIsSaving(true);
      const updated = await projectApi.updateProject(projectId, tempName, project.location);
      setProject(updated);
      setEditingName(false);
      showToast('success', 'Project name updated');
    } catch (error) {
      console.error('Error updating project name:', error);
      showToast('error', 'Failed to update project name');
      setTempName(project.name);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveLocation = async () => {
    if (!project || tempLocation === project.location) {
      setEditingLocation(false);
      return;
    }

    try {
      setIsSaving(true);
      const updated = await projectApi.updateProject(projectId, project.name, tempLocation);
      setProject(updated);
      setEditingLocation(false);
      showToast('success', 'Project location updated');
    } catch (error) {
      console.error('Error updating project location:', error);
      showToast('error', 'Failed to update project location');
      setTempLocation(project.location);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAssignManager = async (managerId: string) => {
    try {
      setIsSaving(true);
      const updated = await projectApi.assignToProjectDetail(projectId, 'manager', managerId);
      setProject(updated);
      
      // Reload available managers
      const newAvailable = await projectApi.getAvailableManagers(projectId);
      setAvailableManagers(newAvailable);
      
      showToast('success', 'Manager assigned to project');
    } catch (error: any) {
      console.error('Error assigning manager:', error);
      showToast('error', error.response?.data?.message || 'Failed to assign manager');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAssignUser = async (userId: string) => {
    try {
      setIsSaving(true);
      const updated = await projectApi.assignToProjectDetail(projectId, 'user', userId);
      setProject(updated);
      
      // Reload available users
      const newAvailable = await projectApi.getAvailableUsers(projectId);
      setAvailableUsers(newAvailable);
      
      showToast('success', 'User assigned to project');
    } catch (error: any) {
      console.error('Error assigning user:', error);
      showToast('error', error.response?.data?.message || 'Failed to assign user');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnassignManager = async (managerId: string) => {
    try {
      setIsSaving(true);
      const updated = await projectApi.unassignFromProject(projectId, 'manager', managerId);
      setProject(updated);
      
      // Reload available managers
      const newAvailable = await projectApi.getAvailableManagers(projectId);
      setAvailableManagers(newAvailable);
      
      showToast('success', 'Manager removed from project');
    } catch (error: any) {
      console.error('Error unassigning manager:', error);
      showToast('error', error.response?.data?.message || 'Failed to remove manager');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnassignUser = async (userId: string) => {
    try {
      setIsSaving(true);
      const updated = await projectApi.unassignFromProject(projectId, 'user', userId);
      setProject(updated);
      
      // Reload available users
      const newAvailable = await projectApi.getAvailableUsers(projectId);
      setAvailableUsers(newAvailable);
      
      showToast('success', 'User removed from project');
    } catch (error: any) {
      console.error('Error unassigning user:', error);
      showToast('error', error.response?.data?.message || 'Failed to remove user');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Loading project details...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Project not found</h1>
          <button
            onClick={() => router.push('/dashboard/admin/projects')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/dashboard/admin/projects')}
            className="mb-4 text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
          >
            ← Back to Projects
          </button>
          <h1 className="text-4xl font-bold text-gray-900">Project Details</h1>
        </div>

        {/* Toast */}
        {toast && (
          <div className={`mb-4 p-4 rounded-lg ${toast.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {toast.message}
          </div>
        )}

        {/* Project Info Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Project Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Project Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Project Name</label>
              {editingName ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSaving}
                  />
                  <button
                    onClick={handleSaveName}
                    disabled={isSaving}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setEditingName(false);
                      setTempName(project.name);
                    }}
                    disabled={isSaving}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <p className="text-lg text-gray-900">{project.name}</p>
                  <button
                    onClick={() => setEditingName(true)}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>

            {/* Project Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
              {editingLocation ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempLocation}
                    onChange={(e) => setTempLocation(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSaving}
                  />
                  <button
                    onClick={handleSaveLocation}
                    disabled={isSaving}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setEditingLocation(false);
                      setTempLocation(project.location);
                    }}
                    disabled={isSaving}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <p className="text-lg text-gray-900">{project.location}</p>
                  <button
                    onClick={() => setEditingLocation(true)}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Managers Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Project Managers</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Assigned Managers */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-blue-600">
                Assigned ({project.managerIds?.length || 0})
              </h3>
              {project.managerIds && project.managerIds.length > 0 ? (
                <ul className="space-y-2">
                  {project.managerIds.map((manager: any) => (
                    <li
                      key={manager._id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{manager.name}</p>
                        <p className="text-sm text-gray-600">{manager.email}</p>
                      </div>
                      <button
                        onClick={() => handleUnassignManager(manager._id)}
                        disabled={isSaving}
                        className="ml-2 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 text-sm"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-600 italic">No managers assigned</p>
              )}
            </div>

            {/* Available Managers */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-green-600">
                Available ({availableManagers.length})
              </h3>
              {availableManagers.length > 0 ? (
                <ul className="space-y-2">
                  {availableManagers.map((manager) => (
                    <li
                      key={manager._id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{manager.name}</p>
                        <p className="text-sm text-gray-600">{manager.email}</p>
                      </div>
                      <button
                        onClick={() => handleAssignManager(manager._id as string)}
                        disabled={isSaving}
                        className="ml-2 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm"
                      >
                        Add
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-600 italic">No available managers</p>
              )}
            </div>
          </div>
        </div>

        {/* Users Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Project Users</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Assigned Users */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-blue-600">
                Assigned ({project.userIds?.length || 0})
              </h3>
              {project.userIds && project.userIds.length > 0 ? (
                <ul className="space-y-2">
                  {project.userIds.map((user: any) => (
                    <li
                      key={user._id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{user.name}</p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                      </div>
                      <button
                        onClick={() => handleUnassignUser(user._id)}
                        disabled={isSaving}
                        className="ml-2 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 text-sm"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-600 italic">No users assigned</p>
              )}
            </div>

            {/* Available Users */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b-2 border-green-600">
                Available ({availableUsers.length})
              </h3>
              {availableUsers.length > 0 ? (
                <ul className="space-y-2">
                  {availableUsers.map((user) => (
                    <li
                      key={user._id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{user.name}</p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                      </div>
                      <button
                        onClick={() => handleAssignUser(user._id as string)}
                        disabled={isSaving}
                        className="ml-2 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm"
                      >
                        Add
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-600 italic">No available users</p>
              )}
            </div>
          </div>
        </div>

        {/* Reports Section (Future) */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Project Reports</h2>
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">Reports functionality coming soon</p>
            <p className="text-gray-500 text-sm mt-2">Track inspection reports and analytics for this project</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProjectDetail() {
  return (
    <ProtectedRoute requiredRole="admin">
      <ProjectDetailContent />
    </ProtectedRoute>
  );
}
