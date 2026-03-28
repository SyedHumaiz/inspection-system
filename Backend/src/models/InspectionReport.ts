import mongoose, { Document, Schema } from 'mongoose';

export interface IInspectionReport extends Document {
  _id: mongoose.Types.ObjectId;
  IRNumber: string;
  projectId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  plotNo: string;
  towerName: string;
  location: string;
  status: 'submitted' | 'pending' | 'edit_approved' | 'approved' | 'rejected';
  contractorName: string;
  clientName?: string;
  drawingRef?: string;
  levelStage?: string;
  consultantName?: string;
  consultantRep?: string;
  consultantCell?: string;
  remarks?: string;
  inspectionDate?: Date;
  signatures?: {
    contractor?: string;
    client?: string;
    consultant?: string;
  };
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InspectionReportSchema: Schema = new Schema({
  IRNumber: { type: String, required: true, unique: true },
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: false, default: '' },
  plotNo: { type: String, required: true },
  towerName: { type: String, required: true },
  location: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['submitted', 'pending', 'edit_approved', 'approved', 'rejected'], 
    default: 'submitted' 
  },
  contractorName: { type: String, required: true },
  clientName: { type: String },
  drawingRef: { type: String },
  levelStage: { type: String },
  consultantName: { type: String },
  consultantRep: { type: String },
  consultantCell: { type: String },
  remarks: { type: String },
  inspectionDate: { type: Date },
  signatures: {
    type: {
      contractor: { type: String, required: false, default: null },
      client: { type: String, required: false, default: null },
      consultant: { type: String, required: false, default: null }
    },
    required: false,
    default: () => ({}),
    _id: false  // Don't create separate ObjectId for signatures subdocument
  },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'Manager' },
  approvedAt: { type: Date },
}, {
  timestamps: true,
  minimize: false,
});

InspectionReportSchema.index({ projectId: 1, createdAt: -1 });
InspectionReportSchema.index({ userId: 1, createdAt: -1 });
InspectionReportSchema.index({ status: 1 });

export default mongoose.model<IInspectionReport>('InspectionReport', InspectionReportSchema);