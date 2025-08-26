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
    share_clicked: {
      type: String,
    },

    material_viewed: {
      type: String,
    },
    video_clicked: {
      type: String,
    },
    material_downloaded: {
      type: String,
    },
    material_added_to_library: {
      type: String,
    },

    // month: {
    //   type: Number,
    // },
    // year: {
    //   type: Number,
    // },
  },
  {
    databaseName: "onesource",
    collection: "one_source_symposium_tracking",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false,
    strict: false,
  }
);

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
