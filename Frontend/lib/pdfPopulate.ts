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

export function populatePDFTemplate(report: ReportData, root: HTMLElement | null): void {
  const scope = root ?? document.querySelector<HTMLElement>("[data-pdf-root]");
  if (!scope) {
    console.warn("[PDF] No PDF template root found");
    return;
  }

  console.log('[PDF] Populating PDF template with report:', {
    srNo: report.srNo,
    contractorName: report.contractorName,
    signatures: {
      contractor: report.signatures?.contractor ? 'PRESENT' : 'MISSING',
      client: report.signatures?.client ? 'PRESENT' : 'MISSING',
      consultant: report.signatures?.consultant ? 'PRESENT' : 'MISSING',
    }
  });

  const field = (key: string): HTMLElement | null =>
    scope.querySelector(`[data-pdf-field="${key}"]`);
  const setText = (key: string, value: string) => {
    const el = field(key);
    if (el) el.textContent = value;
  };

  setText("sr", report.srNo);

  setText("contractor", report.contractorName || "");

  const [loc1, loc2] = splitTwo(report.location || "", 42, 46);
  setText("location", loc1);
  setText("location2", loc2);

  const fields: Record<string, string> = {
    ir: report.irNumber || "",
    client: report.clientName || "",
    drawing: report.drawingRef || "",
    plot: report.plotNo || "",
    level: report.levelStage || "",
    consultantName: report.consultantName || "",
    consultantRep: report.consultantRep || "",
    consultantCell: report.consultantCell || "",
    date: formatDate(report.date),
  };

  Object.entries(fields).forEach(([key, value]) => setText(key, value));

  const remarkContainer = field("remarkContainer");
  if (remarkContainer) {
    const prevDisplay = scope.style.display;
    const prevVisibility = scope.style.visibility;
    scope.style.display = "flex";
    scope.style.visibility = "hidden";
    const measuredWidth = remarkContainer.getBoundingClientRect().width || 530;
    scope.style.display = prevDisplay || "none";
    scope.style.visibility = prevVisibility || "";

    const lines = measureAndWrapText(report.remarks || "", measuredWidth, 9);
    remarkContainer.innerHTML = "";

    for (let i = 0; i < 9; i += 1) {
      const lineEl = document.createElement("div");
      lineEl.style.borderBottom = "2px solid #888";
      lineEl.style.minHeight = "22px";
      lineEl.style.lineHeight = "22px";
      lineEl.style.fontSize = "13px";
      lineEl.style.overflow = "hidden";
      lineEl.style.whiteSpace = "nowrap";
      lineEl.style.textAlign = "left";
      lineEl.textContent = lines[i] || "";
      remarkContainer.appendChild(lineEl);
    }
  }

  const setSignature = (key: string, dataUrl?: string) => {
    const el = field(key);
    console.log(`[PDF] Setting signature for ${key}:`, {
      elementFound: !!el,
      dataUrlPresent: !!dataUrl,
      dataUrlLength: dataUrl?.length || 0
    });

    if (!el) {
      console.warn(`[PDF] Signature element not found: ${key}`);
      return;
    }
    
    el.innerHTML = ''; // Clear previous content
    
    if (dataUrl) {
      const img = document.createElement('img');
      img.src = dataUrl;
      img.style.cssText = `
        max-height: 40px;
        width: auto;
        object-fit: contain;
        display: block;
        margin-bottom: 2px;
      `;
      img.onload = () => {
        console.log(`[PDF] Signature image loaded for ${key}`);
      };
      img.onerror = (err) => {
        console.error(`[PDF] Signature image failed to load for ${key}:`, err);
      };
      el.appendChild(img);
      console.log(`[PDF] Signature image appended to ${key}`);
    } else {
      console.log(`[PDF] No signature data for ${key}, leaving empty`);
    }
  };

  console.log('[PDF] Injecting signatures into template');
  setSignature('sig_contractor', report.signatures?.contractor);
  setSignature('sig_client', report.signatures?.client);
  setSignature('sig_consultant', report.signatures?.consultant);
  console.log('[PDF] Signature injection complete');
}

// Helper function to wait for all signature images to load
export function waitForSignatureImages(root: HTMLElement | null): Promise<void> {
  return new Promise((resolve) => {
    const sigKeys = ['sig_contractor', 'sig_client', 'sig_consultant'] as const;
    let loadedCount = 0;
    let imageCount = 0;
    const imageStatuses: Record<string, string> = {};

    console.log('[PDF] waitForSignatureImages starting');

    sigKeys.forEach((key) => {
      const el = root?.querySelector(`[data-pdf-field="${key}"]`) ?? document.querySelector(`[data-pdf-field="${key}"]`);
      if (!el) {
        console.warn(`[PDF] Signature element not found: ${key}`);
        imageStatuses[key] = 'ELEMENT_NOT_FOUND';
        return;
      }

      const img = el.querySelector('img');
      imageStatuses[key] = img ? 'HAS_IMG' : 'NO_IMG';
      
      if (img) {
        imageCount++;
        if (img.complete) {
          loadedCount++;
          imageStatuses[key] = 'ALREADY_LOADED';
          console.log(`[PDF] Signature image already loaded for ${key}`);
        } else {
          console.log(`[PDF] Waiting for signature image: ${key}`);
          img.onload = () => {
            loadedCount++;
            imageStatuses[key] = 'LOADED';
            console.log(`[PDF] Signature image loaded for ${key}`);
            if (loadedCount === imageCount) {
              console.log('[PDF] All signature images loaded:', imageStatuses);
              resolve();
            }
          };
          img.onerror = () => {
            loadedCount++;
            imageStatuses[key] = 'LOAD_ERROR';
            console.error(`[PDF] Signature image failed to load for ${key}`);
            if (loadedCount === imageCount) {
              console.log('[PDF] All signature images processed (some failed):', imageStatuses);
              resolve();
            }
          };
        }
      }
    });

    // If no images or all loaded, resolve immediately
    if (imageCount === 0 || loadedCount === imageCount) {
      console.log('[PDF] No images to load, resolving immediately. Status:', imageStatuses);
      resolve();
    }
  });
}
