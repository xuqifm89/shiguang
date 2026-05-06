"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Feather, Library, Zap, Send, Plus, X, ChevronLeft, ChevronRight,
  ChevronDown, ChevronRight as ChevronRightIcon, Trash2, Save, Copy,
  Check, RefreshCw, Download, Search, FileText, Image, Music, Video,
  Layers, Sparkles, FolderOpen, Folder, File, FolderClosed,
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen,
  GitBranch, ArrowRight, Paperclip, Mic, Play, Pause, Settings,
  MoreVertical, Pencil, FolderPlus, FilePlus, MessageSquare, Cpu
} from "lucide-react";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";
import { api } from "@/lib/api";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

interface Skill {
  skill_id: string; name: string; category: string; description: string;
  version: string; model_preference: string; default_params: any;
  input_schema: any; output_schema: any; output_type: string;
}

interface AssetItem {
  id: string; title: string; asset_type: string; content: string | null;
  file_url?: string; tags: string[]; source: string; created_at: string;
  parent_asset_id?: string | null;
}

interface WorkflowStep {
  id: string; step_name: string; step_order: number; folder_type: string;
  page_type: string; status: string;
}

interface ProjectInfo {
  id: string; title: string; description: string | null; project_type: string; status: string;
}

interface HistoryRecord {
  id: string; prompt: string; output: string; skill_name?: string;
  created_at: string; asset_type: string;
}

type PageType = "single-text" | "multi-text" | "prompt-gen" | "image-gen" | "audio-gen" | "video-gen" | "music-gen" | "digital-human";

const PAGE_CONFIG: Record<PageType, { label: string; icon: any; color: string; assetType: string; description: string }> = {
  "single-text": { label: "单篇文案生成", icon: Feather, color: "#f9a8d4", assetType: "text", description: "生成单篇文案内容" },
  "multi-text": { label: "拆解生成多篇文案", icon: Layers, color: "#f9a8d4", assetType: "text", description: "将内容拆解为多篇文案" },
  "prompt-gen": { label: "提示词生成", icon: Sparkles, color: "#c4b5fd", assetType: "text", description: "生成音画提示词" },
  "image-gen": { label: "图片生成", icon: Image, color: "#a78bfa", assetType: "image", description: "AI 图片创作" },
  "audio-gen": { label: "音频生成", icon: Music, color: "#34d399", assetType: "audio", description: "AI 音频创作" },
  "video-gen": { label: "视频生成", icon: Video, color: "#fbbf24", assetType: "video", description: "AI 视频创作" },
  "music-gen": { label: "音乐生成", icon: Music, color: "#34d399", assetType: "audio", description: "AI 音乐创作" },
  "digital-human": { label: "数字人生成", icon: Video, color: "#fbbf24", assetType: "video", description: "AI 数字人视频合成" },
};

const MODEL_OPTIONS = [
  { group: "OpenAI", models: [
    { value: "gpt-4o", label: "GPT-4o" },
    { value: "gpt-4o-mini", label: "GPT-4o Mini" },
    { value: "gpt-4-turbo", label: "GPT-4 Turbo" },
    { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
  ]},
  { group: "Anthropic", models: [
    { value: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    { value: "claude-3-opus-20240229", label: "Claude 3 Opus" },
    { value: "claude-3-haiku-20240307", label: "Claude 3 Haiku" },
  ]},
  { group: "国产模型", models: [
    { value: "deepseek-chat", label: "DeepSeek Chat" },
    { value: "deepseek-reasoner", label: "DeepSeek R1" },
    { value: "qwen-max", label: "通义千问 Max" },
    { value: "qwen-plus", label: "通义千问 Plus" },
    { value: "glm-4", label: "智谱 GLM-4" },
  ]},
  { group: "图像模型", models: [
    { value: "dall-e-3", label: "DALL-E 3" },
    { value: "stable-diffusion-xl", label: "SD XL" },
  ]},
];

const FOLDER_CONFIG: Record<string, { icon: any; color: string; label: string; assetType: string }> = {
  "文档": { icon: FileText, color: "#f9a8d4", label: "文档", assetType: "text" },
  "图片": { icon: Image, color: "#a78bfa", label: "图片", assetType: "image" },
  "音频": { icon: Music, color: "#34d399", label: "音频", assetType: "audio" },
  "视频": { icon: Video, color: "#fbbf24", label: "视频", assetType: "video" },
};

const ASSET_TYPE_FOLDER: Record<string, string> = { text: "文档", image: "图片", audio: "音频", video: "视频" };

interface WorkspaceLayoutProps {
  pageType: PageType;
}

export default function WorkspaceLayout({ pageType }: WorkspaceLayoutProps) {
  const searchParams = useSearchParams();
  const projectId = searchParams.get("project");
  const stepId = searchParams.get("step");
  const mode = searchParams.get("mode");
  const isEmbed = searchParams.get("embed") === "1";
  const leftParam = searchParams.get("left");
  const rightParam = searchParams.get("right");

  const effectivePageType: PageType = (() => {
    if (mode === "multi") return "multi-text";
    if (mode === "prompt") return "prompt-gen";
    if (mode === "music") return "music-gen";
    if (mode === "digital-human") return "digital-human";
    return pageType;
  })();
  const config = PAGE_CONFIG[effectivePageType];
  const PageIcon = config.icon;

  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [projectSteps, setProjectSteps] = useState<WorkflowStep[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<AssetItem | null>(null);
  const [editContent, setEditContent] = useState("");
  const [leftPanelOpen, setLeftPanelOpen] = useState(leftParam !== "0");
  const [rightPanelOpen, setRightPanelOpen] = useState(rightParam !== "0");
  const [promptText, setPromptText] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; target: string; folder?: string; assetId?: string } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [showParams, setShowParams] = useState(false);
  const [showSkillPicker, setShowSkillPicker] = useState(false);
  const [paramSize, setParamSize] = useState("1:1");
  const [paramQuality, setParamQuality] = useState("standard");
  const [selectedModel, setSelectedModel] = useState("gpt-4o-mini");
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeFolders, setActiveFolders] = useState<string[]>([]);
  const [leftWidth, setLeftWidth] = useState(240);
  const [rightWidth, setRightWidth] = useState(320);
  const [openAssets, setOpenAssets] = useState<AssetItem[]>([]);

  const dropRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mdCommandsRef = useRef<any[]>([]);
  const mdExtraCommandsRef = useRef<any[]>([]);

  useEffect(() => {
    import("@uiw/react-md-editor").then(mod => {
      const cmds = mod.getCommands ? mod.getCommands() : [];
      const extra = mod.getExtraCommands ? mod.getExtraCommands() : [];
      mdCommandsRef.current = cmds.filter((c: any) => !["codeEdit", "codeLive", "codePreview"].includes(c.name));
      mdExtraCommandsRef.current = extra.filter((c: any) => !["codeEdit", "codeLive", "codePreview", "fullscreen"].includes(c.name));
    });
  }, []);
  const isProjectMode = !!projectId;
  const panelBorder = "rgba(255, 100, 150, 0.2)";

  const handleLeftResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = leftWidth;
    const onMove = (ev: MouseEvent) => {
      const delta = ev.clientX - startX;
      const newW = Math.max(160, Math.min(400, startWidth + delta));
      setLeftWidth(newW);
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, [leftWidth]);

  const handleRightResize = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = rightWidth;
    const onMove = (ev: MouseEvent) => {
      const delta = startX - ev.clientX;
      const newW = Math.max(200, Math.min(500, startWidth + delta));
      setRightWidth(newW);
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, [rightWidth]);

  useEffect(() => {
    api.skills.list().then(setSkills);
    if (projectId) {
      api.projects.get(projectId).then(setProject);
      api.workflows.getProjectSteps(projectId).then(setProjectSteps);
    }
    refreshAssets();
  }, [projectId]);

  useEffect(() => {
    const allFolders = ["文档", "图片", "音频", "视频"];
    if (projectSteps.length > 0) {
      const stepFolders = [...new Set(projectSteps.map(s => s.folder_type))];
      const merged = [...new Set([...allFolders, ...stepFolders])];
      setActiveFolders(merged);
      setExpandedFolders(new Set(merged));
    } else {
      setActiveFolders(allFolders);
      setExpandedFolders(new Set(allFolders));
    }
  }, [projectSteps]);

  useEffect(() => {
    if (selectedAsset && selectedAsset.asset_type === "text") {
      setEditContent(selectedAsset.content || "");
    }
  }, [selectedAsset]);

  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const refreshAssets = async () => {
    const params: Record<string, string> = { limit: "100" };
    if (projectId) {
      params.project_id = projectId;
    }
    const allAssets = await api.assets.list(params);
    setAssets(allAssets);
  };

  const getFolderAssets = (folder: string) => {
    const assetType = FOLDER_CONFIG[folder]?.assetType || "text";
    return assets.filter(a => {
      if (a.asset_type === assetType) return true;
      if (a.asset_type === "file" && a.tags && a.tags.includes(`folder:${folder}`)) return true;
      return false;
    });
  };

  const handleContextMenu = (e: React.MouseEvent, target: string, folder?: string, assetId?: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, target, folder, assetId });
  };

  const handleCreateDocument = async (folder: string, name?: string) => {
    const docName = name || `新文档 ${new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`;
    const tags = projectId ? [`project:${projectId}`, "markdown"] : ["markdown"];
    try {
      await api.assets.create({
        title: docName, content: `# ${docName}\n\n`, asset_type: "text",
        source: "user_created", tags,
        project_id: projectId || undefined,
      });
      await refreshAssets();
    } catch (e: any) {
      alert("创建文档失败: " + e.message);
    }
    setContextMenu(null);
  };

  const handleCreateSubFolder = async (parentFolder: string) => {
    const folderName = `新文件夹 ${new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`;
    try {
      await api.assets.create({
        title: folderName, content: null, asset_type: "file",
        source: "user_created", tags: [`project:${projectId}`, `folder:${parentFolder}`],
        project_id: projectId || undefined,
      });
      await refreshAssets();
    } catch (e: any) {
      alert("创建文件夹失败: " + e.message);
    }
    setContextMenu(null);
  };

  const handleRename = async (assetId: string) => {
    if (!renameValue.trim()) { setRenamingId(null); return; }
    try {
      await api.assets.update(assetId, { title: renameValue });
    } catch (e: any) {
      alert(e.message || "重命名失败");
    }
    setRenamingId(null);
    refreshAssets();
    if (selectedAsset?.id === assetId) {
      setSelectedAsset(prev => prev ? { ...prev, title: renameValue } : null);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm("确定删除此文件？")) return;
    try {
      await api.assets.delete(assetId);
    } catch (e: any) {
      alert(e.message || "删除失败");
    }
    if (selectedAsset?.id === assetId) setSelectedAsset(null);
    refreshAssets();
    setContextMenu(null);
  };

  const handleSaveDocument = async () => {
    if (!selectedAsset) return;
    setSaving(true);
    try {
      await api.assets.update(selectedAsset.id, { content: editContent });
    } catch {}
    setSaving(false);
    refreshAssets();
  };

  const handleGenerate = async () => {
    if (!promptText && !activeSkill) return;
    setLoading(true);
    try {
      let result: any;
      if (activeSkill) {
        result = await api.skills.invoke({
          skill_id: activeSkill.skill_id,
          variables: { source_text: promptText, creative_idea: promptText, topic: promptText },
          input_asset_ids: [],
          project_id: projectId || undefined,
        });
      } else {
        result = await api.ai.generate({
          model: selectedModel,
          prompt: promptText,
          project_id: projectId || undefined,
        });
      }
      const output = result.output || result.result || `[任务已提交] ${result.task_id || "处理中..."}`;
      setHistory(prev => [{
        id: Date.now().toString(), prompt: promptText, output,
        skill_name: activeSkill?.name, created_at: new Date().toISOString(),
        asset_type: config.assetType,
      }, ...prev]);
      setPromptText("");
    } catch (e: any) {
      setHistory(prev => [{
        id: Date.now().toString(), prompt: promptText, output: `错误: ${e.message}`,
        created_at: new Date().toISOString(), asset_type: config.assetType,
      }, ...prev]);
    } finally { setLoading(false); }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) setAttachments(prev => [...prev, ...files]);
  };

  const handleFileSelect = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = "image/*,audio/*,video/*";
    input.onchange = (e: any) => {
      const files = Array.from(e.target.files || []) as File[];
      if (files.length > 0) setAttachments(prev => [...prev, ...files]);
    };
    input.click();
  };

  const toggleFolder = (folder: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      next.has(folder) ? next.delete(folder) : next.add(folder);
      return next;
    });
  };

  const openAssetInTab = (asset: AssetItem) => {
    if (asset.asset_type === "file") return;
    setSelectedAsset(asset);
    if (asset.asset_type === "text") setEditContent(asset.content || "");
    setOpenAssets(prev => {
      if (prev.some(a => a.id === asset.id)) return prev;
      return [...prev, asset];
    });
  };

  const closeAssetTab = (assetId: string) => {
    setOpenAssets(prev => {
      const next = prev.filter(a => a.id !== assetId);
      if (selectedAsset?.id === assetId) {
        if (next.length > 0) {
          const newActive = next[next.length - 1];
          setSelectedAsset(newActive);
          if (newActive.asset_type === "text") setEditContent(newActive.content || "");
        } else {
          setSelectedAsset(null);
        }
      }
      return next;
    });
  };

  const groupedSkills = skills.reduce<Record<string, Skill[]>>((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s);
    return acc;
  }, {});
  const categoryLabels: Record<string, string> = { creative: "创意深化", text: "文字处理", image: "图像创作" };

  const sizeOptions = ["1:1", "4:3", "3:4", "16:9", "9:16", "2:3", "3:2"];
  const qualityOptions = [{ value: "standard", label: "标准" }, { value: "hd", label: "高清" }, { value: "ultra", label: "超清" }];

  return (
    <>
      {!isEmbed && <ParticleCanvas />}
      {!isEmbed && (
        <div className="glow-orb orb1" style={{ position: "fixed", width: "35vw", height: "35vw", top: "-10vh", left: "-8vw", background: "radial-gradient(circle, #ff4d7a, #a13e8a)", opacity: 0.15, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />
      )}
      {!isEmbed && (
        <div className="glow-orb orb2" style={{ position: "fixed", width: "40vw", height: "40vw", bottom: "-10vh", right: "-8vw", background: "radial-gradient(circle, #b5418c, #5f2b77)", opacity: 0.12, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />
      )}

      <div className={`h-screen flex flex-col relative z-[2] text-white ${isEmbed ? "" : ""}`}>
        {!isEmbed && (
          <header className="h-11 flex items-center justify-between px-4 shrink-0" style={{ background: "rgba(10, 6, 24, 0.75)", backdropFilter: "blur(16px)", borderBottom: "1px solid rgba(255, 100, 150, 0.15)" }}>
            <div className="flex items-center gap-3">
              <Link href="/" className="text-sm font-bold" style={{ background: "linear-gradient(to right, #f472b6, #a78bfa)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>拾光引擎</Link>
              <span className="text-white/10">|</span>
              <span className="text-xs flex items-center gap-1" style={{ color: config.color }}><PageIcon className="w-3 h-3" /> {config.label}</span>
              {isProjectMode && project && (<><span className="text-white/10">|</span><Link href="/projects" className="text-xs text-white/40 hover:text-white/70 transition-colors flex items-center gap-1"><FolderOpen className="w-3 h-3" /> {project.title}</Link></>)}
            </div>
            <div className="flex items-center gap-1">
              <Link href="/projects" className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-white/40 hover:text-white/80 hover:bg-white/5 transition-colors"><FolderOpen className="w-3 h-3" /> 项目</Link>
              <Link href="/assets" className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-white/40 hover:text-white/80 hover:bg-white/5 transition-colors"><Library className="w-3 h-3" /> 资产</Link>
              <Link href="/skills" className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-white/40 hover:text-white/80 hover:bg-white/5 transition-colors"><Zap className="w-3 h-3" /> 技能</Link>
              <button onClick={() => setLeftPanelOpen(!leftPanelOpen)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/70 transition-colors ml-1">{leftPanelOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}</button>
              <button onClick={() => setRightPanelOpen(!rightPanelOpen)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white/70 transition-colors">{rightPanelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}</button>
            </div>
          </header>
        )}

        {isProjectMode && !isEmbed && project && projectSteps.length > 0 && (
          <div className="px-4 py-1.5 shrink-0 flex items-center gap-1 overflow-x-auto" style={{ background: "rgba(10, 6, 24, 0.4)", borderBottom: `1px solid ${panelBorder}` }}>
            {projectSteps.map((step, i) => {
              const isCurrent = step.id === stepId;
              const stepColor = step.status === "completed" ? "#4ade80" : step.status === "in_progress" ? "#60a5fa" : "#94a3b8";
              return (
                <div key={step.id} className="flex items-center shrink-0">
                  <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${isCurrent ? "font-medium" : ""}`}
                    style={{ background: isCurrent ? `${config.color}15` : "transparent", border: `1px solid ${isCurrent ? `${config.color}30` : "transparent"}`, color: isCurrent ? config.color : stepColor }}>
                    {step.status === "completed" ? <Check className="w-2.5 h-2.5" /> : <span className="w-3 text-center">{step.step_order}</span>}
                    {step.step_name}
                  </span>
                  {i < projectSteps.length - 1 && <ChevronRightIcon className="w-3 h-3 text-white/8 mx-0.5 shrink-0" />}
                </div>
              );
            })}
          </div>
        )}

        <div className="flex-1 flex min-h-0" ref={containerRef}>
          {leftPanelOpen && (
            <aside className="flex flex-col shrink-0" style={{ width: leftWidth, background: "rgba(12, 8, 28, 0.7)", backdropFilter: "blur(12px)" }}>
              <div className="p-2 flex items-center justify-between" style={{ borderBottom: `1px solid ${panelBorder}` }}>
                <span className="text-xs font-semibold text-white/50 flex items-center gap-1"><FolderOpen className="w-3 h-3 text-pink-400" /> 文件目录</span>
              </div>
              <div className="flex-1 overflow-y-auto p-1.5">
                {activeFolders.map(folder => {
                  const fc = FOLDER_CONFIG[folder] || FOLDER_CONFIG["文档"];
                  const FolderIcon = fc.icon;
                  const isExpanded = expandedFolders.has(folder);
                  const folderAssets = getFolderAssets(folder);
                  return (
                    <div key={folder} className="mb-0.5">
                      <div className="flex items-center group">
                        <button onClick={() => toggleFolder(folder)} className="flex-1 flex items-center gap-1.5 px-1.5 py-1.5 rounded text-sm hover:bg-white/[0.03] transition-colors">
                          {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-white/20" /> : <ChevronRightIcon className="w-3.5 h-3.5 text-white/20" />}
                          <FolderIcon className="w-4 h-4 shrink-0" style={{ color: fc.color }} />
                          <span className="text-white/60 flex-1">{folder}</span>
                          <span className="text-xs text-white/15">{folderAssets.length}</span>
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleCreateSubFolder(folder); }} className="p-1 rounded hover:bg-white/10 text-white/20 hover:text-white/70 transition-all" title="新建子文件夹">
                          <FolderPlus className="w-3.5 h-3.5" />
                        </button>
                        {folder === "文档" && (
                          <button onClick={(e) => { e.stopPropagation(); handleCreateDocument(folder); }} className="p-1 rounded hover:bg-white/10 text-white/20 hover:text-white/70 transition-all" title="新建文档">
                            <FilePlus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {isExpanded && (
                        <div className="ml-4 space-y-0.5 mt-0.5">
                          {folderAssets.map(a => {
                            const isSubFolder = a.asset_type === "file";
                            const AIcon = isSubFolder ? FolderClosed : ({ text: FileText, image: Image, audio: Music, video: Video }[a.asset_type] || FileText);
                            const isSelected = selectedAsset?.id === a.id;
                            const isRenaming = renamingId === a.id;
                            return (
                              <div key={a.id}
                                className={`flex items-center gap-1.5 px-2 py-1 rounded text-sm cursor-pointer transition-colors ${isSelected ? "bg-white/[0.06]" : "hover:bg-white/[0.02]"}`}
                                onClick={() => { if (!isRenaming && !isSubFolder) openAssetInTab(a); }}
                                onContextMenu={(e) => handleContextMenu(e, "asset", folder, a.id)}
                              >
                                <AIcon className="w-3.5 h-3.5 text-white/25 shrink-0" />
                                {isRenaming ? (
                                  <input value={renameValue} onChange={e => setRenameValue(e.target.value)}
                                    className="flex-1 bg-transparent text-white/70 outline-none border-b border-purple-500/50 text-sm px-0.5"
                                    autoFocus onKeyDown={e => { if (e.key === "Enter") handleRename(a.id); if (e.key === "Escape") setRenamingId(null); }}
                                    onBlur={() => handleRename(a.id)}
                                    onClick={e => e.stopPropagation()}
                                  />
                                ) : (
                                  <span className="truncate text-white/55 flex-1">{a.title}</span>
                                )}
                              </div>
                            );
                          })}
                          {folderAssets.length === 0 && (
                            <div className="px-2 py-1 text-xs text-white/15 italic">空文件夹</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </aside>
          )}

          {leftPanelOpen && (
            <div
              onMouseDown={handleLeftResize}
              className="w-1 shrink-0 cursor-col-resize hover:bg-white/10 active:bg-white/15 transition-colors"
              style={{ background: panelBorder }}
            />
          )}

          <main className="flex-1 flex flex-col min-w-0" style={{ background: "rgba(10, 6, 24, 0.35)" }}>
            {openAssets.length > 0 ? (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center shrink-0 overflow-x-auto" style={{ borderBottom: `1px solid ${panelBorder}`, background: "rgba(10, 6, 24, 0.5)" }}>
                  {openAssets.map((asset, idx) => {
                    const isActive = selectedAsset?.id === asset.id;
                    const AIcon = { text: FileText, image: Image, audio: Music, video: Video }[asset.asset_type] || FileText;
                    return (
                      <div key={asset.id}
                        className={`flex items-center gap-1 px-2.5 py-1.5 text-xs cursor-pointer border-b-2 shrink-0 transition-colors ${isActive ? "border-b-white/30 text-white/80" : "border-b-transparent text-white/35 hover:text-white/55"}`}
                        style={{ background: isActive ? "rgba(255,255,255,0.04)" : "transparent" }}
                        onClick={() => { setSelectedAsset(asset); if (asset.asset_type === "text") setEditContent(asset.content || ""); }}
                      >
                        <AIcon className="w-3 h-3 shrink-0" style={{ color: isActive ? config.color : undefined }} />
                        <span className="truncate max-w-[100px]">{asset.title}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); closeAssetTab(asset.id); }}
                          className="p-0.5 rounded hover:bg-white/10 text-white/20 hover:text-white/60 transition-colors ml-0.5"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    );
                  })}
                  {selectedAsset && selectedAsset.asset_type === "text" && saving && <span className="text-[10px] text-white/20 ml-2">保存中...</span>}
                  <div className="flex-1" />
                  {selectedAsset && selectedAsset.asset_type === "text" && (
                    <button onClick={handleSaveDocument} className="flex items-center gap-1 px-2 py-0.5 mr-2 rounded text-[10px] text-white/40 hover:text-white/70 hover:bg-white/5 transition-colors">
                      <Save className="w-3 h-3" /> 保存
                    </button>
                  )}
                </div>
                <div className="flex-1 min-h-0 overflow-hidden">
                  {selectedAsset && selectedAsset.asset_type === "text" ? (
                    <div className="h-full" data-color-mode="dark">
                      <MDEditor value={editContent} onChange={v => setEditContent(v || "")} height="100%" preview="edit" commands={mdCommandsRef.current} extraCommands={mdExtraCommandsRef.current} />
                    </div>
                  ) : selectedAsset && selectedAsset.asset_type === "image" ? (
                    <div className="h-full flex items-center justify-center p-4">
                      {selectedAsset.file_url ? (
                        <img src={selectedAsset.file_url} alt={selectedAsset.title} className="max-w-full max-h-full object-contain rounded-lg" />
                      ) : (
                        <div className="text-center text-white/15"><Image className="w-12 h-12 mx-auto mb-2 opacity-25" /><p className="text-xs">图片预览</p></div>
                      )}
                    </div>
                  ) : selectedAsset && selectedAsset.asset_type === "audio" ? (
                    <div className="h-full flex items-center justify-center p-4">
                      <div className="text-center w-full max-w-md">
                        <Music className="w-12 h-12 mx-auto mb-3 text-white/15" />
                        <p className="text-xs text-white/40 mb-3">{selectedAsset.title}</p>
                        {selectedAsset.file_url ? (
                          <audio controls className="w-full" src={selectedAsset.file_url} />
                        ) : (
                          <p className="text-xs text-white/15">音频文件</p>
                        )}
                      </div>
                    </div>
                  ) : selectedAsset ? (
                    <div className="h-full flex items-center justify-center p-4">
                      <div className="text-center w-full max-w-lg">
                        <Video className="w-12 h-12 mx-auto mb-3 text-white/15" />
                        <p className="text-xs text-white/40 mb-3">{selectedAsset.title}</p>
                        {selectedAsset.file_url ? (
                          <video controls className="w-full rounded-lg" src={selectedAsset.file_url} />
                        ) : (
                          <p className="text-xs text-white/15">视频文件</p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-white/12">
                <div className="text-center">
                  <PageIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">{config.description}</p>
                  <p className="text-xs mt-1 text-white/8">从左侧选择文件预览编辑，或在右侧AI生成器中创作</p>
                </div>
              </div>
            )}
          </main>

          {rightPanelOpen && (
            <div
              onMouseDown={handleRightResize}
              className="w-1 shrink-0 cursor-col-resize hover:bg-white/10 active:bg-white/15 transition-colors"
              style={{ background: panelBorder }}
            />
          )}

          {rightPanelOpen && (
            <aside className="flex flex-col shrink-0" style={{ width: rightWidth, background: "rgba(12, 8, 28, 0.7)", backdropFilter: "blur(12px)" }}>
              <div className="p-2 flex items-center justify-between" style={{ borderBottom: `1px solid ${panelBorder}` }}>
                <span className="text-xs font-semibold text-white/50 flex items-center gap-1"><Sparkles className="w-3 h-3 text-purple-400" /> AI 生成器</span>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                {history.length === 0 ? (
                  <div className="flex items-center justify-center h-32 text-white/8 text-xs">
                    <div className="text-center"><MessageSquare className="w-6 h-6 mx-auto mb-2 opacity-25" /><p>历史记录将显示在此</p></div>
                  </div>
                ) : (
                  history.map(record => (
                    <div key={record.id} className="rounded-lg p-2.5" style={{ background: "rgba(20, 12, 36, 0.4)", border: `1px solid ${panelBorder}` }}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="text-[10px] text-white/20">{new Date(record.created_at).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</span>
                        {record.skill_name && <span className="px-1 py-0 rounded text-[10px]" style={{ background: "rgba(167, 139, 250, 0.12)", color: "#a78bfa" }}>{record.skill_name}</span>}
                      </div>
                      {record.prompt && <p className="text-[10px] text-white/25 mb-1 truncate">→ {record.prompt}</p>}
                      <pre className="text-xs text-white/55 whitespace-pre-wrap leading-relaxed max-h-32 overflow-y-auto">{record.output}</pre>
                      <div className="flex items-center gap-1 mt-1.5">
                        <button onClick={() => { navigator.clipboard.writeText(record.output); }} className="p-0.5 rounded hover:bg-white/5 text-white/15 hover:text-white/40"><Copy className="w-3 h-3" /></button>
                        <button onClick={async () => {
                          const title = `AI输出 - ${new Date().toLocaleTimeString("zh-CN")}`;
                          await api.assets.create({
                            title, content: record.output, asset_type: record.asset_type,
                            source: "ai_generated", tags: ["ai_generated", ...(projectId ? [`project:${projectId}`] : [])],
                            project_id: projectId || undefined,
                          });
                          refreshAssets();
                        }} className="p-0.5 rounded hover:bg-white/5 text-white/15 hover:text-white/40"><Save className="w-3 h-3" /></button>
                        <button onClick={() => setPromptText(record.output)} className="p-0.5 rounded hover:bg-white/5 text-white/15 hover:text-white/40"><RefreshCw className="w-3 h-3" /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="shrink-0 p-2.5" style={{ background: "rgba(10, 6, 24, 0.5)", borderTop: `1px solid ${panelBorder}` }}>
                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {attachments.map((file, i) => (
                      <span key={i} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px]" style={{ background: "rgba(167, 139, 250, 0.1)", color: "#a78bfa" }}>
                        {file.type.startsWith("image") ? <Image className="w-2.5 h-2.5" /> : file.type.startsWith("audio") ? <Music className="w-2.5 h-2.5" /> : <Video className="w-2.5 h-2.5" />}
                        {file.name.slice(0, 12)}
                        <button onClick={() => setAttachments(prev => prev.filter((_, j) => j !== i))} className="hover:text-white"><X className="w-2.5 h-2.5" /></button>
                      </span>
                    ))}
                  </div>
                )}

                <div
                  ref={dropRef}
                  onDrop={handleDrop}
                  onDragOver={e => e.preventDefault()}
                  className="relative"
                >
                  <textarea
                    value={promptText}
                    onChange={e => setPromptText(e.target.value)}
                    placeholder="输入创作提示词..."
                    rows={3}
                    className="w-full rounded-lg px-2.5 py-2 text-xs text-white placeholder-white/15 resize-none focus:outline-none"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}
                  />
                </div>

                <div className="relative mt-1.5">
                  <button
                    onClick={() => setShowModelPicker(!showModelPicker)}
                    className="flex items-center gap-1.5 w-full px-2.5 py-1.5 rounded-lg text-xs text-white/50 hover:text-white/70 transition-colors"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
                  >
                    <Cpu className="w-3.5 h-3.5 text-purple-400" />
                    <span className="flex-1 text-left truncate">{MODEL_OPTIONS.flatMap(g => g.models).find(m => m.value === selectedModel)?.label || selectedModel}</span>
                    <ChevronDown className="w-3 h-3 text-white/20" />
                  </button>
                  {showModelPicker && (
                    <div className="absolute bottom-full left-0 right-0 mb-1 rounded-lg overflow-hidden z-50" style={{ background: "rgba(16, 10, 32, 0.98)", border: `1px solid ${panelBorder}`, backdropFilter: "blur(16px)" }}>
                      <div className="p-1.5">
                        <p className="text-[10px] text-white/20 px-1.5 py-1 uppercase tracking-wider">选择大模型</p>
                        {MODEL_OPTIONS.map((group: { group: string; models: { value: string; label: string }[] }) => (
                          <div key={group.group}>
                            <p className="text-[10px] text-white/15 px-1.5 py-0.5 mt-1">{group.group}</p>
                            {group.models.map((m: { value: string; label: string }) => (
                              <button
                                key={m.value}
                                onClick={() => { setSelectedModel(m.value); setShowModelPicker(false); }}
                                className={`flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs transition-colors ${selectedModel === m.value ? "text-white" : "text-white/40 hover:text-white/70"}`}
                                style={{ background: selectedModel === m.value ? `${config.color}15` : "transparent" }}
                              >
                                <Cpu className="w-3 h-3 shrink-0" style={{ color: selectedModel === m.value ? config.color : undefined }} />
                                <span className="flex-1 text-left">{m.label}</span>
                                {selectedModel === m.value && <Check className="w-3 h-3" style={{ color: config.color }} />}
                              </button>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 mt-1.5">
                  <button onClick={handleFileSelect} className="p-1.5 rounded-lg hover:bg-white/5 text-white/20 hover:text-white/50 transition-colors" title="添加附件"><Paperclip className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setShowParams(!showParams)} className={`p-1.5 rounded-lg transition-colors ${showParams ? "bg-white/5 text-white/50" : "hover:bg-white/5 text-white/20 hover:text-white/50"}`} title="参数设置"><Settings className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setShowSkillPicker(!showSkillPicker)} className={`p-1.5 rounded-lg transition-colors ${showSkillPicker ? "bg-white/5 text-white/50" : "hover:bg-white/5 text-white/20 hover:text-white/50"}`} title="技能选择"><Zap className="w-3.5 h-3.5" /></button>
                  <div className="flex-1" />
                  <button
                    onClick={handleGenerate}
                    disabled={loading || (!promptText && !activeSkill)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium disabled:opacity-25 disabled:cursor-not-allowed transition-all"
                    style={{ background: `linear-gradient(135deg, ${config.color}85, ${config.color}65)`, border: `1px solid ${config.color}50`, color: "#fff" }}
                  >
                    {loading ? <><RefreshCw className="w-3 h-3 animate-spin" /> 生成中</> : <><Send className="w-3 h-3" /> 生成</>}
                  </button>
                </div>

                {showParams && (
                  <div className="mt-2 p-2 rounded-lg space-y-2" style={{ background: "rgba(20,12,36,0.5)", border: `1px solid ${panelBorder}` }}>
                    <div>
                      <label className="text-[10px] text-white/30 block mb-0.5">画面比例</label>
                      <div className="flex flex-wrap gap-1">
                        {sizeOptions.map(s => (
                          <button key={s} onClick={() => setParamSize(s)}
                            className={`px-1.5 py-0.5 rounded text-[10px] ${paramSize === s ? "text-white" : "text-white/30"}`}
                            style={{ background: paramSize === s ? `${config.color}20` : "rgba(255,255,255,0.03)", border: `1px solid ${paramSize === s ? `${config.color}40` : "rgba(255,255,255,0.06)"}` }}
                          >{s}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-white/30 block mb-0.5">清晰度</label>
                      <div className="flex gap-1">
                        {qualityOptions.map(q => (
                          <button key={q.value} onClick={() => setParamQuality(q.value)}
                            className={`px-2 py-0.5 rounded text-[10px] ${paramQuality === q.value ? "text-white" : "text-white/30"}`}
                            style={{ background: paramQuality === q.value ? `${config.color}20` : "rgba(255,255,255,0.03)", border: `1px solid ${paramQuality === q.value ? `${config.color}40` : "rgba(255,255,255,0.06)"}` }}
                          >{q.label}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {showSkillPicker && (
                  <div className="mt-2 p-2 rounded-lg max-h-40 overflow-y-auto" style={{ background: "rgba(20,12,36,0.5)", border: `1px solid ${panelBorder}` }}>
                    {Object.entries(groupedSkills).map(([category, categorySkills]) => (
                      <div key={category}>
                        <div className="px-1 py-0.5 text-[10px] text-white/15 uppercase font-medium">{categoryLabels[category] || category}</div>
                        {categorySkills.map(skill => (
                          <button key={skill.skill_id} onClick={() => { setActiveSkill(activeSkill?.skill_id === skill.skill_id ? null : skill); setShowSkillPicker(false); }}
                            className="w-full text-left px-1.5 py-1 rounded text-xs transition-colors"
                            style={{ background: activeSkill?.skill_id === skill.skill_id ? `${config.color}10` : "transparent", borderLeft: activeSkill?.skill_id === skill.skill_id ? `2px solid ${config.color}` : "2px solid transparent" }}
                          >
                            <span className="text-white/60">{skill.name}</span>
                            <span className="text-[10px] text-white/15 ml-1">{skill.model_preference}</span>
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {activeSkill && (
                  <div className="mt-1.5 flex items-center gap-1 px-1.5 py-1 rounded-lg" style={{ background: `${config.color}08`, border: `1px solid ${config.color}20` }}>
                    <Zap className="w-3 h-3" style={{ color: config.color }} />
                    <span className="text-[10px] text-white/50 flex-1">{activeSkill.name}</span>
                    <button onClick={() => setActiveSkill(null)} className="text-white/20 hover:text-white"><X className="w-3 h-3" /></button>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      {contextMenu && (
        <div className="fixed z-[300] rounded-lg py-1 shadow-xl min-w-[140px]" style={{ background: "rgba(18, 10, 32, 0.95)", backdropFilter: "blur(24px)", border: "1px solid rgba(167, 139, 250, 0.3)", left: contextMenu.x, top: contextMenu.y }}>
          {contextMenu.target === "asset" && contextMenu.assetId && (
            <>
              <button onClick={() => { const a = assets.find(a => a.id === contextMenu.assetId); if (a) { setRenamingId(a.id); setRenameValue(a.title); } setContextMenu(null); }}
                className="w-full text-left px-3 py-1.5 text-xs text-white/60 hover:text-white hover:bg-white/5 flex items-center gap-2"><Pencil className="w-3 h-3" /> 重命名</button>
              <button onClick={() => handleDeleteAsset(contextMenu.assetId!)}
                className="w-full text-left px-3 py-1.5 text-xs text-red-400/60 hover:text-red-400 hover:bg-red-500/5 flex items-center gap-2"><Trash2 className="w-3 h-3" /> 删除</button>
            </>
          )}
          {contextMenu.target === "folder" && contextMenu.folder && (
            <>
              {contextMenu.folder === "文档" && (
                <button onClick={() => handleCreateDocument(contextMenu.folder!)}
                  className="w-full text-left px-3 py-1.5 text-xs text-white/60 hover:text-white hover:bg-white/5 flex items-center gap-2"><FilePlus className="w-3 h-3" /> 新建文档</button>
              )}
              <button onClick={() => handleCreateSubFolder(contextMenu.folder!)}
                className="w-full text-left px-3 py-1.5 text-xs text-white/60 hover:text-white hover:bg-white/5 flex items-center gap-2"><FolderPlus className="w-3 h-3" /> 新建子文件夹</button>
            </>
          )}
        </div>
      )}
      <ToastProvider />
    </>
  );
}
