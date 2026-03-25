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
});

const createProjectSchema = z.object({
  name: z.string().min(1),
  location: z.string().min(1),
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

    const existingManager = await Manager.findOne({ email });
    if (existingManager) {
      res.status(400).json({ message: 'Manager already exists' });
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
    const { email, password, name } = createUserSchema.parse(req.body);
    const adminId = req.user!.userId;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ message: 'User already exists' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      email,
      password: hashedPassword,
      name,
      createdBy: adminId,
      createdByType: 'admin',
      assignedProjects: [],
    });
    await user.save();

    await AuditService.logAction(
      adminId,
      'admin',
      'CREATE_USER',
      'user',
      user._id.toString(),
      `User ${name} created by admin`
    );

    res.status(201).json({ message: 'User created successfully', user: { id: user._id, name, email } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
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
      if (!project.adminIds.includes(entityObjectId)) {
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
      if (!project.managerIds.includes(entityObjectId)) {
        project.managerIds.push(entityObjectId);
        // Also update manager's assignedProjects
        await Manager.findByIdAndUpdate(entityId, { $addToSet: { assignedProjects: projectObjectId } });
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
      if (!project.userIds.includes(entityObjectId)) {
        project.userIds.push(entityObjectId);
        // Also update user's assignedProjects
        await User.findByIdAndUpdate(entityId, { $addToSet: { assignedProjects: projectObjectId } });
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
    console.log('[GET] /api/managers received');
    const managers = await Manager.find().select('-password');
    console.log('[GET] /api/managers query count', managers.length);
    const managersWithCount = managers.map(manager => ({
      _id: manager._id,
      name: manager.name,
      email: manager.email,
      status: manager.status,
      projectCount: manager.assignedProjects.length,
      createdAt: manager.createdAt,
    }));
    res.json({ data: managersWithCount });
  } catch (error) {
    console.error('[GET] /api/managers error', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('[GET] /api/users received');
    const users = await User.find().select('-password');
    console.log('[GET] /api/users query count', users.length);
    const usersWithCount = users.map(user => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      status: user.status,
      projectCount: user.assignedProjects.length,
      createdAt: user.createdAt,
    }));
    res.json({ data: usersWithCount });
  } catch (error) {
    console.error('[GET] /api/users error', error);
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

    // Convert string IDs to ObjectIds
    const adminObjectIds = adminIds.map((id) => new mongoose.Types.ObjectId(id));
    const managerObjectIds = managerIds.map((id) => new mongoose.Types.ObjectId(id));
    const userObjectIds = userIds.map((id) => new mongoose.Types.ObjectId(id));

    // Get previous assignments
    const previousAdmins = project.adminIds;
    const previousManagers = project.managerIds;
    const previousUsers = project.userIds;

    // Update project
    project.adminIds = adminObjectIds;
    project.managerIds = managerObjectIds;
    project.userIds = userObjectIds;
    await project.save();

    // Update managers' assignedProjects
    for (const managerId of managerIds) {
      await Manager.findByIdAndUpdate(managerId, { $addToSet: { assignedProjects: projectId } });
    }

    // Remove project from managers not assigned
    const removedManagers = previousManagers.filter(
      (id) => !managerObjectIds.some((objId) => objId.equals(id))
    );
    for (const managerId of removedManagers) {
      await Manager.findByIdAndUpdate(managerId, { $pull: { assignedProjects: projectId } });
    }

    // Update users' assignedProjects
    for (const userId of userIds) {
      await User.findByIdAndUpdate(userId, { $addToSet: { assignedProjects: projectId } });
    }

    // Remove project from users not assigned
    const removedUsers = previousUsers.filter(
      (id) => !userObjectIds.some((objId) => objId.equals(id))
    );
    for (const userId of removedUsers) {
      await User.findByIdAndUpdate(userId, { $pull: { assignedProjects: projectId } });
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
      res.status(500).json({ message: 'Server error' });
    }
  }
};

export const updateManagerStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = statusUpdateSchema.parse(req.body);
    const managerId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const adminId = req.user!.userId;

    const manager = await Manager.findByIdAndUpdate(
      managerId,
      { status },
      { new: true }
    );

    if (!manager) {
      res.status(404).json({ message: 'Manager not found' });
      return;
    }

    await AuditService.logAction(
      adminId,
      'admin',
      'UPDATE_MANAGER_STATUS',
      'manager',
      managerId as string,
      `Manager ${manager.name} status changed to ${status}`
    );

    res.json({ message: 'Manager status updated successfully', manager: { _id: manager._id, name: manager.name, email: manager.email, status: manager.status } });
  } catch (error) {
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

    const user = await User.findByIdAndUpdate(
      userId,
      { status },
      { new: true }
    );

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    await AuditService.logAction(
      adminId,
      'admin',
      'UPDATE_USER_STATUS',
      'user',
      userId as string,
      `User ${user.name} status changed to ${status}`
    );

    res.json({ message: 'User status updated successfully', user: { _id: user._id, name: user.name, email: user.email, status: user.status } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};