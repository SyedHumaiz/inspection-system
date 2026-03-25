import axiosInstance from './axios';

export interface ApiResponse<T = any> {
  message?: string;
  data?: T;
  token?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    entityType: string;
  };
  errors?: any;
}

// Auth specific methods
export const authApi = {
  signup: async (name: string, email: string, password: string) => {
    const response = await axiosInstance.post('/auth/admin/signup', { name, email, password });
    return response.data;
  },

  login: async (email: string, password: string, entityType: string = 'admin') => {
    const response = await axiosInstance.post('/auth/login', { email, password, entityType });
    return response.data;
  },
};

// Admin API methods
export const adminApi = {
  getManagers: async () => {
    const response = await axiosInstance.get('/admin/managers');
    return response.data.data || [];
  },

  getUsers: async () => {
    const response = await axiosInstance.get('/admin/users');
    return response.data.data || [];
  },

  createManager: async (data: any) => {
    const response = await axiosInstance.post('/admin/managers', data);
    return response.data;
  },

  createUser: async (data: any) => {
    const response = await axiosInstance.post('/admin/users', data);
    return response.data;
  },

  updateManagerStatus: async (id: string, status: string) => {
    const response = await axiosInstance.put(`/admin/managers/${id}/status`, { status });
    return response.data;
  },

  updateUserStatus: async (id: string, status: string) => {
    const response = await axiosInstance.put(`/admin/users/${id}/status`, { status });
    return response.data;
  },
};
