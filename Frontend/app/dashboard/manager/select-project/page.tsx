'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { managerApi } from '@/lib/api';
import { useProject } from '@/lib/ProjectContext';
import { toast } from 'react-hot-toast';
import { authUtils } from '@/lib/auth';

interface Project {
  _id: string;
  name: string;
  location: string;
}

export default function ProjectSelectionPage() {
  const router = useRouter();
  const { setActiveProject } = useProject();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const currentUser = authUtils.getUser();
    if (!currentUser) {
      router.push('/auth/login');
      return;
    }
    setUser(currentUser);
    fetchProjects();
  }, [router]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const projectsList = await managerApi.getProjects();
      if (Array.isArray(projectsList)) {
        setProjects(projectsList);
      } else if (projectsList?.data && Array.isArray(projectsList.data)) {
        setProjects(projectsList.data);
      } else {
        setProjects([]);
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProject = (project: Project) => {
    setActiveProject(project);
    router.push('/dashboard/manager');
  };

  const handleLogout = () => {
    authUtils.logout();
    setActiveProject(null);
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading projects...</p>
        </div>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Header */}
        <header className="bg-white shadow">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center w-full">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Select a Project</h1>
              <p className="text-gray-600 mt-1">Construction Inspection System</p>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-8">
          <div className="bg-white rounded-lg shadow-xl p-10 max-w-lg w-full text-center border">
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No Projects Assigned</h2>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">
              You currently do not have any projects assigned to you. Once an administrator assigns you to a project, you will be able to access the dashboard.
            </p>
            <p className="text-sm font-semibold text-blue-600">Please contact your administrator for project assignment.</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Select a Project</h1>
            <p className="text-gray-600 mt-1">Choose which project you'd like to work with</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-gray-500">Logged in as</p>
              <p className="font-semibold text-gray-900">{user?.name}</p>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Your Assigned Projects</h2>
          <p className="text-gray-600 mt-1">Select a project to access the management dashboard</p>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <button
              key={project._id}
              onClick={() => handleSelectProject(project)}
              className="text-left bg-white rounded-lg shadow-md hover:shadow-lg transition-all border border-gray-200 hover:border-blue-400 p-6 group cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center group-hover:bg-blue-100 transition">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <svg className="w-6 h-6 text-gray-300 group-hover:text-blue-500 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition">
                {project.name}
              </h3>
              <p className="text-gray-600 text-sm mb-4">
                <span className="text-gray-500">Location:</span> {project.location}
              </p>
              <div className="pt-4 border-t border-gray-200">
                <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full group-hover:bg-blue-100 transition">
                  Click to select
                </span>
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
