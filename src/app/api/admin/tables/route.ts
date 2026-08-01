import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Table from '@/models/Table';

// GET: Fetch all floor tables
export async function GET() {
  try {
    await connectDB();
    const tables = await Table.find({}).sort({ tableNumber: 1 });
    return NextResponse.json({ success: true, tables });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch tables' }, { status: 500 });
  }
}

// POST: Add new table
export async function POST(req: NextRequest) {
  try {
    const { tableNumber, capacity, floorSection } = await req.json();

    if (!tableNumber) {
      return NextResponse.json({ success: false, error: 'Table number required' }, { status: 400 });
    }

    await connectDB();

    const existing = await Table.findOne({ tableNumber });
    if (existing) {
      return NextResponse.json({ success: false, error: 'Table number already exists' }, { status: 400 });
    }

    const newTable = await Table.create({
      tableNumber,
      capacity: capacity || 4,
      floorSection: floorSection || 'Main Dining',
      status: 'AVAILABLE',
    });

    return NextResponse.json({ success: true, table: newTable });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to create table' }, { status: 500 });
  }
}

// DELETE: Delete table
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Table ID required' }, { status: 400 });
    }

    await connectDB();
    await Table.findByIdAndDelete(id);

    return NextResponse.json({ success: true, message: 'Table deleted successfully' });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to delete table' }, { status: 500 });
  }
}