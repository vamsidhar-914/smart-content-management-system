import { z } from "zod";
import { router, protectedProcedure } from "../trpc";
import { analyzeContent, getContentAnalysis, suggestContentImprovements, generateSEORecommendations } from "../../services/aiService";
import { db } from "../../db";
import { TRPCError } from "@trpc/server";

export const analysisRouter = router({
  analyze: protectedProcedure
    .input(z.object({ 
      contentId: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Check if content exists and if user has permission to analyze it
      const content = await db.content.findUnique({
        where: { id: input.contentId },
      });
      
      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }
      
      // Check if user has permission to analyze content
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to analyze this content",
        });
      }
      
      // Analyze content
      return analyzeContent(input.contentId, content.content);
    }),
    
  getAnalysis: protectedProcedure
    .input(z.object({ 
      contentId: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      // Check if content exists and if user has permission to view analysis
      const content = await db.content.findUnique({
        where: { id: input.contentId },
      });
      
      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }
      
      // Check if user has permission to view content analysis
      if (
        content.status !== "PUBLISHED" &&
        content.authorId !== ctx.user.id && 
        ctx.user.role !== "ADMIN"
      ) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to view this content's analysis",
        });
      }
      
      // Get analysis
      return getContentAnalysis(input.contentId);
    }),
  getSuggestions: protectedProcedure
    .input(z.object({
      contentId: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      // Check if content exists and if user has permission
      const content = await db.content.findUnique({
        where: { id: input.contentId },
      });
      
      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }
      
      // Check if user has permission to get content suggestions
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to get suggestions for this content",
        });
      }
      
      // Get content suggestions
      return suggestContentImprovements(input.contentId, content.content);
    }),
    
  getSEORecommendations: protectedProcedure
    .input(z.object({
      contentId: z.string(),
    }))
    .query(async ({ ctx, input }) => {
      // Check if content exists and if user has permission
      const content = await db.content.findUnique({
        where: { id: input.contentId },
      });
      
      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }
      
      // Check if user has permission to get SEO recommendations
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to get SEO recommendations for this content",
        });
      }
      
      // Generate SEO recommendations
      return generateSEORecommendations(input.contentId, content.content);
    }),
});