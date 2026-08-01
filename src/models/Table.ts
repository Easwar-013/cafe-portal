import mongoose, { Schema, Document } from "mongoose";

export interface ITable extends Document {
  tableNumber: string;
  capacity: number;
  status: "AVAILABLE" | "OCCUPIED" | "RESERVED";
  floorSection: string; // e.g., "Indoor Main", "Rooftop Terrace", "Patio"
  activeOrderId?: mongoose.Types.ObjectId;
}

const TableSchema = new Schema<ITable>(
  {
    tableNumber: { type: String, required: true, unique: true },
    capacity: { type: Number, required: true, default: 4 },
    status: {
      type: String,
      enum: ["AVAILABLE", "OCCUPIED", "RESERVED"],
      default: "AVAILABLE",
    },
    floorSection: { type: String, default: "Main Dining" },
    activeOrderId: { type: Schema.Types.ObjectId, ref: "Order" },
  },
  { timestamps: true },
);

export default mongoose.models.Table ||
  mongoose.model<ITable>("Table", TableSchema);
