import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import MenuItem from '@/models/MenuItem';
import Category from '@/models/Category';

// GET: Fetch all menu items
export async function GET() {
  try {
    await connectDB();
    const items = await MenuItem.find({}).sort({ createdAt: -1 });
    const categories = await Category.find({});
    return NextResponse.json({ success: true, items, categories });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to fetch menu items' }, { status: 500 });
  }
}

// POST: Add new food item
export async function POST(req: NextRequest) {
  try {
    const { name, description, price, categoryName, isVeg, image } = await req.json();

    if (!name || !price) {
      return NextResponse.json({ success: false, error: 'Item name and price required' }, { status: 400 });
    }

    await connectDB();

    let category = await Category.findOne({ name: categoryName || 'Beverages' });
    if (!category) {
      category = await Category.create({ name: categoryName || 'Beverages', order: 1 });
    }

    const newItem = await MenuItem.create({
      name,
      description: description || '', // Optional description, defaults to empty string if left blank
      price: parseFloat(price),
      category: category._id,
      isVeg: isVeg !== undefined ? isVeg : true,
      image: image || '',
      isAvailable: true,
    });

    return NextResponse.json({ success: true, item: newItem });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to add food item' }, { status: 500 });
  }
}

// PUT: Update existing food item
export async function PUT(req: NextRequest) {
  try {
    const { id, name, description, price, categoryName, isVeg, image } = await req.json();

    if (!id || !name || !price) {
      return NextResponse.json({ success: false, error: 'Item ID, name and price are required' }, { status: 400 });
    }

    await connectDB();

    let category = await Category.findOne({ name: categoryName || 'Beverages' });
    if (!category) {
      category = await Category.create({ name: categoryName || 'Beverages', order: 1 });
    }

    const updatedItem = await MenuItem.findByIdAndUpdate(
      id,
      {
        name,
        description: description || '', // Optional description
        price: parseFloat(price),
        category: category._id,
        isVeg: isVeg !== undefined ? isVeg : true,
        ...(image ? { image } : {}),
      },
      { new: true }
    );

    return NextResponse.json({ success: true, item: updatedItem });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to update food item' }, { status: 500 });
  }
}

// DELETE: Remove item
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Item ID required' }, { status: 400 });
    }

    await connectDB();
    await MenuItem.findByIdAndDelete(id);

    return NextResponse.json({ success: true, message: 'Item deleted' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to delete item' }, { status: 500 });
  }
}