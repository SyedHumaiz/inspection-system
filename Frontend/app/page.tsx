'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authUtils } from '@/lib/auth';
import { authApi } from '@/lib/api';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const checkAuthStatus = async () => {
      // 1. Initial check: Local Storage (Client-side fast path)
      if (authUtils.isAuthenticated()) {
        const user = authUtils.getUser();
        console.log('[Root] Authenticated via localStorage, redirecting...', user?.role);
        redirectBasedOnRole(user?.role);
        return;
      }

      // 2. Secondary check: Backend Session (Cookie-based sync)
      try {
        console.log('[Root] Checking backend session...');
        const response = await authApi.me();
        if (response.user) {
          console.log('[Root] Backend session confirmed, redirecting...', response.user.role);
          authUtils.setUser(response.user);
          redirectBasedOnRole(response.user.role);
          return;
        }
      } catch (err) {
        console.log('[Root] No valid session, redirecting to login.');
      }

      router.replace('/auth/login');
    };

    const redirectBasedOnRole = (role?: string) => {
      if (role === 'admin') {
        router.replace('/dashboard/admin');
      } else if (role === 'manager') {
        router.replace('/dashboard/manager/select-project');
      } else if (role === 'user') {
        router.replace('/dashboard/user');
      } else {
        router.replace('/auth/login');
      }
    };

    checkAuthStatus();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="mt-4 text-gray-600">Redirecting...</p>
      </div>
    </div>
  );
}
