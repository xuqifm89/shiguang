"use client";

import { Suspense } from "react";
import WorkspaceLayout from "@/components/workspace/WorkspaceLayout";

function ImageWorkspace() {
  return <WorkspaceLayout pageType="image-gen" />;
}

export default function ImagePage() {
  return (
    <Suspense fallback={<div className="h-screen bg-[#0a0618] flex items-center justify-center text-white/20">加载中...</div>}>
      <ImageWorkspace />
    </Suspense>
  );
}
