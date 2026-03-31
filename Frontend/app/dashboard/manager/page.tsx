'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authUtils, type ManagerUser } from '@/lib/auth';
import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { managerApi } from '@/lib/api';
import { useProject } from '@/lib/ProjectContext';
import { toast } from 'react-hot-toast';
import { ManagerHeader } from '@/components/ManagerHeader';

function ManagerDashboardContent() {
  const router = useRouter();
  const { activeProject, isLoading: isProjectLoading } = useProject();
  const [user, setUser] = useState<ManagerUser | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Wait for project context to load
    if (isProjectLoading) return;

    // Redirect to select-project if no project is active
    if (!activeProject) {
      router.push('/dashboard/manager/select-project');
      return;
    }

    const currentUser = authUtils.getUser() as ManagerUser;
    setUser(currentUser);
    fetchStats(activeProject._id);
  }, [router, activeProject, isProjectLoading]);

  const fetchStats = async (projectId: string) => {
    try {
      const dashboardStats = await managerApi.getDashboardStats(projectId);
      setStats(dashboardStats);
    } catch (error) {
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Calculate Empty State: If manager has 0 assigned projects
  const hasNoProjects = stats?.totalProjects === 0;

  if (hasNoProjects) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <ManagerHeader />

        <main className="flex-1 flex items-center justify-center p-8">
          <div className="bg-white rounded-lg shadow-xl p-10 max-w-lg w-full text-center border top-0">
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No Project Assigned Yet</h2>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">
              You currently do not have any projects assigned to you. Once an administrator assigns you to a project, your dashboard will become active.
            </p>
            <p className="text-sm font-semibold text-blue-600">Please contact your administrator for project assignment.</p>
          </div>
        </main>
      </div>
    );
  }

  const menuCards = [
    {
      title: 'User Management',
      description: 'Create site engineers and assign them to your projects',
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 12H9m6 0a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      link: '/dashboard/manager/users',
      color: 'bg-indigo-50',
      ctaText: 'Manage Users'
    },
    {
      title: 'Report Configuration',
      description: 'Configure plots, contractors, and towers for inspection reports',
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.26 2.37 1.805a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.26 3.31-1.805 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924-1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.26-2.37-1.805a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.26-3.31 1.805-2.37a1.724 1.724 0 002.572-1.065zM12 15a3 3 0 100-6 3 3 0 000 6z" />
        </svg>
      ),
      link: '/dashboard/manager/report-config',
      color: 'bg-indigo-50',
      ctaText: 'Configure Setup'
    },
    {
      title: 'Inspection Reports',
      description: 'View all reports under your assigned projects, filter by date and contractor',
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      link: '/dashboard/manager/reports',
      color: 'bg-indigo-50',
      ctaText: 'View Reports'
    },
    {
      title: 'Review Requests',
      description: 'Approve or reject update requests and edit permissions from site engineers',
      badge: stats?.pendingReviews > 0 ? stats.pendingReviews : null,
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      link: '/dashboard/manager/review-requests',
      color: 'bg-indigo-50',
      ctaText: 'Review Now'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <ManagerHeader />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 mb-8 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 -mr-16 -mt-16 bg-indigo-50 rounded-full opacity-20 transition-transform group-hover:scale-110 duration-500"></div>
          <div className="relative z-10">
            <h2 className="text-2xl font-black text-gray-900 mb-2 uppercase tracking-tight">Welcome, {user?.name}!</h2>
            <p className="text-gray-500 font-medium">You are managing <span className="text-indigo-600 font-black underline uppercase">{activeProject?.name}</span>. Oversee your team and inspection registry below.</p>
          </div>
        </div>

        {/* Stats Section */}
        {/* Desktop: Separate Cards */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 ring-2 ring-indigo-500/10">
            <h3 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] mb-2">Active Project</h3>
            <p className="text-lg font-black text-gray-900 truncate" title={activeProject?.name}>
              {activeProject?.name || 'None selected'}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 hover:border-indigo-200 transition-colors">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Assigned Users</h3>
            <p className="text-3xl font-black text-gray-900">{stats?.totalUsers || 0}</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 hover:border-indigo-200 transition-colors">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Inspection Reports</h3>
            <p className="text-3xl font-black text-gray-900">{stats?.totalReports || 0}</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 hover:border-indigo-200 transition-colors">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Pending Reviews</h3>
            <p className="text-3xl font-black text-gray-900">{stats?.pendingReviews || 0}</p>
          </div>
        </div>

        {/* Mobile: Combined Single Card */}
        <div className="md:hidden bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-8">
          <h3 className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] mb-6 border-b border-gray-50 pb-3">Dashboard Overview</h3>
          <div className="grid grid-cols-2 gap-y-8 gap-x-4">
            <div>
              <h4 className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Active Project</h4>
              <p className="text-sm font-black text-gray-900 truncate">{activeProject?.name || 'None'}</p>
            </div>
            <div>
              <h4 className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Users</h4>
              <p className="text-2xl font-black text-gray-900">{stats?.totalUsers || 0}</p>
            </div>
            <div>
              <h4 className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Reports</h4>
              <p className="text-2xl font-black text-gray-900">{stats?.totalReports || 0}</p>
            </div>
            <div>
              <h4 className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Pending</h4>
              <p className="text-2xl font-black text-gray-900 text-indigo-600">{stats?.pendingReviews || 0}</p>
            </div>
          </div>
        </div>

        {/* Navigation Modules */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
          {menuCards.map((card, idx) => (
            <div
              key={idx}
              onClick={() => router.push(card.link)}
              className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer flex flex-col justify-between"
            >
              <div className={`absolute top-0 right-0 w-48 h-48 -mr-12 -mt-12 rounded-full opacity-10 transition-transform group-hover:scale-110 duration-500 ${card.color}`}></div>
              
              <div className="relative z-10">
                <div className="flex items-center space-x-5 mb-6">
                  <div className={`p-4 rounded-xl ${card.color} transition-transform group-hover:scale-110 duration-300 border border-gray-50`}>
                    {card.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center">
                      <h3 className="text-xl font-black text-gray-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">
                        {card.title}
                      </h3>
                      {card.badge && (
                        <span className="ml-3 inline-flex items-center justify-center px-2 py-1 text-[10px] font-black leading-none text-white bg-red-600 rounded-full">
                          {card.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-500 text-sm font-medium mt-1">{card.description}</p>
                  </div>
                </div>

                <div className="inline-flex items-center justify-center text-xs font-black text-indigo-600 group-hover:translate-x-2 transition-transform gap-2 uppercase tracking-widest">
                  {card.ctaText}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </div>
              </div>
            </div>
          ))}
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
