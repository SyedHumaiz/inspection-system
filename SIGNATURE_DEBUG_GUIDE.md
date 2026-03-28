# Signature Flow Debugging Guide

## Overview
Comprehensive logging has been added throughout the entire signature flow to track signatures from capture through database storage to PDF generation.

## Logging Points

### 1. **Frontend Form Submission** (Create Report)
**File**: `Frontend/app/dashboard/user/reports/create/page.tsx`
**Log Prefix**: `[FORM]`
**What it logs**:
- When signatures are captured from SignaturePad components
- Whether each signature (contractor, client, consultant) is present
- Length of each base64 signature string
- Format: `[FORM] Captured signatures: {...}`

**What to look for**: 
- All three signatures should show `Present (XXXXX chars)` if user drew signatures
- If showing `Missing`, the user didn't draw that signature

---

### 2. **API Request Logging** (Frontend)
**File**: `Frontend/lib/api.ts`
**Log Prefix**: `[API]`
**Function**: `userApi.createReport()` and `userApi.getReports()`
**What it logs**:
- When report data is being sent to backend
- Confirms signatures are in the POST request body
- Response from creation confirming report ID and signature presence
- When fetching reports, logs what signatures come back

**What to look for**:
- `[API] Creating report with data:` should show `hasContractorSig: true`, etc.
- `[API] Get reports response:` should show `firstReportHasSigs: true`
- If false, signatures aren't being saved/returned by backend

---

### 3. **Backend Receive** (User Controller)
**File**: `Backend/src/controllers/userController.ts`
**Log Prefix**: `[BE]`
**Functions**: `createReport()`, `updateReport()`, `getMyReports()`
**What it logs**:

#### createReport:
```
[BE] CREATE REPORT - Body received: {
  title: "...",
  hasContractorSig: true/false,
  contractorLength: number or "undefined"
}
```

Then after saving:
```
[BE] Report saved successfully: {
  id: "...",
  irNumber: "...",
  hasSigInDB: true/false,
  sigKeys: ["contractor", "client", "consultant"]
}
```

#### getMyReports:
```
[BE] GET MY REPORTS - DB query result: {
  totalReports: number,
  returnedCount: number,
  firstReportHasSigs: true/false,
  firstReportSigKeys: [list of keys]
}
```

**What to look for**:
- `CREATE REPORT - Body received` should show `hasContractorSig: true`
- `Report saved successfully` should show `hasSigInDB: true`
- `GET MY REPORTS` should show signatures in the returned documents

---

### 4. **Reports Page Fetch** (Frontend)
**File**: `Frontend/app/dashboard/user/reports/page.tsx`
**Log Prefix**: `[REPORTS]`
**What it logs**:
```
[REPORTS] Fetched reports: {
  count: number,
  firstReportHasSigs: "YES" or "NO",
  firstReportSigKeys: [...],
  firstReportHasContractor: "YES" or "NO",
  allReportSignatures: [...]
}
```

**What to look for**:
- Should show `firstReportHasSigs: "YES"` if backend is returning signatures
- `firstReportSigKeys` should contain `["contractor", "client", "consultant"]`

---

### 5. **PDF Download**
**File**: `Frontend/components/pdf/DownloadPDFButton.tsx`
**Log Prefix**: `[PDF]`
**What it logs**:
```
[PDF] Download started for report: {
  reportId: "...",
  hasContractorSig: true/false,
  contractorLength: number or "undefined"
}
[PDF] PDF generation completed successfully
```

**What to look for**:
- Should show the signatures that are being passed to PDF generator
- If all false, signatures aren't in the report object

---

### 6. **PDF Generation Process**
**File**: `Frontend/lib/pdfGenerator.ts`
**Log Prefix**: `[PDF-GEN]`
**What it logs**:
```
[PDF-GEN] Starting PDF generation for report: {
  srNo: "...",
  hasContractorSig: true/false
}
[PDF-GEN] Calling populatePDFTemplate with signatures: {...}
[PDF-GEN] Waiting for signature images to load...
[PDF-GEN] All signature images loaded, proceeding with PDF generation
```

**What to look for**:
- Signatures should be present before calling populatePDFTemplate
- Should see "All signature images loaded" message
- If images don't load, check browser console for CORS errors

---

### 7. **PDF Template Population**
**File**: `Frontend/lib/pdfPopulate.ts`
**Log Prefix**: `[PDF]`
**Functions**: `populatePDFTemplate()`, `waitForSignatureImages()`
**What it logs**:
```
[PDF] Populating PDF template with report: {
  srNo: "...",
  signatures: {
    contractor: "PRESENT" or "MISSING",
    client: "PRESENT" or "MISSING",
    consultant: "PRESENT" or "MISSING"
  }
}

[PDF] Setting signature for pdf_sig_contractor: {
  elementFound: true/false,
  dataUrlPresent: true/false,
  dataUrlLength: number
}

[PDF] Signature image appended to pdf_sig_contractor

[PDF] waitForSignatureImages starting
[PDF] All signature images loaded: {
  pdf_sig_contractor: "LOADED",
  pdf_sig_client: "LOADED",
  pdf_sig_consultant: "LOADED"
}
```

**What to look for**:
- All three signatures should show "PRESENT"
- Elements should be found (elementFound: true)
- Images should all show "LOADED" status
- If showing "NO_IMG", the signature wasn't injected into the template

---

## Debugging Workflow

### **Scenario 1: Signatures captured but not in database**
1. Create report with signatures
2. Check browser console for `[FORM] Captured signatures: ...`
   - All three should show Present
3. Check `[API] Creating report with data: ...`
   - Should show `hasContractorSig: true`
4. Check backend logs for `[BE] CREATE REPORT - Body received: ...`
   - Should show `hasContractorSig: true`
5. Check `[BE] Report saved successfully: ...`
   - **CRITICAL**: Should show `hasSigInDB: true`
   - If false, signatures not being saved to MongoDB

**If hasSigInDB is false**:
- Check MongoDB schema for `signatures` field in InspectionReport model
- Verify Mongoose isn't stripping out the field
- Check if validation is rejecting signatures

---

### **Scenario 2: Signatures in database but not appearing in reports list**
1. After creating report, navigate to Reports page
2. Check browser console for `[REPORTS] Fetched reports: ...`
   - Should show `firstReportHasSigs: "YES"`
   - Should show `firstReportSigKeys: ["contractor", "client", "consultant"]`
3. Check backend logs for `[BE] GET MY REPORTS - DB query result: ...`
   - Should show `firstReportHasSigs: true`
   - Should show `sigKeys: ["contractor", "client", "consultant"]`

**If backend shows signatures but frontend doesn't**:
- Issue is in API response transformation
- Check if response is being wrapped/unwrapped correctly
- Verify `res.data` contains the signatures field

**If backend doesn't show signatures**:
- They're not being saved, go to Scenario 1

---

### **Scenario 3: Signatures not appearing in PDF**
1. Go to Reports page
2. Click Download PDF
3. Check browser console for `[PDF] Download started for report: ...`
   - Should show `hasContractorSig: true`
4. Check `[PDF-GEN] Starting PDF generation for report: ...`
   - Should show signatures
5. Check `[PDF] Setting signature for pdf_sig_contractor: ...`
   - Should show `dataUrlPresent: true`
6. Check `[PDF] waitForSignatureImages starting`
   - Should show all images with "LOADED" status

**If dataUrlPresent is false**:
- Signatures aren't in the report object
- Go back and check Scenario 2

**If images don't load ("NO_IMG")**:
- Signature wasn't successfully injected
- Issue likely in pdfPopulate.ts or HTML template IDs wrong
- Check that HTML has divs with IDs: `pdf_sig_contractor`, `pdf_sig_client`, `pdf_sig_consultant`

---

## Quick Checklist

When something isn't working, go through this in order:

- [ ] **Form**: Check `[FORM] Captured signatures` - are they present?
- [ ] **API Send**: Check `[API] Creating report with data` - confirmed sending?
- [ ] **Backend Receive**: Check `[BE] CREATE REPORT - Body received` - backend seeing them?
- [ ] **Database**: Check `[BE] Report saved successfully` - saved to DB?
- [ ] **Retrieve**: Check `[BE] GET MY REPORTS - DB query result` - retrieved from DB?
- [ ] **Reports Page**: Check `[REPORTS] Fetched reports` - coming through API?
- [ ] **PDF Data**: Check `[PDF] Download started for report` - passed to PDF?
- [ ] **PDF Template**: Check `[PDF] Setting signature` - injected into DOM?
- [ ] **PDF Image Load**: Check `[PDF] waitForSignatureImages` - all loaded?

## Console Access

All logs use `console.log()` and `console.error()` so they're visible in:
- **Browser**: F12 → Console tab (for frontend logs)
- **Node Terminal**: Backend console (for `[BE]` logs)
- **Browser DevTools**: Network tab to see API requests/responses

## Sample Log Sequence (Happy Path)

```
[FORM] Captured signatures: { contractor: "Present (18249 chars)", client: "Present (18301 chars)", consultant: "Present (18156 chars)" }
[API] Creating report with data: { title: "Tower A - Floor 5", hasContractorSig: true, hasClientSig: true, hasConsultantSig: true, contractors: "18249 chars", client: "18301 chars", consultant: "18156 chars" }
[BE] CREATE REPORT - Body received: { title: "Tower A - Floor 5", hasContractorSig: true, hasClientSig: true, hasConsultantSig: true, contractorLength: 18249, clientLength: 18301, consultantLength: 18156 }
[BE] Saving report with signatures: { irNumber: "IR-001", hasContractorSig: true, hasClientSig: true, hasConsultantSig: true }
[BE] Report saved successfully: { id: "507f1f77...", irNumber: "IR-001", hasSigInDB: true, sigKeys: ["contractor", "client", "consultant"] }
[REPORTS] Fetched reports: { count: 1, firstReportHasSigs: "YES", firstReportSigKeys: ["contractor", "client", "consultant"], firstReportHasContractor: "YES" }
[PDF] Download started for report: { reportId: "507f1f77...", hasContractorSig: true, contractorLength: 18249 }
[PDF-GEN] Starting PDF generation for report: { srNo: "IR-001", hasContractorSig: true, hasClientSig: true, hasConsultantSig: true }
[PDF] Populating PDF template with report: { srNo: "IR-001", signatures: { contractor: "PRESENT", client: "PRESENT", consultant: "PRESENT" } }
[PDF] Setting signature for pdf_sig_contractor: { elementFound: true, dataUrlPresent: true, dataUrlLength: 18249 }
[PDF] Signature image loaded for pdf_sig_contractor
[PDF] waitForSignatureImages starting
[PDF] All signature images loaded: { pdf_sig_contractor: "LOADED", pdf_sig_client: "LOADED", pdf_sig_consultant: "LOADED" }
[PDF-GEN] PDF generation completed successfully
```

This indicates the complete flow is working correctly!

**Symptom:**
```
[FORM] Captured signatures: { contractor: "Present (2850 chars)", ... }
[PDF] Populating PDF template with report: { signatures: { contractor: "MISSING" } }
```

**Cause:** Signatures were captured at form submit, but backend didn't save them or didn't return them.

**Solution:**
1. Check backend report model has `signatures` field
2. Check backend API correctly saves signatures
3. When viewing report, verify backend returns `signatures` object
4. Add `signatures: report.signatures || {}` when passing to DownloadPDFButton

### Issue 2: Signature Divs Show Empty in PDF

**Symptom:** Signature lines are visible but no images above them.

**Cause:** Images injected but not visible. Usually alignment issue.

**Solution:**
- Verify `alignItems: 'flex-end'` in signature div styles
- Verify image styles: `max-height: 40px`, `width: auto`, `object-fit: contain`
- Check `overflow: hidden` is present

### Issue 3: Signature Images Load but Get Cut Off

**Symptom:** Signature appears partially visible or cut off.

**Cause:** Image height exceeds 40px or alignment is wrong.

**Solution:**
1. SignaturePad canvas dimensions might produce very tall images
2. Set image `max-height: 40px` (this is already set)
3. Use `object-fit: contain` to scale down without distortion

### Issue 4: "Signature Image Failed to Load" Error

**Symptom:**
```
[PDF] Signature image failed to load for pdf_sig_contractor: ...
```

**Cause:** Data URL is invalid or corrupted.

**Solution:**
1. Check SignaturePad.getDataURL() returns valid base64
2. Verify base64 starts with `data:image/png;base64,`
3. Check for any trimming/modification of base64 string during transmission
4. Verify CORS: base64 URLs are same-origin and don't need CORS

## Testing Workflow

### Test 1: Create Report with Signatures
1. Navigate to Create Report page
2. Fill all required fields
3. **Draw something** in all three signature boxes (important!)
4. Open DevTools Console
5. Submit form
6. Look for `[FORM] Captured signatures` logs
7. Navigate to My Reports
8. Click Download PDF
9. Look for `[PDF]` logs
10. Check downloaded PDF for signature images

### Test 2: Edit Report with Saved Signatures
1. Create a report with signatures (from Test 1)
2. Navigate to My Reports
3. Request Edit (if status is submitted)
4. Wait for edit approval (admin approval required)
5. Go back to My Reports and click Edit
6. Check DevTools: look for `[FORM-EDIT]` logs showing signatures loaded
7. Signature pads should show the loaded signatures visually
8. Modify signatures or add new ones
9. Submit
10. Download PDF and verify signatures

### Test 3: PDF View Without Drawing
1. Create report but **DON'T draw signatures**
2. Submit
3. Go to My Reports, download PDF
4. Signature section should show **only the lines**, no images
5. This is correct behavior - not all signatories may sign

## Log Prefixes Index

| Prefix | Source | When |
|--------|--------|------|
| `[FORM]` | Create form submit | Signature capture attempt |
| `[FORM-EDIT]` | Edit form submit | Signature re-capture on update |
| `[PDF]` | pdfPopulate.ts | Signature injection into template |
| `[PDF-GEN]` | pdfGenerator.ts | PDF generation flow |

## Signature Data URL Example

A valid base64 PNG signature looks like:
```
data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==
```

Check for:
- Starts with `data:image/png;base64,`
- Contains valid base64 characters (a-z, A-Z, 0-9, +, /, =)
- No spaces or line breaks

## Related Files

- `Frontend/components/signature/SignaturePad.tsx` - Canvas capture component
- `Frontend/components/pdf/DownloadPDFButton.tsx` - PDF template with signature divs
- `Frontend/lib/pdfPopulate.ts` - Signature injection logic
- `Frontend/lib/pdfGenerator.ts` - PDF generation flow
- `Frontend/app/dashboard/user/reports/create/page.tsx` - Form that captures signatures
- `Frontend/app/dashboard/user/reports/edit/[id]/page.tsx` - Edit form with signature loading
