import { z } from "zod";
import { router, protectedProcedure } from "../trpc";
import { db } from "../../db";
import { TRPCError } from "@trpc/server";

export const tagsRouter = router({
  // Get all tags
  getTags: protectedProcedure.query(async () => {
    return await db.tag.findMany({
      orderBy: { name: "asc" },
    });
  }),
  
  // Create a new tag
  createTag: protectedProcedure
    .input(z.object({ name: z.string().min(1) }))
    .mutation(async ({ input }) => {
      // Check if tag with this name already exists
      const existingTag = await db.tag.findUnique({
        where: { name: input.name },
      });
      
      if (existingTag) {
        return existingTag; // Return existing tag if it already exists
      }
      
      // Create new tag
      return await db.tag.create({
       data:{ name: input.name },
      });
    }),
  
  // Add a tag to content
  addTagToContent: protectedProcedure
    .input(z.object({ contentId: z.string(), tagId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Check if content exists and user has permission
      const content = await db.content.findUnique({
        where: { id: input.contentId },
      });
      
      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }
      
      // Check if user has permission to tag this content
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to add tags to this content",
        });
      }
      
      // Check if tag exists
      const tag = await db.tag.findUnique({
        where: { id: input.tagId },
      });
      
      if (!tag) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Tag not found",
        });
      }
      
      // Check if this tag is already applied to the content
      const existingContentTag = await db.contentTag.findUnique({
        where: {
          contentId_tagId: {
            contentId: input.contentId,
            tagId: input.tagId,
          },
        },
      });
      
      if (existingContentTag) {
        return { success: true }; // Tag already applied
      }
      
      // Add tag to content
      await db.contentTag.create({
        data:  {
          contentId: input.contentId,
          tagId: input.tagId,
        },
      });
      
      return { success: true };
    }),
  
  // Remove a tag from content
  removeTagFromContent: protectedProcedure
    .input(z.object({ contentId: z.string(), tagId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Check if content exists and user has permission
      const content = await db.content.findUnique({
        where: { id: input.contentId },
      });
      
      if (!content) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Content not found",
        });
      }
      
      // Check if user has permission to untag this content
      if (content.authorId !== ctx.user.id && ctx.user.role !== "ADMIN") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You do not have permission to remove tags from this content",
        });
      }
      
      // Remove tag from content
      await db.contentTag.delete({
        where: {
          contentId_tagId: {
            contentId: input.contentId,
            tagId: input.tagId,
          },
        },
      });
      
      return { success: true };
    }),
  
  // Get tags for a specific content
  getTagsForContent: protectedProcedure
    .input(z.object({ contentId: z.string() }))
    .query(async ({ input }) => {
      const contentTags = await db.contentTag.findMany({
        where: { contentId: input.contentId },
        include: { tag: true },
      });
      
      return contentTags.map((contentTag) => contentTag.tag);
    }),
});