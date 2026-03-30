'use client';

import { useState } from 'react';
import { generatePDF } from '@/lib/pdfGenerator';
import type { ReportData } from '@/lib/pdfPopulate';

interface DownloadPDFButtonProps {
  report: ReportData;
  className?: string;
  containerClassName?: string;
}

export default function DownloadPDFButton({ report, className, containerClassName }: DownloadPDFButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    try {
      setLoading(true);
      setError(null);
      await generatePDF(report);
    } catch (err: any) {
      console.error('[PDF] Download failed:', err);
      setError(err?.message || 'Failed to generate PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={containerClassName || "flex flex-col items-center w-full"}>
      <button
        onClick={handleDownload}
        disabled={loading}
        className={className || "px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 w-full flex items-center justify-center gap-2"}
      >
        {loading ? (
          <span className="animate-pulse">Generating...</span>
        ) : (
          <>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download PDF
          </>
        )}
      </button>
      {error && <span className="text-red-500 text-[10px] mt-1 font-bold uppercase">{error}</span>}
      
      {/* 
        OFF-SCREEN SCRATCHPAD 
        Used for flicker-free PDF rendering. We clone the PDF element into this container, 
        making it accessible to html2pdf without affecting the visible UI.
      */}
      <div 
        id="pdf-scratchpad" 
        style={{ 
          position: 'fixed', 
          top: '-9999px', 
          left: '-9999px', 
          width: '210mm', 
          height: 'auto', 
          zIndex: -1000, 
          opacity: 0, 
          pointerEvents: 'none' 
        }}
      />

      {/* 
        HIDDEN PDF TEMPLATE 
        The 'source' of the PDF content. It stays hidden in the document.
      */}
      <div
        id="pdf"
        style={{
          position: 'relative',
          width: '210mm',
          height: '297mm',
          background: '#fff',
          display: 'none', // Always display none; we use clones for generation
          flexDirection: 'column',
          fontFamily: 'Barlow, sans-serif',
          fontSize: 13,
          color: '#000',
          overflow: 'hidden',
          padding: '14mm 16mm 10mm 16mm',
          boxSizing: 'border-box',
          margin: '0 !important',
          top: '0 !important',
          left: '0 !important',
        }}
      >
        {/* WATERMARK */}
        <img
          src="/assets/watermark.png"
          alt="watermark"
          style={{
            position: 'absolute',
            top: '25%',
            left: '12.5%',
            width: '75%',
            opacity: 1, // Using opacity 1 as per prompt, image itself should be translucent
            zIndex: 0,
          }}
        />

        {/* CONTENT WRAPPER */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* SECTION 1 — HEADER */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <img src="/assets/logo.png" alt="logo" style={{ height: 85 }} />
              <img src="/assets/NSA.png" alt="NSA" style={{ height: 55 }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: 13, marginRight: 6 }}>SR. No.</span>
              <span
                id="p_sr"
                style={{
                  display: 'inline-block',
                  width: 80,
                  borderBottom: '2px solid #000',
                  height: 18,
                  fontSize: 13,
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  textAlign: 'center',
                }}
              />
            </div>
          </div>

          {/* SECTION 2 — TITLE */}
          <div style={{ marginTop: 32, marginBottom: 32, lineHeight: 1 }}>
            <span style={{ fontSize: 42, letterSpacing: 3, fontWeight: 900 }}>INSPECTION</span>
            <span style={{ fontSize: 42, letterSpacing: 3, fontWeight: 300 }}> REPORT</span>
          </div>

          {/* SECTION 3 — FIELDS */}
          <div style={{ display: 'flex', gap: 36, marginBottom: 18 }}>
            {/* Left column */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Contractor Name:</span>
                <span id="p_contractor" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>IR Number:</span>
                <span id="p_ir" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Drawing Ref:</span>
                <span id="p_drawing" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Level / Stage:</span>
                <span id="p_level" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>
            </div>

            {/* Right column */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Client Name:</span>
                <span id="p_client" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Date:</span>
                <span id="p_date" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Plot No.:</span>
                <span id="p_plot" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Location:</span>
                  <span id="p_location" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
                </div>
                <div id="p_location2" style={{ width: '100%', borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap', marginTop: 12 }} />
              </div>
            </div>
          </div>

          {/* SECTION 4 — CONSULTANT ROW */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', marginTop: 25, marginBottom: 10 }}>
            <div style={{ paddingLeft: 0, paddingRight: 12 }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 500, marginBottom: 9 }}>Consultant Name</span>
              <span id="p_consultantName" style={{ display: 'block', borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
            </div>
            <div style={{ borderLeft: '1px solid #000', padding: '0 12px' }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 500, marginBottom: 9 }}>Consultant Representative</span>
              <span id="p_consultantRep" style={{ display: 'block', borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
            </div>
            <div style={{ borderLeft: '1px solid #000', padding: '0 12px' }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 500, marginBottom: 9 }}>Consultant Cell No.</span>
              <span id="p_consultantCell" style={{ display: 'block', borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
            </div>
          </div>

          {/* SECTION 5 — REMARKS */}
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: 12 }}>
              <span style={{ fontSize: 20, fontWeight: 700 }}>Remarks</span>
              <span style={{ fontSize: 20, fontWeight: 400 }}> (If any/observation)</span>
            </div>
            <div id="remarkContainer" style={{ display: 'flex', flexDirection: 'column', gap: 16 }} />
          </div>
        </div>

        {/* SECTION 6 — SIGNATURES */}
        <div
          style={{
            marginTop: 'auto',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            columnGap: 28,
            textAlign: 'center',
            paddingTop: 5,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <div style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.4, whiteSpace: 'pre-line' }}>Contractor{'\n'}Representative</div>
            <div id="pdf_sig_contractor" style={{ width: '80%', borderBottom: '2px solid #000', height: 45, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <div style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.4, whiteSpace: 'pre-line' }}>Client{'\n'}Representative</div>
            <div id="pdf_sig_client" style={{ width: '80%', borderBottom: '2px solid #000', height: 45, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <div style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.4, whiteSpace: 'pre-line' }}>Consultant{'\n'}Representative</div>
            <div id="pdf_sig_consultant" style={{ width: '80%', borderBottom: '2px solid #000', height: 45, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
