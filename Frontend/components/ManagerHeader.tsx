'use client';

import { useRouter } from 'next/navigation';
import { useProject } from '@/lib/ProjectContext';
import { authUtils } from '@/lib/auth';

interface ManagerHeaderProps {
  onLogout?: () => void;
}

export const ManagerHeader: React.FC<ManagerHeaderProps> = ({ onLogout }) => {
  const router = useRouter();
  const { activeProject, clearActiveProject } = useProject();

  const handleChangeProject = () => {
    clearActiveProject();
    router.push('/dashboard/manager/select-project');
  };

  const handleLogout = () => {
    clearActiveProject();
    authUtils.logout();
    router.push('/auth/login');
  };

  return (
    <header className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-gray-900">Manager Dashboard</h1>
              {activeProject && (
                <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-semibold rounded-full">
                  Project: {activeProject.name}
                </span>
              )}
            </div>
            <p className="text-gray-600">Construction Inspection System</p>
          </div>
          <div className="flex items-center gap-3">
            {activeProject && (
              <button
                onClick={handleChangeProject}
                className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition font-medium border border-blue-200"
              >
                Change Project
              </button>
            )}
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium shadow-sm"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
