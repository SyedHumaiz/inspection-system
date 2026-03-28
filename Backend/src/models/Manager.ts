import mongoose, { Document, Schema } from 'mongoose';

export interface IManager extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  password: string;
  name: string;
  status: "active" | "inactive";
  createdBy: mongoose.Types.ObjectId; // Admin who created
  projects: mongoose.Types.ObjectId[];
  assignedProjects?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ManagerSchema: Schema = new Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  createdBy: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
  projects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
  assignedProjects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
}, {
  timestamps: true,
});

export default mongoose.model<IManager>('Manager', ManagerSchema);