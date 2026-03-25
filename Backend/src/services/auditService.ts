import AuditLog, { IAuditLog, ActorType, ActionType, TargetType } from '../models/AuditLog';

export class AuditService {
  static async logAction(
    actorId: string,
    actorType: ActorType,
    action: ActionType,
    targetType: TargetType,
    targetId: string,
    details?: string
  ): Promise<void> {
    try {
      const auditLog = new AuditLog({
        actorId,
        actorType,
        action,
        targetType,
        targetId,
        details,
      });
      await auditLog.save();
    } catch (error) {
      console.error('Failed to log audit action:', error);
    }
  }
}