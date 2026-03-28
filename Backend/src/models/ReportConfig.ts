import mongoose, { Document, Schema } from 'mongoose';

export interface IReportConfig extends Document {
  _id: mongoose.Types.ObjectId;
  type: 'plot' | 'contractor' | 'tower';
  value: string;
  code?: string;
  currentSequence: number;
  projectId: mongoose.Types.ObjectId;
  managerId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ReportConfigSchema: Schema = new Schema({
  type: { type: String, enum: ['plot', 'contractor', 'tower'], required: true },
  value: { type: String, required: true },
  code: { type: String },
  currentSequence: { type: Number, default: 0 },
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  managerId: { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
}, {
  timestamps: true,
});

ReportConfigSchema.index({ type: 1, projectId: 1, managerId: 1 });
ReportConfigSchema.index({ type: 1, value: 1, projectId: 1 }, { unique: true });

export default mongoose.model<IReportConfig>('ReportConfig', ReportConfigSchema);
