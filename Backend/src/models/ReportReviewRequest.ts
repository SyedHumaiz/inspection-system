import mongoose, { Document, Schema } from 'mongoose';

export interface IReportReviewRequest extends Document {
  _id: mongoose.Types.ObjectId;
  reportId: mongoose.Types.ObjectId;
  requestedChanges: string;
  requestedBy: mongoose.Types.ObjectId; // User
  managerId: mongoose.Types.ObjectId; 
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

const ReportReviewRequestSchema: Schema = new Schema({
  reportId: { type: Schema.Types.ObjectId, ref: 'InspectionReport', required: true },
  requestedChanges: { type: String, required: true },
  requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  managerId: { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
}, {
  timestamps: true,
});

ReportReviewRequestSchema.index({ managerId: 1, status: 1 });
ReportReviewRequestSchema.index({ reportId: 1 });
// Unique compound index: one review request per manager per report
ReportReviewRequestSchema.index({ reportId: 1, managerId: 1 }, { unique: true });

export default mongoose.model<IReportReviewRequest>('ReportReviewRequest', ReportReviewRequestSchema);
