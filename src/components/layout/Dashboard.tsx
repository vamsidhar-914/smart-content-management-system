"use client";

import { useState, useEffect } from "react";
import { ContentList } from "../content/ContentList";
import { api } from "~/trpc/react";
import { MainLayout } from "./MainLayout";
import { useRouter } from "next/navigation";

export function Dashboard() {
  const router = useRouter();
  const [statsTimeframe, setStatsTimeframe] = useState<"week" | "month" | "year">("month");
  
  // Check authentication status
  const { data: userData, isLoading, error } = api.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });
  
  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading) {
      if (!userData?.user) {
        console.log("Not authenticated, redirecting to login");
        router.replace("/auth/login");
      }
    }
  }, [userData, isLoading, router]);
  
  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center h-screen">
          <div className="text-2xl font-semibold">Loading...</div>
        </div>
      </MainLayout>
    );
  }
  
  // Don't render the dashboard if not authenticated
  if (!userData?.user) {
    return null; // The useEffect will handle redirection
  }

  // This would be a real implementation fetching stats from the API
  // For now, we'll just display mock data
  const mockStats = {
    totalContent: 12,
    publishedContent: 8,
    draftContent: 3,
    archivedContent: 1,
    // These would change based on the selected timeframe in a real implementation
    viewsThisPeriod: statsTimeframe === "week" ? 245 : statsTimeframe === "month" ? 1230 : 14500,
    trendsThisPeriod: {
      increase: statsTimeframe === "week" ? 5 : statsTimeframe === "month" ? 12 : 28,
    },
  };

  return (
    <MainLayout>
      <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold gradient-text">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-400">
          Welcome to your content dashboard
        </p>
      </div>

      {/* Stats section */}
      <div>
        <h2 className="text-lg font-medium text-gray-200 mb-4">Overview</h2>
        
        <div className="flex justify-end mb-4">
          <div className="inline-flex shadow-sm rounded-md">
            <button
              type="button"
              onClick={() => setStatsTimeframe("week")}
              className={`px-4 py-2 text-sm font-medium rounded-l-md ${
                statsTimeframe === "week"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              } border border-gray-300`}
            >
              Week
            </button>
            <button
              type="button"
              onClick={() => setStatsTimeframe("month")}
              className={`px-4 py-2 text-sm font-medium ${
                statsTimeframe === "month"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              } border-t border-b border-gray-300`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setStatsTimeframe("year")}
              className={`px-4 py-2 text-sm font-medium rounded-r-md ${
                statsTimeframe === "year"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              } border border-gray-300`}
            >
              Year
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass hover-card overflow-hidden shadow-lg rounded-lg border border-gray-800">
            <div className="p-5">
              <div className="flex items-center">
                <div className="shrink-0 bg-blue-500 rounded-md p-3">
                  <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dt className="text-sm font-medium text-gray-400 truncate">Total Content</dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-white">{mockStats.totalContent}</div>
                  </dd>
                </div>
              </div>
            </div>
          </div>
          
          <div className="glass hover-card overflow-hidden shadow-lg rounded-lg border border-gray-800">
            <div className="p-5">
              <div className="flex items-center">
                <div className="shrink-0 bg-green-500 rounded-md p-3">
                  <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dt className="text-sm font-medium text-gray-400 truncate">Published</dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-white">{mockStats.publishedContent}</div>
                  </dd>
                </div>
              </div>
            </div>
          </div>
          
          <div className="glass hover-card overflow-hidden shadow-lg rounded-lg border border-gray-800">
            <div className="p-5">
              <div className="flex items-center">
                <div className="shrink-0 bg-yellow-500 rounded-md p-3">
                  <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dt className="text-sm font-medium text-gray-400 truncate">Views</dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-white">{mockStats.viewsThisPeriod}</div>
                    <div className="ml-2 flex items-baseline text-sm font-semibold text-green-600">
                      <svg className="self-center shrink-0 h-5 w-5 text-green-500" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                        <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                      </svg>
                      <span className="sr-only">Increased by</span>
                      {mockStats.trendsThisPeriod.increase}%
                    </div>
                  </dd>
                </div>
              </div>
            </div>
          </div>
          
          <div className="glass hover-card overflow-hidden shadow-lg rounded-lg border border-gray-800">
            <div className="p-5">
              <div className="flex items-center">
                <div className="shrink-0 bg-red-500 rounded-md p-3">
                  <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dt className="text-sm font-medium text-gray-400 truncate">Drafts</dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-white">{mockStats.draftContent}</div>
                  </dd>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent content */}
      <div className="space-y-4">
        <h2 className="text-lg font-medium text-gray-200">Your Content</h2>
        <ContentList />
      </div>
      </div>
    </MainLayout>
  );
}