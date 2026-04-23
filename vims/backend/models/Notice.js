import mongoose from "mongoose";

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    content: { type: String, required: true },
    priority: { type: String, enum: ["low", "normal", "high"], default: "normal" },
    isActive: { type: Boolean, default: true },

		targetRoles: [{ type: String, enum: ["customer", "staff", "admin"] }],

		postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

		readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

		type: { type: String }
			,

			customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

const Notice = mongoose.models.Notice || mongoose.model("Notice", noticeSchema);
export default Notice;