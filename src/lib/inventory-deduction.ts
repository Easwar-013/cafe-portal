import { connectDB } from "@/lib/db";
import { Ingredient, Recipe } from "@/models/Inventory";
import Order, { IOrder } from "@/models/Order";
import { broadcastEvent } from "@/lib/socket-server";

export async function deductStockForOrder(
  orderId: string,
): Promise<{ success: boolean; warnings: string[] }> {
  await connectDB();
  const order: IOrder | null = await Order.findById(orderId);
  if (!order) return { success: false, warnings: ["Order not found"] };

  const warnings: string[] = [];

  for (const item of order.items) {
    // 1. Fetch recipe for ordered Menu Item
    const recipe = await Recipe.findOne({ menuItemId: item.menuItemId });
    if (!recipe) continue; // Skip items without configured recipes

    for (const recipeIngredient of recipe.ingredients) {
      const totalQuantityToDeduct =
        recipeIngredient.quantityRequired * item.quantity;

      // 2. Decrement ingredient stock atomically
      const updatedIngredient = await Ingredient.findByIdAndUpdate(
        recipeIngredient.ingredientId,
        { $inc: { currentStock: -totalQuantityToDeduct } },
        { new: true },
      );

      if (updatedIngredient) {
        // 3. Trigger low stock alert if below safety threshold
        if (updatedIngredient.currentStock <= updatedIngredient.minThreshold) {
          const alertMsg = `⚠️ Low Stock Alert: ${updatedIngredient.name} is down to ${updatedIngredient.currentStock} ${updatedIngredient.unit}!`;
          warnings.push(alertMsg);

          // Broadcast alert to Admin/Manager dashboard via Socket.io
          broadcastEvent("admin_room", "inventory:low_stock_alert", {
            ingredientId: updatedIngredient._id,
            name: updatedIngredient.name,
            currentStock: updatedIngredient.currentStock,
            minThreshold: updatedIngredient.minThreshold,
            unit: updatedIngredient.unit,
          });
        }
      }
    }
  }

  return { success: true, warnings };
}
