"use client";

import { Suspense } from "react";
import WorkspaceLayout from "@/components/workspace/WorkspaceLayout";

function AudioWorkspace() {
  return <WorkspaceLayout pageType="audio-gen" />;
}

export default function AudioPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-[#0a0618] flex items-center justify-center text-white/20">加载中...</div>}>
      <AudioWorkspace />
    </Suspense>
  );
}
