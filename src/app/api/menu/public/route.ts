import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import MenuItem from "@/models/MenuItem";
import Category from "@/models/Category";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";

    // 1. Fetch categories
    const categories = await Category.find({}).sort({ order: 1 });

    // 2. Build search query for menu items
    const itemQuery: any = { isAvailable: true };
    if (search) {
      itemQuery.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // 3. Fetch matching menu items
    const allItems = await MenuItem.find(itemQuery).sort({ createdAt: -1 });

    // 4. Group items by Category (ensure _id is cast to string to avoid type mismatch)
    const result: Array<{ _id: string; name: string; items: typeof allItems }> = categories
      .map((cat) => {
        const catItems = allItems.filter(
          (item) => item.category?.toString() === cat._id.toString()
        );
        return {
          _id: cat._id.toString(),
          name: cat.name,
          items: catItems,
        };
      })
      .filter((cat) => cat.items.length > 0);

    // Uncategorized fallback items
    const categorizedItemIds = new Set(
      result.flatMap((c) => c.items.map((i) => i._id.toString()))
    );
    const uncategorized = allItems.filter(
      (item) => !categorizedItemIds.has(item._id.toString())
    );

    if (uncategorized.length > 0) {
      result.push({
        _id: "uncategorized",
        name: "Specialties & Beverages",
        items: uncategorized,
      });
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}