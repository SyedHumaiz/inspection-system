import type { ReportData } from '@/lib/pdfPopulate';

/** Map API inspection report (user/manager/admin) to PDF payload — same shape as user panel. */
export function inspectionReportToPdfData(report: {
  _id?: string;
  IRNumber?: string;
  contractorName?: string;
  clientName?: string;
  plotNo?: string;
  location?: string;
  drawingRef?: string;
  levelStage?: string;
  consultantName?: string;
  consultantRep?: string;
  consultantCell?: string;
  remarks?: string;
  inspectionDate?: string;
  createdAt?: string;
  projectId?: { location?: string; name?: string };
  signatures?: ReportData['signatures'];
}): ReportData {
  const ir = report.IRNumber || '';
  
  // Create deterministic random 4-digit number from _id or IR
  const seed = report._id || ir || '1234';
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash |= 0;
  }
  const rando = Math.abs(hash % 9000) + 1000;
  const srNo = `${rando}`;

  return {
    srNo,
    contractorName: report.contractorName || '',
    clientName: report.clientName || '',
    irNumber: ir,
    date: report.inspectionDate || report.createdAt || '',
    plotNo: report.plotNo || '',
    location: report.location || report.projectId?.location || 'N/A',
    drawingRef: report.drawingRef || '',
    levelStage: report.levelStage || '',
    consultantName: report.consultantName || '',
    consultantRep: report.consultantRep || '',
    consultantCell: report.consultantCell || '',
    remarks: report.remarks || '',
    signatures: report.signatures || {},
  };
}
