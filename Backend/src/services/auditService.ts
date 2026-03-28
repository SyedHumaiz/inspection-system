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
      console.log('[AuditService.logAction] Starting audit log creation with:', {
        actorId,
        actorType,
        action,
        targetType,
        targetId,
        details,
      });

      const auditLog = new AuditLog({
        actorId,
        actorType,
        action,
        targetType,
        targetId,
        details,
      });

      console.log('[AuditService.logAction] AuditLog object created:', auditLog);

      const savedLog = await auditLog.save();

      console.log('[AuditService.logAction] Audit log saved successfully with ID:', savedLog._id);
    } catch (error) {
      console.error('[AuditService.logAction] FAILED to log audit action:', {
        error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
      });
    }
  }
}