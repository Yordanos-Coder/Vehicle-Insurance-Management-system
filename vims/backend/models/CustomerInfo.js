import mongoose from "mongoose";

const customerInfoSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    policyNumber: { type: String, required: true, unique: true },
    insuranceType: String,
    insuranceStatus: { type: String, enum: ["Pending", "Approved"], default: "Pending" },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: Date,
  },
  { timestamps: true }
);

const CustomerInfo = mongoose.models.CustomerInfo || mongoose.model("CustomerInfo", customerInfoSchema);
export default CustomerInfo;