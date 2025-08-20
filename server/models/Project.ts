import mongoose, { Schema, Document } from "mongoose";

export interface IProject extends Document {
  title: string;
  instructions: string;
  createdAt: Date;
  files: Record<string, any>;
}

const ProjectSchema: Schema<IProject> = new Schema({
  title: { type: String },
  instructions: { type: String },
  createdAt: { type: Date, default: Date.now },
  files: Schema.Types.Mixed,
});

const Project = mongoose.models.Project || mongoose.model<IProject>("Project", ProjectSchema);
export default Project;
