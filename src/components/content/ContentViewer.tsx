"use client";

import { useState } from "react";
import { api } from "~/trpc/react";
import Link from "next/link";
import { format } from "date-fns";

interface ContentViewerProps {
  contentId: string;
}

export function ContentViewer({ contentId }: ContentViewerProps) {
  const { data, isLoading, error } = api.content.getById.useQuery({ id: contentId });
  const [showAnalysis, setShowAnalysis] = useState(true);
  
  // Mutation to delete content
  const deleteMutation = api.content.deleteContent.useMutation();
  const publishMutation = api.content.publishContent.useMutation();
  const unpublishMutation = api.content.unpublishContent.useMutation();
  
  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this content? This action cannot be undone.")) {
      try {
        await deleteMutation.mutateAsync({ id: contentId });
        window.location.href = "/dashboard"; // Redirect to dashboard after deletion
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
      // Refetch data to update the UI
      // In a real implementation, you would invalidate the query cache
    } catch (err) {
      console.error("Error toggling publish status:", err);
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
        
        {/* AI Analysis */}
        {data.analysis && (
          <div className="mt-8">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-semibold text-blue-400">AI Analysis</h3>
              <button
                onClick={() => setShowAnalysis(!showAnalysis)}
                className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
              >
                {showAnalysis ? "Hide Analysis" : "Show Analysis"}
              </button>
            </div>
            
            {showAnalysis && (
              <div className="glass p-6 rounded-xl border border-gray-800">
                <h4 className="text-md font-semibold mb-2 text-gray-200">Summary</h4>
                <p className="text-gray-300 mb-4">{data.analysis.summary}</p>
                
                {data.analysis.keyPoints && Array.isArray(data.analysis.keyPoints) && data.analysis.keyPoints.length > 0 && (
                  <>
                    <h4 className="text-md font-semibold mb-2 text-gray-200">Key Points</h4>
                    <ul className="list-disc pl-5 space-y-1">
                      {data.analysis.keyPoints.map((point, index) => (
                        <li key={index} className="text-gray-300">{String(point)}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}