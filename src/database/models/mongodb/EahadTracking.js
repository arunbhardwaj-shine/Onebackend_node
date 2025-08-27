import mongoose from "mongoose";

const EahadTrackingSchema = new mongoose.Schema(
  {
    ip_address: { type: String },
    country: { type: String },
    city: { type: String },
    user_agent: { type: String },
    year: { type: Number },
    month: { type: Number },
    calendar_clicked: { type: Number, default: 0 },
    download_clicked: { type: Number, default: 0 },
    video_clicked: { type: Number, default: 0 },
    link_clicked: { type: Number, default: 0 },
  },
  {
    databaseName: "onesource",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "one_source_eahad_tracking",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false
  }
);

// ✅ Make virtuals behave like Lumen accessors
EahadTrackingSchema.virtual("calendarClicked").get(function () {
  return this.calendar_clicked === 1 ? "Yes" : "No";
});

EahadTrackingSchema.virtual("downloadClicked").get(function () {
  return this.download_clicked === 1 ? "Yes" : "No";
});

EahadTrackingSchema.virtual("videoClicked").get(function () {
  return this.video_clicked === 1 ? "Yes" : "No";
});

EahadTrackingSchema.virtual("linkClicked").get(function () {
  return this.link_clicked === 1 ? "Yes" : "No";
});

// ✅ Include virtuals in API JSON output
EahadTrackingSchema.set("toJSON", { virtuals: true });
EahadTrackingSchema.set("toObject", { virtuals: true });

 
export default mongoose.model("EahadTracking", EahadTrackingSchema);
