declare global {
  interface Window {
    html2pdf: any;
    PDFLib: any;
    jspdf?: {
      jsPDF: any;
    };
  }
}

export {};
