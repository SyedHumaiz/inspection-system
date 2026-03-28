import axiosInstance from './axios';

export interface AuditLogEntry {
  _id: string;
  actorId: string;
  actorType: 'admin' | 'manager' | 'user';
  action: string;
  targetType: string;
  targetId: string;
  details?: string;
  timestamp: string;
}

export interface AuditLogsResponse {
  data: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface AuditLogFilters {
  page?: number;
  limit?: number;
  action?: string;
  actorType?: string;
  targetType?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export const auditApi = {
  getAuditLogs: async (filters: AuditLogFilters = {}): Promise<AuditLogsResponse> => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== 'all') {
        params.append(key, String(value));
      }
    });
    const response = await axiosInstance.get<AuditLogsResponse>(`/admin/audit-logs?${params.toString()}`);
    return response.data;
  },

  getAuditLogById: async (id: string): Promise<AuditLogEntry> => {
    const response = await axiosInstance.get<{ data: AuditLogEntry }>(`/admin/audit-logs/${id}`);
    return response.data.data;
  },
};

export default auditApi;
