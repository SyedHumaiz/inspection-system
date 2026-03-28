'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import auditApi, { AuditLogEntry, AuditLogFilters } from '@/lib/auditApi';

const ACTION_OPTIONS = [
  { value: 'all', label: 'All Actions' },
  { value: 'CREATE_PROJECT', label: 'Create Project' },
  { value: 'UPDATE_PROJECT', label: 'Update Project' },
  { value: 'CREATE_MANAGER', label: 'Create Manager' },
  { value: 'CREATE_USER', label: 'Create User' },
  { value: 'STATUS_CHANGED', label: 'Status Changed' },
  { value: 'ASSIGN_PROJECT', label: 'Assign Project' },
  { value: 'UNASSIGN_PROJECT', label: 'Unassign Project' },
  { value: 'LOGIN', label: 'Login' },
  { value: 'CREATE_REPORT', label: 'Create Report' },
  { value: 'APPROVE_REPORT', label: 'Approve Report' },
  { value: 'REJECT_REPORT', label: 'Reject Report' },
];

const ACTOR_TYPE_OPTIONS = [
  { value: 'all', label: 'All Users' },
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'user', label: 'User' },
];

const TARGET_TYPE_OPTIONS = [
  { value: 'all', label: 'All Modules' },
  { value: 'project', label: 'Project' },
  { value: 'manager', label: 'Manager' },
  { value: 'user', label: 'User' },
  { value: 'report', label: 'Report' },
  { value: 'admin', label: 'Admin' },
];

const ACTION_BADGE_COLORS: Record<string, string> = {
  CREATE_PROJECT: 'bg-emerald-100 text-emerald-800',
  UPDATE_PROJECT: 'bg-blue-100 text-blue-800',
  CREATE_MANAGER: 'bg-emerald-100 text-emerald-800',
  CREATE_USER: 'bg-emerald-100 text-emerald-800',
  STATUS_CHANGED: 'bg-amber-100 text-amber-800',
  ASSIGN_PROJECT: 'bg-indigo-100 text-indigo-800',
  UNASSIGN_PROJECT: 'bg-orange-100 text-orange-800',
  LOGIN: 'bg-sky-100 text-sky-800',
  CREATE_REPORT: 'bg-emerald-100 text-emerald-800',
  APPROVE_REPORT: 'bg-green-100 text-green-800',
  REJECT_REPORT: 'bg-red-100 text-red-800',
};

const ACTOR_BADGE_COLORS: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-800',
  manager: 'bg-teal-100 text-teal-800',
  user: 'bg-gray-100 text-gray-700',
};

function formatAction(action: string): string {
  return action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-24"></div><div className="h-3 bg-gray-100 rounded w-16 mt-1"></div></td>
      <td className="px-4 py-3"><div className="h-5 bg-gray-200 rounded-full w-16"></div></td>
      <td className="px-4 py-3"><div className="h-5 bg-gray-200 rounded-full w-28"></div></td>
      <td className="px-4 py-3"><div className="h-5 bg-gray-200 rounded-full w-16"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-48"></div></td>
    </tr>
  );
}

// Detail Modal
function DetailModal({ log, onClose }: { log: AuditLogEntry | null; onClose: () => void }) {
  if (!log) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-xl flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Audit Log Details</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg transition">
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-5 space-y-5">
          {/* Timestamp */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Timestamp</p>
            <p className="text-sm text-gray-900">{formatDate(log.timestamp)} at {formatTime(log.timestamp)}</p>
          </div>
          {/* Action */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Action</p>
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${ACTION_BADGE_COLORS[log.action] || 'bg-gray-100 text-gray-800'}`}>
              {formatAction(log.action)}
            </span>
          </div>
          {/* Actor */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Actor</p>
            <div className="flex items-center gap-2">
              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${ACTOR_BADGE_COLORS[log.actorType] || 'bg-gray-100 text-gray-800'}`}>
                {log.actorType}
              </span>
              <span className="text-xs text-gray-500 font-mono">{log.actorId}</span>
            </div>
          </div>
          {/* Target */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Target</p>
            <div className="flex items-center gap-2">
              <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 capitalize">{log.targetType}</span>
              <span className="text-xs text-gray-500 font-mono">{log.targetId}</span>
            </div>
          </div>
          {/* Details */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Details</p>
            <p className="text-sm text-gray-900 bg-gray-50 rounded-lg p-3 border border-gray-100">
              {log.details || 'No details available'}
            </p>
          </div>
          {/* Log ID */}
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Log ID</p>
            <p className="text-xs text-gray-500 font-mono">{log._id}</p>
          </div>
        </div>
        <div className="border-t border-gray-200 px-6 py-4">
          <button onClick={onClose} className="w-full px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition font-medium text-sm">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function AuditLogsContent() {
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  // Filters
  const [actionFilter, setActionFilter] = useState('all');
  const [actorTypeFilter, setActorTypeFilter] = useState('all');
  const [targetTypeFilter, setTargetTypeFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Debounce search
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 400);
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current); };
  }, [searchInput]);

  // Reset page on filter change
  useEffect(() => {
    setPage(1);
  }, [actionFilter, actorTypeFilter, targetTypeFilter, startDate, endDate]);

  // Fetch data
  const fetchLogs = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters: AuditLogFilters = {
        page,
        limit,
        action: actionFilter,
        actorType: actorTypeFilter,
        targetType: targetTypeFilter,
        search: debouncedSearch,
        startDate,
        endDate,
      };
      const result = await auditApi.getAuditLogs(filters);
      setLogs(result.data);
      setTotal(result.total);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, actionFilter, actorTypeFilter, targetTypeFilter, debouncedSearch, startDate, endDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const totalPages = Math.ceil(total / limit);

  const handleClearFilters = () => {
    setActionFilter('all');
    setActorTypeFilter('all');
    setTargetTypeFilter('all');
    setStartDate('');
    setEndDate('');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const hasActiveFilters = actionFilter !== 'all' || actorTypeFilter !== 'all' || targetTypeFilter !== 'all' || startDate || endDate || debouncedSearch;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <button
                onClick={() => router.push('/dashboard/admin')}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium mb-2 inline-flex items-center gap-1"
              >
                ← Back to Dashboard
              </button>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Audit Logs</h1>
              <p className="text-gray-500 text-sm mt-1">Track and analyze all system activities</p>
            </div>
            <div className="text-sm text-gray-500">
              <span className="font-semibold text-gray-900">{total.toLocaleString()}</span> total records
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Filters</h2>
            {hasActiveFilters && (
              <button onClick={handleClearFilters} className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                Clear All
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {/* Search */}
            <div className="xl:col-span-2">
              <label className="block text-xs font-medium text-gray-500 mb-1">Search</label>
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search in details..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Action Type */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Action</label>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
              >
                {ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Actor Type */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">User Type</label>
              <select
                value={actorTypeFilter}
                onChange={(e) => setActorTypeFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
              >
                {ACTOR_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* End Date */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Timestamp</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Actor</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Action</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Target</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider sticky top-0 bg-gray-50">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-16 text-center">
                      <svg className="mx-auto h-12 w-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-gray-500 font-medium">No audit logs found</p>
                      <p className="text-gray-400 text-sm mt-1">Try adjusting your filters</p>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr
                      key={log._id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-blue-50/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-sm font-medium text-gray-900">{formatDate(log.timestamp)}</p>
                        <p className="text-xs text-gray-500">{formatTime(log.timestamp)}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${ACTOR_BADGE_COLORS[log.actorType] || 'bg-gray-100 text-gray-800'}`}>
                          {log.actorType}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${ACTION_BADGE_COLORS[log.action] || 'bg-gray-100 text-gray-800'}`}>
                          {formatAction(log.action)}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 capitalize">
                          {log.targetType}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-gray-700 truncate max-w-xs" title={log.details || ''}>
                          {log.details || '—'}
                        </p>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!isLoading && total > 0 && (
            <div className="border-t border-gray-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50/50">
              <p className="text-sm text-gray-600">
                Showing <span className="font-semibold">{(page - 1) * limit + 1}</span>–<span className="font-semibold">{Math.min(page * limit, total)}</span> of{' '}
                <span className="font-semibold">{total.toLocaleString()}</span> results
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  ← Prev
                </button>
                <div className="flex items-center gap-1">
                  {/* Show page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition ${
                          page === pageNum
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Detail Modal */}
      <DetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  );
}

export default function AuditLogsPage() {
  return (
    <ProtectedRoute requiredRole="admin">
      <AuditLogsContent />
    </ProtectedRoute>
  );
}
