import { ContentEditor } from "~/components/content/ContentEditor";
import { MainLayout } from "~/components/layout/MainLayout";

export default function NewContentPage() {
  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create New Content</h1>
          <p className="mt-1 text-sm text-gray-500">
            Create new content with automatic AI analysis
          </p>
        </div>
        <ContentEditor />
      </div>
    </MainLayout>
  );
}