import mongoose from "mongoose";

const EventRegistrationPageTrackingSchema = new mongoose.Schema(
  {
    user_id: { type: Number, default: 0 },
    ip_address: { type: String },
    country: { type: String, default: "NA" },
    city: { type: String, default: "NA" },
    event_id: { type: String },
    medium: { type: String, default: "direct" },
    type: { type: String, default: "unknown" },
    page: { type: String, default: "unknown" },
    user_agent: { type: String },
    year: { type: Number },
    month: { type: Number },
  },
  {
    databaseName: "onesource",
    collection: "event_registration_page_tracking",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false,
  }
);

export default mongoose.model(
  "EventRegistrationPageTracking",
  EventRegistrationPageTrackingSchema
);
