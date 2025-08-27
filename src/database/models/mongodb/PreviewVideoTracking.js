import mongoose from "mongoose";
const VideoTrackingSchema = new mongoose.Schema(
  {
    event_id: { type: String, default: null },
    user_id: { type: Number, default: 0 },
    video_start_time: { type: String, default: "00:00:00" },
    video_end_time: { type: String, default: "00:00:00" },
    action: { type: String, default: null },
    timeline_action: { type: String, default: null },
    ip_address: { type: String, default: null },
    user_agent: { type: String, default: null },
    device_type: { type: String, default: null },
    platform: { type: String, default: null },
    browser: { type: String, default: null },
  },
  {
   databaseName: "onesource",
    collection: "preview_video_tracking",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false,
    strict: false,
  }
);

VideoTrackingSchema.virtual("formatted_created_at").get(function () {
  if (this.created_at) {
    return new Date(this.created_at).toLocaleString("en-US", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }
  return "NA";
});

export default mongoose.model("PreviewVideoTracking", VideoTrackingSchema);
