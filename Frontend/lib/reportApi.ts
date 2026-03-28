import axiosInstance from './axios';
import { Project, AppUser, Manager } from './types';

export interface InspectionReport {
  _id: string;
  IRNumber?: string;
  projectId: Project;
  userId: AppUser;
  title: string;
  description?: string;
  remarks?: string;
  plotNo?: string;
  location?: string;
  drawingRef?: string;
  levelStage?: string;
  clientName?: string;
  consultantName?: string;
  consultantRep?: string;
  consultantCell?: string;
  inspectionDate?: string;
  signatures?: {
    contractor?: string;
    client?: string;
    consultant?: string;
  };
  status: 'submitted' | 'pending' | 'edit_approved' | 'approved' | 'rejected';
  contractorName?: string;
  approvedBy?: Manager;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportFilters {
  page?: number;
  limit?: number;
  projectId?: string;
  contractorName?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  search?: string;
}

export interface ReportsResponse {
  data: InspectionReport[];
  total: number;
  page: number;
  limit: number;
  contractors: string[];
}

const reportApi = {
  getReports: async (filters: ReportFilters = {}): Promise<ReportsResponse> => {
    const params = new URLSearchParams();
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.projectId && filters.projectId !== 'all') params.append('projectId', filters.projectId);
    if (filters.contractorName && filters.contractorName !== 'all') params.append('contractorName', filters.contractorName);
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.search) params.append('search', filters.search);

    const response = await axiosInstance.get(`/reports?${params.toString()}`);
    return response.data;
  },

  getReportById: async (id: string): Promise<InspectionReport> => {
    const response = await axiosInstance.get(`/reports/${id}`);
    return response.data.report || response.data;
  },
};

export default reportApi;
