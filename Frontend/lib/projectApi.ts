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
};

export default projectApi;
