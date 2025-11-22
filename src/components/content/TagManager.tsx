"use client";

import { useState } from "react";
import { api } from "~/trpc/react";

interface Tag {
  id: string;
  name: string;
}

interface TagManagerProps {
  contentId: string;
  initialTags?: Tag[];
  onTagsUpdated?: () => void;
}

export function TagManager({ contentId, initialTags = [], onTagsUpdated }: TagManagerProps) {
  const [inputValue, setInputValue] = useState("");
  const [selectedTags, setSelectedTags] = useState<Tag[]>(initialTags);
  const [isTagListOpen, setIsTagListOpen] = useState(false);

  // Get all available tags from the API
  const {  data: allTags, isLoading: isLoadingTags } = api.tags.getTags.useQuery();

  // Mutations for adding/removing tags
  const addTagMutation = api.tags.addTagToContent.useMutation({
    onSuccess: () => {
      if (onTagsUpdated) {
        onTagsUpdated();
      }
    },
  });

  const removeTagMutation = api.tags.removeTagFromContent.useMutation({
    onSuccess: () => {
      if (onTagsUpdated) {
        onTagsUpdated();
      }
    },
  });

  const createTagMutation = api.tags.createTag.useMutation({
    onSuccess: (newTag) => {
      handleAddTag(newTag);
    },
  });

  // Filter tags based on input value
  const filteredTags = allTags?.filter((tag) => 
    tag.name.toLowerCase().includes(inputValue.toLowerCase()) &&
    !selectedTags.some((selected) => selected.id === tag.id)
  ) || [];

  const handleAddTag = (tag: Tag) => {
    setSelectedTags([...selectedTags, tag]);
    setInputValue("");
    addTagMutation.mutate({
      contentId,
      tagId: tag.id,
    });
  };

  const handleRemoveTag = (tagId: string) => {
    setSelectedTags(selectedTags.filter((tag) => tag.id !== tagId));
    removeTagMutation.mutate({
      contentId,
      tagId,
    });
  };

  const handleCreateTag = () => {
    if (inputValue.trim()) {
      createTagMutation.mutate({ name: inputValue.trim() });
    }
  };

  return (
    <div className="w-full">
      <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-1">
        Tags
      </label>
      <div className="relative">
        <div className="flex flex-wrap gap-2 p-2 border border-gray-300 rounded-md mb-2">
          {selectedTags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded"
            >
              {tag.name}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag.id)}
                className="ml-1 text-blue-600 hover:text-blue-800"
              >
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
          <input
            id="tags"
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (!isTagListOpen) {
                setIsTagListOpen(true);
              }
            }}
            onFocus={() => setIsTagListOpen(true)}
            className="grow min-w-[120px] border-none outline-none text-sm"
            placeholder="Add tags..."
          />
        </div>
        
        {isTagListOpen && (
          <div className="absolute z-10 w-full bg-white shadow-lg rounded-md border border-gray-200 mt-1 max-h-60 overflow-auto">
            {isLoadingTags ? (
              <div className="p-2 text-center text-gray-500">Loading tags...</div>
            ) : filteredTags.length > 0 ? (
              <ul>
                {filteredTags.map((tag) => (
                  <li key={tag.id}>
                    <button
                      type="button"
                      onClick={() => handleAddTag(tag)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      {tag.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-2">
                <div className="text-sm text-gray-500 mb-2">
                  No matching tags found.
                </div>
                <button
                  type="button"
                  onClick={handleCreateTag}
                  className="w-full text-left px-2 py-1 text-sm text-blue-600 hover:text-blue-800"
                >
                  Create tag: "{inputValue}"
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsTagListOpen(false)}
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          Done
        </button>
      </div>
    </div>
  );
}