import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Secret key encoded for edge runtime compatibility (jose library)
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback-super-secret-key",
);

// Define protected route prefixes and allowed user roles
const ROLE_PERMISSIONS: Record<string, string[]> = {
  "/admin": ["ADMIN"],
  "/cashier": ["ADMIN", "MANAGER", "CASHIER"],
  "/chef": ["ADMIN", "MANAGER", "CHEF"],
  "/waiter": ["ADMIN", "MANAGER", "WAITER"],
  "/customer": ["CUSTOMER", "ADMIN", "MANAGER"], // Added customer portal permissions
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Identify if the requested path requires role authorization
  const matchedRoute = Object.keys(ROLE_PERMISSIONS).find((route) =>
    pathname.startsWith(route),
  );

  if (!matchedRoute) {
    return NextResponse.next();
  }

  // 2. Extract token from Cookies or Authorization Header
  let token = request.cookies.get("token")?.value;

  if (!token) {
    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }
  }

  // 3. If no token is provided, redirect to login page
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    // 4. Verify JWT token using Edge-compatible `jose` package
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userRole = ((payload.role as string) || "").toUpperCase();

    const allowedRoles = ROLE_PERMISSIONS[matchedRoute];

    // 5. Check if user's role has permission for this route
    if (!allowedRoles.includes(userRole)) {
      // Redirect to unauthorized page
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    // 6. Token valid & role authorized - proceed to route
    const response = NextResponse.next();
    // Forward user details to downstream API routes via headers
    response.headers.set("x-user-id", (payload.id || payload.userId) as string);
    response.headers.set("x-user-role", userRole);

    return response;
  } catch (error) {
    // Invalid or expired token -> Clear token cookie and redirect to login
    const loginUrl = new URL("/login", request.url);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete("token");
    return response;
  }
}

// Apply middleware matching rules to all role dashboards
export const config = {
  matcher: [
    "/admin/:path*",
    "/cashier/:path*",
    "/chef/:path*",
    "/waiter/:path*",
    "/customer/:path*", // Added customer path matcher
  ],
};