import mongoose, { Document, Schema } from 'mongoose';

export interface IAssignment {
  projectId: mongoose.Types.ObjectId;
  managerId: mongoose.Types.ObjectId;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  password: string;
  name: string;
  role: string;
  status: "active" | "inactive";
  createdBy: mongoose.Types.ObjectId; // Admin who created or Manager
  createdByType: 'admin' | 'manager';
  // Legacy fields for backward compatibility during migration
  managerId?: mongoose.Types.ObjectId;
  projectId?: mongoose.Types.ObjectId;
  assignedProjects?: mongoose.Types.ObjectId[];
  // NEW: Multiple project assignments
  assignments: IAssignment[];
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
  // Legacy fields - will be deprecated
  managerId: { type: Schema.Types.ObjectId, ref: 'Manager' },
  projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
  assignedProjects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
  // NEW: Array of project-manager assignments
  assignments: [
    {
      projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
      managerId: { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
      _id: false,
    }
  ],
}, {
  timestamps: true,
});

export default mongoose.model<IUser>('User', UserSchema);