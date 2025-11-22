import { z } from "zod";
import { router, protectedProcedure, editorProcedure } from "../trpc";
import { db } from "../../db";
import { TRPCError } from "@trpc/server";

export const contentRouter = router({
  create: editorProcedure
    .input(
      z.object({
        title: z.string().min(1),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Create content
      const content = await db.content.create({
        data : {
          title: input.title,
          content: input.content,
          authorId: ctx.user.id,
        },
      });

      // Analyze content if it's long enough (this will be handled by a service)
      if (input.content.length > 100) {
        // We'll implement this later in the AI service
        // await analyzeContent(content.id, input.content);
      }

      return content;
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const content = await db.content.findUnique({
        where: { id: input.id },
        include: {
          author: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          analysis: true,
          contentTags: {
            include: {
              tag: true,
            },
          },
        },
      });

      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }

      // Check if user has permission to view content
      if (
        content.status !== "PUBLISHED" &&
        content.authorId !== ctx.user.id &&
        ctx.user.role !== "ADMIN"
      ) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to view this content",
        });
      }

      return content;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        title: z.string().min(1).optional(),
        content: z.string().min(1).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Find content
      const content = await db.content.findUnique({
        where: { id: input.id },
      });

      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }

      // Check if user has permission to update content
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to update this content",
        });
      }

      // Update content
      const updateData: Record<string, unknown> = {};
      if (input.title) updateData.title = input.title;
      if (input.content) updateData.content = input.content;

      const updatedContent = await db.content.update({
        where: { id: input.id },
        data: updateData,
      });

      // Re-analyze content if it was updated
      if (input.content && input.content.length > 100) {
        // We'll implement this later in the AI service
        // await analyzeContent(updatedContent.id, input.content);
      }

      return updatedContent;
    }),

  deleteContent: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Find content
      const content = await db.content.findUnique({
        where: { id: input.id },
      });

      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }

      // Check if user has permission to delete content
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to delete this content",
        });
      }

      // Delete content
      await db.content.delete({
        where: { id: input.id },
      });

      return true;
    }),

  publishContent: editorProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Find content
      const content = await db.content.findUnique({
        where: { id: input.id },
      });

      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }

      // Check if user has permission to publish content
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to publish this content",
        });
      }

      // Update content status
      const updatedContent = await db.content.update({
        where: { id: input.id },
        data: {
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
      });

      return updatedContent;
    }),

  unpublishContent: editorProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Find content
      const content = await db.content.findUnique({
        where: { id: input.id },
      });

      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }

      // Check if user has permission to unpublish content
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to unpublish this content",
        });
      }

      // Update content status
      const updatedContent = await db.content.update({
        where: { id: input.id },
        data:  {
          status: "DRAFT",
          publishedAt: null,
        },
      });

      return updatedContent;
    }),

  getAll: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(10),
        cursor: z.string().nullish(),
        status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { limit, cursor, status } = input;

      // Build the where clause based on user's role
      let where: any = {};

      if (ctx.user.role === "ADMIN") {
        // Admins can see everything, optionally filtered by status
        if (status) {
          where.status = status;
        }
      } else if (ctx.user.role === "EDITOR") {
        // Editors can see their own content and published content
        where = {
          OR: [
            { authorId: ctx.user.id },
            { status: "PUBLISHED" },
          ],
        };
        
        // Add status filter if specified
        if (status) {
          where.OR[0].status = status;
          if (status !== "PUBLISHED") {
            // If filtering for non-published content, ensure we only show user's own content
            where = {
              authorId: ctx.user.id,
              status,
            };
          }
        }
      } else {
        // Viewers can only see their own content and published content
        where = {
          OR: [
            { authorId: ctx.user.id },
            { status: "PUBLISHED" },
          ],
        };
        
        // Add status filter if specified
        if (status) {
          where.OR[0].status = status;
          if (status !== "PUBLISHED") {
            // If filtering for non-published content, ensure we only show user's own content
            where = {
              authorId: ctx.user.id,
              status,
            };
          }
        }
      }

      const contents = await db.content.findMany({
        take: limit + 1,
        cursor: cursor ? { id: cursor } : undefined,
        orderBy: {
          updatedAt: "desc",
        },
        where,
        include: {
          author: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      let nextCursor: typeof cursor = undefined;
      if (contents.length > limit) {
        const nextItem = contents.pop();
        nextCursor = nextItem!.id;
      }

      return {
        contents,
        nextCursor,
      };
    }),
});