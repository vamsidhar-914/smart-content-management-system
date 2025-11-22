"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";

interface ContentEditorProps {
  initialData?: {
    id: string;
    title: string;
    content: string;
  };
  onSuccess?: (contentId: string) => void;
}

export function ContentEditor({ initialData, onSuccess }: ContentEditorProps) {
  const router = useRouter();
  const isEditing = !!initialData;
  
  const [formData, setFormData] = useState({
    title: initialData?.title || "",
    content: initialData?.content || "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Get the create/update mutations from tRPC
  const createMutation = api.content.create.useMutation({
    onSuccess: (data) => {
      setIsLoading(false);
      if (onSuccess) {
        onSuccess(data.id);
      } else {
        router.push(`/content/${data.id}`);
      }
    },
    onError: (error) => {
      setError(error.message);
      setIsLoading(false);
    },
  });
  
  const updateMutation = api.content.update.useMutation({
    onSuccess: (data) => {
      setIsLoading(false);
      if (onSuccess) {
        onSuccess(data.id);
      } else {
        router.push(`/content/${data.id}`);
      }
    },
    onError: (error) => {
      setError(error.message);
      setIsLoading(false);
    },
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!formData.title || !formData.content) {
      setError("Title and content are required");
      return;
    }
    
    setIsLoading(true);
    setError(null);

    try {
      if (isEditing && initialData) {
        updateMutation.mutate({
          id: initialData.id,
          title: formData.title,
          content: formData.content,
        });
      } else {
        createMutation.mutate({
          title: formData.title,
          content: formData.content,
        });
      }
    } catch (err) {
      setIsLoading(false);
      setError("An unexpected error occurred. Please try again.");
    }
  };

  const handleSaveDraft = async () => {
    // Here you would implement save as draft functionality
    // For now, we'll just submit the form
    handleSubmit({ preventDefault: () => {} } as React.FormEvent);
  };

  return (
    <div className="w-full mx-auto glass rounded-xl shadow-lg p-6 border border-gray-800">
      <h2 className="text-2xl font-semibold mb-6 text-gray-200">
        {isEditing ? "Edit Content" : "Create New Content"}
      </h2>
      
      {error && (
        <div className="mb-4 p-3 bg-red-900/20 border border-red-800 text-red-400 rounded-md">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
            Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleChange}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder="Enter a title"
          />
        </div>
        
        <div>
          <label htmlFor="content" className="block text-sm font-medium text-gray-300 mb-2">
            Content
          </label>
          <textarea
            id="content"
            name="content"
            rows={12}
            value={formData.content}
            onChange={handleChange}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder="Write your content here..."
          />
          <p className="mt-1 text-xs text-gray-400">
            For content over 100 characters, AI will automatically generate a summary and extract key points.
          </p>
        </div>
        
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="py-2 px-4 border border-gray-700 rounded-lg shadow-md text-sm font-medium text-gray-300 hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          >
            Save as Draft
          </button>
          
          <button
            type="submit"
            disabled={isLoading}
            className="py-2 px-4 bg-blue-600 hover:bg-blue-700 border border-transparent rounded-lg shadow-md text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 glow-effect"
          >
            {isLoading ?
              <div className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </div>
              : isEditing ? "Update" : "Publish"
            }
          </button>
        </div>
      </form>
    </div>
  );
}