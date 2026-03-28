import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  password: string;
  name: string;
  role: string;
  status: "active" | "inactive";
  createdBy: mongoose.Types.ObjectId; // Admin who created or Manager
  createdByType: 'admin' | 'manager';
  managerId: mongoose.Types.ObjectId; // REQUIRED manager assignment
  projectId: mongoose.Types.ObjectId;
  assignedProjects: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, default: 'user' },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  createdBy: { type: Schema.Types.ObjectId, required: true },
  createdByType: { type: String, enum: ['admin', 'manager'], required: true },
  managerId: { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
  projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
  assignedProjects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
}, {
  timestamps: true,
});

export default mongoose.model<IUser>('User', UserSchema);