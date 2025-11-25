"use client";

import { useState } from "react";
import { api } from "~/trpc/react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

interface ContentViewerProps {
  contentId: string;
}

export function ContentViewer({ contentId }: ContentViewerProps) {
  const queryClient = useQueryClient();
  const trpcUtils = api.useUtils();
  const { data, isLoading, error } = api.content.getById.useQuery({ id: contentId });
  const [showAnalysis, setShowAnalysis] = useState(true);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showSEO, setShowSEO] = useState(false);
  
  const deleteMutation = api.content.deleteContent.useMutation({
    onSuccess: () => {
      // handle invalidating the apis with more approached logic
    
      // Invalidate all content queries
      queryClient.invalidateQueries({ queryKey: ["content"] });
      
      // Specifically handle infinite queries
      queryClient.invalidateQueries({
        queryKey: ["content.getAll"],
        refetchType: 'all',
        exact: false
      });
      
      queryClient.invalidateQueries({
        queryKey: ["content.getByUser"],
        refetchType: 'all',
        exact: false
      });
      
      // Also invalidate dashboard queries
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    }
  });
  
  const publishMutation = api.content.publishContent.useMutation({
    onSuccess: () => {
      // Invalidate this specific content
      queryClient.invalidateQueries({ queryKey: ["content.getById", { id: contentId }] });
      
      queryClient.invalidateQueries({
        queryKey: ["content.getAll"],
        refetchType: 'all',
        exact: false 
      });
      
      queryClient.invalidateQueries({
        queryKey: ["content.getByUser"],
        refetchType: 'all',
        exact: false
      });
    }
  });
  
  const unpublishMutation = api.content.unpublishContent.useMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["content.getById", { id: contentId }] });
      
      queryClient.invalidateQueries({
        queryKey: ["content.getAll"],
        refetchType: 'all',
        exact: false 
      });
      
      queryClient.invalidateQueries({
        queryKey: ["content.getByUser"],
        refetchType: 'all',
        exact: false
      });
    }
  });

  // Load suggestions and SEO recommendations when tabs are opened
  const { data: suggestionsData, refetch: refetchSuggestions } =
    api.analysis.getSuggestions.useQuery({ contentId }, {
      enabled: showSuggestions,
      staleTime: 5 * 60 * 1000,
    });
  
  const { data: seoData, refetch: refetchSEO } =
    api.analysis.getSEORecommendations.useQuery({ contentId }, {
      enabled: showSEO,
      staleTime: 5 * 60 * 1000,
    });
  
  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this content? This action cannot be undone.")) {
      try {
        await deleteMutation.mutateAsync({ id: contentId });
        window.location.href = "/dashboard";
      } catch (err) {
        console.error("Error deleting content:", err);
      }
    }
  };
  
  const handlePublishToggle = async () => {
    try {
      if (data?.status === "PUBLISHED") {
        await unpublishMutation.mutateAsync({ id: contentId });
      } else {
        await publishMutation.mutateAsync({ id: contentId });
      }
      // Cache invalidation is handled in onSuccess callbacks
    } catch (err) {
      console.error("Error toggling publish status:", err);
      
      // In case of error, manually invalidate to ensure UI consistency
      queryClient.invalidateQueries({ queryKey: ["content.getById", { id: contentId }] });
      
      // Also invalidate list queries to ensure consistency
      queryClient.invalidateQueries({
        queryKey: ["content.getAll"],
        refetchType: 'all',
        exact: false
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg text-gray-400">Loading content...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-800 p-4 rounded-md">
        <p className="text-red-400">Error: {error.message}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-yellow-900/20 border border-yellow-800 p-4 rounded-md">
        <p className="text-yellow-400">Content not found</p>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto glass rounded-xl shadow-lg border border-gray-800 overflow-hidden">
      <div className="p-8">
        {/* Status badge */}
        <div className="mb-4">
          <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${
            data.status === "PUBLISHED" ? "bg-green-900/70 text-green-300 border border-green-700" :
            data.status === "DRAFT" ? "bg-yellow-900/70 text-yellow-300 border border-yellow-700" :
            "bg-gray-800 text-gray-300 border border-gray-700"
          }`}>
            {data.status}
          </span>
        </div>
        
        {/* Title */}
        <h1 className="text-3xl font-bold mb-4 gradient-text">{data.title}</h1>
        
        {/* Metadata */}
        <div className="flex items-center text-gray-400 text-sm mb-6">
          <span>By {data.author.firstName} {data.author.lastName}</span>
          <span className="mx-2">•</span>
          {data.publishedAt ? (
            <span>Published {format(new Date(data.publishedAt), 'MMM d, yyyy')}</span>
          ) : (
            <span className="text-yellow-400">Draft</span>
          )}
          
          {data.analysis?.readingTimeMinutes && (
            <>
              <span className="mx-2">•</span>
              <span>{data.analysis.readingTimeMinutes} min read</span>
            </>
          )}
        </div>
        
        {/* Tags */}
        {data.contentTags && data.contentTags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {data.contentTags.map((contentTag) => (
              <span
                key={contentTag.tagId}
                className="bg-blue-900/30 text-blue-300 border border-blue-800 text-xs font-medium px-2.5 py-0.5 rounded"
              >
                {contentTag.tag.name}
              </span>
            ))}
          </div>
        )}
        
        {/* Main Content */}
        <div
          className="prose prose-invert max-w-none mb-8 text-gray-300"
          dangerouslySetInnerHTML={{ __html: data.content }}
        />
        
        {/* Action Buttons */}
        <div className="flex space-x-3 my-8">
          <Link
            href={`/content/edit/${data.id}`}
            className="py-2 px-4 border border-gray-700 rounded-lg shadow-md text-sm font-medium text-gray-200 hover:bg-gray-800 transition-colors"
          >
            Edit
          </Link>
          
          <button
            onClick={handlePublishToggle}
            className={`py-2 px-4 border rounded-lg shadow-md text-sm font-medium transition-colors ${
              data.status === "PUBLISHED"
                ? "border-yellow-700 text-yellow-400 hover:bg-yellow-900/30"
                : "border-green-700 text-green-400 hover:bg-green-900/30"
            }`}
          >
            {data.status === "PUBLISHED" ? "Unpublish" : "Publish"}
          </button>
          
          <button
            onClick={handleDelete}
            className="py-2 px-4 border border-red-700 rounded-lg shadow-md text-sm font-medium text-red-400 hover:bg-red-900/30 transition-colors"
          >
            Delete
          </button>
        </div>
        
        {/* AI Tools Tabs */}
        <div className="mt-12 border-t border-gray-800 pt-6">
          <h3 className="text-xl font-bold mb-4 gradient-text">AI Content Tools</h3>
          
          <div className="flex mb-6">
            <button
              onClick={() => { setShowAnalysis(true); setShowSuggestions(false); setShowSEO(false); }}
              className={`px-4 py-2 border-b-2 transition-colors ${
                showAnalysis ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              Content Analysis
            </button>
            <button
              onClick={() => { setShowAnalysis(false); setShowSuggestions(true); setShowSEO(false); }}
              className={`px-4 py-2 border-b-2 transition-colors ${
                showSuggestions ? 'border-green-500 text-green-400' : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              Improvement Suggestions
            </button>
            <button
              onClick={() => { setShowAnalysis(false); setShowSuggestions(false); setShowSEO(true); }}
              className={`px-4 py-2 border-b-2 transition-colors ${
                showSEO ? 'border-purple-500 text-purple-400' : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              SEO Recommendations
            </button>
          </div>
          
          {/* AI Analysis */}
          {showAnalysis && data.analysis && (
            <div className="glass p-6 rounded-xl border border-gray-800 mb-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-lg font-semibold text-blue-400">Content Analysis</h4>
              </div>
              
              <h5 className="text-md font-semibold mb-2 text-gray-200">Summary</h5>
              <p className="text-gray-300 mb-4">{data.analysis.summary}</p>
              
              {data.analysis.keyPoints && Array.isArray(data.analysis.keyPoints) && data.analysis.keyPoints.length > 0 && (
                <>
                  <h5 className="text-md font-semibold mb-2 text-gray-200">Key Points</h5>
                  <ul className="list-disc pl-5 space-y-1 mb-2">
                    {data.analysis.keyPoints.map((point, index) => (
                      <li key={index} className="text-gray-300">{String(point)}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          
          {/* Content Improvement Suggestions */}
          {showSuggestions && (
            <div className="glass p-6 rounded-xl border border-gray-800 mb-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-lg font-semibold text-green-400">Content Improvement Suggestions</h4>
                <button
                  onClick={() => {
                    // Force refetch with invalidation
                    queryClient.invalidateQueries({
                      queryKey: ["analysis.getSuggestions", { contentId }]
                    });
                    refetchSuggestions();
                  }}
                  className="text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 py-1 px-3 rounded transition-colors"
                >
                  Refresh
                </button>
              </div>
              
              {suggestionsData?.suggestions ? (
                <ul className="list-disc pl-5 space-y-3">
                  {suggestionsData.suggestions.map((suggestion: any, index: any) => (
                    <li key={index} className="text-gray-300">{String(suggestion)}</li>
                  ))}
                </ul>
              ) : (
                <div className="text-gray-400 text-center py-4">Loading suggestions...</div>
              )}
            </div>
          )}
          
          {/* SEO Recommendations */}
          {showSEO && (
            <div className="glass p-6 rounded-xl border border-gray-800">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-lg font-semibold text-purple-400">SEO Recommendations</h4>
                <button
                  onClick={() => {
                    // Force refetch with invalidation
                    queryClient.invalidateQueries({
                      queryKey: ["analysis.getSEORecommendations", { contentId }]
                    });
                    refetchSEO();
                  }}
                  className="text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 py-1 px-3 rounded transition-colors"
                >
                  Refresh
                </button>
              </div>
              
              {seoData ? (
                <>
                  <div className="mb-4">
                    <h5 className="text-md font-semibold mb-2 text-gray-200">Recommended Meta Description</h5>
                    <p className="text-gray-300 p-3 border border-gray-700 rounded-md bg-gray-800/50">{seoData.metaDescription}</p>
                  </div>
                  
                  <div>
                    <h5 className="text-md font-semibold mb-2 text-gray-200">Recommended Keywords</h5>
                    <div className="flex flex-wrap gap-2">
                      {seoData.seoTags.map((tag: any, index: any) => (
                        <span
                          key={index}
                          className="bg-purple-900/30 text-purple-300 border border-purple-800 text-xs font-medium px-2.5 py-1 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-gray-400 text-center py-4">Loading SEO recommendations...</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}