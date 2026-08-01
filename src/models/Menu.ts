import mongoose, { Schema, Document } from "mongoose";

export interface ICategory extends Document {
  name: string;
  description?: string;
  imageUrl?: string;
  displayOrder: number;
  isActive: boolean;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, unique: true },
    description: String,
    imageUrl: String,
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Category =
  mongoose.models.Category ||
  mongoose.model<ICategory>("Category", CategorySchema);

const CustomizationOptionSchema = new Schema({
  name: { type: String, required: true },
  price: { type: Number, default: 0 },
  isAvailable: { type: Boolean, default: true },
});

const CustomizationGroupSchema = new Schema({
  name: { type: String, required: true }, // e.g., "Sugar Level", "Add-ons"
  minSelect: { type: Number, default: 0 },
  maxSelect: { type: Number, default: 1 },
  options: [CustomizationOptionSchema],
});

export interface IMenuItem extends Document {
  categoryId: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  isVeg: boolean;
  preparationTime: number;
  customizationGroups: Array<{
    name: string;
    minSelect: number;
    maxSelect: number;
    options: Array<{ name: string; price: number; isAvailable: boolean }>;
  }>;
}

const MenuItemSchema = new Schema<IMenuItem>(
  {
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    name: { type: String, required: true },
    description: String,
    price: { type: Number, required: true },
    imageUrl: String,
    isAvailable: { type: Boolean, default: true },
    isVeg: { type: Boolean, default: true },
    preparationTime: { type: Number, default: 15 },
    customizationGroups: [CustomizationGroupSchema],
  },
  { timestamps: true },
);

export const MenuItem =
  mongoose.models.MenuItem ||
  mongoose.model<IMenuItem>("MenuItem", MenuItemSchema);
