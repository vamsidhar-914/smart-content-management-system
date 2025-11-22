"use client";

import { useParams } from "next/navigation";
import { ContentViewer } from "~/components/content/ContentViewer";
import { MainLayout } from "~/components/layout/MainLayout";

export default function ContentViewPage() {
  const params = useParams();
  const contentId = params.id as string;

  return (
    <MainLayout>
      <ContentViewer contentId={contentId} />
    </MainLayout>
  );
}