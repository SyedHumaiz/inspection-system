import { Response } from 'express';
import { z } from 'zod';
import ReportConfig from '../models/ReportConfig';
import Project from '../models/Project';
import { AuthRequest } from '../middleware/auth';

const createConfigSchema = z.object({
  type: z.enum(['plot', 'contractor', 'tower']),
  value: z.string().min(1).max(35),
  code: z.string().max(10).optional(),
  projectId: z.string(),
});

const updateConfigSchema = z.object({
  value: z.string().min(1).max(35),
  code: z.string().max(10).optional(),
});

// GET /api/manager/report-config?type=plot&projectId=xxx
export const getReportConfigs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const { type, projectId, page: pageStr, limit: limitStr } = req.query;

    if (!type || !projectId) {
      res.status(400).json({ message: 'type and projectId are required query parameters' });
      return;
    }

    // Verify project belongs to manager
    const isAssigned = await Project.exists({ _id: projectId, managerIds: managerId });
    if (!isAssigned) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    const page = parseInt(pageStr as string) || 1;
    const limit = parseInt(limitStr as string) || 20;
    const skip = (page - 1) * limit;

    const filter = { type, projectId, managerId };
    const total = await ReportConfig.countDocuments(filter);
    const data = await ReportConfig.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/manager/report-config
export const createReportConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const { type, value, code, projectId } = createConfigSchema.parse(req.body);

    // Verify project belongs to manager
    const isAssigned = await Project.exists({ _id: projectId, managerIds: managerId });
    if (!isAssigned) {
      res.status(403).json({ message: 'Not authorized for this project' });
      return;
    }

    // Tower requires code
    if (type === 'tower' && !code) {
      res.status(400).json({ message: 'Code is required for tower type' });
      return;
    }

    // Check for duplicates
    const existing = await ReportConfig.findOne({ type, value, projectId });
    if (existing) {
      res.status(400).json({ message: `${type} "${value}" already exists for this project` });
      return;
    }

    const config = new ReportConfig({
      type,
      value,
      code: type === 'tower' ? code : undefined,
      currentSequence: type === 'tower' ? 0 : undefined,
      projectId,
      managerId,
    });
    await config.save();

    res.status(201).json({ message: `${type} created successfully`, data: config });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// PATCH /api/manager/report-config/:id
export const updateReportConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const configId = req.params.id;
    const { value, code } = updateConfigSchema.parse(req.body);

    const config = await ReportConfig.findOne({ _id: configId, managerId });
    if (!config) {
      res.status(404).json({ message: 'Configuration not found' });
      return;
    }

    config.value = value;
    if (config.type === 'tower' && code !== undefined) {
      config.code = code;
    }
    await config.save();

    res.json({ message: 'Configuration updated successfully', data: config });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: 'Validation error', errors: error.errors });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
};

// DELETE /api/manager/report-config/:id
export const deleteReportConfig = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.userId;
    const configId = req.params.id;

    const config = await ReportConfig.findOneAndDelete({ _id: configId, managerId });
    if (!config) {
      res.status(404).json({ message: 'Configuration not found' });
      return;
    }

    res.json({ message: 'Configuration deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
