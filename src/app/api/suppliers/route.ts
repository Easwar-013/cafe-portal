import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Supplier from "@/models/Supplier";

export async function GET() {
  try {
    await connectDB();
    const suppliers = await Supplier.find()
      .populate("suppliedIngredients")
      .sort({ name: 1 });
    return NextResponse.json({ success: true, data: suppliers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const supplier = await Supplier.create(body);
    return NextResponse.json(
      { success: true, data: supplier },
      { status: 201 },
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
