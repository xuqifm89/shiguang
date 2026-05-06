"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Zap, RefreshCw, Code, Play, X, Check, Copy, ArrowRight,
  ChevronDown, ChevronRight, Layers, Edit3, Heart, Eye,
  Settings, Cpu, Gauge, Plus, FileText, Sparkles, User, LogOut,
  Library, Feather, FolderOpen, Image, Music, Video, Save
} from "lucide-react";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

interface Skill {
  skill_id: string; name: string; category: string; description: string;
  version: string; model_preference: string; default_params: any;
  input_schema: any; output_schema: any; output_type: string;
  is_builtin: boolean;
}

export default function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [editContent, setEditContent] = useState("");
  const [showInvoke, setShowInvoke] = useState(false);
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>("");
  const [pipelineSkills, setPipelineSkills] = useState<Skill[]>([]);
  const [activeTab, setActiveTab] = useState<"browse" | "pipeline">("browse");
  const [expandedCategory, setExpandedCategory] = useState<Set<string>>(new Set(["creative"]));

  const loadSkills = () => {
    if (typeof window !== "undefined" && !localStorage.getItem("token")) return;
    api.skills.list().then(s => {
      setSkills(s);
      const cats = new Set(s.map(sk => sk.category));
      setExpandedCategory(cats);
    }).catch(() => {});
  };

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("token")) {
      window.location.href = "/login";
      return;
    }
    loadSkills();
  }, []);

  const handleReload = async () => {
    await api.skills.reload();
    loadSkills();
  };

  const handleSelect = (skill: Skill) => {
    setSelectedSkill(skill);
    setShowPreview(true);
    setShowInvoke(false);
    const yamlContent = generateSkillYaml(skill);
    setEditContent(yamlContent);
    const vars: Record<string, string> = {};
    if (skill.input_schema) {
      Object.entries(skill.input_schema).forEach(([key, config]: [string, any]) => {
        vars[key] = config.default || "";
      });
    }
    setVariables(vars);
  };

  const generateSkillYaml = (skill: Skill): string => {
    return `# ${skill.name}

${skill.description}

## 基本信息

- **技能ID**: ${skill.skill_id}
- **分类**: ${skill.category}
- **版本**: v${skill.version}
- **推荐模型**: ${skill.model_preference}
- **输出类型**: ${skill.output_type}
- **类型**: ${skill.is_builtin ? "官方技能（不可修改）" : "自建技能（可修改）"}

## 输入参数

\`\`\`json
${JSON.stringify(skill.input_schema, null, 2)}
\`\`\`

## 输出格式

\`\`\`json
${JSON.stringify(skill.output_schema, null, 2)}
\`\`\`

## 默认参数

\`\`\`json
${JSON.stringify(skill.default_params, null, 2)}
\`\`\`
`;
  };

  const handleInvoke = async () => {
    if (!selectedSkill) return;
    setLoading(true);
    setResult("");
    try {
      const res = await api.skills.invoke({
        skill_id: selectedSkill.skill_id,
        variables,
        input_asset_ids: [],
      });
      setResult(JSON.stringify(res, null, 2));
    } catch (e: any) {
      setResult(`错误: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addToPipeline = (skill: Skill) => {
    if (pipelineSkills.find(s => s.skill_id === skill.skill_id)) return;
    setPipelineSkills([...pipelineSkills, skill]);
  };

  const removeFromPipeline = (skillId: string) => {
    setPipelineSkills(pipelineSkills.filter(s => s.skill_id !== skillId));
  };

  const grouped = skills.reduce<Record<string, Skill[]>>((acc, s) => {
    (acc[s.category] = acc[s.category] || []).push(s);
    return acc;
  }, {});

  const categoryLabels: Record<string, string> = { creative: "创意深化", text: "文字处理", image: "图像创作" };
  const categoryColors: Record<string, string> = {
    creative: "#fbbf24", text: "#60a5fa", image: "#f472b6",
  };

  const sidebarBg = "rgba(12, 8, 28, 0.7)";
  const borderColor = "rgba(255, 100, 150, 0.2)";

  return (
    <>
      <ParticleCanvas />

      <div className="glow-orb orb1" style={{ position: "fixed", width: "35vw", height: "35vw", top: "-10vh", left: "-8vw", background: "radial-gradient(circle, #eab308, #d97706)", opacity: 0.1, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />
      <div className="glow-orb orb2" style={{ position: "fixed", width: "40vw", height: "40vw", bottom: "-10vh", right: "-8vw", background: "radial-gradient(circle, #f59e0b, #b45309)", opacity: 0.08, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />

      <div className="h-screen flex relative z-[2] text-white">
        <aside
          className="w-56 flex flex-col shrink-0 p-3"
          style={{ background: sidebarBg, backdropFilter: "blur(16px)", borderRight: `1px solid ${borderColor}` }}
        >
          <Link href="/" className="text-base font-bold mb-4" style={{ background: "linear-gradient(to right, #f472b6, #a78bfa)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>拾光引擎·内容创作智能平台</Link>
          <nav className="flex flex-col gap-0.5">
            <Link href="/" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors">首页</Link>
            <Link href="/projects" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><FolderOpen className="w-4 h-4" /> 项目管理</Link>
            <Link href="/assets" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white hover:bg-white/5 transition-colors"><Library className="w-4 h-4" /> 资产库</Link>
            <Link href="/skills" className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white bg-white/10 font-medium"><Zap className="w-4 h-4" /> 技能库</Link>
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

        <main className="flex-1 flex flex-col min-w-0" style={{ background: "rgba(10, 6, 24, 0.35)", backdropFilter: "blur(4px)" }}>
          <div className="p-4 flex items-center justify-between shrink-0" style={{ borderBottom: `1px solid ${borderColor}` }}>
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-bold flex items-center gap-2"><Zap className="w-5 h-5 text-amber-400" /> 技能库</h1>
              <span className="text-xs text-white/20">{skills.length} 个技能</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-full p-0.5" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <button onClick={() => setActiveTab("browse")} className={`px-3 py-1.5 rounded-full transition-colors text-sm ${activeTab === "browse" ? "bg-white/10 text-white" : "text-white/30"}`}>浏览</button>
                <button onClick={() => setActiveTab("pipeline")} className={`px-3 py-1.5 rounded-full transition-colors text-sm ${activeTab === "pipeline" ? "bg-white/10 text-white" : "text-white/30"}`}>
                  调用链 {pipelineSkills.length > 0 && `(${pipelineSkills.length})`}
                </button>
              </div>
              <button onClick={handleReload} className="p-1.5 rounded-lg text-white/30 hover:text-white/60 hover:bg-white/5 transition-colors" title="热加载"><RefreshCw className="w-4 h-4" /></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "browse" ? (
              <div className="space-y-6">
                {Object.entries(grouped).map(([category, categorySkills]) => (
                  <div key={category}>
                    <button
                      onClick={() => {
                        const next = new Set(expandedCategory);
                        next.has(category) ? next.delete(category) : next.add(category);
                        setExpandedCategory(next);
                      }}
                      className="flex items-center gap-2 w-full text-left mb-3 group"
                    >
                      {expandedCategory.has(category) ? <ChevronDown className="w-4 h-4 text-white/25" /> : <ChevronRight className="w-4 h-4 text-white/25" />}
                      <span className="text-sm font-semibold text-white/65">{categoryLabels[category] || category}</span>
                      <span className="text-xs text-white/18 px-1.5 py-0.5 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }}>{categorySkills.length}</span>
                    </button>

                    {expandedCategory.has(category) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 ml-6">
                        {categorySkills.map(skill => {
                          const color = categoryColors[category] || "#a78bfa";
                          return (
                            <div
                              key={skill.skill_id}
                              onClick={() => handleSelect(skill)}
                              className="group cursor-pointer card-item"
                              style={{
                                background: "rgba(20, 12, 36, 0.45)",
                                border: "1px solid rgba(255, 100, 150, 0.15)",
                                borderRadius: "1.25rem",
                                padding: "1.25rem",
                                transition: "all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1)",
                              }}
                            >
                              <div className="flex items-start justify-between mb-3">
                                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                                  style={{ background: `linear-gradient(135deg, ${color}20, ${color}08)`, border: `1px solid ${color}25` }}>
                                  <Zap className="w-5 h-5" style={{ color }} />
                                </div>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={(e) => { e.stopPropagation(); addToPipeline(skill); }} className="p-1 rounded-lg hover:bg-purple-500/15 text-white/25 hover:text-purple-400" title="加入调用链"><Plus className="w-3.5 h-3.5" /></button>
                                </div>
                              </div>
                              <h3 className="text-sm font-semibold text-white/85 mb-1">{skill.name}</h3>
                              <p className="text-xs text-white/35 line-clamp-2 mb-3 leading-relaxed">{skill.description}</p>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="flex items-center gap-1 text-white/25"><Cpu className="w-3 h-3" /> {skill.model_preference}</span>
                                <span className="text-white/12">v{skill.version}</span>
                                {skill.is_builtin && <span className="px-1.5 py-0.5 rounded-full text-[10px]" style={{ background: "rgba(251,191,36,0.12)", color: "#fcd34d" }}>官方</span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-sm text-white/40 mb-2">技能调用链 — 将多个技能串联，前一个的输出自动成为后一个的输入</div>
                {pipelineSkills.length === 0 ? (
                  <div className="text-center py-20 text-white/15">
                    <Layers className="w-14 h-14 mx-auto mb-4 opacity-15" />
                    <p className="text-sm">还没有技能加入调用链</p>
                    <p className="text-xs mt-1">在技能浏览页点击 + 按钮添加</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pipelineSkills.map((skill, i) => (
                      <div key={skill.skill_id} className="flex items-center gap-3">
                        <div className="flex-1 p-3 rounded-xl flex items-center gap-3"
                          style={{ background: "rgba(20, 12, 36, 0.5)", border: `1px solid ${borderColor}` }}>
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold"
                            style={{ background: "rgba(251, 191, 36, 0.15)", color: "#fbbf24" }}>{i + 1}</div>
                          <div className="flex-1">
                            <span className="text-sm text-white/80">{skill.name}</span>
                            <span className="text-xs text-white/25 ml-2">{skill.model_preference}</span>
                          </div>
                          <button onClick={() => removeFromPipeline(skill.skill_id)} className="text-white/15 hover:text-red-400"><X className="w-3.5 h-3.5" /></button>
                        </div>
                        {i < pipelineSkills.length - 1 && <ArrowRight className="w-4 h-4 text-white/12 shrink-0" />}
                      </div>
                    ))}
                    <button className="flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5 mt-3"
                      style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.7), rgba(236,72,153,0.7))", border: "1px solid rgba(192,132,252,0.4)" }}>
                      <Play className="w-3.5 h-3.5" /> 执行调用链
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {showPreview && selectedSkill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => { setShowPreview(false); setSelectedSkill(null); }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative w-[90vw] h-[85vh] rounded-2xl overflow-hidden flex flex-col" style={{ background: "rgba(16, 10, 32, 0.95)", border: `1px solid ${borderColor}` }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-2.5 shrink-0" style={{ borderBottom: `1px solid ${borderColor}`, background: "rgba(12, 8, 28, 0.8)" }}>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-medium text-white/80">{selectedSkill.name}</span>
                {selectedSkill.is_builtin && <span className="px-1.5 py-0.5 rounded-full text-[10px]" style={{ background: "rgba(251,191,36,0.12)", color: "#fcd34d" }}>官方</span>}
                {!selectedSkill.is_builtin && <span className="px-1.5 py-0.5 rounded-full text-[10px]" style={{ background: "rgba(168,85,247,0.12)", color: "#c4b5fd" }}>自建</span>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setShowInvoke(!showInvoke)} className="flex items-center gap-1 px-3 py-1 rounded-full text-xs text-white/50 hover:text-white/80 hover:bg-white/5 transition-colors" style={{ border: "1px solid rgba(255,255,255,0.1)" }}>
                  <Play className="w-3 h-3" /> 调试
                </button>
                <button onClick={() => addToPipeline(selectedSkill)} className="flex items-center gap-1 px-3 py-1 rounded-full text-xs text-white/50 hover:text-white/80 hover:bg-white/5 transition-colors" style={{ border: "1px solid rgba(255,255,255,0.1)" }}>
                  <Layers className="w-3 h-3" /> 加入调用链
                </button>
                <button onClick={() => { setShowPreview(false); setSelectedSkill(null); }} className="p-1 rounded-lg hover:bg-white/5 text-white/30 hover:text-white/60"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 min-h-0 flex">
              <div className="flex-1 min-h-0" data-color-mode="dark">
                <MDEditor value={editContent} onChange={v => { if (!selectedSkill.is_builtin) setEditContent(v || ""); }} height="100%" preview={selectedSkill.is_builtin ? "preview" : "edit"} />
              </div>
              {showInvoke && (
                <div className="w-80 shrink-0 flex flex-col overflow-y-auto p-4 space-y-3" style={{ borderLeft: `1px solid ${borderColor}`, background: "rgba(12, 8, 28, 0.5)" }}>
                  <h4 className="text-sm font-medium text-white/60 flex items-center gap-1.5"><Play className="w-3.5 h-3.5" /> 在线调试</h4>
                  {selectedSkill.input_schema && Object.entries(selectedSkill.input_schema).map(([key, config]: [string, any]) => (
                    <div key={key}>
                      <label className="text-xs text-white/40 block mb-1">
                        {config.description || key}
                        {config.required !== false && <span className="text-amber-400 ml-0.5">*</span>}
                      </label>
                      {config.enum ? (
                        <select value={variables[key] || ""} onChange={e => setVariables(prev => ({ ...prev, [key]: e.target.value }))}
                          className="w-full rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none"
                          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                          {config.enum.map((opt: string) => (<option key={opt} value={opt} style={{ background: "#1a1028" }}>{opt}</option>))}
                        </select>
                      ) : (
                        <input
                          type={config.type === "number" ? "number" : "text"}
                          value={variables[key] || ""}
                          onChange={e => setVariables(prev => ({ ...prev, [key]: e.target.value }))}
                          placeholder={config.default ? `默认: ${config.default}` : "输入值..."}
                          className="w-full rounded-lg px-2 py-1.5 text-xs text-white placeholder-white/12 focus:outline-none"
                          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                      )}
                    </div>
                  ))}
                  <button onClick={handleInvoke} disabled={loading}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium text-white disabled:opacity-30 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-500/15"
                    style={{ background: "linear-gradient(135deg, rgba(245,158,11,0.8), rgba(249,115,22,0.7))", border: "1px solid rgba(251,191,36,0.4)" }}>
                    {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    {loading ? "调用中..." : "执行"}
                  </button>
                  {result && (
                    <div className="p-3 rounded-xl" style={{ background: "rgba(10,6,24,0.6)", border: `1px solid ${borderColor}` }}>
                      <pre className="text-xs text-white/50 font-mono whitespace-pre-wrap">{result}</pre>
                    </div>
                  )}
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
