import type { inferAsyncReturnType } from "@trpc/server";
import type { CreateNextContextOptions } from "@trpc/server/adapters/next";
import { verifyToken } from "../lib/jwt";
import { db } from "./db";

/**
 * Creates context for an incoming request
 * @link https://trpc.io/docs/context
 */
export async function createContext(opts: CreateNextContextOptions) {
  const { req, res } = opts;
  
  // Get the authorization header
  const authHeader = req.headers.authorization || req.headers.Authorization;
  console.log("auth header ===>>>", authHeader);
  let user: { id: string; email: string; role: string } | null = null;
  
  if (authHeader) {
    // Extract token from header (handle both "Bearer token" and direct token formats)
    const token = typeof authHeader === 'string' && authHeader.startsWith("Bearer ")
      ? authHeader.substring(7)
      : Array.isArray(authHeader) ? authHeader[0] : authHeader;
    
    // Verify token
    const payload = verifyToken(token!);
    console.log("payload information ===>>>", payload);
    if (payload) {
      user = {
        id: payload.userId,
        email: payload.email,
        role: payload.role,
      };
    }
  }
  
  return {
    req,
    res,
    user,
    db
  };
}

export type Context = inferAsyncReturnType<typeof createContext>;