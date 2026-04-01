import { Response } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import User from '../models/User';
import Project from '../models/Project';
import InspectionReport from '../models/InspectionReport';
import ReportConfig from '../models/ReportConfig';
import ReportReviewRequest from '../models/ReportReviewRequest';
import { AuthRequest } from '../middleware/auth';
import { AuditService } from '../services/auditService';

// Accept undefined, null, or a non-trivial data URL / PNG base64 string (null from JSON is common).
const signatureField = z.union([z.string().min(10), z.null()]).optional();

const createReportSchema = z.object({
  projectId: z.string(),
  title: z.string().min(1).max(100),
  description: z.string().max(850).optional(),
  plotNo: z.string().max(50),
  towerName: z.string().max(50),
  towerId: z.string(),
  contractorName: z.string().max(35),
  clientName: z.string().max(35).optional(),
  drawingRef: z.string().max(35).optional(),
  levelStage: z.string().max(35).optional(),
  consultantName: z.string().max(30).optional(),
  consultantRep: z.string().max(30).optional(),
  consultantCell: z.string().max(13).optional(),
  remarks: z.string().max(850).optional(),
  signatures: z.object({
    contractor: signatureField,
    client: signatureField,
    consultant: signatureField,
  }).optional(),
});

const updateReportSchema = z.object({
  title: z.string().max(100).optional(),
  description: z.string().max(850).optional(),
  plotNo: z.string().max(50).optional(),
  towerName: z.string().max(50).optional(),
  contractorName: z.string().max(35).optional(),
  clientName: z.string().max(35).optional(),
  drawingRef: z.string().max(35).optional(),
  levelStage: z.string().max(35).optional(),
  consultantName: z.string().max(30).optional(),
  consultantRep: z.string().max(30).optional(),
  consultantCell: z.string().max(13).optional(),
  remarks: z.string().max(850).optional(),
  inspectionDate: z.string().optional(),
  signatures: z.object({
    contractor: signatureField,
    client: signatureField,
    consultant: signatureField,
  }).optional(),
}).passthrough();


// GET /api/user/assignments
export const getMyAssignments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const user = await User.findById(userId)
      .populate({
        path: 'assignments.projectId',
        model: 'Project',
        select: '_id name location'
      })
      .populate({
        path: 'assignments.managerId',
        model: 'Manager',
        select: '_id name'
      });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const assignments = (user.assignments || []).map(assignment => ({
      managerId: assignment.managerId?._id || assignment.managerId,
      managerName: typeof assignment.managerId === 'object' ? assignment.managerId?.name : undefined,
      projectId: assignment.projectId?._id || assignment.projectId,
      projectName: typeof assignment.projectId === 'object' ? assignment.projectId?.name : undefined,
      projectLocation: typeof assignment.projectId === 'object' ? assignment.projectId?.location : undefined,
    }));

    res.json({
      assignments,
      count: assignments.length
    });
  } catch (error) {
    console.error('Get my assignments error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ message: 'Failed to fetch assignments', error: errorMessage });
  }
};

// GET /api/user/my-project
export const getMyProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const user = await User.findById(userId).populate('projectId');
    
    if (!user || !user.projectId) {
      res.status(404).json({ message: 'No project assigned to this user' });
      return;
    }

    res.json({ project: user.projectId });
  } catch (error) {
    console.error('Get my project error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ message: 'Failed to fetch project', error: errorMessage });
  }
};

// GET /api/user/report-config/:projectId
export const getReportConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = Array.isArray(req.params.projectId) ? req.params.projectId[0] : req.params.projectId;
    const configs = await ReportConfig.find({ projectId: new mongoose.Types.ObjectId(projectId as string) });
    
    const data = {
      plots: configs.filter(c => c.type === 'plot'),
      contractors: configs.filter(c => c.type === 'contractor'),
      towers: configs.filter(c => c.type === 'tower'),
    };

    res.json({ data });
  } catch (error) {
    console.error('Get report config error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ message: 'Failed to fetch report configuration', error: errorMessage });
  }
};

// POST /api/user/reports
export const createReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    console.log('[BE] CREATE REPORT - Full body:', JSON.stringify(req.body, null, 2));
    console.log('[BE] CREATE REPORT - Body received:', {
      title: req.body.title,
      signaturesExists: typeof req.body.signatures,
      signaturesValue: req.body.signatures,
      hasContractorSig: !!req.body.signatures?.contractor,
      hasClientSig: !!req.body.signatures?.client,
      hasConsultantSig: !!req.body.signatures?.consultant,
      contractorValue: req.body.signatures?.contractor ? req.body.signatures.contractor.substring(0, 50) : 'null',
      contractorLength: req.body.signatures?.contractor ? req.body.signatures.contractor.length : 'undefined',
    });
    
    const body = createReportSchema.parse(req.body);

    const project = await Project.findById(body.projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    const towerConfig = await ReportConfig.findById(body.towerId);
    if (!towerConfig || towerConfig.type !== 'tower') {
      res.status(400).json({ message: 'Invalid tower selected' });
      return;
    }

    const nextSeq = (towerConfig.currentSequence || 0) + 1;
    const irNumber = `${towerConfig.code || 'IR'}-${nextSeq.toString().padStart(3, '0')}`;
    
    towerConfig.currentSequence = nextSeq;
    await towerConfig.save();

    const { towerId, ...reportData } = body;
    
    // Ensure signatures always have the full structure
    const signaturesToSave = {
      contractor: body.signatures?.contractor || null,
      client: body.signatures?.client || null,
      consultant: body.signatures?.consultant || null
    };
    
    const report = new InspectionReport({
      ...reportData,
      IRNumber: irNumber,
      userId: new mongoose.Types.ObjectId(userId),
      projectId: new mongoose.Types.ObjectId(body.projectId),
      location: project.location || '',
      status: 'submitted',
      signatures: signaturesToSave  // Include directly in constructor
    });

    console.log('[BE] Creating report document:', {
      irNumber: report.IRNumber,
      bodySigLength: body.signatures ? Object.keys(body.signatures).length : 0,
      contractorSig: !!body.signatures?.contractor,
      clientSig: !!body.signatures?.client,
      consultantSig: !!body.signatures?.consultant,
      signaturesToSaveStructure: signaturesToSave,
    });

    await report.save();
    console.log('[BE] Report saved to database');

    // Fetch the saved document to ensure it has all fields
    const savedReport = await InspectionReport.findById(report._id).lean();

    console.log('[BE] Report saved successfully:', {
      id: savedReport?._id,
      irNumber: savedReport?.IRNumber,
      hasSigInDB: !!savedReport?.signatures,
      sigKeys: savedReport?.signatures ? Object.keys(savedReport.signatures) : [],
      savedSigLength: savedReport?.signatures ? Object.keys(savedReport.signatures).length : 0,
    });

    await AuditService.logAction(
      userId, 'user', 'CREATE_REPORT', 'report', savedReport?._id.toString() || report._id.toString(),
      `User created report ${irNumber}`
    );

    // Return the saved report to ensure client gets the database version
    // savedReport is already a plain object from .lean()
    res.status(201).json({ message: 'Report created successfully', data: savedReport || report.toObject() });
  } catch (error) {
    console.error('[BE] Create report error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ message: 'Failed to create report', error: errorMessage });
  }
};

// GET /api/user/reports
export const getMyReports = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;
    const dateFrom = req.query.dateFrom as string;
    const dateTo = req.query.dateTo as string;

    // Build query filter
    const query: any = { userId };
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) {
        query.createdAt.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        query.createdAt.$lte = new Date(dateTo);
      }
    }

    const total = await InspectionReport.countDocuments(query);
    const reports = await InspectionReport.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    console.log('[BE] GET MY REPORTS - DB query result:', {
      totalReports: total,
      returnedCount: reports.length,
      firstReportHasSigs: reports.length > 0 ? !!reports[0].signatures : 'no reports',
      firstReportSigKeys: reports.length > 0 ? Object.keys(reports[0].signatures || {}) : [],
      firstReportHasContractor: reports.length > 0 ? !!reports[0].signatures?.contractor : false,
    });

    res.json({
      data: reports,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    console.error('[BE] GET MY REPORTS error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/user/reports/:id/request-edit
export const requestEditApproval = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const reportId = req.params.id as string;

    const report = await InspectionReport.findOne({ _id: reportId, userId });
    if (!report) {
      res.status(404).json({ message: 'Report not found' });
      return;
    }

    if (report.status !== 'submitted') {
      res.status(400).json({ message: 'Edit request only allowed for submitted reports' });
      return;
    }

    report.status = 'pending';
    await report.save();

    // Get project to find managers
    const project = await Project.findById(report.projectId).select('managerIds');
    
    // Create review requests for all managers of this project
    if (project && project.managerIds.length > 0) {
      for (const managerId of project.managerIds) {
        // Use updateOne with upsert to ensure only ONE record per manager-report combo
        // This is atomic and prevents duplicate creation
        await ReportReviewRequest.updateOne(
          { 
            reportId: report._id,
            managerId: managerId
          },
          {
            $set: {
              reportId: report._id,
              managerId,
              requestedBy: userId,
              requestedChanges: 'User requested edit permissions for report',
              status: 'pending'
            }
          },
          { upsert: true }
        );
      }
    }

    await AuditService.logAction(
      userId, 'user', 'REQUEST_EDIT', 'report', reportId,
      `User requested edit approval for report ${report.IRNumber}`
    );

    res.json({ message: 'Edit request sent for approval' });
  } catch (error) {
    console.error('Error in requestEditApproval:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/user/reports/:id
export const updateReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const reportId = req.params.id as string;
    
    console.log('[BE] UPDATE REPORT - Request received:', {
      reportId,
      hasContractorSig: !!req.body.signatures?.contractor,
      hasClientSig: !!req.body.signatures?.client,
      hasConsultantSig: !!req.body.signatures?.consultant,
      contractorLength: req.body.signatures?.contractor ? req.body.signatures.contractor.length : 'undefined',
    });

    // Validate and parse the request body first
    let body;
    try {
      body = updateReportSchema.parse(req.body);
      console.log('[BE] Body validation passed');
    } catch (validationError) {
      console.error('[BE] Zod validation error:', validationError);
      res.status(400).json({ message: 'Invalid request data', error: validationError });
      return;
    }

    const report = await InspectionReport.findOne({ 
      _id: new mongoose.Types.ObjectId(reportId), 
      userId: new mongoose.Types.ObjectId(userId) 
    });
    
    if (!report) {
      console.log('[BE] Report not found');
      res.status(404).json({ message: 'Report not found' });
      return;
    }

    console.log('[BE] Current report status:', report.status);

    if (report.status !== 'edit_approved') {
      res.status(403).json({ message: 'Editing is strictly disabled unless edit_approved status' });
      return;
    }

    console.log('[BE] Validated body received');

    // Update fields
    if (body.title) report.title = body.title;
    if (body.description) report.description = body.description;
    if (body.plotNo) report.plotNo = body.plotNo;
    if (body.towerName) report.towerName = body.towerName;
    if (body.contractorName) report.contractorName = body.contractorName;
    if (body.clientName) report.clientName = body.clientName;
    if (body.drawingRef) report.drawingRef = body.drawingRef;
    if (body.levelStage) report.levelStage = body.levelStage;
    if (body.consultantName) report.consultantName = body.consultantName;
    if (body.consultantRep) report.consultantRep = body.consultantRep;
    if (body.consultantCell) report.consultantCell = body.consultantCell;
    if (body.remarks) report.remarks = body.remarks;
    if (body.signatures) {
      console.log('[BE] UPDATE - Updating signatures:', {
        hasContractor: !!body.signatures.contractor,
        hasClient: !!body.signatures.client,
        hasConsultant: !!body.signatures.consultant,
      });
      // Ensure signatures always have the full structure
      report.signatures = {
        contractor: body.signatures.contractor || undefined,
        client: body.signatures.client || undefined,
        consultant: body.signatures.consultant || undefined
      };
    }
    if (body.inspectionDate) {
      try {
        report.inspectionDate = new Date(body.inspectionDate);
        console.log('[BE] Inspection date updated:', report.inspectionDate);
      } catch (dateError) {
        console.error('[BE] Date conversion error:', dateError);
        res.status(400).json({ message: 'Invalid inspection date format' });
        return;
      }
    }

    report.status = 'submitted';
    
    console.log('[BE] Saving updated report...');
    await report.save();
    
    // Fetch the updated document to ensure it has all fields
    const updatedReport = await InspectionReport.findById(report._id).lean();
    
    console.log('[BE] Report saved, final signatures:', {
      hasSigs: !!updatedReport?.signatures,
      sigKeys: updatedReport?.signatures ? Object.keys(updatedReport.signatures) : [],
    });

    await AuditService.logAction(
      userId, 'user', 'UPDATE_REPORT', 'report', reportId,
      `User updated and resubmitted report ${updatedReport?.IRNumber || report.IRNumber}`
    );

    res.json({ message: 'Report updated and resubmitted successfully', data: updatedReport || report.toObject() });
  } catch (error) {
    console.error('[BE] Update report error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error('[BE] Error stack:', errorStack);
    res.status(500).json({ message: 'Failed to update report', error: errorMessage, stack: errorStack });
  }
};
