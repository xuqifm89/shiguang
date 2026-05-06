from __future__ import annotations
from app.core.skill_loader import SkillLoader, get_skill_loader, reload_skills, SkillDefinition


class SkillRegistry:
    def __init__(self):
        self.loader: SkillLoader = get_skill_loader()

    def list_skills(self, category: str | None = None) -> list[SkillDefinition]:
        if category:
            return self.loader.list_by_category(category)
        return self.loader.list_all()

    def get_skill(self, skill_id: str) -> SkillDefinition | None:
        return self.loader.get(skill_id)

    def get_categories(self) -> list[str]:
        return self.loader.get_categories()

    def reload(self):
        self.loader = reload_skills()


skill_registry = SkillRegistry()
