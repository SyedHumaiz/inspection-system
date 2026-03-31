'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authUtils } from '@/lib/auth';

import { authApi } from '@/lib/api';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  requiredRole?: string;
}

export function ProtectedRoute({ children, allowedRoles, requiredRole }: ProtectedRouteProps) {
  const roles = allowedRoles ?? (requiredRole ? [requiredRole] : null);
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    const checkAuth = async () => {
      try {
        // Fetch the genuine session from the backend via HTTP-Only cookie
        const response = await authApi.me();
        
        if (!isMounted) return;
        
        const user = response.user;
        
        // Update local cache just in case
        authUtils.setUser(user);
        
        // AUTHENTICATION CHECK: Is the user logged in?
        if (!user) {
          throw new Error('Not authenticated');
        }

        // ROLE CHECK: If roles are specified, check if user has one of them
        const userRole = user?.role ?? '';
        if (roles && !roles.includes(userRole)) {
          console.warn(`[RBAC] Access Denied: User role '${userRole}' not in allowed list:`, roles);
          router.replace('/');
          return;
        }

        setIsAuthorized(true);
      } catch (error) {
        if (!isMounted) return;
        console.error('Auth verification failed', error);
        await authUtils.logout();
        router.replace('/auth/login');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    checkAuth();
    
    return () => {
      isMounted = false;
    };
  }, [router, roles]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}
