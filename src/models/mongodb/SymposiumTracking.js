// models/Tracking.js
import mongoose from "mongoose";

const symposiumTrackingSchema = new mongoose.Schema(
  {
    user_id: {
      type: Number,
      required: true,
    },
    article_id: {
      type: Number,
      required: true,
    },
    action: {
      type: String,
      required: true,
    },
    video_start_time: {
      type: String,
    },
    video_end_time: {
      type: String,
    },
    month: {
      type: Number,
    },
    year: {
      type: Number,
    },
  },
  {
     databaseName: "onesource",
    collection: "onesource_symposium_tracking",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false
  }
);

// trackingSchema.methods.toJSON = function () {
//   const obj = this.toObject();
//   delete obj.deleted_at;
//   return obj;
// };

symposiumTrackingSchema.virtual("formatted_created_at").get(function () {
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

export default mongoose.model("SymposiumTracking", symposiumTrackingSchema);
