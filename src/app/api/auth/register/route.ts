import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { generateToken, hashPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { name, email, phone, password, role = "CUSTOMER" } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { phone }],
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email or phone already exists." },
        { status: 400 }
      );
    }

    // Hash password & create user
    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone: phone || "0000000000",
      passwordHash,
      role: role.toUpperCase(),
      loyaltyPoints: 100, // Welcome loyalty bonus
    });

    // Generate JWT token
    const token = generateToken({
      id: user._id.toString(),
      userId: user._id.toString(),
      name: user.name,
      role: user.role,
      email: user.email,
      phone: user.phone,
    });

    const userPayload = {
      _id: user._id,
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      loyaltyPoints: user.loyaltyPoints,
    };

    const response = NextResponse.json({
      success: true,
      token,
      user: userPayload,
    });

    // CRITICAL: Set token & user_session cookies
    response.cookies.set({
      name: "token",
      value: token,
      httpOnly: false,
      path: "/",
      maxAge: 604800,
      sameSite: "lax",
    });

    response.cookies.set({
      name: "user_session",
      value: JSON.stringify(userPayload),
      httpOnly: false,
      path: "/",
      maxAge: 604800,
      sameSite: "lax",
    });

    return response;
  } catch (error: any) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create account" },
      { status: 500 }
    );
  }
}