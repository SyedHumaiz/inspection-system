import mongoose, { Document, Schema } from 'mongoose';

export interface IContractor extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  managerId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ContractorSchema: Schema = new Schema({
  name: { type: String, required: true },
  managerId: { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
}, {
  timestamps: true,
});

ContractorSchema.index({ managerId: 1, name: 1 }, { unique: true });

export default mongoose.model<IContractor>('Contractor', ContractorSchema);
