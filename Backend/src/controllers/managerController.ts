import { Response } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import InspectionReport from '../models/InspectionReport';
import ReportReviewRequest from '../models/ReportReviewRequest';
import User from '../models/User';
import Project from '../models/Project';
import Contractor from '../models/Contractor';
import { AuthRequest } from '../middleware/auth';
import { AuditService } from '../services/auditService';

const reviewRequestActionSchema = z.object({
  action: z.enum(['approve', 'reject']),
});

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  projectId: z.string(),
});

const contractorSchema = z.object({
  name: z.string().min(1),
});

// GET /api/manager/dashboard
export const getDashboardStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const projectId = req.query.projectId as string;

    console.log('[getDashboardStats] Fetching stats for manager:', managerId, 'projectId:', projectId || 'all');

    let projectIds: mongoose.Types.ObjectId[] = [];

    // Handle "undefined" string from frontend or missing projectId
    const effectiveProjectId = (projectId === 'undefined' || !projectId) ? null : projectId;

    if (effectiveProjectId) {
      if (!mongoose.Types.ObjectId.isValid(effectiveProjectId)) {
        res.status(400).json({ message: 'Invalid projectId' });
        return;
      }
      
      const project = await Project.findById(effectiveProjectId);
      if (!project || !project.managerIds.some(id => id.toString() === managerId)) {
        res.status(403).json({ message: 'Access denied to this project' });
        return;
      }
      projectIds = [new mongoose.Types.ObjectId(projectId)];
    } else {
      // Find all projects where this user is a manager
      const projects = await Project.find({ managerIds: managerId });
      projectIds = projects.map(p => p._id);
    }

    if (projectIds.length === 0) {
      res.json({
        pendingReviews: 0,
        totalProjects: 0,
        totalUsers: 0,
        totalReports: 0
      });
      return;
    }

    // Count pending review requests that belong to reports in the selected projects
    const reportsForProjects = await InspectionReport.find({ projectId: { $in: projectIds } }).select('_id');
    const reportIdsForProjects = reportsForProjects.map(r => r._id);

    // One edit request creates (a) a ReportReviewRequest row(s) and (b) report status "pending".
    const pendingReviewReportIds = await ReportReviewRequest.distinct('reportId', {
      managerId,
      status: 'pending',
      reportId: { $in: reportIdsForProjects }
    });

    const totalUsers = await User.countDocuments({
      role: 'user',
      $or: [
        { projectId: { $in: projectIds } },
        { assignedProjects: { $in: projectIds } }
      ]
    });

    const totalReports = await InspectionReport.countDocuments({
      projectId: { $in: projectIds }
    });

    res.json({
      pendingReviews: pendingReviewReportIds.length,
      totalProjects: projectIds.length,
      totalUsers,
      totalReports
    });
  } catch (error) {
    console.error('[getDashboardStats] Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/manager/projects
export const getProjects = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const projects = await Project.find({ managerIds: managerId });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/manager/users
export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const projectId = req.query.projectId as string;

    // Handle "undefined" string from frontend or missing projectId
    const effectiveProjectId = (projectId === 'undefined' || !projectId) ? null : projectId;

    let projectIds: mongoose.Types.ObjectId[] = [];

    if (effectiveProjectId) {
      if (!mongoose.Types.ObjectId.isValid(effectiveProjectId)) {
        res.status(400).json({ message: 'Invalid projectId' });
        return;
      }
      const project = await Project.findById(effectiveProjectId);
      if (!project || !project.managerIds.some(id => id.toString() === managerId)) {
        res.status(403).json({ message: 'Access denied to this project' });
        return;
      }
      projectIds = [new mongoose.Types.ObjectId(effectiveProjectId)];
    } else {
      // Find all projects where this user is a manager
      const projects = await Project.find({ managerIds: managerId });
      projectIds = projects.map(p => p._id);
    }

    if (projectIds.length === 0) {
      res.json({ data: [] });
      return;
    }

    // Return users assigned to any of these projects
    // Check both legacy fields and new assignments array
    const usersQuery = {
      role: 'user',
      $or: [
        { projectId: { $in: projectIds } },
        { assignedProjects: { $in: projectIds } },
        { 'assignments.projectId': { $in: projectIds }, 'assignments.managerId': managerId }
      ]
    };

    const users = await User.find(usersQuery)
      .populate({
        path: 'assignments.projectId',
        model: 'Project',
        select: '_id name'
      })
      .populate({
        path: 'assignments.managerId',
        model: 'Manager',
        select: '_id name'
      });
    
    // Manually populate to ensure proper data structure
    const populatedUsers = await Promise.all(
      users.map(async (user) => {
        const u = user.toObject() as any;
        
        // Build assignedProjects from both legacy and new schema
        let assignedProjects = [];
        
        // From new assignments array
        if (u.assignments && Array.isArray(u.assignments)) {
          const projectsFromAssignments = u.assignments
            .filter((a: any) => projectIds.some(pid => pid.equals(a.projectId?._id || a.projectId)))
            .map((a: any) => ({
              _id: a.projectId?._id || a.projectId,
              name: a.projectId?.name,
              managerId: a.managerId?._id || a.managerId
            }));
          assignedProjects = assignedProjects.concat(projectsFromAssignments);
        }
        
        // From legacy fields
        if (u.assignedProjects && Array.isArray(u.assignedProjects) && u.assignedProjects.length > 0) {
          const legacyProjects = await Promise.all(
            u.assignedProjects.map(async (projectId: any) => {
              const proj = await Project.findById(projectId).lean();
              return proj ? { _id: proj._id, name: proj.name } : null;
            })
          );
          assignedProjects = assignedProjects.concat(
            legacyProjects.filter((p: any) => p !== null)
          );
        }
        
        // From projectId field
        if (u.projectId && assignedProjects.length === 0) {
          const proj = await Project.findById(u.projectId).lean();
          if (proj) {
            assignedProjects.push({ _id: proj._id, name: proj.name });
          }
        }
        
        // Remove duplicates
        const uniqueProjects = new Map();
        assignedProjects.forEach(p => {
          uniqueProjects.set(p._id.toString(), p);
        });
        u.assignedProjects = Array.from(uniqueProjects.values());
        
        return u;
      })
    );

    res.json({ data: populatedUsers });
  } catch (error) {
    console.error('[getUsers] Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
      })
    );

    res.json({ data: populatedUsers });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/manager/users/create
export const createUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const { email, password, name, projectId } = createUserSchema.parse(req.body);

    if (!projectId) {
      res.status(400).json({ message: 'Project is required' });
      return;
    }

    const project = await Project.findOne({ _id: projectId, managerIds: managerId });
    if (!project) {
      res.status(400).json({ message: 'Project must belong to the manager' });
      return;
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ message: 'User already exists' });
      return;
    }

    const projectObjectId = new mongoose.Types.ObjectId(projectId);
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      email,
      password: hashedPassword,
      name,
      role: 'user',
      managerId,
      projectId: projectObjectId,
      createdBy: managerId,
      createdByType: 'manager',
      status: 'active',
      assignedProjects: [projectObjectId]
    });
    await user.save();

    await Project.findByIdAndUpdate(projectId, { $addToSet: { userIds: user._id } });

    res.status(201).json({ message: 'User created successfully', user: { id: user._id, name, email } });
  } catch (error) {
    console.error('[createUser] Error:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error', error: String(error) });
    }
  }
};

// POST /api/manager/users/assign
export const assignUserToProject = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { userId, projectId } = req.body;
      const managerId = req.user!.userId;
  
      const project = await Project.findOne({ _id: projectId, managerIds: managerId });
      if (!project) {
        res.status(403).json({ message: 'Not authorized for this project' });
        return;
      }
  
      const userToUpdate = await User.findById(userId);
      const projectObjectId = new mongoose.Types.ObjectId(projectId);
      if (userToUpdate) {
        // Allow reassignment: clear old project if different
        const oldProjectId = userToUpdate.projectId;
        if (oldProjectId && !oldProjectId.equals(projectObjectId)) {
          await Project.findByIdAndUpdate(oldProjectId, { $pull: { userIds: userId } });
        }

        await User.findByIdAndUpdate(userId, {
          projectId: projectObjectId,
          assignedProjects: [projectObjectId],
        });
      }
      await Project.findByIdAndUpdate(projectId, { $addToSet: { userIds: userId } });
  
      res.json({ message: 'User assigned to project' });
    } catch (error) {
      res.status(500).json({ message: 'Server error' });
    }
};

// PUT /api/manager/users/:id/deactivate
export const deactivateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    await User.findByIdAndUpdate(userId, { status: 'inactive', assignedProjects: [] });
    await Project.updateMany({ userIds: userId }, { $pull: { userIds: userId } });
    res.json({ message: 'User deactivated and removed from projects' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/manager/users/:id/reassign
export const reassignUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.params.id;
    const managerId = req.user!.userId;
    const { projectId } = req.body;

    if (!projectId) {
      res.status(400).json({ message: 'projectId is required' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Verify the project belongs to this manager
    const project = await Project.findOne({ _id: projectId, managerIds: managerId });
    if (!project) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const projectObjectId = new mongoose.Types.ObjectId(projectId);
    user.status = 'active';
    user.projectId = projectObjectId;
    user.assignedProjects = [projectObjectId];

    await user.save();
    await Project.findByIdAndUpdate(projectId, { $addToSet: { userIds: userId } });

    res.json({ message: 'User activated and reassigned' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Contractors
export const getContractors = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const projectId = req.query.projectId as string;

    // If projectId is provided, validate manager has access to it
    if (projectId) {
      const project = await Project.findById(projectId);
      if (!project || !project.managerIds.some(id => id.toString() === managerId)) {
        res.status(403).json({ message: 'Access denied to this project' });
        return;
      }
    }

    const contractors = await Contractor.find();
    res.json(contractors);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const createContractor = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name } = contractorSchema.parse(req.body);
    const contractor = new Contractor({ name });
    await contractor.save();
    res.status(201).json(contractor);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateContractor = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name } = contractorSchema.parse(req.body);
    const contractor = await Contractor.findByIdAndUpdate(req.params.id, { name }, { new: true });
    res.json(contractor);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteContractor = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Contractor.findByIdAndDelete(req.params.id);
    res.json({ message: 'Contractor deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Reports
export const getReports = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const { page = '1', limit = '10', projectId, contractorName, dateFrom, dateTo } = req.query;

    let projectIdsFilter: any[] = [];

    // Handle "undefined" string from frontend or missing projectId
    const effectiveProjectId = (projectId === 'undefined' || !projectId) ? null : projectId;

    if (effectiveProjectId) {
      if (!mongoose.Types.ObjectId.isValid(effectiveProjectId as string)) {
        res.status(400).json({ message: 'Invalid projectId' });
        return;
      }
      const project = await Project.findById(projectId as string);
      if (!project || !project.managerIds.some(id => id.toString() === managerId)) {
        res.status(403).json({ message: 'Access denied to this project' });
        return;
      }
      projectIdsFilter = [new mongoose.Types.ObjectId(projectId as string)];
    } else {
      // Find all projects where this user is a manager
      const projects = await Project.find({ managerIds: managerId });
      projectIdsFilter = projects.map(p => p._id);
    }

    if (projectIdsFilter.length === 0) {
      res.json({
        data: [],
        pagination: { page: 1, limit: parseInt(limit as string), totalCount: 0, totalPages: 0 }
      });
      return;
    }
    
    const query: any = { projectId: { $in: projectIdsFilter } };
    
    if (contractorName) query.contractorName = contractorName;
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom as string);
      if (dateTo) {
         const toDate = new Date(dateTo as string);
         toDate.setHours(23, 59, 59, 999);
         query.createdAt.$lte = toDate;
      }
    }

    const pageTotal = parseInt(page as string);
    const limitTotal = parseInt(limit as string);
    const skip = (pageTotal - 1) * limitTotal;

    const totalCount = await InspectionReport.countDocuments(query);
    const reports = await InspectionReport.find(query)
      .populate('userId', 'name email')
      .populate('projectId', 'name location')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitTotal);

    res.json({
      data: reports,
      pagination: {
        page: pageTotal,
        limit: limitTotal,
        totalCount,
        totalPages: Math.ceil(totalCount / limitTotal)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/manager/review-requests
export const getReviewRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('=== getReviewRequests called ===');
    
    if (!req.user || !req.user.userId) {
      console.error('No user in request');
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const managerId = req.user.userId;
    const projectId = req.query.projectId as string;
    
    let projectIds: mongoose.Types.ObjectId[] = [];

    // Handle "undefined" string from frontend or missing projectId
    const effectiveProjectId = (projectId === 'undefined' || !projectId) ? null : projectId;

    if (effectiveProjectId) {
      if (!mongoose.Types.ObjectId.isValid(effectiveProjectId)) {
        res.status(400).json({ message: 'Invalid projectId' });
        return;
      }
      const project = await Project.findById(projectId);
      if (!project || !project.managerIds.some(id => id.toString() === managerId)) {
        res.status(403).json({ message: 'Access denied to this project' });
        return;
      }
      projectIds = [new mongoose.Types.ObjectId(projectId)];
    } else {
      // Find all projects where this user is a manager
      const projects = await Project.find({ managerIds: managerId });
      projectIds = projects.map(p => p._id);
    }

    if (projectIds.length === 0) {
      res.json([]);
      return;
    }

    // Only requests whose report belongs to these projects
    const reportsInProjects = await InspectionReport.find({ projectId: { $in: projectIds } })
      .select('_id')
      .lean();
    const reportIdsForProject = reportsInProjects.map((r) => r._id);

    if (reportIdsForProject.length === 0) {
      res.json([]);
      return;
    }

    console.log('Fetching review requests for manager scoped to project reports:', {
      managerId,
      projectId: projectId || 'all',
      reportCount: reportIdsForProject.length,
    });

    const reviews = await ReportReviewRequest.find({
      managerId: new mongoose.Types.ObjectId(managerId),
      status: 'pending',
      reportId: { $in: reportIdsForProject },
    })
      .populate('reportId', '_id IRNumber title status projectId')
      .populate('requestedBy', 'name email')
      .lean();

    console.log(`Found ${reviews.length} review requests for this project`);

    // CRITICAL: Deduplicate by reportId - use Map to ensure only ONE per report
    const seenReports = new Map<string, any>();
    for (const review of reviews) {
      const reportId = (review.reportId as any)?._id?.toString();
      
      // Skip if report is missing
      if (!reportId) continue;
      
      // Keep the oldest request (created first)
      if (!seenReports.has(reportId) || 
          new Date(review.createdAt) < new Date(seenReports.get(reportId).createdAt)) {
        seenReports.set(reportId, review);
      }
    }

    // Convert back to array
    const deduplicatedReviews = Array.from(seenReports.values());
    console.log(`After deduplication: ${deduplicatedReviews.length} unique reports`);

    // Format for frontend
    const formattedReviews = deduplicatedReviews.map(r => ({
      _id: r._id,
      id: r._id,
      reportId: r.reportId,
      requestedBy: r.requestedBy,
      requestedChanges: r.requestedChanges,
      status: r.status,
      type: 'edit_request',
      createdAt: r.createdAt,
    }));

    // Sort by creation date (newest first)
    formattedReviews.sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    console.log('=== Success - returning', formattedReviews.length, 'requests ===');
    res.json(formattedReviews);
    
  } catch (error) {
    console.error('=== ERROR in getReviewRequests ===');
    console.error('Error:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    
    res.status(500).json({
      message: 'Server error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// PATCH /api/manager/review-requests/:id
export const handleReviewRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const requestId = req.params.id;
    const { action } = reviewRequestActionSchema.parse(req.body);

    console.log(`=== handleReviewRequest: ${action.toUpperCase()} ===`);
    console.log(`Manager ID: ${managerId}, Request ID: ${requestId}`);

    // Find the review request
    const reviewRequest = await ReportReviewRequest.findById(requestId);
    if (!reviewRequest) {
      console.log('Review request not found');
      res.status(404).json({ message: 'Review request not found' });
      return;
    }

    // Verify this manager is assigned to this request
    if (reviewRequest.managerId.toString() !== managerId.toString()) {
      console.log('Manager not authorized for this request');
      res.status(403).json({ message: 'Not authorized to handle this request' });
      return;
    }

    // Update the review request status
    reviewRequest.status = action === 'approve' ? 'approved' : 'rejected';
    await reviewRequest.save();
    console.log(`Review request updated to ${reviewRequest.status}`);

    // Get the report
    const report = await InspectionReport.findById(reviewRequest.reportId);
    if (!report) {
      console.log('Report not found');
      res.status(404).json({ message: 'Report not found' });
      return;
    }

    // If approved, update report status to allow editing
    if (action === 'approve') {
      report.status = 'edit_approved';
      await report.save();
      console.log('Report status updated to edit_approved');
    } else {
      // If rejected, revert report status back to submitted
      report.status = 'submitted';
      await report.save();
      console.log('Report status reverted to submitted');
    }

    // Update all other review requests for this report
    const otherReviews = await ReportReviewRequest.updateMany(
      { reportId: reviewRequest.reportId, _id: { $ne: requestId } },
      { status: reviewRequest.status }
    );
    console.log(`Updated ${otherReviews.modifiedCount} other review requests`);

    // Audit log
    const auditAction = action === 'approve' ? 'APPROVE_REPORT' : 'REJECT_REPORT';
    await AuditService.logAction(
      managerId, 'manager', auditAction, 'report', reviewRequest.reportId.toString(),
      `Manager ${action}d edit request for report ${report.IRNumber}`
    );

    res.json({
      message: action === 'approve' 
        ? 'Edit permission granted to user' 
        : 'Edit request rejected'
    });

  } catch (error) {
    console.error('=== ERROR in handleReviewRequest ===');
    console.error('Error:', error);
    res.status(500).json({
      message: 'Server error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};
