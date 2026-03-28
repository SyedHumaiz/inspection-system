'use client';

import { useState, useRef } from 'react';
import { generatePDF } from '@/lib/pdfGenerator';
import type { ReportData } from '@/lib/pdfPopulate';

interface DownloadPDFButtonProps {
  report: ReportData;
  className?: string;
}

export default function DownloadPDFButton({ report, className }: DownloadPDFButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pdfRootRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('[PDF] Download started for report:', {
        srNo: report.srNo,
        irNumber: report.irNumber,
        hasContractorSig: !!report.signatures?.contractor,
        hasClientSig: !!report.signatures?.client,
        hasConsultantSig: !!report.signatures?.consultant,
        contractorLength: report.signatures?.contractor ? report.signatures.contractor.length : 'undefined',
        clientLength: report.signatures?.client ? report.signatures.client.length : 'undefined',
        consultantLength: report.signatures?.consultant ? report.signatures.consultant.length : 'undefined',
      });
      await generatePDF(report, pdfRootRef.current);
      console.log('[PDF] PDF generation completed successfully');
    } catch (err: any) {
      console.error('[PDF] PDF Generation Error:', err);
      setError(err?.message || 'Failed to generate PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <button
        onClick={handleDownload}
        disabled={loading}
        className={className || "px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50"}
      >
        {loading ? 'Generating...' : 'Download PDF'}
      </button>
      {error && <span className="text-red-500 text-sm mt-2">{error}</span>}

      <div
        ref={pdfRootRef}
        data-pdf-root
        style={{
          position: 'relative',
          width: '210mm',
          height: '297mm',
          background: '#fff',
          display: 'none',
          flexDirection: 'column',
          fontFamily: 'Barlow, sans-serif',
          fontSize: 13,
          color: '#000',
          overflow: 'hidden',
          padding: '14mm 16mm 10mm 16mm',
          boxSizing: 'border-box',
          margin: '0',
          top: '0',
          left: '0',
        }}
      >
        <img
          src="/watermark.png"
          alt="watermark"
          style={{
            position: 'absolute',
            top: '25%',
            left: '12.5%',
            width: '75%',
            opacity: 1,
            zIndex: 0,
          }}
        />

        <div
          style={{
            position: 'relative',
            zIndex: 1,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <img src="/logo.png" alt="logo" style={{ height: 55 }} />
              <img src="/family.png" alt="family" style={{ height: 55 }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontSize: 13, marginRight: 6 }}>SR. No.</span>
              <span
                data-pdf-field="sr"
                style={{
                  display: 'inline-block',
                  width: 110,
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

          <div style={{ marginTop: 32, marginBottom: 32, lineHeight: 1 }}>
            <span style={{ fontSize: 42, letterSpacing: 3, fontWeight: 900 }}>INSPECTION</span>
            <span style={{ fontSize: 42, letterSpacing: 3, fontWeight: 300 }}> REPORT</span>
          </div>

          <div style={{ display: 'flex', gap: 36, marginBottom: 18 }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Contractor Name:</span>
                <span data-pdf-field="contractor" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>IR Number:</span>
                <span data-pdf-field="ir" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Drawing Ref:</span>
                <span data-pdf-field="drawing" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Level / Stage:</span>
                <span data-pdf-field="level" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Client Name:</span>
                <span data-pdf-field="client" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Date:</span>
                <span data-pdf-field="date" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Plot No.:</span>
                <span data-pdf-field="plot" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', flexShrink: 0, paddingBottom: 3, marginRight: 6 }}>Location:</span>
                  <span data-pdf-field="location" style={{ flex: 1, minWidth: 0, borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
                </div>
                <div data-pdf-field="location2" style={{ width: '100%', borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap', marginTop: 12 }} />
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', marginTop: 35, marginBottom: 35 }}>
            <div style={{ paddingLeft: 0, paddingRight: 12 }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 500, marginBottom: 9 }}>Consultant Name</span>
              <span data-pdf-field="consultantName" style={{ display: 'block', borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
            </div>
            <div style={{ borderLeft: '1px solid #000', padding: '0 12px' }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 500, marginBottom: 9 }}>Consultant Representative</span>
              <span data-pdf-field="consultantRep" style={{ display: 'block', borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
            </div>
            <div style={{ borderLeft: '1px solid #000', padding: '0 12px' }}>
              <span style={{ display: 'block', fontSize: 15, fontWeight: 500, marginBottom: 9 }}>Consultant Cell No.</span>
              <span data-pdf-field="consultantCell" style={{ display: 'block', borderBottom: '2px solid #888', height: 20, minHeight: 20, maxHeight: 20, lineHeight: '18px', fontSize: 13, overflow: 'hidden', whiteSpace: 'nowrap' }} />
            </div>
          </div>

          <div style={{ marginTop: 45, flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: 12 }}>
              <span style={{ fontSize: 20, fontWeight: 700 }}>Remarks</span>
              <span style={{ fontSize: 20, fontWeight: 400 }}> (If any/observation)</span>
            </div>
            <div data-pdf-field="remarkContainer" style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }} />
          </div>
        </div>

        <div
          style={{
            marginTop: 'auto',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            columnGap: 28,
            textAlign: 'center',
            paddingTop: 40,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
            <div style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.4, whiteSpace: 'pre-line' }}>Contractor{'\n'}Representative</div>
            <div data-pdf-field="sig_contractor" style={{ width: '80%', borderBottom: '2px solid #000', height: 45, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
            <div style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.4, whiteSpace: 'pre-line' }}>Client{'\n'}Representative</div>
            <div data-pdf-field="sig_client" style={{ width: '80%', borderBottom: '2px solid #000', height: 45, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
            <div style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.4, whiteSpace: 'pre-line' }}>Consultant{'\n'}Representative</div>
            <div data-pdf-field="sig_consultant" style={{ width: '80%', borderBottom: '2px solid #000', height: 45, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
