'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authUtils, type ManagerUser } from '@/lib/auth';
import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { managerApi } from '@/lib/api';
import { useProject } from '@/lib/ProjectContext';
import { ManagerHeader } from '@/components/ManagerHeader';
import { toast } from 'react-hot-toast';

function ManagerDashboardContent() {
  const router = useRouter();
  const { activeProject, isLoading: projectLoading } = useProject();
  const [user, setUser] = useState<ManagerUser | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = authUtils.getUser() as ManagerUser;
    setUser(currentUser);
    // initialize based on activeProject (ProjectContext)
    initializeProject();
  }, []);

  const initializeProject = async () => {
    try {
      // Require an active project from ProjectContext. If missing, redirect to selection.
      if (!activeProject) {
        router.push('/dashboard/manager/select-project');
        return;
      }

      // Fetch stats for the active project
      fetchStats();
    } catch (error) {
      console.error('Failed to initialize project:', error);
      toast.error('Failed to load projects');
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const dashboardStats = await managerApi.getDashboardStats(activeProject?._id);
      setStats(dashboardStats);
    } catch (error) {
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeProject) {
      fetchStats();
    }
  }, [activeProject]);

  if (loading || projectLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }
  // If no active project, the select-project page will handle empty state.

  return (
    <div className="min-h-screen bg-gray-50">
      <ManagerHeader />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome, {user?.name}!</h2>
          <p className="text-gray-500">You are logged in as a Manager. Here is an overview of your assigned projects.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-indigo-500">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Total Projects</h3>
            <p className="text-3xl font-bold text-gray-900">{stats?.totalProjects || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Total Users</h3>
            <p className="text-3xl font-bold text-gray-900">{stats?.totalUsers || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Total Reports</h3>
            <p className="text-3xl font-bold text-gray-900">{stats?.totalReports || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Pending Reviews</h3>
            <p className="text-3xl font-bold text-gray-900">{stats?.pendingReviews || 0}</p>
          </div>
        </div>

        {/* Navigation Modules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link href="/dashboard/manager/users" className="block w-full text-left bg-white border border-gray-200 rounded-lg shadow-sm p-6 hover:shadow-md transition group">
            <div className="w-12 h-12 bg-blue-50 border border-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-blue-100 transition">
              {/* Users Icon */}
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 12H9m6 0a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">User Management</h3>
            <p className="text-gray-600 text-sm">Create site engineers and assign them to your projects.</p>
          </Link>


          <Link href="/dashboard/manager/report-config" className="block w-full text-left bg-white border border-gray-200 rounded-lg shadow-sm p-6 hover:shadow-md transition group">
            <div className="w-12 h-12 bg-teal-50 border border-teal-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-teal-100 transition">
              <svg className="w-6 h-6 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.26 2.37 1.805a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.26 3.31-1.805 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.26-2.37-1.805a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.26-3.31 1.805-2.37a1.724 1.724 0 002.572-1.065zM12 15a3 3 0 100-6 3 3 0 000 6z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Report Configuration</h3>
            <p className="text-gray-600 text-sm">Configure plots, contractors, and towers for inspection reports.</p>
          </Link>

          <Link href="/dashboard/manager/reports" className="block w-full text-left bg-white border border-gray-200 rounded-lg shadow-sm p-6 hover:shadow-md transition group">
            <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-indigo-100 transition">
              {/* Reports Icon */}
              <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Inspection Reports</h3>
            <p className="text-gray-600 text-sm">View all reports under your assigned projects, filter by date and contractor.</p>
          </Link>

          <Link href="/dashboard/manager/review-requests" className="block w-full text-left bg-white border border-gray-200 rounded-lg shadow-sm p-6 hover:shadow-md transition group">
            <div className="w-12 h-12 bg-red-50 border border-red-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-red-100 transition">
              {/* Check Circle Icon */}
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Review Requests {stats?.pendingReviews > 0 && <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 bg-red-600 rounded-full">{stats.pendingReviews}</span>}</h3>
            <p className="text-gray-600 text-sm">Approve or reject update requests and edit permissions from site engineers.</p>
          </Link>
        </div>
      </main>
    </div>

  );
}

export default function ManagerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["manager"]}>
      <ManagerDashboardContent />
    </ProtectedRoute>
  );
}
