import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  passwordHash?: string;
  role: "ADMIN" | "MANAGER" | "WAITER" | "CHEF" | "CASHIER" | "CUSTOMER";
  loyaltyPoints: number;
  visitCount: number;
  googleId?: string;
  image?: string;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: String,
    passwordHash: String,
    role: {
      type: String,
      enum: ["ADMIN", "MANAGER", "WAITER", "CHEF", "CASHIER", "CUSTOMER"],
      default: "CUSTOMER",
    },
    loyaltyPoints: { type: Number, default: 0 },
    visitCount: { type: Number, default: 0 }, // Changed default to 0
    googleId: String,
    image: String,
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model<IUser>("User", UserSchema);