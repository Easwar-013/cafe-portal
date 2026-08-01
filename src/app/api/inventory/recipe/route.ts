import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Recipe } from "@/models/Inventory";

// POST / PUT: Create or Update Recipe for a Menu Item
export async function POST(req: Request) {
  try {
    await connectDB();
    const { menuItemId, ingredients } = await req.json();

    const recipe = await Recipe.findOneAndUpdate(
      { menuItemId },
      { menuItemId, ingredients },
      { upsert: true, new: true },
    );

    return NextResponse.json({ success: true, data: recipe }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
