'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { Project, Manager, AppUser } from '@/lib/types';
import projectApi from '@/lib/projectApi';
import reportApi, { InspectionReport, ReportFilters } from '@/lib/reportApi';
import DownloadPDFButton from '@/components/pdf/DownloadPDFButton';
import { inspectionReportToPdfData } from '@/lib/pdfReportMap';
import { generatePDF } from '@/lib/pdfGenerator';

// Reusable formatting
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const STATUS_BADGE_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
};

// Skeleton Loader
function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-32"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-28"></div></td>
      <td className="px-4 py-3"><div className="h-5 bg-gray-200 rounded-full w-20"></div></td>
      <td className="px-4 py-3"><div className="h-8 bg-gray-200 rounded w-16"></div></td>
    </tr>
  );
}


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

  // REPORTS SECTION STATE
  const [reports, setReports] = useState<InspectionReport[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const reportsLimit = 10;
  const [reportsLoading, setReportsLoading] = useState(true);
  const [availableContractors, setAvailableContractors] = useState<string[]>([]);

  const [contractorFilter, setContractorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);

  const handleViewPDF = async (report: any) => {
    try {
      setViewingId(report._id);
      await generatePDF(inspectionReportToPdfData(report), 'view');
    } catch (error: any) {
      console.error('[PDF-VIEW] Error:', error);
      showToast('error', 'Failed to generate PDF view');
    } finally {
      setViewingId(null);
    }
  };

  // Search Debounce
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 400);
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current); };
  }, [searchInput]);

  const fetchReports = useCallback(async () => {
    try {
      setReportsLoading(true);
      const filters: ReportFilters = {
        page,
        limit: reportsLimit,
        projectId: projectId, // LOCKED
        contractorName: contractorFilter,
        status: statusFilter,
        search: debouncedSearch,
        startDate,
        endDate,
      };
      const result = await reportApi.getReports(filters);
      setReports(result.data || []);
      setTotal(result.total || 0);
      if (result.contractors?.length) {
        setAvailableContractors(result.contractors);
      }
    } catch (error) {
      console.error('Error fetching project reports:', error);
    } finally {
      setReportsLoading(false);
    }
  }, [projectId, page, contractorFilter, statusFilter, debouncedSearch, startDate, endDate]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleClearFilters = () => {
    setContractorFilter('all');
    setStatusFilter('all');
    setStartDate('');
    setEndDate('');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const hasActiveFilters = contractorFilter !== 'all' || statusFilter !== 'all' || startDate || endDate || debouncedSearch;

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
              {availableManagers.filter(m => 
                !project.managerIds?.some((am: any) => (am._id || am) === m._id)
              ).length > 0 ? (
                <ul className="space-y-2">
                  {availableManagers.filter(m => 
                    !project.managerIds?.some((am: any) => (am._id || am) === m._id)
                  ).map((manager) => (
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
              {availableUsers.filter(u => 
                !project.userIds?.some((au: any) => (au._id || au) === u._id)
              ).length > 0 ? (
                <ul className="space-y-2">
                  {availableUsers.filter(u => 
                    !project.userIds?.some((au: any) => (au._id || au) === u._id)
                  ).map((user) => (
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

        {/* Reports Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8 overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Project Reports</h2>
            <div className="text-sm text-gray-500 font-semibold">
              <span className="text-gray-900">{total.toLocaleString()}</span> reports for this project
            </div>
          </div>

          {/* Table Filters */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-100 mb-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4">
                <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-1">Search Keywords</label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by title..."
                    className="w-full pl-3 pr-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-1">Contractor</label>
                <select
                  value={contractorFilter}
                  onChange={(e) => setContractorFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Contractors</option>
                  {availableContractors.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 capitalize"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="pending">Pending review</option>
                  <option value="edit_approved">Edit approved</option>
                  <option value="approved">Approved</option>
                </select>
              </div>
              <div className="lg:col-span-4 flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-1">From</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-1">To</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
            
            {hasActiveFilters && (
              <div className="flex justify-end pt-2">
                <button
                  onClick={handleClearFilters}
                  className="text-xs text-blue-600 hover:text-blue-800 font-bold uppercase transition"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">Report Title</th>
                    <th className="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">Contractor / Plot</th>
                    <th className="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">Inspector</th>
                    <th className="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest">Date</th>
                    <th className="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest text-center">Status</th>
                    <th className="px-5 py-4 text-xs font-black text-gray-600 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reportsLoading ? (
                    Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
                  ) : reports.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-24 text-center">
                        <svg className="mx-auto h-12 w-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-gray-500 font-bold uppercase tracking-wide">No project reports found</p>
                        <p className="text-gray-400 text-xs mt-1">Adjust filters or check back later</p>
                      </td>
                    </tr>
                  ) : (
                    reports.map((report) => (
                      <tr key={report._id} className="hover:bg-blue-50/40 transition-colors group">
                        <td className="px-5 py-5">
                          <p className="text-sm font-black text-gray-900 group-hover:text-blue-700 transition" title={report.title}>{report.title}</p>
                          <p className="text-[10px] text-gray-400 font-mono mt-0.5">#{report._id.substring(report._id.length - 8)}</p>
                        </td>
                        <td className="px-5 py-5">
                          <p className="text-sm font-bold text-gray-800">{report.contractorName || 'N/A'}</p>
                          <p className="text-xs text-gray-500">{report.plotNo || 'No Plot'}</p>
                        </td>
                        <td className="px-5 py-5">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-black text-blue-700">
                              {report.userId?.name?.[0] || 'U'}
                            </div>
                            <span className="text-xs font-bold text-gray-900">{report.userId?.name || 'Unknown'}</span>
                          </div>
                        </td>
                        <td className="px-5 py-5 text-sm">
                          <p className="text-gray-900 font-medium">{formatDate(report.createdAt)}</p>
                        </td>
                        <td className="px-5 py-5 text-center">
                          <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${STATUS_BADGE_COLORS[report.status] || 'bg-gray-100 text-gray-800'}`}>
                            {report.status}
                          </span>
                        </td>
                        <td className="px-5 py-5 text-right">
                          <div className="flex flex-row items-center justify-end gap-2">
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
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination UI */}
            {!reportsLoading && total > 0 && (
              <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                  Page {page} of {Math.ceil(total / reportsLimit)}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="p-2 bg-gray-900 text-white border border-gray-800 rounded-lg hover:bg-black disabled:opacity-20 disabled:cursor-not-allowed transition shadow-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={page * reportsLimit >= total}
                    className="p-2 bg-gray-900 text-white border border-gray-800 rounded-lg hover:bg-black disabled:opacity-20 disabled:cursor-not-allowed transition shadow-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              </div>
            )}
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
