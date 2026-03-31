'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useProject } from '@/lib/ProjectContext';
import { authUtils } from '@/lib/auth';
import { ProfileDropdown } from './ProfileDropdown';

interface ManagerHeaderProps {
  title?: string;
  subtitle?: string;
  onLogout?: () => void;
}

export const ManagerHeader: React.FC<ManagerHeaderProps> = ({ title, subtitle, onLogout }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { activeProject, clearActiveProject } = useProject();

  // Root dashboard path
  const isDashboardRoot = pathname === '/dashboard/manager';

  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const currentUser = authUtils.getUser();
    setUser(currentUser);
  }, []);

  const handleChangeProject = () => {
    clearActiveProject();
    router.push('/dashboard/manager/select-project');
  };

  const handleLogout = () => {
    clearActiveProject();
    authUtils.logout();
    router.push('/auth/login');
  };

  const handleBack = () => {
    router.push('/dashboard/manager');
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {/* Top Bar: Back, Title, and Profile */}
        <div className="flex justify-between items-center gap-4">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            {!isDashboardRoot && (
              <button
                onClick={handleBack}
                className="group w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center border-2 border-gray-100 text-gray-400 hover:text-indigo-600 hover:border-indigo-600 rounded-lg transition-all shadow-sm bg-white shrink-0"
                title="Back to Dashboard"
              >
                <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}

            <div className="flex flex-col min-w-0">
              <h1 className="text-lg sm:text-2xl font-black text-gray-900 uppercase tracking-tight truncate leading-tight">
                {title || (
                  <>MANAGER <span className="text-indigo-600 underline">PANEL</span></>
                )}
              </h1>
              <p className="text-gray-400 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mt-0.5 truncate italic">
                {subtitle || "Construction Inspection System"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Desktop Actions */}
            {activeProject && (
              <button
                onClick={handleChangeProject}
                className="hidden sm:flex px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition font-black uppercase tracking-widest text-[10px] border border-indigo-100 shadow-sm"
              >
                Change Project
              </button>
            )}

            {/* Desktop Divider */}
            {activeProject && <div className="hidden sm:block h-6 w-px bg-gray-200 mx-1"></div>}

            {/* Profile Dropdown (Top Right Always) */}
            <ProfileDropdown user={user} onLogout={handleLogout} themeColor="indigo" />
          </div>
        </div>

        {/* Mobile Actions Bar (Only if project selected) */}
        {activeProject && (
          <div className="mt-3 pt-3 border-t border-gray-50 flex sm:hidden items-center justify-start overflow-x-auto no-scrollbar">
            <button
              onClick={handleChangeProject}
              className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition font-black uppercase tracking-widest text-[9px] border border-indigo-100 shadow-sm whitespace-nowrap"
            >
              Change Project
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
