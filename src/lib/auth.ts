import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-super-secret-key";

export interface TokenPayload {
  id: string;
  userId?: string;
  name: string;
  role: "ADMIN" | "CHEF" | "CUSTOMER";
  phone?: string;
  email?: string;
}

/**
 * Hash plain text password using bcryptjs
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
}

/**
 * Compare plain text password with stored bcrypt hash
 */
export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

/**
 * Generate a JWT Token valid for 7 days
 */
export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

/**
 * Verify and decode JWT Token
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}

/**
 * Verify user role from JWT token
 */
export function verifyRole(
  token: string | undefined,
  allowedRoles: string[],
): { authorized: boolean; payload?: TokenPayload } {
  if (!token) return { authorized: false };
  const payload = verifyToken(token);
  if (!payload || !allowedRoles.includes(payload.role)) {
    return { authorized: false };
  }
  return { authorized: true, payload };
}