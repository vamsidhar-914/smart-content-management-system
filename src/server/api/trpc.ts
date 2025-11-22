import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { type CreateNextContextOptions } from "@trpc/server/adapters/next";

import type { Context } from "../context";
import { createContext } from "../context";

/**
 * Create context for incoming requestsc
 */
export const createTRPCContext = async (opts: { headers: Headers |  Record<string, string> }) => {
  return createContext({
    req: {
      headers:
        opts.headers instanceof Headers
          ? Object.fromEntries(opts.headers.entries()) // convert Web Headers → object
          : opts.headers, // already object
    } as any,
    res: {} as any,
  } as CreateNextContextOptions);
};

/**
 * Initialize tRPC
 */
const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape }) {
    return shape;
  },
});

/**
 * Export tRPC router and procedure helpers
 */
export const router = t.router;
export const publicProcedure = t.procedure;

/**
 * Authentication middleware
 * Checks if a user is authenticated and adds the user to the context
 */
const isAuthenticated = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Not authenticated" });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

/**
 * Protected procedure - can only be invoked by authenticated users
 */
export const protectedProcedure = t.procedure.use(isAuthenticated);

/**
 * Role-based middleware factory
 * Creates a middleware that checks if a user has the required role
 */
const createRoleMiddleware = (allowedRoles: string[]) =>
  t.middleware(({ ctx, next }) => {
    if (!ctx.user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "Not authenticated" });
    }
    
    if (!allowedRoles.includes(ctx.user.role)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You don't have permission to perform this action",
      });
    }
    
    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  });

/**
 * Admin procedure - can only be invoked by users with the ADMIN role
 */
export const adminProcedure = t.procedure.use(createRoleMiddleware(["ADMIN"]));

/**
 * Editor procedure - can be invoked by users with ADMIN or EDITOR roles
 */
export const editorProcedure = t.procedure.use(createRoleMiddleware(["ADMIN", "EDITOR"]));
