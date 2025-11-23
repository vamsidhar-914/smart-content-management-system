import { db } from "../db";
import { TRPCError } from "@trpc/server";
import OpenAI from "openai";
import { env } from "../../env";

const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
});

const useAI = !!env.OPENAI_API_KEY;

/**
 * Helper function to count reading time (average 200 words per minute)
 */
function calculateReadingTime(text: string): number {
  const words = text.trim().split(/\s+/).length;
  const readingTimeMinutes = Math.ceil(words / 200);
  return Math.max(1, readingTimeMinutes);
}

/**
 * Extract key points from text
 */
async function extractKeyPoints(text: string): Promise<string[]> {
  if (!useAI) {
    const paragraphs = text.split('\n\n');
    
    const keyPoints = paragraphs
      .filter(p => p.trim().length > 100)
      .map(p => {
        const sentences = p.split(/[.!?]/).filter(s => s.trim().length > 0);
        return sentences[0] ? sentences[0].trim() + '.' : '';
      })
      .filter(Boolean)
      .slice(0, 5);
    
    return keyPoints;
  }
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an AI assistant that extracts 3-5 key points from text. Return the key points as a JSON array of strings, with no additional text."
        },
        {
          role: "user",
          content: `Extract 3-5 key points from the following text:\n\n${text}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });
    
    const responseContent = response.choices[0]?.message.content;
    if (!responseContent) return [];
    
    try {
      const parsed = JSON.parse(responseContent);
      return Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [];
    } catch (e) {
      console.error("Failed to parse key points JSON:", e);
      return [];
    }
  } catch (error) {
    console.error("Error extracting key points with AI:", error);
    return extractKeyPoints(text);
  }
}

/**
 * Generate summary from text
 */
async function generateSummary(text: string): Promise<string> {
  if (!useAI) {
    const paragraphs = text.split('\n\n');
    
    if (paragraphs[0] && paragraphs[0].length > 100) {
      return paragraphs[0].trim();
    }
    
    const firstSentences = paragraphs
      .slice(0, 3)
      .map(p => {
        const sentences = p.split(/[.!?]/).filter(s => s.trim().length > 0);
        return sentences[0] ? sentences[0].trim() + '.' : '';
      })
      .filter(Boolean);
    
    return firstSentences.join(' ');
  }
  
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an AI assistant that creates concise summaries of text. Keep summaries to 2-3 sentences maximum."
        },
        {
          role: "user",
          content: `Summarize the following text in 2-3 sentences:\n\n${text}`
        }
      ],
      temperature: 0.3,
      max_tokens: 150,
    });
    
    return response.choices[0]?.message.content?.trim() || "";
  } catch (error) {
    console.error("Error generating summary with AI:", error);
    // Fall back to basic implementation
    const paragraphs = text.split('\n\n');
    
    if (paragraphs[0] && paragraphs[0].length > 100) {
      return paragraphs[0].trim();
    }
    
    const firstSentences = paragraphs
      .slice(0, 3)
      .map(p => {
        const sentences = p.split(/[.!?]/).filter(s => s.trim().length > 0);
        return sentences[0] ? sentences[0].trim() + '.' : '';
      })
      .filter(Boolean);
    
    return firstSentences.join(' ');
  }
}

/**
 * Main analysis function
 */
export async function analyzeContent(contentId: string, text: string) {
  try {
    const readingTimeMinutes = calculateReadingTime(text);
    
    const [keyPoints, summary] = await Promise.all([
      extractKeyPoints(text),
      generateSummary(text)
    ]);
    
    const existingAnalysis = await db.contentAnalysis.findUnique({
      where: { contentId },
    });
    
    if (existingAnalysis) {
      return await db.contentAnalysis.update({
        where: { id: existingAnalysis.id },
         data : {
          summary,
          keyPoints: keyPoints,
          readingTimeMinutes,
        },
      });
    } else {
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
 * Function to suggest content improvements
 */
export async function suggestContentImprovements(contentId: string, text: string) {
  try {
    const content = await db.content.findUnique({
      where: { id: contentId },
    });
    
    if (!content) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Content not found",
      });
    }
    
    let suggestions = [];
    
    if (useAI) {
      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: "You are an expert content editor that provides constructive feedback. Analyze the content and provide 3-5 specific suggestions for improvement. Return suggestions as a JSON array of strings, with each suggestion being actionable advice."
            },
            {
              role: "user",
              content: `Analyze this content and provide 3-5 specific suggestions for improvement:\n\nTitle: ${content.title}\n\nContent:\n${text}`
            }
          ],
          response_format: { type: "json_object" },
          temperature: 0.4,
        });
        
        const responseContent = response.choices[0]?.message.content;
        if (responseContent) {
          try {
            const parsed = JSON.parse(responseContent);
            suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];
          } catch (e) {
            console.error("Failed to parse content suggestions JSON:", e);
          }
        }
      } catch (error) {
        console.error("Error generating content suggestions with AI:", error);
      }
    }
    
    // If AI failed or is not available, provide generic suggestions
    if (suggestions.length === 0) {
      suggestions = [
        "Consider adding more descriptive headings to break up the content.",
        "Try incorporating relevant examples to illustrate key points.",
        "Review for clarity and consider simplifying complex sentences.",
        "Add a strong conclusion that summarizes the main points.",
      ];
    }
    
    return {
      contentId,
      suggestions,
    };
  } catch (error) {
    console.error('Error suggesting content improvements:', error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to generate content suggestions",
    });
  }
}

/**
 * Function to generate SEO recommendations
 */
export async function generateSEORecommendations(contentId: string, text: string) {
  try {
    const content = await db.content.findUnique({
      where: { id: contentId },
    });
    
    if (!content) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Content not found",
      });
    }
    
    let seoTags = [];
    let metaDescription = "";
    
    if (useAI) {
      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: "You are an SEO expert that analyzes content and provides optimization recommendations. Return your analysis as a JSON object with 'tags' (array of 5-8 keyword strings) and 'metaDescription' (a concise description under 160 characters)."
            },
            {
              role: "user",
              content: `Generate SEO recommendations for this content:\n\nTitle: ${content.title}\n\nContent:\n${text}`
            }
          ],
          response_format: { type: "json_object" },
          temperature: 0.3,
        });
        
        const responseContent = response.choices[0]?.message.content;
        if (responseContent) {
          try {
            const parsed = JSON.parse(responseContent);
            seoTags = Array.isArray(parsed.tags) ? parsed.tags : [];
            metaDescription = parsed.metaDescription || "";
          } catch (e) {
            console.error("Failed to parse SEO recommendations JSON:", e);
          }
        }
      } catch (error) {
        console.error("Error generating SEO recommendations with AI:", error);
      }
    }
    
    // If AI failed or is not available, extract basic SEO information
    if (seoTags.length === 0 || !metaDescription) {
      // Extract potential keywords from title and first paragraph
      const words = (content.title + " " + text.split('\n\n')[0])
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(word => word.length > 4);
      
      // Count word frequency
      const wordCount: Record<string, number> = {};
      words.forEach(word => {
        wordCount[word] = (wordCount[word] || 0) + 1;
      });
      
      // Sort by frequency and get top words
      seoTags = Object.entries(wordCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([word]) => word);
      
      // Generate basic meta description
      if (!metaDescription) {
        const firstSentences = text.split(/[.!?]/).filter(s => s.trim().length > 0);
        metaDescription = firstSentences[0] ? firstSentences[0].trim() : content.title;
        if (metaDescription.length > 160) {
          metaDescription = metaDescription.substring(0, 157) + "...";
        }
      }
    }
    
    return {
      contentId,
      seoTags,
      metaDescription,
    };
  } catch (error) {
    console.error('Error generating SEO recommendations:', error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to generate SEO recommendations",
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