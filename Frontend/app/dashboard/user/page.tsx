'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { userApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { authUtils } from '@/lib/auth';

function UserDashboardContent() {
  const router = useRouter();
  const [stats, setStats] = useState({ totalReports: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await userApi.getReports(1, 1, {});
      setStats({
        totalReports: res.pagination?.total || 0,
      });
    } catch (error) {
      console.error('Failed to fetch stats');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await authUtils.logout();
    router.push('/auth/login');
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  const menuCards = [
    {
      title: 'Generate Report',
      description: 'Create a new inspection report for your project',
      icon: (
        <svg className="w-8 h-8 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      link: '/dashboard/user/reports/create',
      color: 'bg-sky-50'
    },
    {
      title: 'View History & Edits',
      description: 'Review your reports and request edit approvals',
      icon: (
        <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      ),
      link: '/dashboard/user/reports',
      color: 'bg-indigo-50'
    }
  ];

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-gray-50">
       <header className="bg-white shadow-sm border-b border-gray-100 flex-shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">SITE ENGINEER <span className="text-sky-600 underline">PANEL</span></h1>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition font-bold"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Dashboard Overview</h2>
            <p className="text-gray-500 mt-1">Manage inspections and report status</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {menuCards.map((card, idx) => (
            <div
              key={idx}
            className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 overflow-hidden"
            >
              <div className={`absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full opacity-10 transition-transform group-hover:scale-110 ${card.color}`}></div>
              
              <div className="flex items-center space-x-4 mb-4">
                <div className={`p-4 rounded-xl ${card.color}`}>
                  {card.icon}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 group-hover:text-sky-600 transition-colors uppercase tracking-tight">{card.title}</h3>
                  <p className="text-gray-500 text-sm font-medium">{card.description}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(card.link);
                }}
                className="inline-flex items-center justify-center text-sm font-black text-[#2563EB] mt-4 group-hover:translate-x-2 transition-transform gap-2"
              >
                Enter Module
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="mt-12">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm inline-block">
            <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em]">Total Submissions</p>
            <p className="text-4xl font-black text-sky-900 mt-1">{stats.totalReports}</p>
          </div>
        </div>
        </div>
      </main>
    </div>
  );
}

export default function UserDashboard() {
  return (
    <ProtectedRoute allowedRoles={['user']}>
      <UserDashboardContent />
    </ProtectedRoute>
  );
}
