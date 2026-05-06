import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import select, or_
from app.core.database import async_session_factory, engine, Base
from app.core.security import hash_password
from app.models.user import User
from app.models.rbac import Role, Permission, RolePermission


ADMIN_EMAIL = "admin@shiguang.ai"
ADMIN_USERNAME = "admin"
ADMIN_PASSWORD = "admin123456"
ADMIN_DISPLAY_NAME = "系统管理员"


async def create_admin():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as session:
        result = await session.execute(
            select(User).where(or_(User.email == ADMIN_EMAIL, User.username == ADMIN_USERNAME))
        )
        existing = result.scalar_one_or_none()

        if existing:
            existing.is_superuser = True
            existing.is_active = True
            existing.user_type = "admin"
            existing.hashed_password = hash_password(ADMIN_PASSWORD)
            existing.display_name = ADMIN_DISPLAY_NAME
            existing.quota_limit = 999999
            print(f"[更新] 已有用户升级为管理员: {existing.email} (username={existing.username})")
        else:
            existing = User(
                email=ADMIN_EMAIL,
                username=ADMIN_USERNAME,
                display_name=ADMIN_DISPLAY_NAME,
                hashed_password=hash_password(ADMIN_PASSWORD),
                user_type="admin",
                is_active=True,
                is_superuser=True,
                quota_limit=999999,
            )
            session.add(existing)
            print(f"[创建] 管理员用户: {ADMIN_EMAIL}")

        await session.flush()
        await session.refresh(existing)

        result = await session.execute(select(Permission))
        existing_perms = result.scalars().all()
        if existing_perms:
            print(f"[跳过] RBAC 权限已存在 ({len(existing_perms)} 条)")
        else:
            default_permissions = [
                ("user:read", "users", "查看用户列表"),
                ("user:write", "users", "编辑用户信息"),
                ("user:delete", "users", "删除用户"),
                ("asset:read", "assets", "查看所有资产"),
                ("asset:write", "assets", "编辑资产"),
                ("asset:delete", "assets", "删除资产"),
                ("skill:read", "skills", "查看技能配置"),
                ("skill:write", "skills", "编辑技能配置"),
                ("ai:read", "ai", "查看 AI 任务"),
                ("ai:write", "ai", "管理 AI 任务"),
                ("settings:read", "settings", "查看系统设置"),
                ("settings:write", "settings", "修改系统设置"),
            ]
            perm_objs = []
            for code, module, desc in default_permissions:
                p = Permission(code=code, module=module, description=desc)
                session.add(p)
                perm_objs.append(p)
            await session.flush()
            print(f"[创建] RBAC 权限: {len(perm_objs)} 条")

        result = await session.execute(select(Role).where(Role.name == "admin"))
        admin_role = result.scalar_one_or_none()
        if admin_role:
            print(f"[跳过] admin 角色已存在 (id={admin_role.id})")
        else:
            if not existing_perms:
                result = await session.execute(select(Permission))
                perm_objs = result.scalars().all()

            admin_role = Role(name="admin", description="管理员，拥有所有权限")
            admin_role.permissions = list(perm_objs)
            session.add(admin_role)

            editor_role = Role(name="editor", description="运营编辑")
            editor_role.permissions = [p for p in perm_objs if p.code in (
                "user:read", "asset:read", "asset:write", "asset:delete",
                "skill:read", "ai:read",
            )]
            session.add(editor_role)

            viewer_role = Role(name="viewer", description="只读查看者")
            viewer_role.permissions = [p for p in perm_objs if p.code.endswith(":read")]
            session.add(viewer_role)

            await session.flush()
            await session.refresh(admin_role)
            print(f"[创建] RBAC 角色: admin, editor, viewer")

        existing.role_id = admin_role.id
        await session.flush()
        print(f"[绑定] 用户 {existing.email} → admin 角色")

        await session.commit()

    print("\n" + "=" * 50)
    print("管理员账号注册完成！")
    print(f"  邮箱:   {existing.email}")
    print(f"  用户名: {existing.username}")
    print(f"  密码:   {ADMIN_PASSWORD}")
    print(f"  类型:   admin (管理端)")
    print(f"  权限:   superuser + admin 角色")
    print("=" * 50)


if __name__ == "__main__":
    asyncio.run(create_admin())
