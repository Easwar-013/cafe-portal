import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Ingredient } from "@/models/Inventory";

// GET all ingredients
export async function GET() {
  try {
    await connectDB();
    const ingredients = await Ingredient.find().sort({ name: 1 });
    return NextResponse.json({ success: true, data: ingredients });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create/add ingredient stock
export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const ingredient = await Ingredient.create(body);
    return NextResponse.json(
      { success: true, data: ingredient },
      { status: 201 },
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
