import mongoose, { Schema, Document } from "mongoose";

// Ingredient / Stock Model
export interface IIngredient extends Document {
  name: string;
  unit: "kg" | "g" | "l" | "ml" | "pcs" | "packets";
  currentStock: number;
  minThreshold: number; // Triggers low-stock alert when currentStock <= minThreshold
  costPerUnit: number;
  expiryDate?: Date;
}

const IngredientSchema = new Schema<IIngredient>(
  {
    name: { type: String, required: true, unique: true },
    unit: {
      type: String,
      enum: ["kg", "g", "l", "ml", "pcs", "packets"],
      required: true,
    },
    currentStock: { type: Number, required: true, default: 0 },
    minThreshold: { type: Number, required: true, default: 5 },
    costPerUnit: { type: Number, required: true, default: 0 },
    expiryDate: Date,
  },
  { timestamps: true },
);

export const Ingredient =
  mongoose.models.Ingredient ||
  mongoose.model<IIngredient>("Ingredient", IngredientSchema);

// Recipe Mapping Model (Maps 1 Menu Item to multiple raw ingredients)
export interface IRecipeItem {
  ingredientId: mongoose.Types.ObjectId;
  quantityRequired: number; // e.g., 200 (ml of milk), 15 (g of coffee beans)
}

export interface IRecipe extends Document {
  menuItemId: mongoose.Types.ObjectId;
  ingredients: IRecipeItem[];
}

const RecipeSchema = new Schema<IRecipe>(
  {
    menuItemId: {
      type: Schema.Types.ObjectId,
      ref: "MenuItem",
      required: true,
      unique: true,
    },
    ingredients: [
      {
        ingredientId: {
          type: Schema.Types.ObjectId,
          ref: "Ingredient",
          required: true,
        },
        quantityRequired: { type: Number, required: true },
      },
    ],
  },
  { timestamps: true },
);

export const Recipe =
  mongoose.models.Recipe || mongoose.model<IRecipe>("Recipe", RecipeSchema);
