'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { userApi } from '@/lib/api';
import SignaturePad, { SignaturePadRef } from '@/components/signature/SignaturePad';
import toast from 'react-hot-toast';

export default function EditReport() {
  const router = useRouter();
  const { id } = useParams();
  const [project, setProject] = useState<any>(null);
  const [configs, setConfigs] = useState<any>({ plots: [], contractors: [], towers: [] });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Signature refs
  const contractorSigRef = useRef<SignaturePadRef>(null);
  const clientSigRef = useRef<SignaturePadRef>(null);
  const consultantSigRef = useRef<SignaturePadRef>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    plotNo: '',
    towerId: '',
    contractorName: '',
    clientName: '',
    drawingRef: '',
    levelStage: '',
    consultantName: '',
    consultantRep: '',
    consultantCell: '',
    remarks: '',
    inspectionDate: '',
  });

  const [irNumber, setIrNumber] = useState('');
  const [reportSignatures, setReportSignatures] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, [id]);

  // Load saved signatures into signature pads after form data is loaded
  useEffect(() => {
    if (reportSignatures) {
      if (reportSignatures.contractor) {
        contractorSigRef.current?.loadDataURL(reportSignatures.contractor);
      }
      if (reportSignatures.client) {
        clientSigRef.current?.loadDataURL(reportSignatures.client);
      }
      if (reportSignatures.consultant) {
        consultantSigRef.current?.loadDataURL(reportSignatures.consultant);
      }
    }
  }, [reportSignatures]);

  const fetchData = async () => {
    try {
      const reportsRes = await userApi.getReports(1, 100, {});
      const report = reportsRes.data.find((r: any) => r._id === id);
      
      if (!report) {
        toast.error('Report not found');
        router.push('/dashboard/user/reports');
        return;
      }

      // Only allow editing if edit_approved
      if (report.status !== 'edit_approved') {
        toast.error('Editing disabled for status: ' + report.status);
        router.push('/dashboard/user/reports');
        return;
      }

      setIrNumber(report.IRNumber);
      
      const projRes = await userApi.getMyProject();
      setProject(projRes.project);
      
      const configRes = await userApi.getReportConfigs(projRes.project._id);
      setConfigs(configRes.data);

      // Find towerId from tower name
      const tower = configRes.data.towers.find((t: any) => t.value === report.towerName);

      setFormData({
        title: report.title,
        description: report.description,
        plotNo: report.plotNo,
        towerId: tower?._id || '',
        contractorName: report.contractorName,
        clientName: report.clientName || '',
        drawingRef: report.drawingRef || '',
        levelStage: report.levelStage || '',
        consultantName: report.consultantName || '',
        consultantRep: report.consultantRep || '',
        consultantCell: report.consultantCell || '',
        remarks: report.remarks || '',
        inspectionDate: report.inspectionDate ? new Date(report.inspectionDate).toISOString().split('T')[0] : '',
      });

      // Store signatures for loading into refs
      setReportSignatures(report.signatures || {});
    } catch (error) {
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const missing =
      !formData.towerId ||
      !formData.plotNo ||
      !formData.contractorName ||
      !formData.inspectionDate ||
      !formData.clientName ||
      !formData.consultantName ||
      !formData.consultantRep ||
      !formData.consultantCell ||
      !formData.drawingRef ||
      !formData.levelStage ||
      !formData.title ||
      !formData.remarks;

    if (missing) {
      toast.error('Please fill all required fields before submitting');
      return;
    }

    setSubmitting(true);
    try {
      // Extract signatures from refs
      const capturedSignatures = {
        contractor: contractorSigRef.current?.getDataURL() ?? null,
        client: clientSigRef.current?.getDataURL() ?? null,
        consultant: consultantSigRef.current?.getDataURL() ?? null,
      };

      // Only include signatures that have actual data, remove null/undefined
      const signatures: Record<string, string> = {};
      if (capturedSignatures.contractor) signatures.contractor = capturedSignatures.contractor;
      if (capturedSignatures.client) signatures.client = capturedSignatures.client;
      if (capturedSignatures.consultant) signatures.consultant = capturedSignatures.consultant;

      console.log('[FORM-EDIT] Captured signatures:', {
        contractor: capturedSignatures.contractor ? `Present (${capturedSignatures.contractor.length} chars)` : 'Missing',
        client: capturedSignatures.client ? `Present (${capturedSignatures.client.length} chars)` : 'Missing',
        consultant: capturedSignatures.consultant ? `Present (${capturedSignatures.consultant.length} chars)` : 'Missing',
        finalObject: signatures,
      });

      const tower = configs.towers.find((t: any) => t._id === formData.towerId);
      await userApi.updateReport(id as string, { 
        ...formData,
        towerName: tower?.value || '',
        status: 'submitted',
        signatures,
      } as any);
      toast.success('Report updated and resubmitted');
      router.push('/dashboard/user/reports');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-20 text-center text-gray-400 font-black uppercase tracking-widest text-[10px]">Loading Report...</div>;

  return (
    <div className="min-h-screen bg-[#F9FAFB] p-6">
      <div className="max-w-4xl mx-auto pb-20">
        <div className="flex items-center space-x-6 mb-8">
          <button onClick={() => router.back()} className="p-3 bg-white border border-gray-200 hover:border-black rounded-xl transition-all shadow-sm">
            <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-3xl font-black text-gray-900 leading-tight tracking-tighter">
              Edit <span className="text-[#2563EB]">Inspection Report</span>
            </h1>
            <p className="text-gray-500 font-bold text-[10px] tracking-[0.2em] mt-2 uppercase">
              {irNumber} // {project?.name}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Project & Reference Info */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-black text-gray-900 mb-4 uppercase tracking-tight">Project & Reference</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-gray-700 mb-2 block uppercase tracking-wide">Project</label>
                <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-3 text-sm font-semibold text-gray-900">
                  {project?.name} <span className="text-gray-500 font-normal">// {project?.location}</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 block uppercase tracking-wide">Tower / Block *</label>
                <select required value={formData.towerId} onChange={e => setFormData({ ...formData, towerId: e.target.value })}>
                  <option value="">Select block</option>
                  {configs.towers.map((t: any) => <option key={t._id} value={t._id}>{t.value}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 block uppercase tracking-wide">Plot Reference *</label>
                <select required value={formData.plotNo} onChange={e => setFormData({ ...formData, plotNo: e.target.value })}>
                  <option value="">Select plot</option>
                  {configs.plots.map((p: any) => <option key={p._id} value={p.value}>{p.value}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 block uppercase tracking-wide">IR Number</label>
                <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-3 text-sm font-semibold text-gray-900 font-mono">
                  {irNumber}
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 block uppercase tracking-wide">Inspection Date *</label>
                <input
                  required
                  type="date"
                  value={formData.inspectionDate}
                  onChange={e => setFormData({ ...formData, inspectionDate: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Parties Information */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-black text-gray-900 mb-4 uppercase tracking-tight">Parties Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-gray-700 mb-2 block uppercase tracking-wide">Prime Contractor *</label>
                <select required value={formData.contractorName} onChange={e => setFormData({ ...formData, contractorName: e.target.value })}>
                  <option value="">Select entity</option>
                  {configs.contractors.map((c: any) => <option key={c._id} value={c.value}>{c.value}</option>)}
                </select>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between uppercase tracking-wide">
                  <span>Client Name *</span>
                  <span className="text-gray-400 font-normal text-xs">{formData.clientName.length}/35</span>
                </label>
                <input required type="text" maxLength={35} value={formData.clientName} onChange={e => setFormData({ ...formData, clientName: e.target.value })} placeholder="Enter client name" />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between uppercase tracking-wide">
                  <span>Consultant Name *</span>
                  <span className="text-gray-400 font-normal text-xs">{formData.consultantName.length}/30</span>
                </label>
                <input required type="text" maxLength={30} value={formData.consultantName} onChange={e => setFormData({ ...formData, consultantName: e.target.value })} placeholder="Enter consultant name" />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between uppercase tracking-wide">
                  <span>Consultant Representative *</span>
                  <span className="text-gray-400 font-normal text-xs">{formData.consultantRep.length}/30</span>
                </label>
                <input required type="text" maxLength={30} value={formData.consultantRep} onChange={e => setFormData({ ...formData, consultantRep: e.target.value })} placeholder="Enter representative name" />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between uppercase tracking-wide">
                  <span>Consultant Cell No. *</span>
                  <span className="text-gray-400 font-normal text-xs">{formData.consultantCell.length}/13</span>
                </label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={13}
                  value={formData.consultantCell}
                  onChange={e => setFormData({ ...formData, consultantCell: e.target.value.replace(/\D/g, '') })}
                  placeholder="XXXXXXXXXX"
                />
              </div>
            </div>
          </div>

          {/* Inspection Details */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-black text-gray-900 mb-4 uppercase tracking-tight">Inspection Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between uppercase tracking-wide">
                  <span>Inspection Title *</span>
                  <span className="text-gray-400 font-normal text-xs">{formData.title.length}/100</span>
                </label>
                <input required type="text" maxLength={100} value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="Ex: Reinforcement Check for Slab S1" />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between uppercase tracking-wide">
                  <span>Drawing Reference *</span>
                  <span className="text-gray-400 font-normal text-xs">{formData.drawingRef.length}/35</span>
                </label>
                <input required type="text" maxLength={35} value={formData.drawingRef} onChange={e => setFormData({ ...formData, drawingRef: e.target.value })} placeholder="Ex: AR-DWG-001" />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between uppercase tracking-wide">
                  <span>Level / Stage *</span>
                  <span className="text-gray-400 font-normal text-xs">{formData.levelStage.length}/35</span>
                </label>
                <input required type="text" maxLength={35} value={formData.levelStage} onChange={e => setFormData({ ...formData, levelStage: e.target.value })} placeholder="Ex: Ground Floor" />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between uppercase tracking-wide">
                  <span>Remarks / Observation *</span>
                  <span className="text-gray-400 font-normal text-xs">{formData.remarks.length}/850</span>
                </label>
                <textarea required maxLength={850} value={formData.remarks} onChange={e => setFormData({ ...formData, remarks: e.target.value })} placeholder="Write clear and objective observations..." className="w-full resize-none h-32 overflow-y-auto px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 text-gray-900 bg-white" />
                <p className="text-xs text-gray-500 mt-2 font-medium">Maximum 850 characters allowed for proper PDF formatting.</p>
              </div>
            </div>
          </div>

          {/* Signatures */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-black text-gray-900 mb-6 uppercase tracking-tight">Signatures</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="text-sm font-semibold text-gray-700 mb-3 block uppercase tracking-wide">Contractor Representative</label>
                <SignaturePad ref={contractorSigRef} className="w-full" />
                <button
                  type="button"
                  onClick={() => contractorSigRef.current?.clear()}
                  className="mt-2 px-3 py-1 text-xs rounded border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
                >
                  Clear
                </button>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-3 block uppercase tracking-wide">Client Representative</label>
                <SignaturePad ref={clientSigRef} className="w-full" />
                <button
                  type="button"
                  onClick={() => clientSigRef.current?.clear()}
                  className="mt-2 px-3 py-1 text-xs rounded border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
                >
                  Clear
                </button>
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 mb-3 block uppercase tracking-wide">Consultant Representative</label>
                <SignaturePad ref={consultantSigRef} className="w-full" />
                <button
                  type="button"
                  onClick={() => consultantSigRef.current?.clear()}
                  className="mt-2 px-3 py-1 text-xs rounded border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
                >
                  Clear
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-4 uppercase tracking-wide">Signatures are optional. Draw in each box or leave blank.</p>
          </div>

          {/* Form Actions */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-sm p-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-3 rounded-lg border border-[#E5E7EB] text-gray-700 hover:bg-gray-50 transition font-semibold uppercase tracking-wide text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3 rounded-lg bg-[#2563EB] text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition font-semibold uppercase tracking-wide text-sm"
            >
              {submitting ? 'Updating...' : 'Update Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
