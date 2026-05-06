# 拾光引擎 · 架构设计文档

## 一、项目概述

**拾光引擎** 是一个 AI 创作智能平台，核心功能是：

1. **深化创作创意** — 通过 AI 辅助拓展和优化灵感
2. **保存与调用创作资产** — 结构化管理文本、图片、音频、视频等数字资产
3. **整合资产发送给大模型** — 将资产通过 API 串联大模型进行内容生成
4. **生成内容二次创作** — AI 输出可继续存入资产库形成创作闭环

## 二、架构选型

### 总体架构：模块化单体 → 微服务演进

| 阶段 | 架构 | 说明 |
|------|------|------|
| **当前（MVP）** | 模块化单体 | FastAPI + Next.js，单仓库，模块间通过 Service 层解耦 |
| **增长期** | 服务拆分 | 将 AI 调用、资产存储、向量检索拆为独立服务 |
| **成熟期** | 微服务 + BFF | 前端 BFF 层聚合后端微服务，事件驱动解耦 |

### 技术栈

```
┌─────────────────────────────────────────────────────┐
│                    前端 (Frontend)                    │
│        Next.js 14 · React 18 · Tailwind CSS          │
│              TypeScript · Lucide Icons                │
├─────────────────────────────────────────────────────┤
│                    后端 (Backend)                     │
│           FastAPI · SQLAlchemy · Pydantic             │
│              Celery · JWT · SQLite/PostgreSQL          │
├──────────────┬──────────────┬────────────────────────┤
│   PostgreSQL │    Redis     │      MinIO (S3)         │
│   主数据库    │  缓存 + 队列  │    文件/媒体存储         │
├──────────────┴──────────────┴────────────────────────┤
│     Qdrant (向量数据库) · Docker Compose 编排         │
└─────────────────────────────────────────────────────┘
```

### 目录结构

```
shiguang/
├── docker-compose.yml          # 基础设施编排
├── .env.example                # 环境变量模板
├── ARCHITECTURE.md             # 架构文档（本文件）
├── index.html                  # 原始落地页参考
│
├── backend/                    # FastAPI 后端
│   ├── app/
│   │   ├── main.py             # 应用入口 + 生命周期
│   │   ├── config.py           # 配置管理（Pydantic Settings）
│   │   ├── core/
│   │   │   ├── database.py     # 异步 SQLAlchemy 引擎
│   │   │   ├── security.py     # JWT 认证 + 密码哈希
│   │   │   └── skill_loader.py # YAML Skill 热加载器
│   │   ├── models/             # SQLAlchemy 数据模型
│   │   │   ├── user.py         # 用户模型
│   │   │   ├── asset.py        # 资产模型（文字/图片/音频/视频）
│   │   │   ├── project.py      # 项目/工作区模型
│   │   │   ├── skill.py        # Skill 模型
│   │   │   └── ai_task.py      # AI 任务记录模型
│   │   ├── schemas/            # Pydantic 请求/响应 Schema
│   │   ├── api/                # REST API 路由
│   │   │   ├── auth.py         # 认证接口（登录/注册/刷新）
│   │   │   ├── assets.py       # 资产 CRUD 接口
│   │   │   ├── skills.py       # Skill 管理 + 调用接口
│   │   │   └── ai.py           # AI 生成任务接口
│   │   ├── services/           # 业务逻辑层
│   │   │   ├── asset_service.py
│   │   │   ├── skill_service.py
│   │   │   └── ai_service.py
│   │   └── skills/             # Skill YAML 定义文件
│   │       ├── novel_continue.yaml      # 小说续写
│   │       ├── style_rewrite.yaml       # 风格改写
│   │       ├── brainstorm.yaml          # 头脑风暴
│   │       ├── outline_generator.yaml   # 大纲生成
│   │       ├── smart_summary.yaml       # 智能摘要
│   │       ├── prompt_optimizer.yaml    # Prompt 优化
│   │       └── editorial_review.yaml    # 编辑审校
│   └── requirements.txt
│
├── frontend/                   # Next.js 前端
│   ├── src/
│   │   ├── app/                # App Router 页面
│   │   │   ├── page.tsx        # 首页（落地页）
│   │   │   ├── layout.tsx      # 根布局
│   │   │   ├── globals.css     # 全局样式
│   │   │   ├── assets/         # 资产库页面
│   │   │   ├── skills/         # 技能库页面
│   │   │   └── workspace/      # 工作区页面
│   │   │       ├── text/       # 文字工作台
│   │   │       ├── image/      # 图片工作台（预留）
│   │   │       ├── audio/      # 音频工作台（预留）
│   │   │       └── video/      # 视频工作台（预留）
│   │   ├── components/
│   │   │   └── home/           # 首页专用组件
│   │   │       ├── ClientShell.tsx   # 客户端交互组件
│   │   │       └── Interactions.tsx  # 按钮交互组件
│   │   ├── lib/
│   │   │   └── api.ts          # API 客户端封装
│   │   └── types/
│   │       └── index.ts        # TypeScript 类型定义
│   ├── package.json
│   ├── next.config.mjs
│   ├── tailwind.config.ts
│   └── tsconfig.json
```

## 三、核心设计

### 3.1 Skill 系统

Skill 是平台的核心创新——**可复用的、自描述的 Prompt 模板模块**。每个 Skill 是一个独立的 YAML 文件，包含完整的元数据、输入/输出 Schema 和执行指令。

```
┌─────────────────────────────────────────────────┐
│                  Skill 生命周期                    │
├──────────┬──────────┬───────────┬───────────────┤
│  定义    │   加载    │   调用    │   组合        │
│ YAML 文件 │ 热加载器  │ 参数渲染   │ 管道串联      │
│          │ 注册表   │ AI 调用   │ 条件分支      │
└──────────┴──────────┴───────────┴───────────────┘
```

**Skill YAML 结构：**

```yaml
name: novel_continue         # 唯一标识
display_name: 小说续写        # 展示名称
category: creative            # 分类：creative / text / image
description: ...              # 功能描述
version: 1.0.0

input_schema:                 # 入参定义
  type: object
  properties:
    text: { type: string, description: 原文 }
    style: { type: string, enum: [...] }
  required: [text]

output_schema:                # 出参定义
  type: object
  properties:
    continuation: { type: string }

prompt_template: |            # Prompt 模板（Jinja2 语法）
  你是一位专业小说家。请续写以下内容，风格为 {{ style }}：
  
  {{ text }}

model_config:                 # 模型推荐
  provider: openai
  recommended_model: gpt-4
  temperature: 0.8
  max_tokens: 2000

tags: [写作, 续写, 创意]       # 标签
```

**核心特性：**

| 特性 | 说明 |
|------|------|
| **热加载** | Skill YAML 文件修改后无需重启服务，自动检测并重载 |
| **版本管理** | 每个 Skill 有独立版本号，支持灰度发布 |
| **参数校验** | 基于 JSON Schema 的输入/输出自动验证 |
| **管道组合** | 多个 Skill 可串联：输出 A → 输入 B，形成复杂创作流水线 |
| **分类检索** | 按 category + tags 多维度筛选 |

### 3.2 资产库

资产是创作的原子单元，支持四种媒体类型：

```
┌──────────┬──────────┬──────────┬──────────┐
│ 文字资产  │ 图片资产  │ 音频资产  │ 视频资产  │
│ .txt     │ .png     │ .mp3     │ .mp4     │
│ .md      │ .jpg     │ .wav     │ .mov     │
│ .docx    │ .webp    │ .flac    │ .webm    │
└──────────┴──────────┴──────────┴──────────┘
```

**资产生命周期：**
```
创建 → 编辑 → 标记（Tag）→ 分类 → 关联（Link）→ 调用 → 归档
```

### 3.3 创作工作台

```
┌───────────────────────────────────────────────────┐
│                    文字工作台                      │
│  ┌──────────┐  ┌──────────────┐  ┌────────────┐  │
│  │ 资产面板  │  │   编辑区域    │  │  AI 面板   │  │
│  │          │  │              │  │            │  │
│  │ 浏览/搜索 │  │  Markdown    │  │ Skill 选择  │  │
│  │ 拖拽导入  │  │  实时预览     │  │ 参数调整    │  │
│  │ 分类筛选  │  │  历史版本     │  │ 结果预览    │  │
│  └──────────┘  └──────────────┘  └────────────┘  │
└───────────────────────────────────────────────────┘
```

### 3.4 AI 生成流程

```
用户选择资产 ──→ 选择 Skill ──→ 参数装配 ──→ API 调用 LLM
                                          │
                                    ┌─────┴─────┐
                                    │   LLM     │
                                    │ Provider  │
                                    └─────┬─────┘
                                          │
生成结果 ←── 格式校验 ←── 后处理 ←── 流式返回
   │
   └──→ 存入资产库（可二次创作）
```

## 四、数据模型

### 核心实体关系

```
User (1) ──── (N) Asset
User (1) ──── (N) Project
User (1) ──── (N) AITask
Asset (N) ──── (N) Project        # 资产可属于多个项目
AITask (1) ──── (1) Skill         # 每个任务关联一个技能
AITask (N) ──── (N) Asset         # 任务输入/输出关联资产
```

### 主要表结构

| 表名 | 说明 | 关键字段 |
|------|------|----------|
| `users` | 用户 | username, email, hashed_password |
| `assets` | 创作资产 | type（text/image/audio/video）, content, file_url, extra_metadata, tags |
| `projects` | 创作项目 | title, description, status |
| `project_assets` | 项目-资产关联 | project_id, asset_id |
| `skills` | 技能模板 | name, category, yaml_content, version |
| `ai_tasks` | AI 任务 | skill_name, input_data, output_data, status, provider |

## 五、API 设计

### RESTful 端点

```
# 认证
POST   /api/auth/register           # 注册
POST   /api/auth/login              # 登录
POST   /api/auth/refresh            # 刷新令牌

# 资产
GET    /api/assets                  # 资产列表（分页 + 筛选）
POST   /api/assets                  # 创建资产
GET    /api/assets/{id}             # 资产详情
PUT    /api/assets/{id}             # 更新资产
DELETE /api/assets/{id}             # 删除资产

# 技能
GET    /api/skills                  # 技能列表
GET    /api/skills/{name}           # 技能详情
POST   /api/skills/{name}/invoke    # 调用技能

# AI 任务
POST   /api/ai/generate             # 发起 AI 生成
GET    /api/ai/tasks/{id}           # 任务状态/结果
GET    /api/ai/tasks                # 任务历史
```

## 六、安全设计

- **认证**：JWT（Access Token + Refresh Token 双令牌机制）
- **密码**：bcrypt 哈希存储
- **CORS**：白名单跨域配置
- **文件上传**：类型白名单 + 大小限制 + MinIO 隔离存储
- **API 限流**：基于 Redis 的令牌桶算法（规划中）
- **内容审核**：AI 输出敏感词过滤（规划中）

## 七、部署方案

### Docker Compose 编排

```yaml
services:
  postgres:     # 主数据库
  redis:        # 缓存 + 消息队列
  minio:        # 对象存储
  qdrant:       # 向量数据库
  backend:      # FastAPI 应用
  frontend:     # Next.js 应用
  celery:       # 异步任务 Worker
```
