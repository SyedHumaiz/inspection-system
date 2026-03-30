'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authUtils } from '@/lib/auth';
import { ProfileDropdown } from './ProfileDropdown';

export function UserHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const isDashboardRoot = pathname === '/dashboard/user';

  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const currentUser = authUtils.getUser();
    setUser(currentUser);
  }, []);

  const handleLogout = async () => {
    await authUtils.logout();
    router.push('/auth/login');
  };

  const handleBack = () => {
    router.push('/dashboard/user');
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-100 flex-shrink-0 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <div className="flex items-center gap-6">
          {!isDashboardRoot && (
            <button
              onClick={handleBack}
              className="group w-10 h-10 flex items-center justify-center border-2 border-gray-100 text-gray-400 hover:text-sky-600 hover:border-sky-600 rounded-lg transition-all shadow-sm bg-white"
              title="Back to Dashboard"
            >
              <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          <div className="flex flex-col">
            <h1 className="text-2xl font-black text-gray-900 tracking-tight uppercase">
              SITE ENGINEER <span className="text-sky-600 underline">PANEL</span>
            </h1>
            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Construction Inspection System</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ProfileDropdown user={user} onLogout={handleLogout} themeColor="sky" />
        </div>
      </div>
    </header>
  );
}
