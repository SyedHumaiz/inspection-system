import { populatePDFTemplate, type ReportData } from "@/lib/pdfPopulate";

export async function generatePDF(report: ReportData): Promise<void> {
  // 1. Populate the hidden template in the DOM
  populatePDFTemplate(report);

  // 2. Get the #pdf element
  const pdfEl = document.getElementById("pdf");
  if (!pdfEl) {
    throw new Error("PDF template element not found");
  }

  // 3. Show it briefly for the screenshot
  pdfEl.style.display = "flex";
  pdfEl.style.visibility = "visible";
  window.scrollTo(0, 0);

  // 4. Wait for layout to settle (crucial for html2canvas)
  await new Promise((resolve) => setTimeout(resolve, 200));

  try {
    if (!window.html2pdf) {
      throw new Error("html2pdf is not loaded. Please check your internet connection.");
    }

    // 5. Generate PDF as arraybuffer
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

    // 6. Use pdf-lib to strip extra pages (if any)
    if (!window.PDFLib) {
      throw new Error("PDFLib is not loaded. Please try again.");
    }
    
    const pdfDoc = await window.PDFLib.PDFDocument.load(arrayBuffer);
    const count = pdfDoc.getPageCount();
    
    // Remove pages from last to first (skipping the first page)
    for (let i = count - 1; i >= 1; i--) {
      pdfDoc.removePage(i);
    }
    
    const pdfBytes = await pdfDoc.save();

    // 7. Trigger browser download
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `IR_${report.srNo}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

  } catch (error) {
    console.error('[PDF-GEN] Generation failed:', error);
    throw error;
  } finally {
    // 8. Always hide the template again
    pdfEl.style.display = "none";
    pdfEl.style.visibility = "";
  }
}
