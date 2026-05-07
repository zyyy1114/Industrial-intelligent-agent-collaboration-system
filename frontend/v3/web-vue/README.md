# 工业智能体协作系统 - 前端

基于 Vue 3 + Vite + Pinia 构建的工业智能体协作系统前端应用，用于语义通信物料检测任务的创建、监控和管理。

## 功能模块

| 模块 | 路由 | 说明 |
|------|------|------|
| 演示主页 | `/` | 实时动画展示物料检测流程，含机械臂状态、料框统计、语义压缩率等 |
| 任务管理 | `/tasks` | 创建/取消/查看物料检测任务，支持流式(SSE)和非流式输出 |
| 结果监控 | `/monitor` | 监控任务执行结果，查看料框统计与工件详情 |
| 语义消息 | `/semantic` | 查看语义消息总线上的消息列表与统计数据 |
| 用户管理 | `/users` | 管理系统用户账号（需管理员权限） |

## 技术栈

- **Vue 3** - 组合式 API (Composition API)
- **Vite 5** - 构建工具
- **Pinia** - 状态管理
- **Vue Router 4** - 路由管理
- **SSE (Server-Sent Events)** - 流式任务事件推送

## 项目结构

```
src/
├── api/
│   ├── auth.js          # 用户认证相关 API（登录/登出/注册/用户CRUD/改密）
│   └── task.js          # 任务管理 API（创建/取消/列表/详情/流式）
├── stores/
│   ├── authStore.js     # 认证状态（token、用户信息、登录登出）
│   ├── taskStore.js     # 任务状态（任务列表、事件流、分页）
│   ├── mainStore.js     # 演示主页状态（机械臂、料框、语义统计）
│   ├── monitorStore.js  # 结果监控状态
│   └── semanticStore.js # 语义消息状态
├── utils/
│   └── helpers.js       # 工具函数（区域坐标、阶段映射、字节格式化等）
├── views/
│   ├── LoginView.vue    # 登录页
│   ├── MainView.vue     # 演示主页（动画 + 实时状态）
│   ├── TaskView.vue     # 任务管理页
│   ├── MonitorView.vue  # 结果监控页
│   ├── SemanticView.vue # 语义消息页
│   └── UserView.vue     # 用户管理页
├── App.vue              # 根组件（导航栏 + 路由视图）
├── main.js              # 入口（Pinia + Router 初始化）
└── style.css            # 全局样式
```

## 快速开始

### 环境要求

- Node.js >= 16
- npm >= 8

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

启动后访问 http://localhost:3000

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 后端代理配置

开发模式下，Vite 会自动将 `/api` 请求代理到后端服务（默认 `http://127.0.0.1:8000`），配置位于 `vite.config.js`：

```javascript
server: {
  port: 3000,
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:8000',
      changeOrigin: true,
    },
  },
}
```

如需修改后端地址，调整 `target` 即可。

## 认证机制

- 采用 JWT Bearer Token 认证
- 登录成功后 Token 存储于 `localStorage`
- 所有 API 请求自动携带 `Authorization: Bearer <token>` 请求头
- Token 失效（401）时自动清除并跳转登录页
- 路由守卫：未登录用户自动重定向至 `/login`

## API 接口

所有接口均遵循统一响应格式：

```json
{
  "code": 200,
  "msg": "success",
  "data": {},
  "items": []
}
```

### 用户管理

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 登录 | POST | `/api/v1/user/login` | 获取 access_token |
| 登出 | POST | `/api/v1/user/logout` | 需认证 |
| 注册 | POST | `/api/v1/user/register` | 需管理员权限 |
| 用户列表 | GET | `/api/v1/user/users` | 需管理员权限 |
| 修改用户 | PUT | `/api/v1/user/{user_id}` | 需管理员权限 |
| 删除用户 | DELETE | `/api/v1/user/{user_id}` | 需管理员权限 |
| 修改密码 | PUT | `/api/v1/user/{username}/password` | 需认证 |

### 任务管理

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 创建任务 | POST | `/api/v1/task` | 支持 stream 参数开启 SSE |
| 取消任务 | POST | `/api/v1/task/cancel` | 需认证 |
| 任务列表 | POST | `/api/v1/task/list` | 支持分页和过滤 |
| 任务详情 | GET | `/api/v1/task/detail?task_id=xxx` | 返回事件列表 |

### SSE 流式事件

创建任务时设置 `stream: true`，后端以 SSE 格式推送事件，事件类型包括：

- `task_started` - 任务开始
- `agent_started` - 智能体启动
- `message` - 语义消息（含 msg_type、sender、receiver、semantic_payload）
- `agent_finished` - 智能体完成
- `task_finished` - 任务结束

## 智能体角色

| 智能体 ID | 名称 | 职责 |
|-----------|------|------|
| PlannerAgent | 规划智能体 | 任务初始化、角色分配、故障恢复决策、全局路由规划 |
| Arm_A1 | 上料智能体 | 将工件从 Feed_Zone_1 运送至 Inspect_Zone_1 |
| VisionAgent | 视觉检测智能体 | 类型识别、缺陷检测、置信度评估 |
| Arm_A2 | 分拣智能体 | 根据检测结果将工件路由至对应料框 |
| Arm_A3 | 恢复智能体 | 故障后续处理、复检/缓存区转运 |
