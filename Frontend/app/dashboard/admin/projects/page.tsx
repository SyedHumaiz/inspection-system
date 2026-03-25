'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { Project, Manager, AppUser, Admin } from '@/lib/types';
import projectApi from '@/lib/projectApi';
import { ProjectCard } from '@/components/ProjectCard';
import { ProjectModal } from '@/components/ProjectModal';
import { AssignModal } from '@/components/AssignModal';

function ProjectsContent() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [admins, setAdmins] = useState<Admin[]>([]);
  
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [projectModalMode, setProjectModalMode] = useState<'add' | 'edit'>('add');
  const [selectedProject, setSelectedProject] = useState<Project | undefined>();
  
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedProjectForAssign, setSelectedProjectForAssign] = useState<Project | undefined>();
  
  const [isLoading, setIsLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setPageLoading(true);
      const [projectsData, managersData, usersData, adminsData] = await Promise.all([
        projectApi.getAllProjects(),
        projectApi.getAllManagers(),
        projectApi.getAllUsers(),
        projectApi.getAllAdmins(),
      ]);

      setProjects(projectsData);
      setManagers(managersData);
      setUsers(usersData);
      setAdmins(adminsData);
    } catch (error) {
      console.error('Error loading data:', error);
      showToast('error', 'Failed to load data');
    } finally {
      setPageLoading(false);
    }
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddProject = () => {
    setProjectModalMode('add');
    setSelectedProject(undefined);
    setIsProjectModalOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setProjectModalMode('edit');
    setSelectedProject(project);
    setIsProjectModalOpen(true);
  };

  const handleProjectModalSubmit = async (name: string, location: string) => {
    try {
      setIsLoading(true);
      
      if (projectModalMode === 'add') {
        await projectApi.createProject(name, location);
        showToast('success', 'Project created successfully!');
      } else if (selectedProject) {
        await projectApi.updateProject(selectedProject._id, name, location);
        showToast('success', 'Project updated successfully!');
      }
      
      setIsProjectModalOpen(false);
      await loadData();
    } catch (error: any) {
      showToast('error', error.response?.data?.message || 'Failed to save project');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssignProject = (project: Project) => {
    setSelectedProjectForAssign(project);
    setIsAssignModalOpen(true);
  };

  const handleAssignModalSubmit = async (
    adminIds: string[],
    managerIds: string[],
    userIds: string[]
  ) => {
    try {
      setIsLoading(true);
      
      if (selectedProjectForAssign) {
        await projectApi.assignToProject({
          projectId: selectedProjectForAssign._id,
          adminIds,
          managerIds,
          userIds,
        });
        showToast('success', 'Team members assigned successfully!');
      }
      
      setIsAssignModalOpen(false);
      await loadData();
    } catch (error: any) {
      showToast('error', error.response?.data?.message || 'Failed to assign team members');
    } finally {
      setIsLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading projects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
              <p className="text-gray-600 mt-1">Manage construction inspection projects</p>
            </div>
            <button
              onClick={handleAddProject}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Project
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            className={`rounded-lg p-4 ${
              toast.type === 'success'
                ? 'bg-green-50 border border-green-200 text-green-800'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}
          >
            <p className="font-medium">{toast.message}</p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {projects.length === 0 ? (
          <div className="text-center py-12">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <h3 className="mt-2 text-lg font-medium text-gray-900">No projects yet</h3>
            <p className="text-gray-500 mt-1">Get started by creating your first project.</p>
            <button
              onClick={handleAddProject}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
            >
              Create Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <ProjectCard
                key={project._id}
                project={project}
                onEdit={handleEditProject}
                onAssign={handleAssignProject}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modals */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        mode={projectModalMode}
        project={selectedProject}
        onClose={() => setIsProjectModalOpen(false)}
        onSubmit={handleProjectModalSubmit}
        isLoading={isLoading}
      />

      <AssignModal
        isOpen={isAssignModalOpen}
        project={selectedProjectForAssign}
        managers={managers}
        users={users}
        admins={admins}
        onClose={() => setIsAssignModalOpen(false)}
        onSubmit={handleAssignModalSubmit}
        isLoading={isLoading}
      />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <ProjectsContent />
    </ProtectedRoute>
  );
}
