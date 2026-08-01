import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import User from '@/models/User';

// GET: Fetch only operational staff members (exclude ADMIN and CUSTOMER)
export async function GET() {
  try {
    await connectDB();
    const staff = await User.find({
      role: { $in: ['CHEF', 'WAITER', 'CASHIER'] },
    })
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, staff });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch staff list' }, { status: 500 });
  }
}

// POST: Add new staff member (CHEF, WAITER, or CASHIER)
export async function POST(req: NextRequest) {
  try {
    const { name, email, phone, role, password } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ success: false, error: 'Name, email, and password required' }, { status: 400 });
    }

    // Prevent creating extra ADMIN accounts
    if (role === 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Cannot create additional Admin accounts' }, { status: 400 });
    }

    await connectDB();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ success: false, error: 'User with this email already exists' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newStaff = await User.create({
      name,
      email,
      phone: phone || '0000000000',
      passwordHash,
      role: role || 'CHEF',
    });

    return NextResponse.json({ success: true, staff: newStaff });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Server error adding staff' }, { status: 500 });
  }
}

// PUT: Update staff details & role
export async function PUT(req: NextRequest) {
  try {
    const { id, name, email, phone, role } = await req.json();

    if (!id) {
      return NextResponse.json({ success: false, error: 'Staff ID required' }, { status: 400 });
    }

    await connectDB();

    const updatedStaff = await User.findByIdAndUpdate(
      id,
      { name, email, phone, role },
      { new: true }
    ).select('-passwordHash');

    return NextResponse.json({ success: true, staff: updatedStaff });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update staff member' }, { status: 500 });
  }
}

// DELETE: Remove staff member
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Staff ID required' }, { status: 400 });
    }

    await connectDB();
    await User.findByIdAndDelete(id);

    return NextResponse.json({ success: true, message: 'Staff member deleted' });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to delete staff member' }, { status: 500 });
  }
}