import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { type NextRequest } from "next/server";

import { env } from "~/env";
import { appRouter } from "~/server/api/root";
import { createTRPCContext } from "~/server/api/trpc";

/**
 * Convert Next.js Web Headers -> Node style headers
 */
const convertHeaders = (headers: Headers) => {
  return Object.fromEntries(headers.entries());
};

/**
 * Create context wrapper for tRPC
 */
const createContext = async (req: NextRequest) => {
  return createTRPCContext({
    headers: convertHeaders(req.headers),
  });
};

/**
 * Main tRPC handler
 */
const handler = (req: NextRequest) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => createContext(req), // uses fixed headers
    onError:
      env.NODE_ENV === "development"
        ? ({ path, error }) => {
            console.error(
              `❌ tRPC failed on ${path ?? "<no-path>"}: ${error.message}`,
            );
          }
        : undefined,
  });

export { handler as GET, handler as POST };
