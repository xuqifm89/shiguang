"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";
import {
  Plus, FolderOpen, FileText, Image, Music, Video,
  Trash2, Edit3, ArrowLeft, ChevronRight, Sparkles,
  Clock, Layers, MoreHorizontal, Settings, Library,
  Search, Grid3X3, List, User, LogOut, X, Check,
  Zap, Feather, GitBranch, GripVertical, Save, Copy,
  BookmarkPlus, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen
} from "lucide-react";

interface Project {
  id: string;
  title: string;
  description: string | null;
  project_type: string;
  status: string;
  created_at: string;
  updated_at: string;
  asset_count?: number;
}

interface Asset {
  id: string; title: string; asset_type: string;
}

interface WorkflowStepData {
  step_name: string;
  step_order: number;
  folder_type: string;
  page_type: string;
}

interface ProjectWorkflowStep {
  id: string;
  project_id: string;
  template_id: string | null;
  step_name: string;
  step_order: number;
  folder_type: string;
  page_type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface WorkflowTemplateData {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  is_system: boolean;
  owner_id: string | null;
  is_public: boolean;
  steps: WorkflowStepData[];
  created_at: string;
  updated_at: string;
}

const API = "http://localhost:8000/api/v1";

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}

async function authFetch(url: string, init?: RequestInit) {
  const headers = authHeaders();
  const res = await fetch(url, { ...init, headers: { ...headers, ...(init?.headers as Record<string, string> || {}) } });
  if (res.status === 401 && typeof window !== "undefined") {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  }
  return res;
}

const WORKFLOW_NODE_CONFIG: Record<string, { folder_type: string; page_type: string }> = {
  "初步创意": { folder_type: "文档", page_type: "single-text" },
  "世界设定": { folder_type: "文档", page_type: "single-text" },
  "剧情大纲": { folder_type: "文档", page_type: "single-text" },
  "人物角色": { folder_type: "文档", page_type: "single-text" },
  "剧情细纲": { folder_type: "文档", page_type: "single-text" },
  "剧情内容": { folder_type: "文档", page_type: "single-text" },
  "剧情拆解": { folder_type: "文档", page_type: "multi-text" },
  "音画提示词生成": { folder_type: "文档", page_type: "prompt-gen" },
  "场景图设计": { folder_type: "图片", page_type: "image-gen" },
  "角色图设计": { folder_type: "图片", page_type: "image-gen" },
  "道具图设计": { folder_type: "图片", page_type: "image-gen" },
  "角色音库设计": { folder_type: "音频", page_type: "audio-gen" },
  "分镜图生成": { folder_type: "图片", page_type: "image-gen" },
  "漫画生成": { folder_type: "图片", page_type: "image-gen" },
  "有声书配音": { folder_type: "音频", page_type: "audio-gen" },
  "视频生成": { folder_type: "视频", page_type: "video-gen" },
  "歌词生成": { folder_type: "文档", page_type: "single-text" },
  "音乐生成": { folder_type: "音频", page_type: "music-gen" },
  "数字人视频合成": { folder_type: "视频", page_type: "digital-human" },
};

const ALL_WORKFLOW_NODES = Object.keys(WORKFLOW_NODE_CONFIG);

const FOLDER_TYPE_ICON: Record<string, any> = {
  "文档": FileText,
  "图片": Image,
  "音频": Music,
  "视频": Video,
};

const PAGE_TYPE_LABEL: Record<string, string> = {
  "single-text": "单篇文案生成制作页",
  "multi-text": "多篇文案拆解生成制作页",
  "prompt-gen": "提示词生成制作页",
  "image-gen": "图片生成制作页",
  "audio-gen": "音频生成制作页",
  "video-gen": "视频生成制作页",
  "music-gen": "音乐生成制作页",
  "digital-human": "数字人生成制作页",
};

const PAGE_TYPE_ROUTE: Record<string, string> = {
  "single-text": "/workspace/text",
  "multi-text": "/workspace/text?mode=multi",
  "prompt-gen": "/workspace/text?mode=prompt",
  "image-gen": "/workspace/image",
  "audio-gen": "/workspace/audio",
  "video-gen": "/workspace/video",
  "music-gen": "/workspace/audio?mode=music",
  "digital-human": "/workspace/video?mode=digital-human",
};

const projectTypes = [
  { value: "长篇小说", label: "长篇小说", category: "文学创作" },
  { value: "中短篇小说", label: "中短篇小说", category: "文学创作" },
  { value: "影视剧本", label: "影视剧本", category: "影视创作" },
  { value: "连载漫画", label: "连载漫画", category: "连载漫画" },
  { value: "有声书", label: "有声书", category: "有声书创作" },
  { value: "音乐创作", label: "音乐创作", category: "音乐创作" },
  { value: "漫剧", label: "漫剧", category: "影视创作" },
  { value: "短剧", label: "短剧", category: "影视创作" },
  { value: "IP连载", label: "IP连载", category: "IP连载" }
];

const defaultWorkflowTemplates: Record<string, string[]> = {
  "文学创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容"],
  "连载漫画": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "音画提示词生成", "场景图设计", "角色图设计", "分镜图生成", "漫画生成"],
  "有声书创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "角色音库设计", "有声书配音"],
  "影视创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "音画提示词生成", "场景图设计", "角色图设计", "道具图设计", "角色音库设计", "分镜图生成", "视频生成"],
  "音乐创作": ["初步创意", "歌词生成", "音乐生成"],
  "IP连载": ["初步创意", "剧情内容", "角色音库设计", "场景图设计", "数字人视频合成"],
};

function useDragReorder<T>(items: T[], onReorder: (newItems: T[]) => void) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const onDragStart = (index: number) => (e: React.DragEvent) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
  };

  const onDragOver = (index: number) => (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setOverIndex(index);
  };

  const onDragEnd = () => {
    if (dragIndex !== null && overIndex !== null && dragIndex !== overIndex) {
      const newItems = [...items];
      const [moved] = newItems.splice(dragIndex, 1);
      newItems.splice(overIndex, 0, moved);
      onReorder(newItems);
    }
    setDragIndex(null);
    setOverIndex(null);
  };

  return { dragIndex, overIndex, onDragStart, onDragOver, onDragEnd };
}

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showCreate, setShowCreate] = useState(false);
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [showSaveTemplateDialog, setShowSaveTemplateDialog] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectAssets, setProjectAssets] = useState<Asset[]>([]);
  const [projectSteps, setProjectSteps] = useState<ProjectWorkflowStep[]>([]);
  const [loadingProject, setLoadingProject] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newType, setNewType] = useState("长篇小说");
  const [selectedSteps, setSelectedSteps] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [createMode, setCreateMode] = useState<"template" | "custom">("template");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  const [wfName, setWfName] = useState("");
  const [wfDesc, setWfDesc] = useState("");
  const [wfCategory, setWfCategory] = useState("");
  const [wfSelectedNodes, setWfSelectedNodes] = useState<string[]>([]);
  const [wfTemplates, setWfTemplates] = useState<WorkflowTemplateData[]>([]);

  const [saveTplName, setSaveTplName] = useState("");
  const [saveTplDesc, setSaveTplDesc] = useState("");
  const [saveTplCategory, setSaveTplCategory] = useState("");

  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);

  const stepsDrag = useDragReorder(selectedSteps, setSelectedSteps);
  const wfDrag = useDragReorder(wfSelectedNodes, setWfSelectedNodes);

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("token")) {
      window.location.href = "/login";
      return;
    }
    loadProjects();
    loadWorkflowTemplates();
  }, []);

  useEffect(() => {
    if (showCreate && createMode === "template") {
      if (selectedTemplateId) {
        const tpl = wfTemplates.find(t => t.id === selectedTemplateId);
        if (tpl) {
          setSelectedSteps(tpl.steps.map(s => s.step_name));
          return;
        }
      }
      const workflow = getCurrentDefaultWorkflow();
      setSelectedSteps(workflow);
    }
  }, [newType, showCreate, selectedTemplateId, createMode]);

  const getCurrentDefaultWorkflow = () => {
    const type = projectTypes.find(t => t.value === newType);
    const category = type?.category || "文学创作";
    return defaultWorkflowTemplates[category] || defaultWorkflowTemplates["文学创作"];
  };

  const loadProjects = async () => {
    try {
      const res = await authFetch(`${API}/projects`);
      if (res.ok) setProjects(await res.json());
    } catch (e) { console.error(e); }
  };

  const loadWorkflowTemplates = async () => {
    try {
      const res = await authFetch(`${API}/workflows/templates`);
      if (res.ok) setWfTemplates(await res.json());
    } catch (e) { console.error(e); }
  };

  const loadProjectSteps = async (projectId: string, autoSelect: boolean = false) => {
    try {
      const res = await authFetch(`${API}/workflows/projects/${projectId}/steps`);
      if (res.ok) {
        const steps = await res.json();
        setProjectSteps(steps);
        if (autoSelect && steps.length > 0) {
          setActiveStepId(steps[0].id);
        }
      }
      else setProjectSteps([]);
    } catch { setProjectSteps([]); }
  };

  const handleCreate = async () => {
    if (!newTitle.trim() || selectedSteps.length === 0) return;
    const res = await authFetch(`${API}/projects`, {
      method: "POST",
      body: JSON.stringify({ title: newTitle, description: newDesc || undefined, project_type: newType }),
    });
    if (res.ok) {
      const project = await res.json();
      const steps: WorkflowStepData[] = selectedSteps.map((name, i) => {
        const cfg = WORKFLOW_NODE_CONFIG[name] || { folder_type: "文档", page_type: "single-text" };
        return { step_name: name, step_order: i + 1, folder_type: cfg.folder_type, page_type: cfg.page_type };
      });
      if (steps.length > 0) {
        await authFetch(`${API}/workflows/projects/${project.id}/steps`, {
          method: "POST",
          body: JSON.stringify({ template_id: selectedTemplateId, steps }),
        });
      }
    }
    if (createMode === "custom") {
      setShowSaveTemplateDialog(true);
    } else {
      resetCreateForm();
    }
  };

  const resetCreateForm = () => {
    setNewTitle(""); setNewDesc(""); setNewType("长篇小说"); setShowCreate(false);
    setSelectedTemplateId(null); setSelectedSteps([]); setCreateMode("template");
    loadProjects();
  };

  const handleSaveTemplateFromProject = async () => {
    if (!saveTplName.trim() || selectedSteps.length === 0) return;
    const steps: WorkflowStepData[] = selectedSteps.map((name, i) => {
      const cfg = WORKFLOW_NODE_CONFIG[name] || { folder_type: "文档", page_type: "single-text" };
      return { step_name: name, step_order: i + 1, folder_type: cfg.folder_type, page_type: cfg.page_type };
    });
    await authFetch(`${API}/workflows/templates`, {
      method: "POST",
      body: JSON.stringify({
        name: saveTplName,
        description: saveTplDesc || undefined,
        category: saveTplCategory || undefined,
        is_public: true,
        steps,
      }),
    });
    setSaveTplName(""); setSaveTplDesc(""); setSaveTplCategory("");
    setShowSaveTemplateDialog(false);
    loadWorkflowTemplates();
    resetCreateForm();
  };

  const skipSaveTemplate = () => {
    setSaveTplName(""); setSaveTplDesc(""); setSaveTplCategory("");
    setShowSaveTemplateDialog(false);
    resetCreateForm();
  };

  const toggleStep = (step: string) => {
    setSelectedSteps(prev =>
      prev.includes(step) ? prev.filter(s => s !== step) : [...prev, step]
    );
  };

  const selectAllSteps = () => {
    if (createMode === "custom") {
      setSelectedSteps([...ALL_WORKFLOW_NODES]);
    } else {
      setSelectedSteps([...getCurrentDefaultWorkflow()]);
    }
  };
  const deselectAllSteps = () => setSelectedSteps([]);

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除该项目？关联的资产不会被删除。")) return;
    await authFetch(`${API}/projects/${id}`, { method: "DELETE" });
    if (selectedProject?.id === id) { setSelectedProject(null); setProjectAssets([]); setProjectSteps([]); }
    loadProjects();
  };

  const openProject = async (p: Project) => {
    setSelectedProject(p);
    setLoadingProject(true);
    try {
      const [assetsRes] = await Promise.all([
        authFetch(`${API}/projects/${p.id}/assets`),
        loadProjectSteps(p.id, true),
      ]);
      if (assetsRes.ok) setProjectAssets((await assetsRes.json()).items || []);
    } catch {}
    setLoadingProject(false);
  };

  const handleStartEdit = (p: Project) => {
    setEditingId(p.id);
    setEditTitle(p.title);
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editTitle.trim()) return;
    await authFetch(`${API}/projects/${editingId}`, {
      method: "PATCH",
      body: JSON.stringify({ title: editTitle }),
    });
    setEditingId(null);
    loadProjects();
    if (selectedProject?.id === editingId) {
      setSelectedProject(prev => prev ? { ...prev, title: editTitle } : null);
    }
  };

  const handleCreateWorkflowTemplate = async () => {
    if (!wfName.trim() || wfSelectedNodes.length === 0) return;
    const steps: WorkflowStepData[] = wfSelectedNodes.map((name, i) => {
      const cfg = WORKFLOW_NODE_CONFIG[name] || { folder_type: "文档", page_type: "single-text" };
      return { step_name: name, step_order: i + 1, folder_type: cfg.folder_type, page_type: cfg.page_type };
    });
    await authFetch(`${API}/workflows/templates`, {
      method: "POST",
      body: JSON.stringify({
        name: wfName,
        description: wfDesc || undefined,
        category: wfCategory || undefined,
        is_public: true,
        steps,
      }),
    });
    setWfName(""); setWfDesc(""); setWfCategory(""); setWfSelectedNodes([]);
    setShowWorkflowModal(false);
    loadWorkflowTemplates();
  };

  const handleCloneTemplate = (templateId: string) => {
    const tpl = wfTemplates.find(t => t.id === templateId);
    if (!tpl) return;
    setWfName(tpl.name + " (副本)");
    setWfDesc(tpl.description || "");
    setWfCategory(tpl.category || "");
    setWfSelectedNodes(tpl.steps.sort((a, b) => a.step_order - b.step_order).map(s => s.step_name));
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!confirm("确定删除该创作流程模板？")) return;
    await authFetch(`${API}/workflows/templates/${templateId}`, { method: "DELETE" });
    loadWorkflowTemplates();
  };

  const handleStepStatusChange = async (stepId: string, newStatus: string) => {
    if (!selectedProject) return;
    await authFetch(`${API}/workflows/projects/${selectedProject.id}/steps/${stepId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: newStatus }),
    });
    loadProjectSteps(selectedProject.id);
  };

  const toggleWfNode = (node: string) => {
    setWfSelectedNodes(prev =>
      prev.includes(node) ? prev.filter(n => n !== node) : [...prev, node]
    );
  };

  const typeIcons: Record<string, any> = { text: FileText, image: Image, audio: Music, video: Video };
  const typeColors: Record<string, string> = {
    text: "#f9a8d4", image: "#a78bfa", audio: "#34d399", video: "#fbbf24",
  };

  const sidebarBg = "rgba(12, 8, 28, 0.7)";
  const borderColor = "rgba(255, 100, 150, 0.2)";

  const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: "待开始", color: "#94a3b8", bg: "rgba(148, 163, 184, 0.12)" },
    in_progress: { label: "进行中", color: "#60a5fa", bg: "rgba(96, 165, 250, 0.12)" },
    completed: { label: "已完成", color: "#4ade80", bg: "rgba(74, 222, 128, 0.12)" },
  };

  const folderIconColor: Record<string, string> = {
    "文档": "#f9a8d4", "图片": "#a78bfa", "音频": "#34d399", "视频": "#fbbf24",
  };

  const renderNodeGrid = (
    selectedList: string[],
    onToggle: (node: string) => void,
    columns: number = 4
  ) => (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {ALL_WORKFLOW_NODES.map(node => {
        const cfg = WORKFLOW_NODE_CONFIG[node];
        const NodeIcon = FOLDER_TYPE_ICON[cfg.folder_type] || FileText;
        const nColor = folderIconColor[cfg.folder_type] || "#a78bfa";
        const isSelected = selectedList.includes(node);
        return (
          <button
            key={node}
            onClick={() => onToggle(node)}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-left transition-all"
            style={{
              background: isSelected ? `${nColor}12` : "rgba(255,255,255,0.02)",
              border: `1px solid ${isSelected ? `${nColor}40` : "rgba(255,255,255,0.06)"}`,
            }}
          >
            <NodeIcon className="w-3 h-3 shrink-0" style={{ color: isSelected ? nColor : `${nColor}60` }} />
            <span className={`text-xs truncate ${isSelected ? "text-white/85" : "text-white/35"}`}>{node}</span>
          </button>
        );
      })}
    </div>
  );

  const renderDraggableOrder = (
    items: string[],
    dragHook: ReturnType<typeof useDragReorder<string>>,
    onRemove: (item: string) => void,
    showRemove: boolean = true
  ) => (
    <div
      className="rounded-xl p-2 space-y-1"
      style={{ background: "rgba(20,12,36,0.5)", border: `1px solid ${borderColor}` }}
    >
      {items.map((node, index) => {
        const cfg = WORKFLOW_NODE_CONFIG[node];
        const NodeIcon = FOLDER_TYPE_ICON[cfg.folder_type] || FileText;
        const nColor = folderIconColor[cfg.folder_type] || "#a78bfa";
        const isDragging = dragHook.dragIndex === index;
        const isOver = dragHook.overIndex === index;
        return (
          <div
            key={`${node}-${index}`}
            draggable
            onDragStart={dragHook.onDragStart(index)}
            onDragOver={dragHook.onDragOver(index)}
            onDragEnd={dragHook.onDragEnd}
            className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-grab active:cursor-grabbing transition-all ${
              isDragging ? "opacity-40 scale-95" : isOver ? "bg-white/[0.06] border-t-2 border-purple-500/50" : "hover:bg-white/[0.03]"
            }`}
            style={isOver && dragHook.dragIndex !== null && dragHook.dragIndex < index ? { borderTop: "2px solid rgba(167, 139, 250, 0.5)" } : isOver && dragHook.dragIndex !== null && dragHook.dragIndex > index ? { borderBottom: "2px solid rgba(167, 139, 250, 0.5)" } : {}}
          >
            <GripVertical className="w-3.5 h-3.5 text-white/20 shrink-0" />
            <span className="text-xs font-mono text-white/25 w-5 shrink-0 text-center">{index + 1}</span>
            <NodeIcon className="w-3.5 h-3.5 shrink-0" style={{ color: nColor }} />
            <span className="text-sm text-white/75 flex-1">{node}</span>
            <span className="text-xs text-white/20">{cfg.folder_type}</span>
            {showRemove && (
              <button onClick={() => onRemove(node)} className="p-0.5 rounded text-white/20 hover:text-red-400 transition-colors"><X className="w-3 h-3" /></button>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <ParticleCanvas />

      <div className="glow-orb orb1" style={{ position: "fixed", width: "35vw", height: "35vw", top: "-10vh", left: "-8vw", background: "radial-gradient(circle, #6366f1, #a855f7)", opacity: 0.12, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />
      <div className="glow-orb orb2" style={{ position: "fixed", width: "40vw", height: "40vw", bottom: "-10vh", right: "-8vw", background: "radial-gradient(circle, #a855f7, #7c3aed)", opacity: 0.1, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />

      <div className={`min-h-screen flex relative z-[2] text-white ${selectedProject ? "h-screen" : ""}`}>
        {!selectedProject && (
        <aside
          className="w-56 flex flex-col shrink-0 p-3"
          style={{ background: sidebarBg, backdropFilter: "blur(16px)", borderRight: `1px solid ${borderColor}` }}
        >
          <Link href="/" className="text-base font-bold mb-4" style={{ background: "linear-gradient(to right, #f472b6, #a78bfa)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>拾光引擎·内容创作智能平台</Link>
          <nav className="flex flex-col gap-0.5">
            <Link href="/" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors">首页</Link>
            <Link href="/projects" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white bg-white/10 font-medium"><FolderOpen className="w-4 h-4" /> 项目管理</Link>
            <Link href="/assets" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Library className="w-4 h-4" /> 资产库</Link>
            <Link href="/skills" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Zap className="w-4 h-4" /> 技能库</Link>
            <Link href="/workspace/text" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Feather className="w-4 h-4" /> 文字工作台</Link>
            <Link href="/workspace/image" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Image className="w-4 h-4" /> 图片工作台</Link>
            <Link href="/workspace/audio" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Music className="w-4 h-4" /> 音频工作台</Link>
            <Link href="/workspace/video" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Video className="w-4 h-4" /> 视频工作台</Link>
          </nav>

          <div className="mt-auto pt-4 space-y-1" style={{ borderTop: `1px solid ${borderColor}` }}>
            <Link href="/profile" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[#ff98bf] hover:text-[#ffcdff] hover:bg-pink-500/10 transition-colors"><User className="w-4 h-4" /> 个人中心</Link>
            <button onClick={() => { if (confirm("确定退出？")) { localStorage.removeItem("token"); localStorage.removeItem("user"); window.location.href = "/login"; }}}
              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-red-400/60 hover:text-red-400 hover:bg-red-500/10 transition-colors"><LogOut className="w-4 h-4" /> 退出登录</button>
          </div>
        </aside>
        )}

        <main className={`flex-1 overflow-auto ${selectedProject ? "" : "p-6"}`} style={{ background: "rgba(10, 6, 24, 0.35)", backdropFilter: "blur(4px)" }}>
          {!selectedProject && (
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-purple-400" />
                项目管理
              </h1>
              <span className="text-xs text-white/20 ml-2">{projects.length} 个项目</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-full p-0.5" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <button onClick={() => setViewMode("grid")} className={`p-1.5 rounded-full transition-colors ${viewMode === "grid" ? "bg-white/10 text-white" : "text-white/30"}`}><Grid3X3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => setViewMode("list")} className={`p-1.5 rounded-full transition-colors ${viewMode === "list" ? "bg-white/10 text-white" : "text-white/30"}`}><List className="w-3.5 h-3.5" /></button>
              </div>
              <button
                onClick={() => setShowWorkflowModal(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 hover:shadow-lg"
                style={{ background: "linear-gradient(135deg, rgba(236, 72, 153, 0.75), rgba(244, 114, 182, 0.65))", border: "1px solid rgba(244, 114, 182, 0.45)" }}
              >
                <GitBranch className="w-4 h-4" /> 新建创作流程
              </button>
              <button
                onClick={() => setShowCreate(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 hover:shadow-lg"
                style={{ background: "linear-gradient(135deg, rgba(99, 102, 241, 0.75), rgba(168, 85, 247, 0.65))", border: "1px solid rgba(167, 139, 250, 0.45)" }}
              >
                <Plus className="w-4 h-4" /> 新建项目
              </button>
            </div>
          </div>
          )}

          {selectedProject ? (
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between py-3 px-1 shrink-0" style={{ borderBottom: `1px solid ${borderColor}` }}>
                <div className="flex items-center gap-3">
                  <button onClick={() => { setSelectedProject(null); setProjectAssets([]); setProjectSteps([]); setActiveStepId(null); }} className="p-1 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  {editingId === selectedProject.id ? (
                    <div className="flex items-center gap-2">
                      <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="px-3 py-1 rounded-lg text-sm font-bold text-white bg-white/5 border border-white/20 outline-none focus:border-purple-500/50" autoFocus onKeyDown={e => e.key === "Enter" && handleSaveEdit()} />
                      <button onClick={handleSaveEdit} className="p-1 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30"><Check className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setEditingId(null)} className="p-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ) : (
                    <h2 className="text-sm font-bold text-white">{selectedProject.title}</h2>
                  )}
                  <span className="px-1.5 py-0.5 rounded-full text-xs" style={{ background: "rgba(74, 222, 128, 0.12)", color: "#4ade80" }}>{selectedProject.project_type}</span>
                  {selectedProject.description && <span className="text-xs text-white/25 hidden md:inline truncate max-w-xs">{selectedProject.description}</span>}
                  <span className="text-xs text-white/15">{projectSteps.filter(s => s.status === "completed").length}/{projectSteps.length} 步骤完成</span>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => handleStartEdit(selectedProject)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/25 hover:text-white transition-colors"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete(selectedProject.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-white/25 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  <span className="text-white/8 mx-1">|</span>
                  <button onClick={() => setLeftPanelOpen(!leftPanelOpen)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/25 hover:text-white/70 transition-colors" title={leftPanelOpen ? "隐藏文件目录" : "显示文件目录"}>
                    {leftPanelOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => setRightPanelOpen(!rightPanelOpen)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/25 hover:text-white/70 transition-colors" title={rightPanelOpen ? "隐藏AI生成器" : "显示AI生成器"}>
                    {rightPanelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {projectSteps.length > 0 && (
                <div className="flex items-center gap-1 py-2.5 px-1 overflow-x-auto shrink-0" style={{ borderBottom: `1px solid ${borderColor}` }}>
                  {projectSteps.map((step, i) => {
                    const sc = statusConfig[step.status] || statusConfig.pending;
                    const isActive = activeStepId === step.id;
                    return (
                      <div key={step.id} className="flex items-center shrink-0">
                        <button
                          onClick={() => setActiveStepId(isActive ? null : step.id)}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all"
                          style={{
                            background: isActive ? `${folderIconColor[step.folder_type] || "#a78bfa"}15` : "rgba(255,255,255,0.02)",
                            border: `1px solid ${isActive ? `${folderIconColor[step.folder_type] || "#a78bfa"}40` : "rgba(255,255,255,0.06)"}`,
                          }}
                        >
                          <span
                            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                            style={{
                              background: step.status === "completed" ? "rgba(74, 222, 128, 0.2)" : step.status === "in_progress" ? "rgba(96, 165, 250, 0.2)" : "rgba(148, 163, 184, 0.1)",
                              border: `1.5px solid ${sc.color}`,
                              color: sc.color,
                            }}
                          >
                            {step.status === "completed" ? <Check className="w-2.5 h-2.5" /> : step.step_order}
                          </span>
                          <span className={`whitespace-nowrap ${isActive ? "text-white/90" : step.status === "completed" ? "text-white/45" : "text-white/55"}`}>{step.step_name}</span>
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: sc.color }} />
                        </button>
                        {i < projectSteps.length - 1 && <ChevronRight className="w-3 h-3 text-white/10 mx-0.5 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeStepId && (() => {
                const step = projectSteps.find(s => s.id === activeStepId);
                if (!step) return null;
                const pageRoute = PAGE_TYPE_ROUTE[step.page_type] || "/workspace/text";
                const routeBase = pageRoute.split("?")[0];
                const routeQuery = pageRoute.includes("?") ? pageRoute.split("?")[1] + "&" : "";
                const src = `${routeBase}?${routeQuery}project=${selectedProject.id}&step=${step.id}&embed=1&left=${leftPanelOpen ? "1" : "0"}&right=${rightPanelOpen ? "1" : "0"}`;
                return (
                  <div className="flex-1 min-h-0 relative">
                    <iframe
                      src={src}
                      className="w-full h-full border-0"
                      style={{ background: "#0a0618" }}
                    />
                  </div>
                );
              })()}

              {!activeStepId && (
                <div className="flex-1 flex items-center justify-center text-white/12">
                  <div className="text-center">
                    <GitBranch className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    <p className="text-sm">点击上方流程步骤开始创作</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            projects.length === 0 ? (
              <div className="text-center py-20">
                <FolderOpen className="w-16 h-16 mx-auto mb-4 text-white/10" />
                <h3 className="text-lg font-semibold text-white/40 mb-2">还没有项目</h3>
                <p className="text-sm text-white/20 mb-6">创建你的第一个项目来组织你的创作资产</p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => setShowWorkflowModal(true)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 hover:shadow-lg"
                    style={{ background: "linear-gradient(135deg, rgba(236, 72, 153, 0.75), rgba(244, 114, 182, 0.65))", border: "1px solid rgba(244, 114, 182, 0.45)" }}
                  >
                    <GitBranch className="w-4 h-4" /> 新建创作流程
                  </button>
                  <button
                    onClick={() => setShowCreate(true)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 hover:shadow-lg"
                    style={{ background: "linear-gradient(135deg, rgba(99, 102, 241, 0.75), rgba(168, 85, 247, 0.65))", border: "1px solid rgba(167, 139, 250, 0.45)" }}
                  >
                    <Plus className="w-4 h-4" /> 创建第一个项目
                  </button>
                </div>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map(p => {
                  const projectType = projectTypes.find(t => t.value === p.project_type);
                  const color = typeColors[projectType?.category === "文学创作" ? "text" : projectType?.category === "影视创作" ? "video" : projectType?.category === "音乐创作" ? "audio" : "image"] || "#a78bfa";
                  return (
                    <div key={p.id} onClick={() => openProject(p)} className="group cursor-pointer card-item"
                      style={{
                        background: "rgba(20, 12, 36, 0.45)",
                        border: "1px solid rgba(167, 139, 250, 0.15)",
                        borderRadius: "1.25rem",
                        padding: "1.25rem",
                        transition: "all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1)",
                      }}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center"
                          style={{ background: `linear-gradient(135deg, ${color}20, ${color}08)`, border: `1px solid ${color}25` }}>
                          <FolderOpen className="w-5 h-5" style={{ color }} />
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={e => { e.stopPropagation(); handleDelete(p.id); }} className="p-1 rounded-lg hover:bg-red-500/10 text-white/25 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                          <ChevronRight className="w-4 h-4 text-white/15" />
                        </div>
                      </div>
                      <h3 className="font-semibold text-white text-sm mb-1 truncate group-hover:text-purple-300">{p.title}</h3>
                      {p.description && <p className="text-xs text-white/30 line-clamp-2 leading-relaxed">{p.description}</p>}
                      <div className="mt-3 pt-3 flex items-center justify-between text-xs text-white/25" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                        <span>{new Date(p.updated_at).toLocaleDateString("zh-CN")}</span>
                        <span>{p.project_type}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {projects.map(p => {
                  const projectType = projectTypes.find(t => t.value === p.project_type);
                  const color = typeColors[projectType?.category === "文学创作" ? "text" : projectType?.category === "影视创作" ? "video" : projectType?.category === "音乐创作" ? "audio" : "image"] || "#a78bfa";
                  return (
                    <div key={p.id} onClick={() => openProject(p)} className="group cursor-pointer flex items-center gap-4 p-4 rounded-xl transition-all duration-200"
                      style={{ background: "rgba(20,12,36,0.3)", border: `1px solid ${borderColor}` }}>
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: `${color}15`, border: `1px solid ${color}20` }}>
                        <FolderOpen className="w-5 h-5" style={{ color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-medium text-white truncate group-hover:text-purple-300">{p.title}</h3>
                          <span className="shrink-0 px-1.5 py-0.5 rounded-full text-xs" style={{ background: "rgba(74, 222, 128, 0.1)", color: "#4ade80" }}>{p.status}</span>
                        </div>
                        {p.description && <p className="text-xs text-white/25 truncate">{p.description}</p>}
                      </div>
                      <div className="text-xs text-white/25 shrink-0 hidden sm:block">{new Date(p.updated_at).toLocaleDateString("zh-CN")}</div>
                      <ChevronRight className="w-4 h-4 text-white/15 group-hover:text-white/30 shrink-0" />
                    </div>
                  );
                })}
              </div>
            )
          )}
        </main>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={() => { setShowCreate(false); setSelectedTemplateId(null); setCreateMode("template"); }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-lg rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{ background: "rgba(18, 10, 32, 0.9)", backdropFilter: "blur(24px)", border: "1px solid rgba(167, 139, 250, 0.3)" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2"><Sparkles className="w-5 h-5 text-purple-400" /> 新建项目</h2>
              <button onClick={() => { setShowCreate(false); setSelectedTemplateId(null); setCreateMode("template"); }} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1.5 ml-1">项目名称 *</label>
                <input
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="例如：我的小说创作集"
                  className="w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/20 outline-none transition-all"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1.5 ml-1">描述</label>
                <textarea
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  placeholder="简单描述这个项目的用途（可选）"
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/20 outline-none resize-none transition-all"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-white/50 mb-1.5 ml-1">项目类型</label>
                <select
                  value={newType}
                  onChange={e => { setNewType(e.target.value); setSelectedTemplateId(null); }}
                  className="w-full px-4 py-2.5 rounded-xl text-sm text-white outline-none transition-all cursor-pointer"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                >
                  {projectTypes.map(type => (
                    <option key={type.value} value={type.value} style={{ background: "#1a1028" }}>{type.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white/50 mb-2 ml-1">创作流程</label>
                <div className="flex gap-2 mb-3">
                  <button
                    onClick={() => { setCreateMode("template"); setSelectedTemplateId(null); }}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${createMode === "template" ? "text-white" : "text-white/40"}`}
                    style={createMode === "template" ? { background: "rgba(99, 102, 241, 0.2)", border: "1px solid rgba(99, 102, 241, 0.4)" } : { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
                  >选择模板</button>
                  <button
                    onClick={() => { setCreateMode("custom"); setSelectedSteps([]); }}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${createMode === "custom" ? "text-white" : "text-white/40"}`}
                    style={createMode === "custom" ? { background: "rgba(236, 72, 153, 0.2)", border: "1px solid rgba(236, 72, 153, 0.4)" } : { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
                  >自定义建模</button>
                </div>

                {createMode === "template" ? (
                  <div>
                    <select
                      value={selectedTemplateId || ""}
                      onChange={e => setSelectedTemplateId(e.target.value || null)}
                      className="w-full px-4 py-2.5 rounded-xl text-sm text-white outline-none transition-all cursor-pointer mb-3"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                    >
                      <option value="" style={{ background: "#1a1028" }}>默认推荐流程</option>
                      {wfTemplates.map(tpl => (
                        <option key={tpl.id} value={tpl.id} style={{ background: "#1a1028" }}>
                          {tpl.name} ({tpl.steps.length}步) {tpl.is_system ? "· 系统" : "· 自定义"}
                        </option>
                      ))}
                    </select>
                    {selectedSteps.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-white/40">流程步骤预览</span>
                          <span className="text-xs text-white/25">{selectedSteps.length} 步</span>
                        </div>
                        <div className="rounded-xl p-2 space-y-0.5 max-h-40 overflow-y-auto"
                          style={{ background: "rgba(20,12,36,0.5)", border: `1px solid ${borderColor}` }}>
                          {selectedSteps.map((step, i) => {
                            const cfg = WORKFLOW_NODE_CONFIG[step] || { folder_type: "文档" };
                            const StepIcon = FOLDER_TYPE_ICON[cfg.folder_type] || FileText;
                            const sColor = folderIconColor[cfg.folder_type] || "#a78bfa";
                            return (
                              <div key={`${step}-${i}`} className="flex items-center gap-2 px-2 py-1 rounded-lg">
                                <span className="text-xs font-mono text-white/20 w-5 text-center">{i + 1}</span>
                                <StepIcon className="w-3 h-3 shrink-0" style={{ color: sColor }} />
                                <span className="text-xs text-white/65">{step}</span>
                                <span className="text-xs text-white/15 ml-auto">{cfg.folder_type}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-white/40 ml-1">选择流程节点（点击添加/移除）</span>
                      <div className="flex gap-2">
                        <button onClick={selectAllSteps} className="text-xs text-pink-300 hover:text-pink-200">全选</button>
                        <button onClick={deselectAllSteps} className="text-xs text-white/35 hover:text-white/55">清空</button>
                      </div>
                    </label>
                    {renderNodeGrid(selectedSteps, toggleStep, 4)}

                    {selectedSteps.length > 0 && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-medium text-white/40 ml-1">流程顺序（拖动调整）</span>
                          <span className="text-xs text-white/25">{selectedSteps.length} 步</span>
                        </div>
                        {renderDraggableOrder(selectedSteps, stepsDrag, toggleStep, true)}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setShowCreate(false); setSelectedTemplateId(null); setCreateMode("template"); }}
                  className="flex-1 py-2.5 rounded-full text-sm font-medium text-white/50 hover:text-white/70 transition-colors"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                >取消</button>
                <button
                  onClick={handleCreate}
                  disabled={!newTitle.trim() || selectedSteps.length === 0}
                  className="flex-1 py-2.5 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:transform-none"
                  style={{ background: "linear-gradient(135deg, rgba(99, 102, 241, 0.75), rgba(168, 85, 247, 0.65))", border: "1px solid rgba(167, 139, 250, 0.5)" }}
                >创建项目</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSaveTemplateDialog && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-sm rounded-2xl p-5 shadow-2xl"
            style={{ background: "rgba(18, 10, 32, 0.95)", backdropFilter: "blur(24px)", border: "1px solid rgba(244, 114, 182, 0.4)" }}
          >
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-4">
              <BookmarkPlus className="w-5 h-5 text-pink-400" /> 保存为创作流程模板？
            </h3>
            <p className="text-xs text-white/40 mb-4">您自定义的流程可以保存为模板，方便下次创建项目时直接使用。</p>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-medium text-white/40 mb-1 ml-1">模板名称 *</label>
                <input
                  value={saveTplName}
                  onChange={e => setSaveTplName(e.target.value)}
                  placeholder="例如：我的影视全流程"
                  className="w-full px-3 py-2 rounded-lg text-sm text-white placeholder-white/20 outline-none"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-white/40 mb-1 ml-1">适用类别</label>
                  <select
                    value={saveTplCategory}
                    onChange={e => setSaveTplCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none cursor-pointer"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                  >
                    <option value="" style={{ background: "#1a1028" }}>通用</option>
                    {Object.keys(defaultWorkflowTemplates).map(cat => (
                      <option key={cat} value={cat} style={{ background: "#1a1028" }}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/40 mb-1 ml-1">描述</label>
                  <input
                    value={saveTplDesc}
                    onChange={e => setSaveTplDesc(e.target.value)}
                    placeholder="可选"
                    className="w-full px-3 py-2 rounded-lg text-sm text-white placeholder-white/20 outline-none"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={skipSaveTemplate}
                className="flex-1 py-2 rounded-full text-sm font-medium text-white/40 hover:text-white/60 transition-colors"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
              >跳过</button>
              <button
                onClick={handleSaveTemplateFromProject}
                disabled={!saveTplName.trim()}
                className="flex-1 py-2 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:transform-none flex items-center justify-center gap-1.5"
                style={{ background: "linear-gradient(135deg, rgba(236, 72, 153, 0.75), rgba(244, 114, 182, 0.65))", border: "1px solid rgba(244, 114, 182, 0.5)" }}
              >
                <Save className="w-4 h-4" /> 保存模板
              </button>
            </div>
          </div>
        </div>
      )}

      {showWorkflowModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={() => setShowWorkflowModal(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{ background: "rgba(18, 10, 32, 0.9)", backdropFilter: "blur(24px)", border: "1px solid rgba(244, 114, 182, 0.3)" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2"><GitBranch className="w-5 h-5 text-pink-400" /> 创作流程管理</h2>
              <button onClick={() => setShowWorkflowModal(false)} className="p-1.5 rounded-lg hover:bg-white/5 text-white/40 hover:text-white"><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-white/65 mb-3">已有流程模板</h3>
                {wfTemplates.length === 0 ? (
                  <div className="text-center py-6 rounded-xl border border-dashed border-white/8">
                    <GitBranch className="w-8 h-8 mx-auto mb-2 text-white/10" />
                    <p className="text-xs text-white/25">暂无流程模板</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {wfTemplates.map(tpl => (
                      <div key={tpl.id} className="flex items-center gap-3 p-3 rounded-xl transition-colors hover:bg-white/[0.03]"
                        style={{ background: "rgba(20,12,36,0.4)", border: `1px solid ${borderColor}` }}>
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ background: tpl.is_system ? "rgba(167, 139, 250, 0.15)" : "rgba(244, 114, 182, 0.15)", border: `1px solid ${tpl.is_system ? "rgba(167, 139, 250, 0.25)" : "rgba(244, 114, 182, 0.25)"}` }}>
                          {tpl.is_system ? <Sparkles className="w-4 h-4 text-purple-400" /> : <GitBranch className="w-4 h-4 text-pink-400" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-white/85 truncate">{tpl.name}</span>
                            {tpl.is_system && <span className="px-1.5 py-0.5 rounded-full text-xs" style={{ background: "rgba(167, 139, 250, 0.12)", color: "#a78bfa" }}>系统</span>}
                            {!tpl.is_system && <span className="px-1.5 py-0.5 rounded-full text-xs" style={{ background: "rgba(244, 114, 182, 0.12)", color: "#f472b6" }}>自定义</span>}
                            {tpl.category && <span className="px-1.5 py-0.5 rounded-full text-xs" style={{ background: "rgba(96, 165, 250, 0.12)", color: "#60a5fa" }}>{tpl.category}</span>}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-white/25">{tpl.steps.length} 个步骤</span>
                            <span className="text-xs text-white/15">· {tpl.steps.map(s => s.step_name).join(" → ")}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleCloneTemplate(tpl.id)}
                            className="p-1.5 rounded-lg hover:bg-white/5 text-white/25 hover:text-white transition-colors flex items-center gap-1"
                            title="复制为新的自定义模板（可在此基础上修改）"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {!tpl.is_system && (
                            <button onClick={() => handleDeleteTemplate(tpl.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-white/25 hover:text-red-400 transition-colors" title="删除"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ borderTop: `1px solid ${borderColor}`, paddingTop: "1rem" }}>
                <h3 className="text-sm font-semibold text-white/65 mb-3 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-pink-400" /> 新建创作流程
                </h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-white/40 mb-1 ml-1">流程名称 *</label>
                      <input
                        value={wfName}
                        onChange={e => setWfName(e.target.value)}
                        placeholder="例如：影视全流程"
                        className="w-full px-3 py-2 rounded-lg text-sm text-white placeholder-white/20 outline-none"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-white/40 mb-1 ml-1">适用类别</label>
                      <select
                        value={wfCategory}
                        onChange={e => setWfCategory(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg text-sm text-white outline-none cursor-pointer"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                      >
                        <option value="" style={{ background: "#1a1028" }}>通用</option>
                        {Object.keys(defaultWorkflowTemplates).map(cat => (
                          <option key={cat} value={cat} style={{ background: "#1a1028" }}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-white/40 mb-1 ml-1">描述</label>
                    <input
                      value={wfDesc}
                      onChange={e => setWfDesc(e.target.value)}
                      placeholder="流程描述（可选）"
                      className="w-full px-3 py-2 rounded-lg text-sm text-white placeholder-white/20 outline-none"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(167,139,250,0.25)" }}
                    />
                  </div>

                  <div>
                    <label className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-white/40 ml-1">选择流程节点（点击添加/移除）</span>
                      <div className="flex gap-2">
                        <button onClick={() => {
                          const cat = wfCategory && defaultWorkflowTemplates[wfCategory];
                          if (cat) setWfSelectedNodes([...cat]);
                          else setWfSelectedNodes([...ALL_WORKFLOW_NODES]);
                        }} className="text-xs text-pink-300 hover:text-pink-200">全选</button>
                        <button onClick={() => setWfSelectedNodes([])} className="text-xs text-white/35 hover:text-white/55">清空</button>
                      </div>
                    </label>

                    {renderNodeGrid(wfSelectedNodes, toggleWfNode, 4)}

                    {wfSelectedNodes.length > 0 && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-medium text-white/40 ml-1">流程顺序（拖动调整）</span>
                          <span className="text-xs text-white/25">{wfSelectedNodes.length} 步</span>
                        </div>
                        {renderDraggableOrder(wfSelectedNodes, wfDrag, toggleWfNode, true)}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => { setShowWorkflowModal(false); setWfName(""); setWfDesc(""); setWfCategory(""); setWfSelectedNodes([]); }}
                      className="flex-1 py-2.5 rounded-full text-sm font-medium text-white/50 hover:text-white/70 transition-colors"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                    >取消</button>
                    <button
                      onClick={handleCreateWorkflowTemplate}
                      disabled={!wfName.trim() || wfSelectedNodes.length === 0}
                      className="flex-1 py-2.5 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:transform-none flex items-center justify-center gap-1.5"
                      style={{ background: "linear-gradient(135deg, rgba(236, 72, 153, 0.75), rgba(244, 114, 182, 0.65))", border: "1px solid rgba(244, 114, 182, 0.5)" }}
                    >
                      <Save className="w-4 h-4" /> 保存流程模板
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastProvider />
    </>
  );
}
