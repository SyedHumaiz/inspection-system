'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authUtils } from '@/lib/auth';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (authUtils.isAuthenticated()) {
      const user = authUtils.getUser();
      // User is authenticated, redirect to their specific dashboard
      if (user?.role === 'admin') {
        router.push('/dashboard/admin');
      } else if (user?.role === 'manager') {
        router.push('/dashboard/manager/select-project');
      } else if (user?.role === 'user') {
        router.push('/dashboard/user');
      } else {
        // Fallback for unknown roles
        router.push('/auth/login');
      }
    } else {
      // User is not authenticated, redirect to login
      router.push('/auth/login');
    }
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
