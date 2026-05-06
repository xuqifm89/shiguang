"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Search, Plus, Trash2, Save, X, Check, Copy, FileText, Image, Music,
  Video, ExternalLink, Grid3X3, List, Filter, Tag, Clock, ArrowUpDown,
  Library, Eye, Edit3, MoreHorizontal, Layers, Sparkles, History,
  ChevronDown, ChevronUp, FolderOpen, Download, BarChart3, User, LogOut,
  Zap, Feather, FolderClosed, ChevronRight as ChevronRightIcon
} from "lucide-react";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

interface Asset {
  id: string; title: string; asset_type: string; source: string;
  content: string | null; tags: string[]; version: number;
  parent_asset_id: string | null; is_public: boolean;
  file_url: string | null;
  created_at: string; updated_at: string;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [assetTypeFilter, setAssetTypeFilter] = useState<string>("");
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newType, setNewType] = useState("text");
  const [newTags, setNewTags] = useState("");
  const [newProjectId, setNewProjectId] = useState("");
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [previewMode, setPreviewMode] = useState<"md" | "image" | "audio" | "video" | null>(null);
  const [editContent, setEditContent] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("token")) return;
    fetch("http://localhost:8000/api/v1/projects", {
      headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` }
    }).then(r => r.json()).then(setProjects).catch(() => {});
  }, []);

  const loadAssets = () => {
    if (typeof window !== "undefined" && !localStorage.getItem("token")) return;
    const params: Record<string, string> = {};
    if (query) params.query = query;
    if (assetTypeFilter) params.asset_type = assetTypeFilter;
    api.assets.list(params).then(setAssets).catch(() => {});
  };

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("token")) {
      window.location.href = "/login";
      return;
    }
    loadAssets();
  }, [query, assetTypeFilter]);

  const handleCreate = async () => {
    if (!newTitle) return;
    const tags = newTags.split(",").map(t => t.trim()).filter(Boolean);
    await api.assets.create({
      title: newTitle, content: newContent, asset_type: newType,
      source: "uploaded", tags,
      ...(newProjectId ? { project_id: newProjectId } : {})
    });
    setNewTitle(""); setNewContent(""); setNewTags(""); setNewProjectId(""); setShowCreate(false);
    loadAssets();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除？")) return;
    await api.assets.delete(id);
    if (previewAsset?.id === id) closePreview();
    loadAssets();
  };

  const handleBatchDelete = async () => {
    for (const id of selectedIds) await api.assets.delete(id);
    setSelectedIds(new Set()); setBatchMode(false);
    loadAssets();
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedIds(next);
  };

  const openPreview = (asset: Asset) => {
    setPreviewAsset(asset);
    if (asset.asset_type === "text") {
      setPreviewMode("md");
      setEditContent(asset.content || "");
    } else if (asset.asset_type === "image") {
      setPreviewMode("image");
    } else if (asset.asset_type === "audio") {
      setPreviewMode("audio");
    } else if (asset.asset_type === "video") {
      setPreviewMode("video");
    }
  };

  const closePreview = () => {
    setPreviewAsset(null);
    setPreviewMode(null);
    setEditContent("");
  };

  const handleSaveDocument = async () => {
    if (!previewAsset) return;
    setSaving(true);
    try {
      await api.assets.update(previewAsset.id, { content: editContent });
      loadAssets();
    } catch {}
    setSaving(false);
  };

  const typeIcons: Record<string, any> = { text: FileText, image: Image, audio: Music, video: Video, file: FolderClosed };
  const typeColors: Record<string, string> = {
    text: "#f9a8d4", image: "#a78bfa", audio: "#34d399", video: "#fbbf24", file: "#94a3b8",
  };

  const stats = {
    total: assets.length,
    text: assets.filter(a => a.asset_type === "text").length,
    ai: assets.filter(a => a.source === "ai_generated").length,
    recent: assets.filter(a => new Date(a.created_at).getTime() > Date.now() - 7 * 86400000).length,
  };

  const sidebarBg = "rgba(12, 8, 28, 0.7)";
  const borderColor = "rgba(255, 100, 150, 0.2)";

  return (
    <>
      <ParticleCanvas />

      <div className="glow-orb orb1" style={{ position: "fixed", width: "35vw", height: "35vw", top: "-10vh", left: "-8vw", background: "radial-gradient(circle, #ff4d7a, #a13e8a)", opacity: 0.15, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />
      <div className="glow-orb orb2" style={{ position: "fixed", width: "40vw", height: "40vw", bottom: "-10vh", right: "-8vw", background: "radial-gradient(circle, #b5418c, #5f2b77)", opacity: 0.12, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />

      <div className="h-screen flex relative z-[2] text-white">
        <aside
          className="w-56 flex flex-col shrink-0 p-3"
          style={{ background: sidebarBg, backdropFilter: "blur(16px)", borderRight: `1px solid ${borderColor}` }}
        >
          <Link href="/" className="text-base font-bold mb-4" style={{ background: "linear-gradient(to right, #f472b6, #a78bfa)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>拾光引擎·内容创作智能平台</Link>
          <nav className="flex flex-col gap-0.5">
            <Link href="/" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors">首页</Link>
            <Link href="/projects" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><FolderOpen className="w-4 h-4" /> 项目管理</Link>
            <Link href="/assets" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white bg-white/10 font-medium"><Library className="w-4 h-4" /> 资产库</Link>
            <Link href="/skills" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Zap className="w-4 h-4" /> 技能库</Link>
            <Link href="/workspace/text" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Feather className="w-4 h-4" /> 文字工作台</Link>
            <Link href="/workspace/image" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Image className="w-4 h-4" /> 图片工作台</Link>
            <Link href="/workspace/audio" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Music className="w-4 h-4" /> 音频工作台</Link>
            <Link href="/workspace/video" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Video className="w-4 h-4" /> 视频工作台</Link>
          </nav>

          <div className="flex-1 mt-6 space-y-3 overflow-y-auto">
            <p className="text-xs text-white/25 uppercase font-medium tracking-wider">类型筛选</p>
            {["", "text", "image", "audio", "video"].map(type => {
              const Icon = typeIcons[type] || FolderOpen;
              const count = type ? assets.filter(a => a.asset_type === type).length : assets.length;
              return (
                <button
                  key={type}
                  onClick={() => setAssetTypeFilter(type)}
                  className="flex items-center justify-between w-full px-2 py-1.5 rounded-lg text-xs transition-colors"
                  style={{
                    background: assetTypeFilter === type ? "rgba(236, 72, 153, 0.12)" : "transparent",
                    color: assetTypeFilter === type ? "#f9a8d4" : "rgba(255,255,255,0.4)",
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-3 h-3" /> {type || "全部"}
                  </span>
                  <span className="text-xs text-white/25">{count}</span>
                </button>
              );
            })}

            {projects.length > 0 && (
              <>
                <p className="text-xs text-white/25 uppercase font-medium tracking-wider mt-4">项目筛选</p>
                {projects.map(p => (
                  <button key={p.id} className="flex items-center justify-between w-full px-2 py-1.5 rounded-lg text-xs transition-colors truncate" style={{ color: "rgba(255,255,255,0.4)" }}>
                    <span className="truncate">{p.title}</span>
                  </button>
                ))}
              </>
            )}
          </div>

          <div className="mt-auto pt-4 space-y-1" style={{ borderTop: `1px solid ${borderColor}` }}>
            <div className="space-y-1 mb-3">
              <div className="flex justify-between text-xs"><span className="text-white/35">总资产</span><span className="text-white/60">{stats.total}</span></div>
              <div className="flex justify-between text-xs"><span className="text-white/35">文本资产</span><span className="text-white/60">{stats.text}</span></div>
              <div className="flex justify-between text-xs"><span className="text-white/35">AI 生成</span><span className="text-white/60">{stats.ai}</span></div>
              <div className="flex justify-between text-xs"><span className="text-white/35">近7日</span><span className="text-white/60">{stats.recent}</span></div>
            </div>
            <div className="pt-3 space-y-1" style={{ borderTop: `1px solid ${borderColor}` }}>
              <Link href="/profile" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[#ff98bf] hover:text-[#ffcdff] hover:bg-pink-500/10 transition-colors"><User className="w-4 h-4" /> 个人中心</Link>
              <button
                onClick={() => { if (confirm("确定退出？")) { localStorage.removeItem("token"); localStorage.removeItem("user"); window.location.href = "/login"; }}}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-red-400/60 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              ><LogOut className="w-4 h-4" /> 退出登录</button>
            </div>
          </div>
        </aside>

        <main className="flex-1 flex flex-col min-w-0" style={{ background: "rgba(10, 6, 24, 0.35)", backdropFilter: "blur(4px)" }}>
          <div
            className="p-4 flex items-center justify-between shrink-0"
            style={{ borderBottom: `1px solid ${borderColor}` }}
          >
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-bold flex items-center gap-2"><Library className="w-5 h-5 text-pink-400" /> 资产库</h1>
              <span className="text-xs text-white/20">{stats.total} 个资产</span>
            </div>
            <div className="flex items-center gap-2">
              {batchMode && (
                <>
                  <span className="text-sm text-[#f9a8d4]">{selectedIds.size} 已选</span>
                  <button onClick={handleBatchDelete} className="px-3 py-1.5 rounded-full text-sm text-red-400 transition-colors" style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.3)" }}>删除选中</button>
                  <button onClick={() => { setBatchMode(false); setSelectedIds(new Set()); }} className="px-3 py-1.5 rounded-full text-sm text-white/40 transition-colors" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>取消</button>
                </>
              )}
              <div className="flex rounded-full p-0.5" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <button onClick={() => setViewMode("grid")} className={`p-1.5 rounded-full transition-colors ${viewMode === "grid" ? "bg-white/10 text-white" : "text-white/30"}`}><Grid3X3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => setViewMode("list")} className={`p-1.5 rounded-full transition-colors ${viewMode === "list" ? "bg-white/10 text-white" : "text-white/30"}`}><List className="w-3.5 h-3.5" /></button>
              </div>
              <button onClick={() => setBatchMode(!batchMode)} className="p-1.5 rounded-lg text-white/30 hover:text-white/60 hover:bg-white/5 transition-colors"><Layers className="w-4 h-4" /></button>
              <button
                onClick={() => setShowCreate(!showCreate)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20"
                style={{ background: "linear-gradient(135deg, rgba(236,72,153,0.75), rgba(168,85,247,0.65))", border: "1px solid rgba(244,114,182,0.5)" }}
              >
                <Plus className="w-4 h-4" /> 新建资产
              </button>
            </div>
          </div>

          {showCreate && (
            <div className="mx-4 mt-4 p-5 rounded-2xl" style={{ background: "rgba(20, 12, 36, 0.5)", backdropFilter: "blur(12px)", border: "1px solid rgba(255, 100, 150, 0.25)" }}>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="资产标题 *"
                  className="rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none transition-colors"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                <input value={newTags} onChange={e => setNewTags(e.target.value)} placeholder="标签 (逗号分隔)"
                  className="rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none transition-colors"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
              </div>
              <textarea value={newContent} onChange={e => setNewContent(e.target.value)} placeholder="内容..." rows={4}
                className="w-full rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none resize-none mb-3 transition-colors"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
              {projects.length > 0 && (
                <select value={newProjectId} onChange={e => setNewProjectId(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 text-sm text-white focus:outline-none mb-3"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <option value="" style={{ background: "#1a1028" }}>不关联项目</option>
                  {projects.map(p => <option key={p.id} value={p.id} style={{ background: "#1a1028" }}>{p.title}</option>)}
                </select>
              )}
              <div className="flex items-center gap-2">
                {(["text", "image", "audio", "video"] as const).map(t => {
                  const Icon = typeIcons[t] || FileText;
                  return (
                    <button key={t} onClick={() => setNewType(t)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm capitalize transition-colors"
                      style={{
                        background: newType === t ? "rgba(236, 72, 153, 0.15)" : "rgba(255,255,255,0.03)",
                        color: newType === t ? "#f9a8d4" : "rgba(255,255,255,0.4)",
                        border: newType === t ? "1px solid rgba(236, 72, 153, 0.35)" : "1px solid rgba(255,255,255,0.08)",
                      }}>
                      <Icon className="w-3 h-3" /> {t}
                    </button>
                  );
                })}
                <div className="flex-1" />
                <button onClick={() => setShowCreate(false)} className="px-4 py-1.5 text-sm text-white/40 hover:text-white/70">取消</button>
                <button onClick={handleCreate}
                  className="px-5 py-1.5 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5"
                  style={{ background: "linear-gradient(135deg, rgba(236,72,153,0.75), rgba(168,85,247,0.65))", border: "1px solid rgba(244,114,182,0.5)" }}>
                  保存
                </button>
              </div>
            </div>
          )}

          <div className="p-4 flex items-center gap-3 shrink-0">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/15" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索资产..."
                className="w-full rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none transition-colors"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }} />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {viewMode === "grid" ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {assets.map(asset => {
                  const Icon = typeIcons[asset.asset_type] || FileText;
                  const selected = selectedIds.has(asset.id);
                  return (
                    <div
                      key={asset.id}
                      onClick={() => batchMode ? toggleSelect(asset.id) : openPreview(asset)}
                      className="group card-item cursor-pointer"
                      style={{
                        background: selected ? "rgba(236,72,153,0.12)" : "rgba(20, 12, 36, 0.45)",
                        border: selected ? "1px solid rgba(236,72,153,0.45)" : "1px solid rgba(255, 100, 150, 0.15)",
                        borderRadius: "1.25rem",
                        padding: "1.25rem",
                        transition: "all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1)",
                        textAlign: "left",
                      }}
                    >
                      {batchMode && (
                        <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors z-10"
                          style={{ background: selected ? "#ec4899" : "transparent", borderColor: selected ? "#ec4899" : "rgba(255,255,255,0.2)" }}>
                          {selected && <Check className="w-3 h-3 text-white" />}
                        </div>
                      )}
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                        style={{ background: `linear-gradient(135deg, ${typeColors[asset.asset_type]}20, ${typeColors[asset.asset_type]}08)`, border: `1px solid ${typeColors[asset.asset_type]}25` }}>
                        <Icon className="w-5 h-5" style={{ color: typeColors[asset.asset_type] }} />
                      </div>
                      <h3 className="text-sm font-medium text-white/85 truncate mb-1">{asset.title}</h3>
                      <p className="text-xs text-white/30 line-clamp-2 mb-2 leading-relaxed">{asset.content?.slice(0, 80) || "无内容"}</p>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="px-1.5 py-0.5 rounded-full"
                          style={{ background: asset.source === "ai_generated" ? "rgba(168,85,247,0.15)" : "rgba(255,255,255,0.05)", color: asset.source === "ai_generated" ? "#c4b5fd" : "rgba(255,255,255,0.35)" }}>
                          {asset.source === "ai_generated" ? "AI" : "手动"}
                        </span>
                        <span className="text-white/18">{new Date(asset.created_at).toLocaleDateString()}</span>
                      </div>
                      {!batchMode && (
                        <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5">
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(asset.id); }} className="p-1 rounded-lg hover:bg-red-500/15 text-white/25 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1">
                {assets.map(asset => {
                  const Icon = typeIcons[asset.asset_type] || FileText;
                  const selected = selectedIds.has(asset.id);
                  return (
                    <div
                      key={asset.id}
                      onClick={() => batchMode ? toggleSelect(asset.id) : openPreview(asset)}
                      className="flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-colors group"
                      style={{ background: selected ? "rgba(236,72,153,0.12)" : "transparent", border: selected ? "1px solid rgba(236,72,153,0.3)" : "1px solid transparent" }}
                    >
                      {batchMode && (
                        <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                          style={{ background: selected ? "#ec4899" : "transparent", borderColor: selected ? "#ec4899" : "rgba(255,255,255,0.2)" }}>
                          {selected && <Check className="w-3 h-3 text-white" />}
                        </div>
                      )}
                      <Icon className="w-5 h-5 text-white/25 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-white/75 truncate">{asset.title}</span>
                          {asset.source === "ai_generated" && <Sparkles className="w-3 h-3 text-purple-400 shrink-0" />}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-white/30">{asset.asset_type}</span>
                          <span className="text-white/10">·</span>
                          <span className="text-xs text-white/30">v{asset.version}</span>
                          <span className="text-white/10">·</span>
                          <span className="text-xs text-white/18">{new Date(asset.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-white/12">{asset.content?.length || 0} 字</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>

      {previewAsset && previewMode === "md" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={closePreview}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative w-[90vw] h-[85vh] rounded-2xl overflow-hidden flex flex-col" style={{ background: "rgba(16, 10, 32, 0.95)", border: `1px solid ${borderColor}` }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-2.5 shrink-0" style={{ borderBottom: `1px solid ${borderColor}`, background: "rgba(12, 8, 28, 0.8)" }}>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-pink-400" />
                <span className="text-sm font-medium text-white/80">{previewAsset.title}</span>
                {saving && <span className="text-[10px] text-white/20">保存中...</span>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleSaveDocument} className="flex items-center gap-1 px-3 py-1 rounded-full text-xs text-white/50 hover:text-white/80 hover:bg-white/5 transition-colors" style={{ border: "1px solid rgba(255,255,255,0.1)" }}>
                  <Save className="w-3 h-3" /> 保存
                </button>
                <button onClick={closePreview} className="p-1 rounded-lg hover:bg-white/5 text-white/30 hover:text-white/60"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 min-h-0" data-color-mode="dark">
              <MDEditor value={editContent} onChange={v => setEditContent(v || "")} height="100%" preview="edit" />
            </div>
          </div>
        </div>
      )}

      {previewAsset && previewMode === "image" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={closePreview}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative max-w-[90vw] max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <button onClick={closePreview} className="absolute -top-10 right-0 p-1 rounded-lg hover:bg-white/10 text-white/50 hover:text-white"><X className="w-5 h-5" /></button>
            {previewAsset.file_url ? (
              <img src={previewAsset.file_url} alt={previewAsset.title} className="max-w-full max-h-[85vh] object-contain rounded-lg" />
            ) : (
              <div className="flex flex-col items-center justify-center w-[60vw] h-[60vh] rounded-2xl" style={{ background: "rgba(16, 10, 32, 0.95)", border: `1px solid ${borderColor}` }}>
                <Image className="w-16 h-16 text-white/10 mb-3" />
                <p className="text-sm text-white/30">{previewAsset.title}</p>
                <p className="text-xs text-white/15 mt-1">图片暂无预览</p>
              </div>
            )}
          </div>
        </div>
      )}

      {previewAsset && previewMode === "audio" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={closePreview}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative w-[480px] rounded-2xl p-8" style={{ background: "rgba(16, 10, 32, 0.95)", border: `1px solid ${borderColor}` }} onClick={e => e.stopPropagation()}>
            <button onClick={closePreview} className="absolute top-3 right-3 p-1 rounded-lg hover:bg-white/5 text-white/30 hover:text-white/60"><X className="w-4 h-4" /></button>
            <div className="text-center">
              <Music className="w-14 h-14 mx-auto mb-4 text-white/10" />
              <p className="text-sm text-white/60 mb-1">{previewAsset.title}</p>
              <p className="text-xs text-white/20 mb-6">{new Date(previewAsset.created_at).toLocaleDateString()}</p>
              {previewAsset.file_url ? (
                <audio controls className="w-full" src={previewAsset.file_url} />
              ) : (
                <p className="text-xs text-white/15">音频暂无播放源</p>
              )}
            </div>
          </div>
        </div>
      )}

      {previewAsset && previewMode === "video" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={closePreview}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative w-[80vw] max-w-[960px] rounded-2xl overflow-hidden" style={{ background: "rgba(16, 10, 32, 0.95)", border: `1px solid ${borderColor}` }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-2.5" style={{ borderBottom: `1px solid ${borderColor}` }}>
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-yellow-400" />
                <span className="text-sm text-white/80">{previewAsset.title}</span>
              </div>
              <button onClick={closePreview} className="p-1 rounded-lg hover:bg-white/5 text-white/30 hover:text-white/60"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4">
              {previewAsset.file_url ? (
                <video controls className="w-full rounded-lg" src={previewAsset.file_url} />
              ) : (
                <div className="flex flex-col items-center justify-center py-20">
                  <Video className="w-16 h-16 text-white/10 mb-3" />
                  <p className="text-sm text-white/30">视频暂无播放源</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ToastProvider />
    </>
  );
}
