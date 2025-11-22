import { router } from "./trpc";
import { authRouter } from "./routers/auth";
import { contentRouter } from "./routers/content";
import { analysisRouter } from "./routers/analysis";
import { tagsRouter } from "./routers/tags";
import type { Context } from "../context";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = router({
  auth: authRouter,
  content: contentRouter,
  analysis: analysisRouter,
  tags: tagsRouter,
});

// Create a caller for use in RSC
export const createCaller = (context: () => Promise<Context>) => {
  return appRouter.createCaller(context);
};

// Export type definition of API
export type AppRouter = typeof appRouter;
