import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { generateToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=no_code", req.url));
  }

  try {
    // 1. Exchange OAuth code for Google Access Token
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      console.error("Token exchange failed:", tokenData);
      return NextResponse.redirect(new URL("/login?error=token_failed", req.url));
    }

    // 2. Fetch Google User Profile Info
    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const googleUser = await userRes.json();
    if (!googleUser.email) {
      return NextResponse.redirect(new URL("/login?error=user_info_failed", req.url));
    }

    await connectDB();

    const email = googleUser.email.toLowerCase();

    // 3. Find or Create User in MongoDB and increment visitCount properly
    let user = await User.findOne({ email });

    if (user) {
      // Existing user: Increment visits upon successful login starting from current stored count
      user.visitCount = (user.visitCount ?? 0) + 1;
      if (googleUser.picture) {
        user.image = googleUser.picture;
      }
      if (!user.googleId) user.googleId = googleUser.id;
      await user.save();
    } else {
      // New user registration via Google OAuth: First login sets visitCount to 1
      user = await User.create({
        name: googleUser.name || "Google User",
        email,
        phone: `G-${Date.now().toString().slice(-8)}`, // Unique temporary phone to avoid clashes
        passwordHash: "OAUTH_GOOGLE_USER",
        role: "CUSTOMER",
        loyaltyPoints: 0,
        visitCount: 1, 
        googleId: googleUser.id,
        image: googleUser.picture || "",
      });
    }

    // 4. Generate app JWT token
    const token = generateToken({
      id: user._id.toString(),
      userId: user._id.toString(),
      name: user.name,
      role: user.role.toUpperCase() as any,
      email: user.email,
      phone: user.phone,
    });

    const userPayload = {
      _id: user._id,
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role.toUpperCase(),
      loyaltyPoints: user.loyaltyPoints || 0,
      visitCount: user.visitCount || 1,
      image: user.image || "",
    };

    // 5. Determine Redirect Target
    const redirectUrl =
      user.role.toUpperCase() === "ADMIN"
        ? "/admin/dashboard"
        : user.role.toUpperCase() === "CHEF"
        ? "/chef/kds"
        : user.role.toUpperCase() === "CASHIER"
        ? "/cashier/pos"
        : user.role.toUpperCase() === "WAITER"
        ? "/waiter/tables"
        : "/customer/dashboard";

    const response = NextResponse.redirect(new URL(redirectUrl, req.url));

    // Set 'token' and 'user_session' cookies
    response.cookies.set({
      name: "token",
      value: token,
      httpOnly: false,
      path: "/",
      maxAge: 604800, // 7 days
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
    console.error("Google Auth Callback Error:", error);
    return NextResponse.redirect(new URL("/login?error=auth_failed", req.url));
  }
}