'use client';

import { useRouter, usePathname } from 'next/navigation';
import { authUtils } from '@/lib/auth';
import { useEffect, useState } from 'react';
import { ProfileDropdown } from './ProfileDropdown';

interface AdminHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  backPath?: string;
  children?: React.ReactNode;
}

export function AdminHeader({ title, subtitle, showBack, backPath, children }: AdminHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const currentUser = authUtils.getUser();
    setUser(currentUser);
  }, []);

  const handleLogout = () => {
    authUtils.logout();
    router.push('/auth/login');
  };

  const handleBack = () => {
    if (backPath) {
      router.push(backPath);
      return;
    }
    
    // Explicit hierarchical back navigation
    // e.g. /dashboard/admin/users -> /dashboard/admin
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length > 1) {
      const parentPath = '/' + segments.slice(0, -1).join('/');
      router.push(parentPath);
    } else {
      router.push('/dashboard/admin');
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {/* Top bar: Back, Title, and Profile */}
        <div className="flex justify-between items-center gap-4">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            {showBack && (
              <button
                onClick={handleBack}
                className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 hover:text-indigo-600 group shrink-0"
                title="Go Back"
              >
                <svg className="w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}
            <div className="flex flex-col min-w-0">
              <h1 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight uppercase truncate leading-tight">
                {title || (
                  <>Dashboard <span className="text-indigo-600 underline text-lg sm:text-3xl">ADMIN</span></>
                )}
              </h1>
              <p className="text-gray-400 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mt-0.5 truncate">
                {subtitle || "Construction Inspection System"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Desktop Actions */}
            <div className="hidden sm:flex items-center gap-3">
              {children}
            </div>
            
            {/* Desktop Divider */}
            {children && <div className="h-6 w-px bg-gray-200 mx-1 hidden sm:block"></div>}
            
            {/* Profile Dropdown (Top Right Always) */}
            <ProfileDropdown user={user} onLogout={handleLogout} themeColor="indigo" />
          </div>
        </div>

        {/* Mobile Actions Bar (Only if children exist) */}
        {children && (
          <div className="mt-3 pt-3 border-t border-gray-50 sm:hidden flex items-center justify-start overflow-x-auto no-scrollbar">
            {children}
          </div>
        )}
      </div>
    </header>
  );
}
