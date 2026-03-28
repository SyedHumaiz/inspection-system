import mongoose, { Document, Schema } from 'mongoose';

export type ActorType = 'admin' | 'manager' | 'user';
export type ActionType = 'CREATE_PROJECT' | 'UPDATE_PROJECT' | 'CREATE_MANAGER' | 'CREATE_USER' | 'UPDATE_MANAGER_STATUS' | 'UPDATE_USER_STATUS' | 'STATUS_CHANGED' | 'ASSIGN_PROJECT' | 'UNASSIGN_PROJECT' | 'LOGIN' | 'CREATE_REPORT' | 'APPROVE_REPORT' | 'REJECT_REPORT' | 'REQUEST_EDIT' | 'UPDATE_REPORT';
export type TargetType = 'project' | 'user' | 'manager' | 'report' | 'admin';

export interface IAuditLog extends Document {
  _id: mongoose.Types.ObjectId;
  actorId: mongoose.Types.ObjectId;
  actorType: ActorType;
  action: ActionType;
  targetType: TargetType;
  targetId: mongoose.Types.ObjectId;
  details?: string;
  timestamp: Date;
}

const AuditLogSchema: Schema = new Schema({
  actorId: { type: Schema.Types.ObjectId, required: true },
  actorType: { type: String, enum: ['admin', 'manager', 'user'], required: true },
  action: { type: String, enum: ['CREATE_PROJECT', 'UPDATE_PROJECT', 'CREATE_MANAGER', 'CREATE_USER', 'UPDATE_MANAGER_STATUS', 'UPDATE_USER_STATUS', 'STATUS_CHANGED', 'ASSIGN_PROJECT', 'UNASSIGN_PROJECT', 'LOGIN', 'CREATE_REPORT', 'APPROVE_REPORT', 'REJECT_REPORT', 'REQUEST_EDIT', 'UPDATE_REPORT'], required: true },
  targetType: { type: String, enum: ['project', 'user', 'manager', 'report', 'admin'], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  details: { type: String },
  timestamp: { type: Date, default: Date.now },
});

export default mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
