from __future__ import annotations
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from sqlalchemy.orm import selectinload
from app.models.asset import Asset, AssetRelation, AssetType, AssetSource, RelationType
from app.schemas.asset import AssetCreate, AssetUpdate, AssetSearchRequest


class AssetService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_asset(self, owner_id: uuid.UUID, data: AssetCreate) -> Asset:
        asset = Asset(
            owner_id=owner_id,
            title=data.title,
            asset_type=AssetType(data.asset_type.value),
            source=AssetSource(data.source.value),
            content=data.content,
            tags=data.tags,
            extra_metadata=data.extra_metadata,
            parent_asset_id=data.parent_asset_id,
        )
        self.db.add(asset)
        await self.db.flush()

        if data.parent_asset_id:
            relation = AssetRelation(
                source_asset_id=data.parent_asset_id,
                target_asset_id=asset.id,
                relation_type=RelationType.DERIVED_FROM,
            )
            self.db.add(relation)

        return asset

    async def get_asset(self, asset_id: uuid.UUID) -> Asset | None:
        result = await self.db.execute(select(Asset).where(Asset.id == str(asset_id)))
        return result.scalar_one_or_none()

    async def update_asset(self, asset_id: uuid.UUID, data: AssetUpdate) -> Asset | None:
        asset = await self.get_asset(asset_id)
        if not asset:
            return None
        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(asset, key, value)
        return asset

    async def delete_asset(self, asset_id: uuid.UUID) -> bool:
        asset = await self.get_asset(asset_id)
        if not asset:
            return False
        await self.db.delete(asset)
        return True

    async def search_assets(self, owner_id: uuid.UUID, params: AssetSearchRequest) -> list[Asset]:
        query = select(Asset).where(Asset.owner_id == str(owner_id))
        if params.query:
            query = query.where(
                or_(Asset.title.ilike(f"%{params.query}%"), Asset.content.ilike(f"%{params.query}%"))
            )
        if params.asset_type:
            query = query.where(Asset.asset_type == AssetType(params.asset_type.value))
        if params.source:
            query = query.where(Asset.source == AssetSource(params.source.value))
        if params.tags:
            query = query.where(Asset.tags.contains(params.tags))
        query = query.order_by(Asset.updated_at.desc()).offset(params.offset).limit(params.limit)
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_asset_relations(self, asset_id: uuid.UUID) -> dict:
        source_result = await self.db.execute(
            select(AssetRelation).where(AssetRelation.source_asset_id == str(asset_id))
        )
        target_result = await self.db.execute(
            select(AssetRelation).where(AssetRelation.target_asset_id == str(asset_id))
        )
        return {
            "derived_from": list(source_result.scalars().all()),
            "used_in": list(target_result.scalars().all()),
        }

    async def create_relation(
        self, source_id: uuid.UUID, target_id: uuid.UUID, relation_type: RelationType
    ) -> AssetRelation:
        relation = AssetRelation(
            source_asset_id=source_id,
            target_asset_id=target_id,
            relation_type=relation_type,
        )
        self.db.add(relation)
        await self.db.flush()
        return relation
