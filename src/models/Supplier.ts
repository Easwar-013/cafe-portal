import mongoose, { Schema, Document } from "mongoose";

export interface ISupplier extends Document {
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  suppliedIngredients: mongoose.Types.ObjectId[];
  address?: string;
}

const SupplierSchema = new Schema<ISupplier>(
  {
    name: { type: String, required: true },
    contactPerson: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    suppliedIngredients: [{ type: Schema.Types.ObjectId, ref: "Ingredient" }],
    address: String,
  },
  { timestamps: true },
);

export default mongoose.models.Supplier ||
  mongoose.model<ISupplier>("Supplier", SupplierSchema);
