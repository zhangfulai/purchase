# ERP Admin - 采购管理后台

> 一个基于 React + FastAPI 的全栈采购管理系统，支持供应商管理、SKU 管理、采购订单、库存管理等核心功能。

## 在线演示

- 前端: http://localhost:5173
- API 文档: http://localhost:8000/docs

## 技术栈

| 层级 | 技术 |
|------|------|
| **前端** | React 19 + TypeScript + Vite + Tailwind CSS v4 + Ant Design 6 |
| **状态管理** | Zustand + TanStack Query |
| **路由** | React Router v7 |
| **后端** | Python 3.12 + FastAPI + SQLAlchemy 2.0 + Pydantic v1 |
| **数据库** | PostgreSQL 16 |
| **缓存** | Redis |
| **迁移** | Alembic |
| **认证** | JWT (python-jose) + bcrypt |
| **部署** | Docker Compose |

## 功能模块

- **品类管理** — 商品分类的增删改查
- **SKU 管理** — 商品规格与 SKU 管理
- **供应商管理** — 供应商信息维护
- **采购订单** — 采购流程：草稿 → 待审批 → 已审批 → 部分/全部到货 → 取消
- **库存管理** — 实时库存查询与出入库记录
- **用户认证** — JWT 登录、Token 自动刷新、权限控制

## 快速开始

### 环境要求

- Docker & Docker Compose
- Node.js 20+ (本地前端开发)
- Python 3.12+ (本地后端开发)

### 1. 克隆项目

```bash
git clone https://github.com/zhangfulai/purchase.git
cd purchase
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，修改 SECRET_KEY 等配置
```

### 3. 一键启动（Docker Compose）

```bash
docker-compose up -d
```

服务启动后访问：
- 前端界面: http://localhost:5173
- API 文档: http://localhost:8000/docs
- 健康检查: http://localhost:8000/health

默认管理员账号: `admin` / `admin123`

### 4. 查看日志

```bash
docker-compose logs -f backend   # 后端日志
docker-compose logs -f frontend  # 前端日志
```

### 5. 停止服务

```bash
docker-compose down
# 如需清除数据卷
docker-compose down -v
```

---

## 本地开发

### 后端开发

```bash
cd backend

# 创建虚拟环境
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt

# 确保 PostgreSQL 和 Redis 已启动
docker-compose up -d db redis

# 运行开发服务器
uvicorn app.main:app --reload --port 8000

# 数据库迁移
alembic revision --autogenerate -m "描述"
alembic upgrade head
alembic downgrade -1

# 运行测试
pytest
```

### 前端开发

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器（自动代理 /api 到 localhost:8000）
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview

# 代码检查
npm run lint
```

---

## 项目结构

```
.
├── backend/                    # FastAPI 后端
│   ├── app/
│   │   ├── api/v1/endpoints/   # API 路由 (auth, categories, skus, dealers, ...)
│   │   ├── core/               # 配置、数据库、安全、异常处理、响应工具
│   │   ├── models/             # SQLAlchemy ORM 模型
│   │   ├── schemas/            # Pydantic 请求/响应模型
│   │   ├── crud/               # 数据库 CRUD 操作
│   │   ├── services/           # 业务逻辑层
│   │   ├── tasks/              # Celery 异步任务
│   │   ├── utils/              # 工具函数
│   │   └── main.py             # FastAPI 入口
│   ├── alembic/                # 数据库迁移
│   └── requirements.txt
│
├── frontend/                   # React 前端
│   ├── src/
│   │   ├── pages/              # 页面组件
│   │   ├── components/         # 共享组件 (布局、路由守卫)
│   │   ├── services/           # API 客户端 (axios + JWT 自动刷新)
│   │   ├── stores/             # Zustand 状态管理
│   │   ├── hooks/              # 自定义 React Hooks
│   │   ├── types/              # TypeScript 类型定义
│   │   ├── utils/              # 工具函数
│   │   ├── router.tsx          # 路由配置
│   │   └── main.tsx            # 应用入口
│   ├── package.json
│   └── vite.config.ts
│
├── docker-compose.yml          # Docker Compose 配置
├── .env.example                # 环境变量模板
└── README.md
```

---

## API 规范

- **Base URL**: `/api/v1`
- **认证方式**: OAuth2 Password Flow (JWT Access Token + Refresh Token)
- **响应格式**:
  ```json
  {
    "code": 200,
    "data": {},
    "message": "success"
  }
  ```
- **文件上传**: 静态文件服务 `/uploads`

---

## 核心设计

### 认证流程
- 登录获取 `access_token` (30分钟) 和 `refresh_token` (7天)
- 前端 axios 拦截器自动处理 Token 刷新
- Token 过期或无效时自动跳转登录页

### 采购订单状态流转
```
草稿 → 待审批 → 已审批 → 部分到货 → 全部到货
                    ↓
                  已取消
```

### 库存管理
- 入库自动更新 `Inventory.quantity`
- 每次库存变动生成 `InventoryLog` 记录
- 支持多种变动类型: `purchase_in`, `sale_out`, `adjust`, `check`

---

## 许可证

MIT
