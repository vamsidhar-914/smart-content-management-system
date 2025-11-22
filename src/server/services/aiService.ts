import { db } from "../db";
import { TRPCError } from "@trpc/server";

/**
 * Helper function to count reading time (average 200 words per minute)
 */
function calculateReadingTime(text: string): number {
  const words = text.trim().split(/\s+/).length;
  const readingTimeMinutes = Math.ceil(words / 200);
  return Math.max(1, readingTimeMinutes); // Minimum 1 minute
}

/**
 * Extract key points from text
 */
function extractKeyPoints(text: string): string[] {
  // In a real implementation, this would use an AI service or NLP library
  // For now, we'll use a simple implementation
  
  // Split text into paragraphs
  const paragraphs = text.split('\n\n');
  
  // Filter out short paragraphs and take the first sentence from each remaining paragraph
  const keyPoints = paragraphs
    .filter(p => p.trim().length > 100)
    .map(p => {
      const sentences = p.split(/[.!?]/).filter(s => s.trim().length > 0);
      return sentences[0] ? sentences[0].trim() + '.' : '';
    })
    .filter(Boolean)
    .slice(0, 5); // Maximum 5 key points
  
  return keyPoints;
}

/**
 * Generate summary from text
 */
function generateSummary(text: string): string {
  // In a real implementation, this would use an AI service or NLP library
  // For now, we'll use a simple implementation
  
  // Split text into paragraphs
  const paragraphs = text.split('\n\n');
  
  // Take the first paragraph as summary if it's long enough
  if (paragraphs[0] && paragraphs[0].length > 100) {
    return paragraphs[0].trim();
  }
  
  // Otherwise, concatenate first sentences of first few paragraphs
  const firstSentences = paragraphs
    .slice(0, 3)
    .map(p => {
      const sentences = p.split(/[.!?]/).filter(s => s.trim().length > 0);
      return sentences[0] ? sentences[0].trim() + '.' : '';
    })
    .filter(Boolean);
  
  return firstSentences.join(' ');
}

/**
 * Main analysis function
 */
export async function analyzeContent(contentId: string, text: string) {
  try {
    // Calculate reading time
    const readingTimeMinutes = calculateReadingTime(text);
    
    // Extract key points
    const keyPoints = extractKeyPoints(text);
    
    // Generate summary
    const summary = generateSummary(text);
    
    // Check if analysis already exists
    const existingAnalysis = await db.contentAnalysis.findUnique({
      where: { contentId },
    });
    
    if (existingAnalysis) {
      // Update existing analysis
      return await db.contentAnalysis.update({
        where: { id: existingAnalysis.id },
         data : {
          summary,
          keyPoints: keyPoints,
          readingTimeMinutes,
        },
      });
    } else {
      // Create new analysis
      return await db.contentAnalysis.create({
        data:  {
          contentId,
          summary,
          keyPoints: keyPoints,
          readingTimeMinutes,
        },
      });
    }
  } catch (error) {
    console.error('Error analyzing content:', error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to analyze content",
    });
  }
}

/**
 * Function to get analysis for a specific content
 */
export async function getContentAnalysis(contentId: string) {
  try {
    const analysis = await db.contentAnalysis.findUnique({
      where: { contentId },
    });
    
    if (!analysis) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Analysis not found for this content",
      });
    }
    
    return analysis;
  } catch (error) {
    console.error('Error getting content analysis:', error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to get content analysis",
    });
  }
}