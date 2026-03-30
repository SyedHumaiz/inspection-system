'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useProject } from '@/lib/ProjectContext';
import { authUtils } from '@/lib/auth';
import { ProfileDropdown } from './ProfileDropdown';

interface ManagerHeaderProps {
  onLogout?: () => void;
}

export const ManagerHeader: React.FC<ManagerHeaderProps> = ({ onLogout }) => {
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <div className="flex items-center gap-6">
          {!isDashboardRoot && (
            <button
              onClick={handleBack}
              className="group w-10 h-10 flex items-center justify-center border-2 border-gray-200 text-gray-400 hover:text-indigo-600 hover:border-indigo-900 rounded-lg transition-all shadow-sm bg-white"
              title="Back to Dashboard"
            >
              <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          <div className="flex flex-col">
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">MANAGER <span className="text-indigo-600 underline">PANEL</span></h1>
            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mt-0.5">Construction Inspection System</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {activeProject && (
            <button
              onClick={handleChangeProject}
              className="px-4 py-2 bg-white text-indigo-600 rounded-lg hover:bg-slate-50 transition font-black uppercase tracking-widest text-[10px] border border-indigo-100 shadow-sm mr-2"
            >
              Change Project
            </button>
          )}

          <ProfileDropdown user={user} onLogout={handleLogout} themeColor="indigo" />
        </div>
      </div>
    </header>
  );
};
