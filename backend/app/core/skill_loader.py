from __future__ import annotations
import os
import yaml
import glob
from dataclasses import dataclass, field
from app.config import get_settings

settings = get_settings()


@dataclass
class SkillDefinition:
    skill_id: str
    name: str
    category: str
    description: str = ""
    version: str = "1.0.0"
    model_preference: str = "gpt-4o"
    default_params: dict = field(default_factory=dict)
    input_schema: dict = field(default_factory=dict)
    output_schema: dict = field(default_factory=dict)
    system_prompt: str = ""
    user_prompt_template: str = ""
    output_type: str = "text"
    source_file: str = ""
    is_builtin: bool = True

    def render_user_prompt(self, variables: dict) -> str:
        prompt = self.user_prompt_template
        for key, value in variables.items():
            placeholder = "{" + key + "}"
            prompt = prompt.replace(placeholder, str(value))
        return prompt

    def build_messages(self, variables: dict, asset_contents: list[str] | None = None) -> list[dict]:
        messages = []
        if self.system_prompt:
            messages.append({"role": "system", "content": self.system_prompt})

        user_prompt = self.render_user_prompt(variables)

        if asset_contents:
            context_block = "\n\n---\n\n".join(asset_contents)
            user_prompt = f"【参考素材】\n{context_block}\n\n---\n\n【任务】\n{user_prompt}"

        messages.append({"role": "user", "content": user_prompt})
        return messages


class SkillLoader:
    def __init__(self, skills_dir: str | None = None):
        self.skills_dir = skills_dir or settings.SKILLS_DIR
        self._skills: dict[str, SkillDefinition] = {}

    def load_all(self) -> dict[str, SkillDefinition]:
        self._skills = {}
        base_dir = os.path.join(os.getcwd(), self.skills_dir) if not os.path.isabs(self.skills_dir) else self.skills_dir

        patterns = [
            os.path.join(base_dir, "**", "*.skill.yaml"),
            os.path.join(base_dir, "**", "*.skill.yml"),
        ]

        for pattern in patterns:
            for filepath in glob.glob(pattern, recursive=True):
                try:
                    skill = self._load_single(filepath)
                    self._skills[skill.skill_id] = skill
                except Exception as e:
                    print(f"[SkillLoader] Failed to load {filepath}: {e}")

        return self._skills

    def _load_single(self, filepath: str) -> SkillDefinition:
        with open(filepath, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f)

        return SkillDefinition(
            skill_id=data["skill_id"],
            name=data["name"],
            category=data["category"],
            description=data.get("description", ""),
            version=data.get("version", "1.0.0"),
            model_preference=data.get("model_preference", "gpt-4o"),
            default_params=data.get("default_params", {}),
            input_schema=data.get("input_schema", {}),
            output_schema=data.get("output_schema", {}),
            system_prompt=data.get("system_prompt", ""),
            user_prompt_template=data.get("user_prompt_template", ""),
            output_type=data.get("output_type", "text"),
            source_file=filepath,
            is_builtin=data.get("is_builtin", True),
        )

    def get(self, skill_id: str) -> SkillDefinition | None:
        return self._skills.get(skill_id)

    def list_all(self) -> list[SkillDefinition]:
        return list(self._skills.values())

    def list_by_category(self, category: str) -> list[SkillDefinition]:
        return [s for s in self._skills.values() if s.category == category]

    def get_categories(self) -> list[str]:
        return list({s.category for s in self._skills.values()})


_loader: SkillLoader | None = None


def get_skill_loader() -> SkillLoader:
    global _loader
    if _loader is None:
        _loader = SkillLoader()
        _loader.load_all()
    return _loader


def reload_skills() -> SkillLoader:
    global _loader
    _loader = SkillLoader()
    _loader.load_all()
    return _loader
