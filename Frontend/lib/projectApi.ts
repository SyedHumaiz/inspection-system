import axiosInstance from './axios';
import { Project, Manager, AppUser, Admin, ApiResponse, AssignmentPayload } from './types';

export const projectApi = {
  // Get all projects
  getAllProjects: async (): Promise<Project[]> => {
    try {
      const response = await axiosInstance.get<any>('/admin/projects');
      return response.data.projects || [];
    } catch (error) {
      console.error('Error fetching projects:', error);
      throw error;
    }
  },

  // Create new project
  createProject: async (name: string, location: string): Promise<Project> => {
    try {
      const response = await axiosInstance.post<any>('/admin/projects', {
        name,
        location,
      });
      return response.data.project || response.data;
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  },

  // Update project
  updateProject: async (projectId: string, name: string, location: string): Promise<Project> => {
    try {
      const response = await axiosInstance.put<any>(`/admin/projects/${projectId}`, {
        name,
        location,
      });
      return response.data.project || response.data;
    } catch (error) {
      console.error('Error updating project:', error);
      throw error;
    }
  },

  // Get all managers
  getAllManagers: async (): Promise<Manager[]> => {
    try {
      const response = await axiosInstance.get<any>('/admin/managers');
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching managers:', error);
      throw error;
    }
  },

  // Get all users
  getAllUsers: async (): Promise<AppUser[]> => {
    try {
      const response = await axiosInstance.get<any>('/admin/users');
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  // Get all admins
  getAllAdmins: async (): Promise<Admin[]> => {
    try {
      const response = await axiosInstance.get<any>('/admin/admins');
      return response.data.admins || [];
    } catch (error) {
      console.error('Error fetching admins:', error);
      throw error;
    }
  },

  // Assign admins, managers, and users to a project
  assignToProject: async (payload: AssignmentPayload): Promise<void> => {
    try {
      await axiosInstance.post('/admin/projects/assign', payload);
    } catch (error) {
      console.error('Error assigning to project:', error);
      throw error;
    }
  },

  // Get single project with populated managers/users
  getProjectById: async (projectId: string): Promise<Project> => {
    try {
      const response = await axiosInstance.get<any>(`/admin/projects/${projectId}`);
      return response.data.project || response.data;
    } catch (error) {
      console.error('Error fetching project:', error);
      throw error;
    }
  },

  // Get available managers (active, not assigned to any project)
  getAvailableManagers: async (projectId: string): Promise<Manager[]> => {
    try {
      const response = await axiosInstance.get<any>(`/admin/projects/${projectId}/available-managers`);
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching available managers:', error);
      throw error;
    }
  },

  // Get available users (active, not assigned to any project)
  getAvailableUsers: async (projectId: string): Promise<AppUser[]> => {
    try {
      const response = await axiosInstance.get<any>(`/admin/projects/${projectId}/available-users`);
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching available users:', error);
      throw error;
    }
  },

  // Assign single manager/user to project
  assignToProjectDetail: async (projectId: string, entityType: 'manager' | 'user', entityId: string): Promise<Project> => {
    try {
      await axiosInstance.post<any>(`/admin/projects/${projectId}/assign`, {
        entityType,
        entityId,
      });

      // Fetch populated project to ensure manager/user objects are present
      return await projectApi.getProjectById(projectId);
    } catch (error) {
      console.error('Error assigning to project:', error);
      throw error;
    }
  },

  // Unassign manager/user from project
  unassignFromProject: async (projectId: string, entityType: 'manager' | 'user', entityId: string): Promise<Project> => {
    try {
      await axiosInstance.post<any>(`/admin/projects/${projectId}/unassign`, {
        entityType,
        entityId,
      });

      // Fetch populated project to ensure manager/user objects are present
      return await projectApi.getProjectById(projectId);
    } catch (error) {
      console.error('Error unassigning from project:', error);
      throw error;
    }
  },
};

export default projectApi;
