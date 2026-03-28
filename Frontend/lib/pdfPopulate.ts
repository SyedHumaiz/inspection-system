import { formatDate, measureAndWrapText, splitTwo } from "@/lib/pdfHelpers";

export interface ReportData {
  srNo: string;
  contractorName: string;
  clientName: string;
  irNumber: string;
  date: string;
  plotNo: string;
  location: string;
  drawingRef?: string;
  levelStage?: string;
  consultantName: string;
  consultantRep: string;
  consultantCell: string;
  remarks: string;
  signatures: {
    contractor?: string;
    client?: string;
    consultant?: string;
  };
}

export function populatePDFTemplate(report: ReportData): void {
  const g = (id: string) => document.getElementById(id);

  // 1. SR No
  const srEl = g('p_sr');
  if (srEl) srEl.textContent = report.srNo;

  // 2. Contractor split
  const [cn1, cn2] = splitTwo(report.contractorName, 32, 48);
  const cn1El = g('p_contractor');
  if (cn1El) cn1El.textContent = cn1;
  const cn2El = g('p_contractor2');
  if (cn2El) cn2El.textContent = cn2;

  // 3. Location split
  const [loc1, loc2] = splitTwo(report.location, 42, 46);
  const loc1El = g('p_location');
  if (loc1El) loc1El.textContent = loc1;
  const loc2El = g('p_location2');
  if (loc2El) loc2El.textContent = loc2;

  // 4. Simple fields
  const fieldMapping: Record<string, string> = {
    p_ir:             report.irNumber,
    p_client:         report.clientName,
    p_drawing:        report.drawingRef || '',
    p_plot:           report.plotNo,
    p_level:          report.levelStage || '',
    p_consultantName: report.consultantName,
    p_consultantRep:  report.consultantRep,
    p_consultantCell: report.consultantCell,
    p_date:           formatDate(report.date),
  };

  Object.entries(fieldMapping).forEach(([id, value]) => {
    const el = g(id);
    if (el) el.textContent = value;
  });

  // 5. Remarks wrapping
  const pdfEl = g('pdf');
  const remarkContainer = g('remarkContainer');
  if (pdfEl && remarkContainer) {
    // Briefly show to measure
    const prevDisplay = pdfEl.style.display;
    pdfEl.style.display = 'flex';
    const measuredWidth = remarkContainer.getBoundingClientRect().width || 530;
    pdfEl.style.display = prevDisplay;

    const lines = measureAndWrapText(report.remarks, measuredWidth, 9);
    remarkContainer.innerHTML = '';

    for (let i = 0; i < 9; i++) {
      const lineDiv = document.createElement('div');
      lineDiv.style.borderBottom = '2px solid #888';
      lineDiv.style.minHeight = '22px';
      lineDiv.style.lineHeight = '22px';
      lineDiv.style.fontSize = '13px';
      lineDiv.style.overflow = 'hidden';
      lineDiv.style.whiteSpace = 'nowrap';
      lineDiv.style.textAlign = 'left';
      lineDiv.textContent = lines[i] || '';
      remarkContainer.appendChild(lineDiv);
    }
  }

  // 6. Signatures
  const signatureMap: Record<string, string | undefined> = {
    pdf_sig_contractor: report.signatures.contractor,
    pdf_sig_client:     report.signatures.client,
    pdf_sig_consultant: report.signatures.consultant,
  };

  Object.entries(signatureMap).forEach(([id, dataUrl]) => {
    const el = g(id);
    if (!el) return;
    if (dataUrl) {
      el.innerHTML = `<img 
        src="${dataUrl}" 
        style="max-height:40px;width:auto;object-fit:contain;display:block;" 
      />`;
    } else {
      el.innerHTML = '';
    }
  });
}

// Helper for keeping existing flow if needed, but not strictly required by new prompt
export async function waitForSignatureImages(root: HTMLElement | null): Promise<void> {
  const imgs = root?.querySelectorAll('img') || [];
  const promises = Array.from(imgs).map(img => {
    if (img.complete) return Promise.resolve();
    return new Promise(resolve => {
      img.onload = resolve;
      img.onerror = resolve;
    });
  });
  await Promise.all(promises);
}

