import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import AuditLog from '../models/AuditLog';

export const getAuditLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      page = '1',
      limit = '15',
      action,
      actorType,
      targetType,
      search,
      startDate,
      endDate,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 15));

    // Build filter
    const filter: any = {};

    if (action && action !== 'all') {
      filter.action = action;
    }
    if (actorType && actorType !== 'all') {
      filter.actorType = actorType;
    }
    if (targetType && targetType !== 'all') {
      filter.targetType = targetType;
    }

    // Date range filter
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) {
        filter.timestamp.$gte = new Date(startDate as string);
      }
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        filter.timestamp.$lte = end;
      }
    }

    // Text search on details field
    if (search) {
      filter.details = { $regex: search as string, $options: 'i' };
    }

    const [data, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ timestamp: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    res.json({
      data,
      total,
      page: pageNum,
      limit: limitNum,
    });
  } catch (error) {
    console.error('[GET] /api/admin/audit-logs error', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAuditLogById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const logId = req.params.id;
    const log = await AuditLog.findById(logId).lean();

    if (!log) {
      res.status(404).json({ message: 'Audit log not found' });
      return;
    }

    res.json({ data: log });
  } catch (error) {
    console.error('[GET] /api/admin/audit-logs/:id error', error);
    res.status(500).json({ message: 'Server error' });
  }
};
