"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { ContentEditor } from "~/components/content/ContentEditor";
import { MainLayout } from "~/components/layout/MainLayout";
import { api } from "~/trpc/react";

export default function EditContentPage() {
  const params = useParams();
  const router = useRouter();
  const contentId = params.id as string;
  
  const [initialData, setInitialData] = useState<{
    id: string;
    title: string;
    content: string;
  } | null>(null);
  
  const { data: contentData, isLoading, error } = api.content.getById.useQuery(
    { id: contentId },
    {
      refetchOnWindowFocus: false,
    }
  );
  
  useEffect(() => {
    if (contentData) {
      setInitialData({
        id: contentData.id,
        title: contentData.title,
        content: contentData.content,
      });
    }
  }, [contentData]);
  
  const handleSuccess = (contentId: string) => {
    router.push(`/content/${contentId}`);
  };
  
  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg text-gray-600">Loading content...</div>
        </div>
      </MainLayout>
    );
  }
  
  if (error) {
    return (
      <MainLayout>
        <div className="bg-red-50 p-4 rounded-md">
          <p className="text-red-700">Error: {error.message}</p>
        </div>
      </MainLayout>
    );
  }
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Content</h1>
          <p className="mt-1 text-sm text-gray-500">
            Update your content
          </p>
        </div>
        {initialData ? (
          <ContentEditor initialData={initialData} onSuccess={handleSuccess} />
        ) : (
          <div className="bg-yellow-50 p-4 rounded-md">
            <p className="text-yellow-700">Content not found</p>
          </div>
        )}
      </div>
    </MainLayout>
  );
}