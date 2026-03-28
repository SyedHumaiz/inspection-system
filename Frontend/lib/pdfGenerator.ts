import { populatePDFTemplate, waitForSignatureImages, type ReportData } from "@/lib/pdfPopulate";

export async function generatePDF(report: ReportData, root: HTMLElement | null): Promise<void> {
  console.log('[PDF-GEN] Starting PDF generation for report:', {
    srNo: report.srNo,
    hasContractorSig: !!report.signatures?.contractor,
    hasClientSig: !!report.signatures?.client,
    hasConsultantSig: !!report.signatures?.consultant,
  });
  
  console.log('[PDF-GEN] Calling populatePDFTemplate with signatures:', {
    contractor: report.signatures?.contractor ? `${report.signatures.contractor.length} chars` : 'undefined',
    client: report.signatures?.client ? `${report.signatures.client.length} chars` : 'undefined',
    consultant: report.signatures?.consultant ? `${report.signatures.consultant.length} chars` : 'undefined',
  });
  
  populatePDFTemplate(report, root);

  const pdfEl =
    root ??
    (document.querySelector("[data-pdf-root]") as HTMLElement | null) ??
    document.getElementById("pdf");
  if (!pdfEl) {
    throw new Error("PDF template element not found");
  }

  pdfEl.style.display = "flex";
  pdfEl.style.visibility = "visible";
  window.scrollTo(0, 0);
  
  // Wait for text layout to settle
  console.log('[PDF-GEN] Waiting for layout to settle...');
  await new Promise((resolve) => setTimeout(resolve, 200));
  
  // Wait for signature images to load before generating PDF
  console.log('[PDF-GEN] Waiting for signature images to load...');
  await waitForSignatureImages(pdfEl);
  console.log('[PDF-GEN] All signature images loaded, proceeding with PDF generation');

  try {
    if (!window.html2pdf) {
      throw new Error("html2pdf is not loaded yet. Please refresh and try again.");
    }

    console.log('[PDF-GEN] Calling html2pdf to generate PDF');
    const arrayBuffer = await window
      .html2pdf()
      .from(pdfEl)
      .set({
        margin: 0,
        filename: `IR_${report.srNo}.pdf`,
        html2canvas: {
          scale: 2,
          useCORS: true,
          scrollX: 0,
          scrollY: 0,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
      })
      .outputPdf("arraybuffer");

    console.log('[PDF-GEN] PDF generated, processing with PDFLib');
    if (!window.PDFLib) {
      throw new Error("PDFLib is not loaded yet. Please refresh and try again.");
    }
    const pdfDoc = await window.PDFLib.PDFDocument.load(arrayBuffer);
    const count = pdfDoc.getPageCount();
    console.log('[PDF-GEN] PDF has', count, 'pages, keeping only first page');
    for (let i = count - 1; i >= 1; i -= 1) {
      pdfDoc.removePage(i);
    }
    const pdfBytes = await pdfDoc.save();

    console.log('[PDF-GEN] Downloading PDF file');
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `IR_${report.srNo}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    console.log('[PDF-GEN] PDF download complete');
  } catch (error) {
    console.error('[PDF-GEN] Error during PDF generation:', error);
    throw error;
  } finally {
    pdfEl.style.display = "none";
    pdfEl.style.visibility = "";
  }
}
