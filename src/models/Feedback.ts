import mongoose, { Schema, Document } from "mongoose";

export interface IFeedback extends Document {
  orderId: mongoose.Types.ObjectId;
  customerId?: mongoose.Types.ObjectId;
  customerName?: string;
  rating: number; // 1 to 5 stars
  reviewText?: string;
  sentiment?: "POSITIVE" | "NEUTRAL" | "NEGATIVE"; // Populated by Gemini AI
  tags?: string[]; // e.g., ["Slow Service", "Great Coffee", "Food Cold"]
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },
    customerId: { type: Schema.Types.ObjectId, ref: "User" },
    customerName: { type: String, default: "Anonymous" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    reviewText: String,
    sentiment: {
      type: String,
      enum: ["POSITIVE", "NEUTRAL", "NEGATIVE"],
      default: "NEUTRAL",
    },
    tags: [String],
  },
  { timestamps: true },
);

export default mongoose.models.Feedback ||
  mongoose.model<IFeedback>("Feedback", FeedbackSchema);
