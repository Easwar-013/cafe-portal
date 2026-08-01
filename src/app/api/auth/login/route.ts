import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { generateToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    await connectDB();
    const { identifier, password } = await req.json();

    const user = await User.findOne({
      $or: [{ email: identifier }, { phone: identifier }],
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Invalid email/phone or password" },
        { status: 401 }
      );
    }

    // Safely increment visitCount (0 + 1 = 1 on first login)
    user.visitCount = (user.visitCount ?? 0) + 1;
    await user.save();

    const token = generateToken({
      id: user._id.toString(),
      userId: user._id.toString(),
      name: user.name,
      role: user.role.toUpperCase(),
      email: user.email,
      phone: user.phone,
    });

    const response = NextResponse.json({
      success: true,
      token,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        role: user.role.toUpperCase(),
        email: user.email,
        loyaltyPoints: user.loyaltyPoints || 0,
        visitCount: user.visitCount,
      },
    });

    response.cookies.set({
      name: "token",
      value: token,
      httpOnly: false,
      path: "/",
      maxAge: 604800,
      sameSite: "lax",
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}