import { populatePDFTemplate, type ReportData } from "@/lib/pdfPopulate";

// Convert an image URL to a base64 data URI
async function imgToBase64(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url; // fallback to original URL if fetch fails
  }
}

export async function generatePDF(report: ReportData, action: 'download' | 'view' = 'download'): Promise<void> {
  // 1. Populate the hidden template in the DOM
  populatePDFTemplate(report);

  // 2. Locate the source and scratchpad elements
  const pdfSource = document.getElementById("pdf");
  const scratchpad = document.getElementById("pdf-scratchpad");

  if (!pdfSource || !scratchpad) {
    throw new Error("PDF generation infrastructure not found in DOM");
  }

  // 3. CLONE the populated source into the scratchpad
  const clone = pdfSource.cloneNode(true) as HTMLElement;
  clone.style.display = "flex";
  scratchpad.appendChild(clone);

  try {
    // 3.5 Convert all images in the clone to base64 data URIs.
    // This is critical because the original template uses display:none,
    // so the browser never loads the images. We fetch them ourselves.
    const imgs = clone.querySelectorAll("img");
    await Promise.all(
      Array.from(imgs).map(async (img) => {
        if (img.src && !img.src.startsWith("data:")) {
          img.src = await imgToBase64(img.src);
        }
      })
    );

    if (!window.html2pdf) {
      throw new Error("html2pdf is not loaded. Please check your internet connection.");
    }

    // 4. Generate PDF from the CLONE
    const fileName = `Inspection_Report_(${report.irNumber}).pdf`;

    const arrayBuffer = await window
      .html2pdf()
      .from(clone)
      .set({
        margin: 0,
        filename: fileName,
        html2canvas: {
          scale: 2,
          useCORS: true,
          scrollX: 0,
          scrollY: 0,
          logging: false
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
      })
      .outputPdf("arraybuffer");

    // 5. Use pdf-lib to strip extra pages (if any)
    if (!window.PDFLib) {
      throw new Error("PDFLib is not loaded. Please try again.");
    }

    const pdfDoc = await window.PDFLib.PDFDocument.load(arrayBuffer);
    const count = pdfDoc.getPageCount();

    for (let i = count - 1; i >= 1; i--) {
      pdfDoc.removePage(i);
    }

    const pdfBytes = await pdfDoc.save();

    // 6. Handle action
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);

    if (action === 'view') {
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

  } catch (error) {
    console.error('[PDF-GEN] Generation failed:', error);
    throw error;
  } finally {
    // 7. CLEANUP
    if (clone && scratchpad.contains(clone)) {
      scratchpad.removeChild(clone);
    }
  }
}
