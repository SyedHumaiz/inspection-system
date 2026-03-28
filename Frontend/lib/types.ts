export interface Project {
  _id: string;
  name: string;
  location: string;
  adminIds: string[];
  managerIds: string[];
  userIds: string[];
  createdByAdminId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Manager {
  _id: string;
  name: string;
  email: string;
  createdBy: string;
  projects: string[];
  assignedProjects?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppUser {
  _id: string;
  name: string;
  email: string;
  createdBy: string;
  createdByType: 'admin' | 'manager';
  managerId: string;
  projectId: string;
  assignedProjects?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Admin {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = any> {
  message?: string;
  data?: T;
  project?: T;
  projects?: T[];
  managers?: Manager[];
  users?: AppUser[];
  admins?: Admin[];
}

export interface AssignmentPayload {
  projectId: string;
  adminIds: string[];
  managerIds: string[];
  userIds: string[];
}
