'use client';

import { InspectionReport } from '@/lib/reportApi';
import { inspectionReportToPdfData } from '@/lib/pdfReportMap';
import { generatePDF } from '@/lib/pdfGenerator';
import DownloadPDFButton from './pdf/DownloadPDFButton';
import { useState } from 'react';

interface ReportDetailModalProps {
  report: InspectionReport | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ReportDetailModal({ report, isOpen, onClose }: ReportDetailModalProps) {
  const [viewingId, setViewingId] = useState<string | null>(null);

  if (!isOpen || !report) return null;

  const handleViewPDF = async () => {
    try {
      setViewingId(report._id);
      await generatePDF(inspectionReportToPdfData(report), 'view');
    } catch (error) {
      console.error('[PDF-VIEW] Error:', error);
    } finally {
      setViewingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const STATUS_BADGE_COLORS: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800 border-amber-200',
    approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    rejected: 'bg-red-100 text-red-800 border-red-200',
    submitted: 'bg-blue-100 text-blue-800 border-blue-200',
    edit_approved: 'bg-purple-100 text-purple-800 border-purple-200',
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
        <div 
          className="relative w-full max-w-2xl transform overflow-hidden rounded-2xl bg-white shadow-2xl transition-all"
        >
          {/* Header */}
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div className="min-w-0">
              <h3 className="text-xl font-black text-gray-900 truncate uppercase tracking-tight">
                Report Details
              </h3>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-0.5">
                ID: #{report._id.substring(report._id.length - 8)}
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-6 space-y-8">
            {/* Title Section */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h4 className="text-2xl font-black text-gray-900 tracking-tight leading-tight">
                  {report.title}
                </h4>
                <div className={`mt-3 inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${STATUS_BADGE_COLORS[report.status] || 'bg-gray-100'}`}>
                  {report.status}
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
              <DetailItem label="Contractor Name" value={report.contractorName || 'N/A'} />
              <DetailItem label="Plot Number" value={report.plotNo || 'N/A'} />
              <DetailItem label="Submitted By" value={report.userId?.name || 'Unknown'} />
              <DetailItem label="Submission Date" value={formatDate(report.createdAt)} />
            </div>

            {/* Inspector Email (Full Width) */}
            <DetailItem label="Inspector Email" value={report.userId?.email || 'N/A'} />
          </div>

          {/* Footer Actions */}
          <div className="bg-gray-50 px-6 py-5 border-t border-gray-200 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleViewPDF}
              disabled={viewingId === report._id}
              className="px-6 py-3 bg-gray-900 text-white hover:bg-black rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg sm:flex-1"
            >
              {viewingId === report._id ? (
                <span className="animate-pulse">Loading View...</span>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  View Report PDF
                </>
              )}
            </button>
            <DownloadPDFButton
              report={inspectionReportToPdfData(report)}
              containerClassName="sm:flex-1"
              className="w-full px-6 py-3 bg-indigo-600 text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-indigo-700 transition-all shadow-lg flex items-center justify-center gap-2"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
        {label}
      </span>
      <p className="text-gray-900 font-bold leading-tight truncate">
        {value}
      </p>
    </div>
  );
}
