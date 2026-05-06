#!/bin/bash
# 拾光引擎启动脚本

echo "======================================"
echo "        拾光引擎 - 启动服务"
echo "======================================"

# 项目根目录
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 启动后端
echo ""
echo "🚀 启动后端服务..."
cd "$PROJECT_DIR/backend"
python3 -m uvicorn app.main:app --reload --port 8000 &
BACKEND_PID=$!
echo "✅ 后端已启动 (PID: $BACKEND_PID) - http://127.0.0.1:8000"

# 等待一下
sleep 2

# 启动前端
echo ""
echo "🚀 启动前端服务..."
cd "$PROJECT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!
echo "✅ 前端已启动 (PID: $FRONTEND_PID) - http://localhost:4000"

# 等待一下
sleep 2

# 启动管理前端
echo ""
echo "🚀 启动管理前端服务..."
cd "$PROJECT_DIR/admin"
npx next dev -p 5000 &
ADMIN_PID=$!
echo "✅ 管理前端已启动 (PID: $ADMIN_PID) - http://localhost:5000"

echo ""
echo "======================================"
echo "        服务已全部启动！"
echo "======================================"
echo "📱 前端地址: http://localhost:4000"
echo "🔧 后端地址: http://127.0.0.1:8000"
echo "🛠️  管理前端地址: http://localhost:5000"
echo ""
echo "按 Ctrl+C 停止所有服务"
echo "======================================"

# 捕获 Ctrl+C 停止所有进程
trap "echo ''; echo '🛑 正在停止服务...'; kill $BACKEND_PID $FRONTEND_PID $ADMIN_PID 2>/dev/null; echo '✅ 服务已停止'; exit 0" INT

# 保持脚本运行
wait
