import { Request, Response } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import Admin from '../models/Admin';
import Manager from '../models/Manager';
import User from '../models/User';
import Project from '../models/Project';
import { AuditService } from '../services/auditService';
import { AuthRequest } from '../middleware/auth';

const createManagerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  managerId: z.string().optional(),
  projectId: z.string().optional(),
  // NEW: Support multiple assignments
  assignments: z.array(z.object({
    managerId: z.string(),
    projectId: z.string(),
  })).optional(),
});

const updateUserSchema = z.object({
  managerId: z.string().optional(),
  projectId: z.string().optional(),
  // NEW: Support multiple assignments
  assignments: z.array(z.object({
    managerId: z.string(),
    projectId: z.string(),
  })).optional(),
});

const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  location: z.string().min(1).max(100),
});

const assignSchema = z.object({
  entityId: z.string(),
  projectId: z.string(),
  entityType: z.enum(['admin', 'manager', 'user']),
});

export const createManager = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password, name } = createManagerSchema.parse(req.body);
    const adminId = req.user!.userId;

    // Check email across ALL collections for uniqueness
    const adminWithEmail = await Admin.findOne({ email });
    const managerWithEmail = await Manager.findOne({ email });
    const userWithEmail = await User.findOne({ email });

    if (adminWithEmail || managerWithEmail || userWithEmail) {
      res.status(400).json({ message: 'Email already in use' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const manager = new Manager({
      email,
      password: hashedPassword,
      name,
      createdBy: adminId,
      assignedProjects: [],
    });
    await manager.save();

    await AuditService.logAction(
      adminId,
      'admin',
      'CREATE_MANAGER',
      'manager',
      manager._id.toString(),
      `Manager ${name} created by admin`
    );

    res.status(201).json({ message: 'Manager created successfully', manager: { id: manager._id, name, email } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const createUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password, name, managerId, projectId, assignments } = createUserSchema.parse(req.body);
    const adminId = req.user!.userId;

    // Determine assignments to use
    let finalAssignments = assignments;

    // Backward compatibility: if assignments not provided, use managerId/projectId
    if (!finalAssignments || finalAssignments.length === 0) {
      if (!managerId || !projectId) {
        res.status(400).json({ message: 'Either assignments array or managerId/projectId must be provided' });
        return;
      }
      finalAssignments = [{ managerId, projectId }];
    }

    // Check email across ALL collections for uniqueness
    const adminWithEmail = await Admin.findOne({ email });
    const managerWithEmail = await Manager.findOne({ email });
    const userWithEmail = await User.findOne({ email });

    if (adminWithEmail || managerWithEmail || userWithEmail) {
      res.status(400).json({ message: 'Email already in use' });
      return;
    }

    // Validate each assignment
    const processedAssignments = [];
    const projectIds = new Set<string>();

    for (const assignment of finalAssignments) {
      const manager = await Manager.findById(assignment.managerId);
      if (!manager || manager.status !== 'active') {
        res.status(400).json({ message: `Invalid or inactive manager selected: ${assignment.managerId}` });
        return;
      }

      const project = await Project.findById(assignment.projectId);
      if (!project) {
        res.status(400).json({ message: `Invalid project selected: ${assignment.projectId}` });
        return;
      }

      if (!project.managerIds.some((id: any) => id.equals(assignment.managerId))) {
        res.status(400).json({ message: `Selected project does not belong to the selected manager` });
        return;
      }

      // Check for duplicates in the assignments array
      const assignmentKey = `${assignment.managerId}-${assignment.projectId}`;
      if (projectIds.has(assignmentKey)) {
        res.status(400).json({ message: 'Duplicate assignment pair detected' });
        return;
      }
      projectIds.add(assignmentKey);

      processedAssignments.push({
        managerId: new mongoose.Types.ObjectId(assignment.managerId),
        projectId: new mongoose.Types.ObjectId(assignment.projectId),
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      email,
      password: hashedPassword,
      name,
      createdBy: adminId,
      createdByType: 'admin',
      // Keep legacy fields for backward compatibility
      managerId: processedAssignments[0].managerId,
      projectId: processedAssignments[0].projectId,
      assignedProjects: processedAssignments.map(a => a.projectId),
      // NEW: Store assignments array
      assignments: processedAssignments,
    });
    await user.save();

    // Update all projects to include this user
    for (const assignment of processedAssignments) {
      await Project.findByIdAndUpdate(assignment.projectId, {
        $addToSet: { userIds: user._id }
      });
    }

    await AuditService.logAction(
      adminId,
      'admin',
      'CREATE_USER',
      'user',
      user._id.toString(),
      `User ${name} created by admin with ${processedAssignments.length} assignment(s)`
    );

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        name,
        email,
        assignments: processedAssignments,
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      console.error('[createUser] Error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const updateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { managerId, projectId, assignments } = updateUserSchema.parse(req.body);

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Determine assignments to update
    let finalAssignments = assignments;

    // Backward compatibility: if assignments not provided, use managerId/projectId
    if (!finalAssignments || finalAssignments.length === 0) {
      if (!managerId || !projectId) {
        res.status(400).json({ message: 'Either assignments array or managerId/projectId must be provided' });
        return;
      }
      finalAssignments = [{ managerId, projectId }];
    }

    // Validate each assignment
    const processedAssignments = [];
    const projectIds = new Set<string>();

    for (const assignment of finalAssignments) {
      const manager = await Manager.findById(assignment.managerId);
      if (!manager || manager.status !== 'active') {
        res.status(400).json({ message: `Invalid or inactive manager selected: ${assignment.managerId}` });
        return;
      }

      const project = await Project.findById(assignment.projectId);
      if (!project || !project.managerIds.some((id: any) => id.equals(assignment.managerId))) {
        res.status(400).json({ message: 'Selected project must belong to selected manager' });
        return;
      }

      // Check for duplicates in the assignments array
      const assignmentKey = `${assignment.managerId}-${assignment.projectId}`;
      if (projectIds.has(assignmentKey)) {
        res.status(400).json({ message: 'Duplicate assignment pair detected' });
        return;
      }
      projectIds.add(assignmentKey);

      processedAssignments.push({
        managerId: new mongoose.Types.ObjectId(assignment.managerId),
        projectId: new mongoose.Types.ObjectId(assignment.projectId),
      });
    }

    // Track old projects to remove user if no longer assigned
    const oldProjectIds = (user.assignments || []).map(a => a.projectId.toString());
    const newProjectIds = processedAssignments.map(a => a.projectId.toString());

    // Update user
    user.managerId = processedAssignments[0].managerId;
    user.projectId = processedAssignments[0].projectId;
    user.assignedProjects = processedAssignments.map(a => a.projectId);
    user.assignments = processedAssignments;
    await user.save();

    // Remove user from projects they're no longer assigned to
    for (const oldProjectId of oldProjectIds) {
      if (!newProjectIds.includes(oldProjectId)) {
        await Project.findByIdAndUpdate(oldProjectId, { $pull: { userIds: user._id } });
      }
    }

    // Add user to new projects
    for (const assignment of processedAssignments) {
      if (!oldProjectIds.includes(assignment.projectId.toString())) {
        await Project.findByIdAndUpdate(assignment.projectId, { $addToSet: { userIds: user._id } });
      }
    }

    res.json({
      message: 'User updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        assignments: processedAssignments,
      }
    });
  } catch (error) {
    console.error('[updateUser] Error:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error', error: String(error) });
    }
  }
};

export const createProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, location } = createProjectSchema.parse(req.body);
    const adminId = req.user!.userId;

    const project = new Project({
      name,
      location,
      adminIds: [adminId],
      managerIds: [],
      userIds: [],
      createdByAdminId: adminId,
    });
    await project.save();

    await AuditService.logAction(
      adminId,
      'admin',
      'CREATE_PROJECT',
      'project',
      project._id.toString(),
      `Project ${name} created`
    );

    res.status(201).json({ message: 'Project created successfully', project });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const assignToProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { entityId, projectId, entityType } = assignSchema.parse(req.body);
    const adminId = req.user!.userId;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    const entityObjectId = new mongoose.Types.ObjectId(entityId);
    const projectObjectId = new mongoose.Types.ObjectId(projectId);

    if (entityType === 'admin') {
      if (!project.adminIds.some((id: any) => id.equals(entityObjectId))) {
        project.adminIds.push(entityObjectId);
      }
    } else if (entityType === 'manager') {
      const manager = await Manager.findById(entityId);
      if (!manager) {
        res.status(404).json({ message: 'Manager not found' });
        return;
      }
      if (manager.status === 'inactive') {
        res.status(400).json({ message: 'Cannot assign inactive manager to project' });
        return;
      }
      if (!project.managerIds.some((id: any) => id.equals(entityObjectId))) {
        project.managerIds.push(entityObjectId);
        // Update manager's projects
        await Manager.findByIdAndUpdate(entityId, {
          $addToSet: {
            projects: projectObjectId,
            assignedProjects: projectObjectId,
          }
        });
      }
    } else if (entityType === 'user') {
      const user = await User.findById(entityId);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }
      if (user.status === 'inactive') {
        res.status(400).json({ message: 'Cannot assign inactive user to project' });
        return;
      }
      if (user.projectId && !user.projectId.equals(projectObjectId)) {
        res.status(400).json({ message: 'User is already assigned to another project. A user can only be assigned to one project.' });
        return;
      }
      if (!project.userIds.some((id: any) => id.equals(entityObjectId))) {
        project.userIds.push(entityObjectId);
        // Also update user's project
        await User.findByIdAndUpdate(entityId, {
          projectId: projectObjectId,
          assignedProjects: [projectObjectId],
        });
      }
    }

    await project.save();

    await AuditService.logAction(
      adminId,
      'admin',
      'ASSIGN_PROJECT',
      entityType,
      entityId,
      `Assigned to project ${project.name}`
    );

    res.json({ message: 'Entity assigned to project successfully' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const getProjects = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projects = await Project.find();
    await AuditService.logAction(
      req.user!.userId,
      'admin',
      'CREATE_PROJECT', // Logging as view for audit clarity
      'project',
      'all',
      'Viewed all projects'
    );
    res.json({ projects });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getManagers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const total = await Manager.countDocuments();
    const managers = await Manager.find()
      .select('-password')
      .populate({ path: 'projects', model: 'Project', select: 'name' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    console.log(`[GET_MANAGERS] Found ${managers.length} managers. First manager projects:`, managers[0]?.projects);

    const data = managers.map(manager => ({
      _id: manager._id,
      name: manager.name,
      email: manager.email,
      status: manager.status,
      projects: (manager.projects || []).filter((p: any) => p !== null),
      assignedProjects: (manager.projects || []).filter((p: any) => p !== null),
      projectCount: (manager.projects || []).filter((p: any) => p !== null).length,
      createdAt: manager.createdAt,
    }));

    res.json({
      data,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getProjectsByManager = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const manager = await Manager.findById(managerId);

    if (!manager) {
      res.status(404).json({ message: 'Manager not found' });
      return;
    }

    const projects = await Project.find({ managerIds: new mongoose.Types.ObjectId(managerId) }).select('_id name');
    res.json({ data: projects });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const total = await User.countDocuments();
    const users = await User.find()
      .select('-password')
      .populate({ path: 'assignments.projectId', model: 'Project', select: 'name' })
      .populate({ path: 'assignments.managerId', model: 'Manager', select: 'name' })
      .populate({ path: 'assignedProjects', model: 'Project', select: 'name' })
      .populate({ path: 'projectId', model: 'Project', select: 'name' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const data = users.map(user => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      status: user.status,
      managerId: user.managerId,
      projectId: user.projectId?._id || null,
      assignedProjects: (user.assignedProjects || []).filter(p => p !== null),
      assignments: (user.assignments || []).map(a => ({
        projectId: a.projectId?._id || a.projectId,
        projectName: typeof a.projectId === 'object' ? a.projectId?.name : undefined,
        managerId: a.managerId?._id || a.managerId,
        managerName: typeof a.managerId === 'object' ? a.managerId?.name : undefined,
      })),
      projectCount: (user.assignedProjects || []).length,
      createdAt: user.createdAt,
    }));

    res.json({
      data,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('[getUsers] Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAdmins = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const admins = await Admin.find().select('-password');
    res.json({ admins });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, location } = createProjectSchema.parse(req.body);
    const projectId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const adminId = req.user!.userId;

    const project = await Project.findByIdAndUpdate(
      projectId,
      { name, location },
      { new: true }
    );

    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    await AuditService.logAction(
      adminId,
      'admin',
      'UPDATE_PROJECT',
      'project',
      projectId,
      `Project ${name} updated`
    );

    res.json({ message: 'Project updated successfully', project });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

const bulkAssignSchema = z.object({
  projectId: z.string(),
  adminIds: z.array(z.string()).default([]),
  managerIds: z.array(z.string()).default([]),
  userIds: z.array(z.string()).default([]),
});

const statusUpdateSchema = z.object({
  status: z.enum(['active', 'inactive']),
});

export const bulkAssignToProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId, adminIds, managerIds, userIds } = bulkAssignSchema.parse(req.body);
    const adminId = req.user!.userId;

    // Ensure at least one admin is assigned
    if (adminIds.length === 0) {
      res.status(400).json({ message: 'A project must have at least one admin' });
      return;
    }

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    // Check manager status and allow multiple project assignments
    for (const managerId of managerIds) {
      const manager = await Manager.findById(managerId);
      if (manager && manager.status === 'inactive') {
        res.status(400).json({ message: `Manager ${manager.name} is inactive and cannot be assigned` });
        return;
      }
    }

    // Check if any user is already assigned to a different project
    for (const userId of userIds) {
      const user = await User.findById(userId);
      if (user && user.projectId && !user.projectId.equals(new mongoose.Types.ObjectId(projectId))) {
        res.status(400).json({
          message: `User ${user.name} is already assigned to another project. A user can only belong to one project.`
        });
        return;
      }
      if (user && user.status === 'inactive') {
        res.status(400).json({ message: `User ${user.name} is inactive and cannot be assigned` });
        return;
      }
    }

    // Convert string IDs to ObjectIds
    const adminObjectIds = adminIds.map((id) => new mongoose.Types.ObjectId(id));
    const managerObjectIds = managerIds.map((id) => new mongoose.Types.ObjectId(id));
    const userObjectIds = userIds.map((id) => new mongoose.Types.ObjectId(id));

    // Get previous assignments
    const previousManagers = project.managerIds;
    const previousUsers = project.userIds;

    // Update project
    project.adminIds = adminObjectIds;
    project.managerIds = managerObjectIds;
    project.userIds = userObjectIds;
    await project.save();

    // Update managers' projects (multiple allowed)
    for (const managerId of managerIds) {
      await Manager.findByIdAndUpdate(managerId, {
        $addToSet: {
          projects: new mongoose.Types.ObjectId(projectId),
          assignedProjects: new mongoose.Types.ObjectId(projectId),
        }
      });
    }

    // Remove project from managers not assigned
    const removedManagers = previousManagers.filter(
      (id) => !managerObjectIds.some((objId) => objId.equals(id))
    );
    for (const managerId of removedManagers) {
      await Manager.findByIdAndUpdate(managerId, {
        $pull: {
          projects: new mongoose.Types.ObjectId(projectId),
          assignedProjects: new mongoose.Types.ObjectId(projectId),
        }
      });
    }

    // Update users' project assignment
    for (const userId of userIds) {
      await User.findByIdAndUpdate(userId, {
        projectId: new mongoose.Types.ObjectId(projectId),
        assignedProjects: [new mongoose.Types.ObjectId(projectId)],
      });
    }

    // Remove project from users not assigned
    const removedUsers = previousUsers.filter(
      (id) => !userObjectIds.some((objId) => objId.equals(id))
    );
    for (const userId of removedUsers) {
      await User.findByIdAndUpdate(userId, { $pull: { assignedProjects: new mongoose.Types.ObjectId(projectId) } });
    }

    // Log actions
    await AuditService.logAction(
      adminId,
      'admin',
      'ASSIGN_PROJECT',
      'project',
      projectId,
      `Assigned ${adminIds.length} admins, ${managerIds.length} managers, ${userIds.length} users`
    );

    res.json({ message: 'Team members assigned successfully' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      console.error('[POST] /api/projects/assign error', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const updateManagerStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = statusUpdateSchema.parse(req.body);
    const managerId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const adminId = req.user!.userId;

    console.log('[UPDATE_MANAGER_STATUS] Request:', { managerId, status, adminId });

    const manager = await Manager.findById(managerId);
    if (!manager) {
      console.log('[UPDATE_MANAGER_STATUS] Manager not found:', managerId);
      res.status(404).json({ message: 'Manager not found' });
      return;
    }

    console.log('[UPDATE_MANAGER_STATUS] Manager before update:', { id: manager._id, name: manager.name, status: manager.status });

    const previousStatus = manager.status;
    manager.status = status;
    await manager.save();

    console.log('[UPDATE_MANAGER_STATUS] Manager after update:', { id: manager._id, name: manager.name, status: manager.status });

    // If deactivating, remove from all assigned projects
    if (status === 'inactive' && previousStatus === 'active') {
      console.log('[UPDATE_MANAGER_STATUS] Deactivating manager, removing from projects');
      await Project.updateMany(
        { managerIds: managerId },
        { $pull: { managerIds: managerId } }
      );
      // Also clear manager's projects
      manager.projects = [];
      manager.assignedProjects = [];
      await manager.save();
      console.log('[UPDATE_MANAGER_STATUS] Removed manager from projects and cleared assignedProjects');
    }

    await AuditService.logAction(
      adminId,
      'admin',
      'STATUS_CHANGED',
      'manager',
      managerId as string,
      `Manager ${manager.name} status changed from ${previousStatus} to ${status}`
    );

    console.log('[UPDATE_MANAGER_STATUS] Audit logging completed');

    res.json({ message: 'Manager status updated successfully', manager: { _id: manager._id, name: manager.name, email: manager.email, status: manager.status } });
  } catch (error) {
    console.error('[UPDATE_MANAGER_STATUS] Error:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const updateUserStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = statusUpdateSchema.parse(req.body);
    const userId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const adminId = req.user!.userId;

    console.log('[UPDATE_USER_STATUS] Request:', { userId, status, adminId });

    const user = await User.findById(userId);
    if (!user) {
      console.log('[UPDATE_USER_STATUS] User not found:', userId);
      res.status(404).json({ message: 'User not found' });
      return;
    }

    console.log('[UPDATE_USER_STATUS] User before update:', { id: user._id, name: user.name, status: user.status });

    const previousStatus = user.status;
    user.status = status;
    await user.save();

    console.log('[UPDATE_USER_STATUS] User after update:', { id: user._id, name: user.name, status: user.status });

    // If deactivating, remove from all assigned projects
    if (status === 'inactive' && previousStatus === 'active') {
      console.log('[UPDATE_USER_STATUS] Deactivating user, removing from projects');
      await Project.updateMany(
        { userIds: userId },
        { $pull: { userIds: userId } }
      );
      // Also clear user's assignedProjects
      user.assignedProjects = [];
      await user.save();
      console.log('[UPDATE_USER_STATUS] Removed user from projects and cleared assignedProjects');
    }

    console.log('[UPDATE_USER_STATUS] About to call AuditService.logAction with:', {
      adminId,
      actorType: 'admin',
      action: 'STATUS_CHANGED',
      targetType: 'user',
      targetId: userId,
      details: `User ${user.name} status changed from ${previousStatus} to ${status}`,
    });

    await AuditService.logAction(
      adminId,
      'admin',
      'STATUS_CHANGED',
      'user',
      userId as string,
      `User ${user.name} status changed from ${previousStatus} to ${status}`
    );

    console.log('[UPDATE_USER_STATUS] Audit logging completed');

    res.json({ message: 'User status updated successfully', user: { _id: user._id, name: user.name, email: user.email, status: user.status } });
  } catch (error) {
    console.error('[UPDATE_USER_STATUS] Error:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// NEW ENDPOINTS FOR PROJECT DETAIL PAGE

export const getAvailableManagers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = Array.isArray(req.params.projectId) ? req.params.projectId[0] : req.params.projectId;

    // Get current project's assigned managers
    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    const assignedManagerIds = project.managerIds || [];

    // Get all active managers (NOT in the current project yet)
    // We explicitly cast to ensure MongoDB $nin works correctly
    const availableManagers = await Manager.find({
      status: 'active',
      _id: { $nin: assignedManagerIds }
    }).select('-password');

    res.json({ data: availableManagers });
  } catch (error) {
    console.error('[GET] /api/projects/:projectId/available-managers error', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAvailableUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = req.params.projectId;

    // Get all active users with no project assignment
    const availableUsers = await User.find({
      status: 'active',
      $or: [
        { projectId: { $exists: false } },
        { projectId: null }
      ]
    }).select('-password');

    // Get current project's assigned users
    const project = await Project.findById(projectId);
    const assignedUserIds = project?.userIds || [];

    const usersWithAssignedStatus = availableUsers.map(user => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      status: user.status,
      isAssigned: assignedUserIds.some(id => id.equals(user._id)),
    }));

    res.json({ data: usersWithAssignedStatus });
  } catch (error) {
    console.error('[GET] /api/projects/:projectId/available-users error', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getProjectById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = Array.isArray(req.params.projectId) ? req.params.projectId[0] : req.params.projectId;

    const project = await Project.findById(projectId)
      .populate('adminIds', '_id name email status')
      .populate('managerIds', '_id name email status')
      .populate('userIds', '_id name email status')
      .populate('createdByAdminId', '_id name email');

    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    res.json({ project });
  } catch (error) {
    console.error('[GET] /api/projects/:projectId error', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const assignDetailSchema = z.object({
  entityType: z.enum(['manager', 'user']),
  entityId: z.string(),
});

const unassignDetailSchema = z.object({
  entityType: z.enum(['manager', 'user']),
  entityId: z.string(),
});

export const assignToProjectDetail = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = Array.isArray(req.params.projectId) ? req.params.projectId[0] : req.params.projectId;
    const { entityType, entityId } = assignDetailSchema.parse(req.body);
    const adminId = req.user!.userId;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    const entityObjectId = new mongoose.Types.ObjectId(entityId);
    const projectObjectId = new mongoose.Types.ObjectId(projectId);

    if (entityType === 'manager') {
      const manager = await Manager.findById(entityId);
      if (!manager) {
        res.status(404).json({ message: 'Manager not found' });
        return;
      }

      if (manager.status === 'inactive') {
        res.status(400).json({ message: 'Cannot assign inactive manager to project' });
        return;
      }

      if (!project.managerIds.some((id: any) => id.equals(entityObjectId))) {
        project.managerIds.push(entityObjectId);
        await project.save();

        // Update manager's projects
        manager.projects = manager.projects || [];
        if (!manager.projects.some((id: any) => id.equals(projectObjectId))) {
          manager.projects.push(projectObjectId);
        }
        // Backward compatibility
        manager.assignedProjects = manager.assignedProjects || [];
        if (!manager.assignedProjects.some((id: any) => id.equals(projectObjectId))) {
          manager.assignedProjects.push(projectObjectId);
        }
        await manager.save();

        await AuditService.logAction(
          adminId,
          'admin',
          'ASSIGN_PROJECT',
          'manager',
          entityId,
          `Manager ${manager.name} assigned to project ${project.name}`
        );
      }
    } else if (entityType === 'user') {
      const user = await User.findById(entityId);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      if (user.status === 'inactive') {
        res.status(400).json({ message: 'Cannot assign inactive user to project' });
        return;
      }

      if (user.projectId && !user.projectId.equals(projectObjectId)) {
        res.status(400).json({ message: 'User is already assigned to another project. A user can only be assigned to one project.' });
        return;
      }

      if (!project.userIds.some((id: any) => id.equals(entityObjectId))) {
        project.userIds.push(entityObjectId);
        await project.save();

        // Update user's project
        user.projectId = projectObjectId;
        user.assignedProjects = [projectObjectId];
        await user.save();

        await AuditService.logAction(
          adminId,
          'admin',
          'ASSIGN_PROJECT',
          'user',
          entityId,
          `User ${user.name} assigned to project ${project.name}`
        );
      }
    }

    res.json({ message: 'Entity assigned to project successfully', project });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      console.error('[POST] /api/projects/:projectId/assign error', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const unassignFromProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = Array.isArray(req.params.projectId) ? req.params.projectId[0] : req.params.projectId;
    const { entityType, entityId } = unassignDetailSchema.parse(req.body);
    const adminId = req.user!.userId;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    const entityObjectId = new mongoose.Types.ObjectId(entityId);
    const projectObjectId = new mongoose.Types.ObjectId(projectId);

    if (entityType === 'manager') {
      const manager = await Manager.findById(entityId);
      if (!manager) {
        res.status(404).json({ message: 'Manager not found' });
        return;
      }

      if (project.managerIds.some((id: any) => id.equals(entityObjectId))) {
        project.managerIds = project.managerIds.filter(id => !id.equals(entityObjectId));
        await project.save();

        manager.projects = (manager.projects || []).filter(id => !id.equals(projectObjectId));
        manager.assignedProjects = (manager.assignedProjects || []).filter(id => !id.equals(projectObjectId));
        await manager.save();

        await AuditService.logAction(
          adminId,
          'admin',
          'UNASSIGN_PROJECT',
          'manager',
          entityId,
          `Manager ${manager.name} unassigned from project ${project.name}`
        );
      }
    } else if (entityType === 'user') {
      const user = await User.findById(entityId);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      if (project.userIds.some((id: any) => id.equals(entityObjectId))) {
        project.userIds = project.userIds.filter(id => !id.equals(entityObjectId));
        await project.save();

        if (user.projectId && user.projectId.equals(projectObjectId)) {
          user.projectId = undefined as any;
          user.assignedProjects = [];
          await user.save();
        }

        await AuditService.logAction(
          adminId,
          'admin',
          'UNASSIGN_PROJECT',
          'user',
          entityId,
          `User ${user.name} unassigned from project ${project.name}`
        );
      }
    }

    res.json({ message: 'Entity unassigned from project successfully', project });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      console.error('[POST] /api/projects/:projectId/unassign error', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
};
