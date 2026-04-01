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

  login: async (email: string, password: string) => {
    console.log('[API] Login attempt:', { email, passwordLength: password.length });
    try {
      const response = await axiosInstance.post('/auth/login', { email, password });
      console.log('[API] Login success:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('[API] Login error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw error;
    }
  },

  me: async () => {
    const response = await axiosInstance.get('/auth/me');
    return response.data;
  },

  logout: async () => {
    const response = await axiosInstance.post('/auth/logout');
    return response.data;
  },
};

// Admin API methods
export const adminApi = {
  getManagers: async (page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/admin/managers?page=${page}&limit=${limit}`);
    return response.data;
  },
  getUsers: async (page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/admin/users?page=${page}&limit=${limit}`);
    return response.data;
  },

  createManager: async (data: any) => {
    const response = await axiosInstance.post('/admin/managers/create', data);
    return response.data;
  },

  createUser: async (data: any) => {
    const response = await axiosInstance.post('/admin/users/create', data);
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

  getProjectsByManager: async (managerId: string) => {
    const response = await axiosInstance.get(`/admin/managers/${managerId}/projects`);
    return response.data;
  },

  updateUser: async (id: string, data: any) => {
    const response = await axiosInstance.put(`/admin/users/${id}`, data);
    return response.data;
  },
};

// Manager API methods
export const managerApi = {
  getDashboardStats: async (projectId: string) => {
    const response = await axiosInstance.get('/manager/dashboard', { params: { projectId } });
    return response.data;
  },

  getUsers: async (projectId?: string) => {
    const response = await axiosInstance.get('/manager/users', { params: { projectId } });
    return response.data.data || [];
  },

  createUser: async (data: any) => {
    const response = await axiosInstance.post('/manager/users/create', data);
    return response.data;
  },

  assignUserToProject: async (userId: string, projectId: string) => {
    const response = await axiosInstance.post('/manager/users/assign', { userId, projectId });
    return response.data;
  },

  getContractors: async (projectId?: string) => {
    const response = await axiosInstance.get('/manager/contractors', { params: { projectId } });
    return response.data || [];
  },

  createContractor: async (data: any) => {
    const response = await axiosInstance.post('/manager/contractors', data);
    return response.data;
  },

  updateContractor: async (id: string, data: any) => {
    const response = await axiosInstance.put(`/manager/contractors/${id}`, data);
    return response.data;
  },

  deleteContractor: async (id: string) => {
    const response = await axiosInstance.delete(`/manager/contractors/${id}`);
    return response.data;
  },

  getReports: async (params?: { page?: number; limit?: number; projectId?: string; contractorName?: string; dateFrom?: string; dateTo?: string }) => {
    const response = await axiosInstance.get('/manager/reports', { params });
    return response.data;
  },

  getReviewRequests: async (projectId: string) => {
    const response = await axiosInstance.get('/manager/requests', { params: { projectId } });
    return response.data || [];
  },

  handleReviewRequest: async (id: string, action: 'approve' | 'reject') => {
    const response = await axiosInstance.patch(`/manager/review-requests/${id}`, { action });
    return response.data;
  },

  getProjects: async () => {
    const response = await axiosInstance.get('/manager/projects');
    return response.data || [];
  },

  // Report Configuration
  getReportConfigs: async (type: string, projectId: string, page = 1, limit = 20) => {
    const response = await axiosInstance.get('/manager/report-config', {
      params: { type, projectId, page, limit }
    });
    return response.data;
  },

  createReportConfig: async (data: { type: string; value: string; code?: string; projectId: string }) => {
    const response = await axiosInstance.post('/manager/report-config', data);
    return response.data;
  },

  updateReportConfig: async (id: string, data: { value: string; code?: string }) => {
    const response = await axiosInstance.patch(`/manager/report-config/${id}`, data);
    return response.data;
  },

  deleteReportConfig: async (id: string) => {
    const response = await axiosInstance.delete(`/manager/report-config/${id}`);
    return response.data;
  },

  deactivateUser: async (id: string) => {
    const response = await axiosInstance.put(`/manager/users/${id}/deactivate`);
    return response.data;
  },

  reassignUser: async (id: string, projectId: string) => {
    const response = await axiosInstance.put(`/manager/users/${id}/reassign`, { projectId });
    return response.data;
  },
};



// User API methods
export const userApi = {
  getMyAssignments: async () => {
    const response = await axiosInstance.get('/user/assignments');
    return response.data;
  },

  getMyProject: async () => {
    const response = await axiosInstance.get('/user/my-project');
    return response.data;
  },

  getReportConfigs: async (projectId: string) => {
    const response = await axiosInstance.get(`/user/report-configs/${projectId}`);
    return response.data;
  },

  createReport: async (data: any) => {
    console.log('[API] Creating report with data:', {
      title: data.title,
      hasContractorSig: !!data.signatures?.contractor,
      hasClientSig: !!data.signatures?.client,
      hasConsultantSig: !!data.signatures?.consultant,
      contractors: data.signatures?.contractor ? `${data.signatures.contractor.length} chars` : 'undefined',
      client: data.signatures?.client ? `${data.signatures.client.length} chars` : 'undefined',
      consultant: data.signatures?.consultant ? `${data.signatures.consultant.length} chars` : 'undefined',
    });
    const response = await axiosInstance.post('/user/reports', data);
    console.log('[API] Create report response:', {
      success: true,
      reportId: response.data?.data?._id,
      hasSigInResponse: !!response.data?.data?.signatures,
    });
    return response.data;
  },

  updateReport: async (id: string, data: any) => {
    console.log('[API] Updating report:', {
      id,
      hasContractorSig: !!data.signatures?.contractor,
      hasClientSig: !!data.signatures?.client,
      hasConsultantSig: !!data.signatures?.consultant,
    });
    const response = await axiosInstance.put(`/user/reports/${id}`, data);
    return response.data;
  },

  requestEditApproval: async (id: string) => {
    const response = await axiosInstance.put(`/user/reports/${id}/request-edit`);
    return response.data;
  },

  getReports: async (page = 1, limit = 10, filters?: { dateFrom?: string; dateTo?: string }) => {
    const response = await axiosInstance.get('/user/reports', {
      params: {
        page,
        limit,
        ...(filters?.dateFrom && { dateFrom: filters.dateFrom }),
        ...(filters?.dateTo && { dateTo: filters.dateTo })
      }
    });
    console.log('[API] Get reports response:', {
      reportCount: response.data?.data?.length,
      firstReportHasSigs: !!response.data?.data?.[0]?.signatures,
      firstReportSigKeys: response.data?.data?.[0]?.signatures ? Object.keys(response.data?.data?.[0]?.signatures) : [],
    });
    return response.data;
  },
};
