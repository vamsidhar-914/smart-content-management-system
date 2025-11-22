"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Dashboard } from "~/components/layout/Dashboard";
import { api } from "~/trpc/react";

export default function DashboardPage() {
  const router = useRouter();
  
  // Check authentication status
  const { data: userData, isLoading } = api.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });
  
  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !userData?.user) {
      router.replace("/auth/login");
    }
  }, [userData, isLoading, router]);
  
  // Don't render anything if not authenticated
  if (isLoading || !userData?.user) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">Checking authentication...</h1>
      </div>
    </div>;
  }
  
  // If authenticated, render the dashboard
  return <Dashboard />;
}