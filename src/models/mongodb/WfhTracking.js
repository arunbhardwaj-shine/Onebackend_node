// models/WFHTracking.js
import mongoose from "mongoose";

const WFHTrackingSchema = new mongoose.Schema(
  {
    ip_address: String,
    country: String,
    city: String,
    user_agent: String,
    type: String,
    user_id: Number,
    userChecked: String,
    wilateCalenderClicked: String,
    year: Number,
    month: Number,
    calendar_clicked: { type: Number},
    download_clicked: { type: Number},
    video_clicked: { type: Number},
    link_clicked: { type: Number},
    cookiesClicked: String,
    clinicalEfficacyVideoClicked: String,
    popUpVideoStartTime: String,
    popUpVideoEndTime: String,
    footerVideoClicked: String,
    nuwaqCalenderClicked: String,
    wilateCalenderClicked: String,
    profVogalVideoClickedPopUpVideoStartTime: String,
    profVogalVideoClickedPopUpVideoEndTime: String,
    propAntoniaFollenziVideoClickedPopUpVideoStartTime: String,
    propAntoniaFollenziVideoClickedPopUpVideoEndTime: String,
    propChristanVideoClickedPopUpVideoStartTime: String,
    propChristanVideoClickedPopUpVideoEndTime: String,
    profVogalVideoClicked: String,
    propAntoniaFollenziVideoClicked: String,
    propChristanVideoClicked: String,
    nuwiqRegistration: String,
    wilateRegistration: String,
  },
    {
    databaseName: "onesource",
    strict : false,
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "one_source_wfh_tracking",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    versionKey: false 
  }

);

// Accessors (virtuals) for "Yes/No" instead of 1/0
WFHTrackingSchema.virtual("calendarClicked").get(function () {
  return this.calendar_clicked == 1 ? "Yes" : "No";
});
WFHTrackingSchema.virtual("downloadClicked").get(function () {
  return this.download_clicked == 1 ? "Yes" : "No";
});
WFHTrackingSchema.virtual("videoClicked").get(function () {
  return this.video_clicked == 1 ? "Yes" : "No";
});
WFHTrackingSchema.virtual("linkClicked").get(function () {
  return this.link_clicked == 1 ? "Yes" : "No";
});


export default mongoose.model("WFHTracking", WFHTrackingSchema);
