import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Table from "@/models/Table";

// GET all tables with live status
export async function GET() {
  try {
    await connectDB();
    const tables = await Table.find().sort({ tableNumber: 1 });
    return NextResponse.json({ success: true, data: tables });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST create table (ADMIN/MANAGER)
export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const table = await Table.create(body);
    return NextResponse.json({ success: true, data: table }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
