import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Category } from "@/models/Menu";
import { verifyRole } from "@/lib/auth";

// GET all categories
export async function GET() {
  try {
    await connectDB();
    const categories = await Category.find().sort({ displayOrder: 1 });
    return NextResponse.json({ success: true, data: categories });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create category (ADMIN / MANAGER)
export async function POST(req: Request) {
  try {
    await connectDB();
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.split(" ")[1];
    const { authorized } = verifyRole(token, ["ADMIN", "MANAGER"]);

    if (!authorized) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const body = await req.json();
    const category = await Category.create(body);
    return NextResponse.json(
      { success: true, data: category },
      { status: 201 },
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
