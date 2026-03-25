import mongoose, { Document, Schema } from 'mongoose';

export interface IInspectionReport extends Document {
  _id: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId; // Site Engineer who created
  title: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: mongoose.Types.ObjectId; // Manager who approved/rejected
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InspectionReportSchema: Schema = new Schema({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'Manager' },
  approvedAt: { type: Date },
}, {
  timestamps: true,
});

export default mongoose.model<IInspectionReport>('InspectionReport', InspectionReportSchema);