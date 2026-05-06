"use client";

import { useEffect, useState, useCallback } from "react";
import { adminApi } from "@/lib/api";
import { Search, RefreshCw, Trash2, Eye, EyeOff, FileText, Image, Music, Video, File } from "lucide-react";
import clsx from "clsx";

const TYPE_ICONS: Record<string, any> = {
  text: FileText,
  image: Image,
  audio: Music,
  video: Video,
  file: File,
};

const TYPE_COLORS: Record<string, string> = {
  text: "badge-blue",
  image: "badge-green",
  audio: "badge-yellow",
  video: "badge-purple",
  file: "badge-gray",
};

export default function AssetsPage() {
  const [assets, setAssets] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [assetType, setAssetType] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { limit: String(pageSize), offset: String(page * pageSize) };
      if (search) params.search = search;
      if (assetType) params.asset_type = assetType;
      const data = await adminApi.assets.list(params);
      setAssets(data.items);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [search, assetType, page]);

  useEffect(() => { loadAssets(); }, [loadAssets]);

  const handleTogglePublic = async (asset: any) => {
    await adminApi.assets.update(asset.id, { is_public: !asset.is_public });
    loadAssets();
  };

  const handleDelete = async (assetId: string) => {
    if (!confirm("确定要删除该资产吗？")) return;
    await adminApi.assets.delete(assetId);
    loadAssets();
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">资产管理</h1>
        <span className="text-sm text-gray-500">共 {total} 个资产</span>
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="input-field pl-10"
              placeholder="搜索资产标题..."
            />
          </div>
          <select
            value={assetType}
            onChange={(e) => { setAssetType(e.target.value); setPage(0); }}
            className="input-field w-32"
          >
            <option value="">全部类型</option>
            <option value="text">文本</option>
            <option value="image">图片</option>
            <option value="audio">音频</option>
            <option value="video">视频</option>
            <option value="file">文件</option>
          </select>
          <button onClick={loadAssets} className="btn-secondary">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-3 text-gray-500 font-medium">标题</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">类型</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">所有者</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">来源</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">可见性</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">创建时间</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => {
                const TypeIcon = TYPE_ICONS[a.asset_type] || File;
                return (
                  <tr key={a.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <TypeIcon className="w-4 h-4 text-gray-400" />
                        <span className="font-medium">{a.title}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className={clsx("badge", TYPE_COLORS[a.asset_type] || "badge-gray")}>{a.asset_type}</span>
                    </td>
                    <td className="py-3 px-3 text-gray-500 text-xs">{a.owner_email || a.owner_id.toString().slice(0, 8)}</td>
                    <td className="py-3 px-3 text-gray-500">{a.source}</td>
                    <td className="py-3 px-3">
                      <span className={clsx("badge", a.is_public ? "badge-green" : "badge-gray")}>
                        {a.is_public ? "公开" : "私有"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-500">{new Date(a.created_at).toLocaleDateString()}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleTogglePublic(a)}
                          className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-indigo-500"
                          title={a.is_public ? "设为私有" : "设为公开"}
                        >
                          {a.is_public ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => handleDelete(a.id)}
                          className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <span className="text-sm text-gray-500">第 {page + 1} / {totalPages} 页</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0} className="btn-secondary text-xs">上一页</button>
              <button onClick={() => setPage(Math.min(totalPages - 1, page + 1))} disabled={page >= totalPages - 1} className="btn-secondary text-xs">下一页</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
