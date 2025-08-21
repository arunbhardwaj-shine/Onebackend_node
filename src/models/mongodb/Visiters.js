// models/Visiter.js
const mongoose = require("mongoose");

const visiterSchema = new mongoose.Schema(
  {
    ip_address: { type: String, required: true },
    user_agent: { type: String },
    medium: { type: String },
    country: { type: String },
    city: { type: String },
  },
  {
    databaseName: "onesource",
    strict : false,
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "one_source_visiters",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false 
  }
);

export default mongoose.model("Visiter", visiterSchema);

 
