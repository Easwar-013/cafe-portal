import mongoose, { Schema, Document } from "mongoose";

export interface IOrderItem {
  menuItemId: mongoose.Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
  selectedCustomizations: Array<{
    groupName: string;
    optionName: string;
    price: number;
  }>;
  itemTotal: number;
  notes?: string;
}

export interface IOrder extends Document {
  orderNumber: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  tableId?: mongoose.Types.ObjectId;
  tableNumber?: string;
  customerId?: mongoose.Types.ObjectId;
  waiterId?: mongoose.Types.ObjectId;
  items: IOrderItem[];
  subTotal: number;
  discountAmount: number;
  gstRate: number; // e.g., 5%
  gstAmount: number;
  totalAmount: number;
  grandTotal: number;
  status:
    | "PENDING"
    | "ACCEPTED"
    | "PREPARING"
    | "READY"
    | "SERVED"
    | "COMPLETED"
    | "CANCELLED";
  paymentStatus: "PENDING" | "UNPAID" | "PAID" | "REFUNDED" | "FAILED";
  paymentMethod?: "CASH" | "CARD" | "UPI" | "LOYALTY_POINTS";
  estimatedPrepTime: number; // in minutes
}

const OrderItemSchema = new Schema({
  menuItemId: { type: Schema.Types.ObjectId, ref: "MenuItem", required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  selectedCustomizations: [
    {
      groupName: String,
      optionName: String,
      price: { type: Number, default: 0 },
    },
  ],
  itemTotal: { type: Number, required: true },
  notes: String,
});

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    orderType: {
      type: String,
      enum: ["DINE_IN", "TAKEAWAY", "DELIVERY"],
      default: "DINE_IN",
    },
    tableId: { type: Schema.Types.ObjectId, ref: "Table" },
    tableNumber: String,
    customerId: { type: Schema.Types.ObjectId, ref: "User" },
    waiterId: { type: Schema.Types.ObjectId, ref: "User" },
    items: [OrderItemSchema],
    subTotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    gstRate: { type: Number, default: 5 }, // Standard 5% GST for F&B
    gstAmount: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "PENDING",
        "ACCEPTED",
        "PREPARING",
        "READY",
        "SERVED",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "PENDING",
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "UNPAID", "PAID", "REFUNDED", "FAILED"],
      default: "PENDING",
    },
    paymentMethod: {
      type: String,
      enum: ["CASH", "CARD", "UPI", "LOYALTY_POINTS"],
    },
    estimatedPrepTime: { type: Number, default: 15 },
  },
  { timestamps: true }
);

export default mongoose.models.Order ||
  mongoose.model<IOrder>("Order", OrderSchema);