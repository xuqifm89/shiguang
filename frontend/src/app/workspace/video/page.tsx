"use client";

import { Suspense } from "react";
import WorkspaceLayout from "@/components/workspace/WorkspaceLayout";

function VideoWorkspace() {
  return <WorkspaceLayout pageType="video-gen" />;
}

export default function VideoPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-[#0a0618] flex items-center justify-center text-white/20">加载中...</div>}>
      <VideoWorkspace />
    </Suspense>
  );
}
