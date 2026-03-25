import mongoose, { Document, Schema } from 'mongoose';

export interface IProject extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  location: string;
  adminIds: mongoose.Types.ObjectId[];
  managerIds: mongoose.Types.ObjectId[];
  userIds: mongoose.Types.ObjectId[];
  createdByAdminId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema: Schema = new Schema({
  name: { type: String, required: true },
  location: { type: String, required: true },
  adminIds: [{ type: Schema.Types.ObjectId, ref: 'Admin' }],
  managerIds: [{ type: Schema.Types.ObjectId, ref: 'Manager' }],
  userIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdByAdminId: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
}, {
  timestamps: true,
});

export default mongoose.model<IProject>('Project', ProjectSchema);