import asyncio
from app.core.database import async_session_factory
from app.models.workflow import ProjectWorkflowStep
from app.models.project import Project
from sqlalchemy import select

DEFAULT_WORKFLOW_TEMPLATES = {
    "文学创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容"],
    "连载漫画": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "音画提示词生成", "场景图设计", "角色图设计", "分镜图生成", "漫画生成"],
    "有声书创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "角色音库设计", "有声书配音"],
    "影视创作": ["初步创意", "世界设定", "剧情大纲", "人物角色", "剧情细纲", "剧情内容", "剧情拆解", "音画提示词生成", "场景图设计", "角色图设计", "道具图设计", "角色音库设计", "分镜图生成", "视频生成"],
    "音乐创作": ["初步创意", "歌词生成", "音乐生成"],
    "IP连载": ["初步创意", "剧情内容", "角色音库设计", "场景图设计", "数字人视频合成"],
}

PROJECT_TYPE_CATEGORY = {
    "长篇小说": "文学创作", "中短篇小说": "文学创作",
    "影视剧本": "影视创作", "漫剧": "影视创作", "短剧": "影视创作",
    "连载漫画": "连载漫画", "有声书": "有声书创作",
    "音乐创作": "音乐创作", "IP连载": "IP连载",
}

NODE_CONFIG = {
    "初步创意": ("文档", "single-text"), "世界设定": ("文档", "single-text"),
    "剧情大纲": ("文档", "single-text"), "人物角色": ("文档", "single-text"),
    "剧情细纲": ("文档", "single-text"), "剧情内容": ("文档", "single-text"),
    "剧情拆解": ("文档", "multi-text"), "音画提示词生成": ("文档", "prompt-gen"),
    "场景图设计": ("图片", "image-gen"), "角色图设计": ("图片", "image-gen"),
    "道具图设计": ("图片", "image-gen"), "角色音库设计": ("音频", "audio-gen"),
    "分镜图生成": ("图片", "image-gen"), "漫画生成": ("图片", "image-gen"),
    "有声书配音": ("音频", "audio-gen"), "视频生成": ("视频", "video-gen"),
    "歌词生成": ("文档", "single-text"), "音乐生成": ("音频", "music-gen"),
    "数字人视频合成": ("视频", "digital-human"),
}

async def main():
    async with async_session_factory() as db:
        result = await db.execute(select(Project))
        projects = result.scalars().all()
        for p in projects:
            existing = await db.execute(
                select(ProjectWorkflowStep).where(ProjectWorkflowStep.project_id == p.id)
            )
            if existing.scalars().first():
                print(f"SKIP {p.title} (already has steps)")
                continue
            category = PROJECT_TYPE_CATEGORY.get(p.project_type, "文学创作")
            steps = DEFAULT_WORKFLOW_TEMPLATES.get(category, DEFAULT_WORKFLOW_TEMPLATES["文学创作"])
            for i, name in enumerate(steps, 1):
                cfg = NODE_CONFIG.get(name, ("文档", "single-text"))
                step = ProjectWorkflowStep(
                    project_id=p.id, step_name=name, step_order=i,
                    folder_type=cfg[0], page_type=cfg[1], status="pending"
                )
                db.add(step)
            print(f"ADD {p.title} ({category}): {len(steps)} steps")
        await db.commit()

asyncio.run(main())
