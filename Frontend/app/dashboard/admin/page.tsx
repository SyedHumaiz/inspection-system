'use client';

import { useRouter } from 'next/navigation';
import { authUtils, type AdminUser } from '@/lib/auth';
import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { AdminHeader } from '@/components/AdminHeader';

function AdminDashboardContent() {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);

  useEffect(() => {
    const currentUser = authUtils.getUser() as AdminUser;
    setUser(currentUser);
  }, []);

  const menuCards = [
    {
      title: 'Projects',
      description: 'Create and manage construction projects',
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      link: '/dashboard/admin/projects',
      color: 'bg-indigo-50',
      ctaText: 'Manage Projects'
    },
    {
      title: 'Managers',
      description: 'Create and manage manager accounts',
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 12H9m6 0a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      link: '/dashboard/admin/managers',
      color: 'bg-indigo-50',
      ctaText: 'Review Team'
    },
    {
      title: 'Users',
      description: 'Create and manage site engineer accounts',
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.856-1.487M15 10h.01M13 16h2a2 2 0 100-4h-2.343M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      link: '/dashboard/admin/users',
      color: 'bg-indigo-50',
      ctaText: 'Manage Registry'
    },
    {
      title: 'Audit Logs',
      description: 'View system activity and audit trail',
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      link: '/dashboard/admin/audit-logs',
      color: 'bg-indigo-50',
      ctaText: 'Review Registry'
    },
    {
      title: 'Reports',
      description: 'View and manage inspection reports',
      icon: (
        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4a1 1 0 011-1h16a1 1 0 011 1v2.757a1 1 0 01-.366.894l-4.707 3.528a1 1 0 00-.268.94v2.881a1 1 0 01-.479.857l-3.464 2.235a.5.5 0 01-.757-.429V10.5a1 1 0 00-.268-.94l-4.707-3.528A1 1 0 013 6.757V4z" />
        </svg>
      ),
      link: '/dashboard/admin/reports',
      color: 'bg-indigo-50',
      ctaText: 'View All Reports'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <AdminHeader />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Welcome Section */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 mb-8 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 -mr-16 -mt-16 bg-indigo-50 rounded-full opacity-20 transition-transform group-hover:scale-110 duration-500"></div>
          <div className="relative z-10">
            <h2 className="text-2xl font-black text-gray-900 mb-2 uppercase tracking-tight tracking-tighter">Welcome, {user?.name}!</h2>
            <p className="text-gray-500 font-medium">You are logged in as an <span className="text-indigo-600 font-black underline uppercase">Administrator</span>. Manage projects and team registry below.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* User Info Card */}
          <div className="lg:col-span-3 bg-white border border-gray-200 rounded-2xl shadow-sm p-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 bg-indigo-50 rounded-full opacity-10 transition-transform group-hover:scale-110 duration-500"></div>
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-6 border-b border-gray-50 pb-4">Your Profile • Admin</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">Full Name</p>
                <p className="text-lg font-black text-gray-900">{user?.name}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">Email Address</p>
                <p className="text-lg font-black text-gray-800 break-all">{user?.email}</p>
              </div>
              <div className="flex gap-6">
                <div>
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">Role</p>
                  <p className="inline-flex items-center px-4 py-1 rounded text-[10px] font-black uppercase tracking-widest bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {user?.role}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">Entity</p>
                  <p className="inline-flex items-center px-4 py-1 rounded text-[10px] font-black uppercase tracking-widest bg-gray-50 text-gray-500 border border-gray-100">
                    {user?.entityType}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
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
                  <div>
                    <h3 className="text-xl font-black text-gray-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">
                      {card.title}
                    </h3>
                    <p className="text-gray-500 text-sm font-medium mt-1">{card.description}</p>
                  </div>
                </div>

                <div className="inline-flex items-center justify-center text-xs font-black transition-transform gap-2 uppercase tracking-widest text-indigo-600 group-hover:translate-x-2">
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

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
