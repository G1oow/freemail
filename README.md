<div align="center">

<img src="ui/static/favicon.svg" alt="Freemail logo" width="72" height="72" />

# Freemail

**基于 Cloudflare Workers 的临时邮箱服务**

接收 · 发送 · 转发 · 多用户管理 · React 19 单页应用

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![GitHub](https://img.shields.io/badge/GitHub-G1oow%2Ffreemail-181717?style=flat-square&logo=github)](https://github.com/G1oow/freemail)

[功能特性](#功能特性) · [技术栈](#技术栈) · [项目结构](#项目结构) · [快速开始](#快速开始) · [本地开发](#本地开发) · [配置说明](#配置说明) · [API 文档](docs/api.md) · [English](README_en.md)

</div>

本项目基于 [idinging/freemail](https://github.com/idinging/freemail) 二次开发。前端已从原生多页 HTML/CSS/JavaScript 重构为 **React 19 + TypeScript + Vite + Tailwind CSS v4 + Radix UI** 单页应用，并抽离出 `packages/ui` 共享设计系统；后端继续使用 **Cloudflare Workers + Hono + D1 + R2**，`/api/*` 接口保持兼容。

## 界面预览

| 首页（浅色） | 首页（深色） |
| --- | --- |
| <img src="pic/readme/home-light.png" alt="首页浅色模式" width="100%" /> | <img src="pic/readme/home-dark.png" alt="首页深色模式" width="100%" /> |

| 所有邮箱 | 用户管理 |
| --- | --- |
| <img src="pic/readme/mailboxes-light.png" alt="所有邮箱" width="100%" /> | <img src="pic/readme/admin-light.png" alt="用户管理" width="100%" /> |

## 功能特性

| 模块 | 能力 |
| --- | --- |
| **临时邮箱** | 随机生成 · 随机人名 · 自定义前缀 · 多域名切换 · 历史邮箱 · 置顶/收藏 · 搜索 · 分页 |
| **邮件接收** | 收件自动建箱 · 15 秒自动刷新 · HTML/纯文本渲染 · 验证码识别与一键复制 · 已读状态 · 删除/清空 · 原始 EML 下载 |
| **邮件发送** | 在线写信 · 自定义发件人名称 · HTML 正文 · Resend / SendFlare / Cyberpersons 多渠道 · 按发件域名自动路由 · 发件记录 |
| **转发与批量** | 单邮箱转发 · 批量转发 · 批量收藏 · 批量放行/禁止登录 · 批量清除转发 |
| **用户与权限** | 超级管理员 / 管理员 / 普通用户 / 邮箱用户 / 访客五种角色 · 邮箱配额 · 发件权限 · 用户创建/编辑/删除 · 邮箱分配/取消分配 |
| **前端体验** | 响应式布局 · 移动端底部导航 · 明暗主题 · Radix 无障碍组件 · Toast / 确认框 / 骨架屏 |
| **演示模式** | `guest` 登录后使用浏览器内存 mock 数据，所有修改不落库，适合界面展示与功能体验 |

## 技术栈

| 层级 | 使用 |
| --- | --- |
| **前端** | React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Radix UI · Phosphor Icons |
| **后端** | Cloudflare Workers · Hono |
| **数据** | Cloudflare D1（邮箱/邮件/用户元数据）· R2（原始 EML 文件） |
| **邮件** | Cloudflare Email Routing · postal-mime · Resend / SendFlare / Cyberpersons |
| **认证** | JWT + HttpOnly Cookie · 基于角色的访问控制 |
| **部署** | Wrangler · GitHub Actions |

## 项目结构

```text
.
├─ src/                      # Cloudflare Worker 后端
│  ├─ api/                   # REST API 业务接口
│  ├─ db/                    # D1 数据访问
│  ├─ email/                 # 收件、解析、转发
│  │  └─ providers/          # Resend / SendFlare / Cyberpersons 适配
│  ├─ middleware/            # 认证与请求中间件
│  ├─ routes/                # auth / api / SPA 静态路由
│  └─ server.js              # Worker 入口（fetch + email）
├─ ui/                       # React 应用（Vite）
│  ├─ src/features/          # 登录、首页、所有邮箱、单邮箱、用户管理
│  ├─ src/components/        # 应用级组件
│  ├─ src/lib/               # API Client、路由、格式化工具
│  └─ src/demo/              # guest 演示模式 mock API
├─ packages/ui/              # 共享设计系统（主题、Radix 组件、图标）
├─ public/                   # 前端构建产物（由 npm run build 生成）
├─ docs/                     # 部署、发件渠道与 API 文档
├─ d1-init.sql               # D1 初始化脚本
├─ wrangler.toml             # Workers / D1 / R2 / Assets 配置
└─ package.json              # npm workspaces 与脚本
```

## 快速开始

### 前置条件

- Node.js `^20.19.0` 或 `>=22.12.0`
- Wrangler CLI，可通过 `npm install -g wrangler` 安装（或直接使用 `npx wrangler`）
- Cloudflare 账号，以及已托管到 Cloudflare 的域名（接收邮件需要启用 Email Routing）
- 已执行 `npx wrangler login`
- 如需发件：至少准备一个 Resend / SendFlare / Cyberpersons API Key

### 部署到 Cloudflare

1. **克隆并安装依赖**

   ```bash
   git clone https://github.com/G1oow/freemail.git
   cd freemail
   npm ci
   ```

   `npm ci` 会执行 `prepare` 中的前端构建，产物输出到 `public/`。

2. **创建 D1 数据库与 R2 存储桶**

   ```bash
   npx wrangler d1 create mail_free_db
   npx wrangler r2 bucket create mail-eml
   ```

   将 D1 返回的 `database_id` 写入 `wrangler.toml`，并按需修改 `database_name`、`bucket_name` 与 Worker `name`。

3. **初始化数据库**

   ```bash
   npx wrangler d1 execute mail_free_db --remote --file=./d1-init.sql
   ```

4. **配置环境变量**

   敏感变量建议通过 Wrangler Secret 管理：

   ```bash
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put JWT_TOKEN
   ```

   非敏感变量可写入 `wrangler.toml` 的 `[vars]`：

   ```toml
   [vars]
   ADMIN_NAME = "admin"
   MAIL_DOMAIN = "mail.example.com"
   SESSION_EXPIRE_DAYS = "7"
   # GUEST_PASSWORD = "guest"   # 可选，启用访客演示登录
   ```

5. **构建并部署**

   ```bash
   npm run deploy
   ```

   `npm run deploy` 会先构建前端到 `public/`，再执行 `wrangler deploy`。

6. **配置 Email Routing**

   在 Cloudflare 控制台进入 **域名 → 电子邮件 → 电子邮件路由**，按提示启用并添加 MX/TXT 记录，然后将 **Catch-all** 动作设置为发送到本 Worker。未配置 Catch-all 时将无法接收邮件。

> [!NOTE]
> 仓库中的 `wrangler.toml` 是示例配置，部署前请将 D1 `database_id`、R2 `bucket_name` 和相关变量替换为你自己的资源。

### 本地开发

本地开发适合调试前端页面、管理接口和发件逻辑；真实收信依赖 Cloudflare Email Routing，仍需部署到 Worker 后才能完整验证。

1. **安装依赖并初始化本地数据库**

   ```bash
   npm ci
   npx wrangler d1 execute mail_free_db --local --file=./d1-init.sql
   ```

2. **创建本地变量文件**

   在项目根目录创建 `.dev.vars`（已在 `.gitignore` 中忽略）：

   ```bash
   ADMIN_NAME="admin"
   ADMIN_PASSWORD="your_admin_password"
   JWT_TOKEN="your_random_jwt_secret"
   MAIL_DOMAIN="example.com"
   ```

3. **启动 Worker 与 Vite**

   ```bash
   # 终端 1：Wrangler 本地 Worker（默认 http://127.0.0.1:8787）
   npm run worker:dev

   # 终端 2：Vite 开发服务器（默认 http://localhost:5173，/api 代理到 8787）
   npm run dev
   ```

4. **仅预览前端界面（无需后端）**

   ```bash
   npm run dev
   ```

   打开 `http://localhost:5173/mock-preview.html`，页面会以 `guest` 演示模式运行，使用浏览器内存 mock 数据展示完整界面。

## 配置说明

### 环境变量

| 变量 | 说明 | 必需 |
| --- | --- | --- |
| `TEMP_MAIL_DB` | D1 数据库绑定 | 是 |
| `MAIL_EML` | R2 存储桶绑定 | 是 |
| `MAIL_DOMAIN` | 邮箱域名，多个用逗号分隔 | 是 |
| `ADMIN_NAME` | 管理员用户名，默认 `admin` | 否 |
| `ADMIN_PASSWORD` | 管理员密码 | 是 |
| `JWT_TOKEN` | JWT 签名密钥，建议使用足够长的随机字符串 | 是 |
| `SESSION_EXPIRE_DAYS` | 登录会话有效期（天），默认 `7` | 否 |
| `GUEST_PASSWORD` | 访客密码；设置后可用 `guest` 登录演示模式 | 否 |
| `FORWARD_RULES` | 按前缀匹配的收件转发规则 | 否 |
| `RESEND_API_KEY` | Resend 发件密钥 | 否 |
| `SENDFLARE_API_KEY` | SendFlare 发件密钥 | 否 |
| `CYBERPERSONS_API_KEY` | Cyberpersons 发件密钥 | 否 |

### 发件渠道

| 渠道 | 环境变量 | 能力 |
| --- | --- | --- |
| Resend | `RESEND_API_KEY` | 发送、查询、修改定时、取消定时 |
| SendFlare | `SENDFLARE_API_KEY` | 发送；不支持查询、修改定时、取消定时 |
| Cyberpersons | `CYBERPERSONS_API_KEY` | 发送；不支持查询、修改定时、取消定时 |

三个渠道的密钥都支持单密钥、域名键值对和 JSON 三种格式：

```bash
# 单密钥：通配所有发件域名
RESEND_API_KEY="re_xxxxxxxx"

# 域名键值对：多域名独立配置
RESEND_API_KEY="re_key1,example.net=re_key2"

# JSON
RESEND_API_KEY='{"example.com":"re_key1","example.net":"re_key2"}'
```

同时配置多个渠道时，按以下顺序选择：**SendFlare 域名命中 → Resend 域名命中 → Cyberpersons 域名命中 → SendFlare 单密钥兜底 → Resend 单密钥兜底 → Cyberpersons 单密钥兜底**。新增渠道请参考 [发件渠道适配文档](docs/provider-adapter.md)。

### 邮件转发

- **单邮箱转发**：在邮箱设置中填写 `forward_to`，支持批量设置。
- **全局规则**：通过 `FORWARD_RULES` 按收件人前缀匹配，`*` 为兜底规则：

```bash
FORWARD_RULES="vip=a@example.com,news=b@example.com,*=fallback@example.com"
```

> [!IMPORTANT]
> 转发目标地址必须先在 Cloudflare 控制台的 **电子邮件路由 → 目标地址** 中完成验证，否则转发不会生效。

## 故障排除

- **收不到邮件**：确认域名已启用 Email Routing、MX 记录已生效，且 Catch-all 指向本 Worker；检查 `MAIL_DOMAIN` 是否包含收件域名。
- **数据库错误**：确认 D1 绑定名为 `TEMP_MAIL_DB`、`wrangler.toml` 中的 `database_id` 正确，并已执行 `d1-init.sql`。
- **无法登录**：确认 `ADMIN_PASSWORD` 与 `JWT_TOKEN` 已设置且非空；清理浏览器 Cookie 后重试。
- **发件失败**：检查对应渠道的 API Key 与发件域名配置，确认发件域名已在邮件服务商处验证。
- **页面空白或资源 404**：重新执行 `npm run build`，确认 `wrangler.toml` 的 `[assets]` 指向 `public`，并清理 Cloudflare 缓存。

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Vite 前端开发服务器 |
| `npm run build` | 构建前端到 `public/` |
| `npm run typecheck` | 对 `packages/ui` 与 `ui` 执行 TypeScript 类型检查 |
| `npm run worker:dev` | 启动 Wrangler 本地 Worker |
| `npm run deploy` | 构建前端并部署到 Cloudflare Workers |
| `node src/test/test_code_extraction.js` | 运行验证码提取测试 |

## API

所有业务接口位于 `/api/*`，使用 HttpOnly Cookie 维持登录态；根管理员可使用 `Authorization: Bearer <JWT_TOKEN>` 或 `X-Admin-Token: <JWT_TOKEN>` 直接访问受保护接口。完整的请求参数、响应结构与错误码见 [API 接口文档](docs/api.md)。

## 关于本项目

本项目 fork 自 [idinging/freemail](https://github.com/idinging/freemail)，沿用其 Apache-2.0 许可与后端能力。相比上游，本仓库的主要改动是：

- 前端整体迁移为 React 19 + TypeScript + Vite 单页应用，移除原有 `public/` 多页 HTML/CSS/原生 JS。
- 新增 `packages/ui` 共享设计系统，统一主题令牌、Radix 基础组件与交互反馈。
- 页面路由统一为 `/login`、`/`、`/mailbox`、`/mailboxes`、`/admin`，旧版 `.html` 地址自动 301 到新路由。
- 构建与部署链路改为先在 CI 中构建前端，再由 Worker Assets 托管 `public/` 产物。
- 新增 `/mock-preview.html` 本地演示入口，无需后端即可预览完整界面。

上游 README 中的演示地址、截图、联系方式与赞赏信息属于原项目，不适用于本仓库。感谢 [idinging/freemail](https://github.com/idinging/freemail) 及所有上游贡献者。

## 相关文档

- [API 接口文档](docs/api.md)
- [GitHub Actions 自动部署](docs/action-deployment.md)
- [Resend 发件配置](docs/resend.md)
- [SendFlare 发件配置](docs/sendflare.md)
- [Cyberpersons 发件配置](docs/cyberpersons.md)
- [发件渠道适配](docs/provider-adapter.md)
