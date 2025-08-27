import mongoose from "mongoose";

const UserPromotionalPageActivitySchema = new mongoose.Schema({
  session_id: { type: String, required: true },
  user_id: { type: String, default: null },
  clicks: { type: Array, default: [] },
  downloads: { type: Array, default: [] },
  views: { type: Array, default: [] },
  video_watch: { type: Array, default: [] },
  ip_address: { type: String },
  type: { type: String, default: "unknown" },
  page: { type: String, default: "unknown" },
  user_agent: { type: String },
  device_type: { type: String, default: "unknown" },
  country: { type: String, default: "NA" },
  city: { type: String, default: "NA" },
  year: { type: Number },
  month: { type: Number }
}, {
    databaseName: "onesource",
    strict : false,
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "user_promotional_tracking",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false 
  });

export default mongoose.model("UserPromotionalPageActivity", UserPromotionalPageActivitySchema);
