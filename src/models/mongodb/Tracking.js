// models/Tracking.js
import mongoose from "mongoose";

const trackingSchema = new mongoose.Schema(
  {
    _id: mongoose.Schema.Types.ObjectId,
    user_id: {
      type:Number,
      // ref: "User",
      required: true,
    },
    article_id: {
      type:Number,
      ref: "Article",
      required: true,
    },
    action: {
      type: String,
      required: true,
    },
    flag: {
      type: String,
    },
    start_time: {
      type: Date,
    },
    end_time: {
      type: Date,
    },
    year: {
      type: Number,
    },
    month: {
      type: Number,
    },
    deleted_at: {
      type: Date,
      default: null,
    },
  },
  {
    databaseName: "onesource",
    collection: "one_source_tracking", 
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false
  }
);

trackingSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.deleted_at;
  return obj;
};

trackingSchema.virtual("formatted_created_at").get(function () {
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

export default mongoose.model("Tracking", trackingSchema);