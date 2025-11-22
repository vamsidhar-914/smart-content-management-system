"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "~/trpc/react";
import { format } from "date-fns";

interface ContentListProps {
  initialStatus?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}

export function ContentList({ initialStatus = "PUBLISHED" }: ContentListProps) {
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  // Use tRPC to fetch content list
  const { 
    data, 
    isLoading, 
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = api.content.getAll.useInfiniteQuery(
    {
      limit: PAGE_SIZE,
      status: statusFilter,
    },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    }
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="text-gray-400">Loading contents...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-800 p-4 rounded-md">
        <p className="text-red-400">Error loading content: {error.message}</p>
      </div>
    );
  }

  const allContents = data?.pages.flatMap((page) => page.contents) || [];

  return (
    <div className="glass rounded-lg shadow-lg border border-gray-800">
      {/* Filter controls */}
      <div className="px-6 py-4 border-b border-gray-800">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-3 sm:space-y-0">
          <h2 className="text-xl font-semibold text-gray-200">Content List</h2>
          
          <div className="inline-flex rounded-md shadow-sm">
            <button
              type="button"
              onClick={() => setStatusFilter("PUBLISHED")}
              className={`px-4 py-2 text-sm font-medium rounded-l-md ${
                statusFilter === "PUBLISHED"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-800 text-gray-200 hover:bg-gray-700"
              } border border-gray-700`}
            >
              Published
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("DRAFT")}
              className={`px-4 py-2 text-sm font-medium ${
                statusFilter === "DRAFT"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-800 text-gray-200 hover:bg-gray-700"
              } border-t border-b border-gray-700`}
            >
              Drafts
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("ARCHIVED")}
              className={`px-4 py-2 text-sm font-medium rounded-r-md ${
                statusFilter === "ARCHIVED"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-800 text-gray-200 hover:bg-gray-700"
              } border border-gray-700`}
            >
              Archived
            </button>
          </div>
        </div>
      </div>

      {/* Content list */}
      {allContents.length === 0 ? (
        <div className="p-6 text-center text-gray-400">
          No content found. {" "}
          <Link href="/content/new" className="text-blue-400 hover:text-blue-300">
            Create new content
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden">
          <ul className="divide-y divide-gray-800">
            {allContents.map((content) => (
              <li key={content.id} className="hover:bg-gray-800/50 transition-colors duration-200 hover-card">
                <Link href={`/content/${content.id}`} className="block">
                  <div className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-medium text-gray-100 truncate">
                        {content.title}
                      </h3>
                      <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${
                        content.status === "PUBLISHED" ? "bg-green-900/70 text-green-300 border border-green-700" :
                        content.status === "DRAFT" ? "bg-yellow-900/70 text-yellow-300 border border-yellow-700" :
                        "bg-gray-800 text-gray-300 border border-gray-700"
                      }`}>
                        {content.status}
                      </span>
                    </div>
                    
                    <div className="mt-2 flex items-center text-sm text-gray-400">
                      <span>By {content.author.firstName} {content.author.lastName}</span>
                      <span className="mx-1">•</span>
                      <span>
                        {content.publishedAt 
                          ? `Published on ${format(new Date(content.publishedAt), 'MMM d, yyyy')}`
                          : `Created on ${format(new Date(content.createdAt), 'MMM d, yyyy')}`
                        }
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          
          {/* Load more button */}
          {hasNextPage && (
            <div className="px-6 py-4 border-t border-gray-800 flex justify-center">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="px-4 py-2 border border-blue-700 rounded-md shadow-md text-sm font-medium text-blue-400 bg-gray-800 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 glow-effect"
              >
                {isFetchingNextPage ? "Loading more..." : "Load more"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}