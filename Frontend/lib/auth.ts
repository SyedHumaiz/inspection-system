const TOKEN_KEY = 'token';
const USER_KEY = 'admin_user';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  entityType: string;
}

export type ManagerUser = AdminUser;
export type SiteUser = AdminUser;

export const authUtils = {
  // Store user
  setUser: (user: AdminUser) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      // Set role cookie for middleware (not HTTP-only so it's readable here)
      document.cookie = `userRole=${user.role}; path=/; max-age=86400; SameSite=Lax; SameSite=Lax`;
    }
  },

  // Get user
  getUser: (): AdminUser | null => {
    if (typeof window === 'undefined') return null;
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  // Check if authenticated (now based on user presence, since token is in cookie)
  isAuthenticated: (): boolean => {
    if (typeof window === 'undefined') return false;
    return !!localStorage.getItem(USER_KEY);
  },

  // Clear auth data
  logout: async () => {
    try {
      // Use dynamic import to avoid circular dependency with api.ts
      const { authApi } = await import('./api');
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(USER_KEY);
        // Clear role cookie
        document.cookie = 'userRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      }
    }
  },
};
