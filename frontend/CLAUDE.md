# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Raydium CLMM 教学前端 — 基于 Next.js 16 的 Web 界面，用于可视化和操作 Solana 本地测试网上的 Raydium 集中流动性做市商 (CLMM) 程序。通过 Rust CLI 子进程代理与链上程序交互。

## 构建与运行命令

```bash
# 安装依赖
npm install

# 开发模式（默认 3000 端口）
npm run dev

# 指定端口
npm run dev -- -p 3099

# 生产构建
npm run build

# 代码检查
npm run lint
```

## 前置条件

- Rust CLI 二进制已编译：`../target/release/client`（父项目根目录执行 `cargo build --release`）
- Solana 本地验证节点运行在 `http://127.0.0.1:8899`
- `../client_config.ini` 已配置（program ID、keypair 路径、mint 地址）

## 技术栈

- Next.js 16.2 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui
- Zustand 状态管理
- D3.js / Recharts 图表
- Server Actions 作为 CLI 代理层

## 架构

### CLI 代理模式

所有链上操作通过 `src/lib/clmm-client.ts`（Server Actions）调用 Rust CLI 二进制：

```
浏览器 → Server Action → execFile(target/release/client, args, {cwd: PROJECT_ROOT}) → Solana RPC
```

**关键细节**：
- CLI 二进制路径和工作目录（`cwd`）必须指向项目根目录，因为 CLI 从当前目录读取 `client_config.ini`
- `clmm-client.ts` 中 `CLI_BINARY` 和 `CWD` 硬编码为绝对路径（Turbopack 的 `process.env` 处理不可靠）
- `client_config.ini` 中没有 `pool_id` 字段，池子地址通过 `pool-pda` 命令从 `(config_index, mint0, mint1)` 动态派生

### 核心函数

| 函数 | 用途 |
|------|------|
| `runCli(args)` | 核心函数，执行 CLI 子进程，解析 stdout |
| `readConfig()` / `writeConfig()` | 读写 `client_config.ini` |
| `derivePoolId(index, mint0, mint1)` | 调用 `pool-pda` 派生池子 PDA |
| `fetchPoolState(poolId)` | 调用 `p-pool` 解析价格/tick/流动性 |
| `checkValidatorStatus()` | 直接用 fetch 检测 RPC 健康状态 |

### 路由结构

| 路由 | 用途 |
|------|------|
| `/` | 仪表盘：自动检测节点/合约/池子状态 |
| `/setup` | 环境设置向导（5步） |
| `/tokens` | 代币管理（创建mint、铸造、查询ATA） |
| `/pool` | 池子管理（创建/查询池子、开仓、交换） |
| `/learn` | CLMM 学习模块入口 |
| `/learn/tick-math` | Tick/价格交互转换器 |
| `/learn/liquidity-curve` | 流动性分布可视化 |
| `/learn/swap-simulation` | 交换步骤模拟 |

### 状态管理

`src/store/pool-store.ts`（Zustand）：验证节点状态、配置信息、池子状态（价格/tick/流动性）、操作结果。

## 已知陷阱

- **Next.js 16 + Turbopack**：API 和约定与旧版本不同，参见 `node_modules/next/dist/docs/`。Server Actions 用 `'use server'` 指令，客户端组件用 `'use client'`
- **Turbopack 的 `process.env` 问题**：`constants.ts` 中的 `process.env.PROJECT_ROOT` 在 Server Action 运行时可能被 Turbopack 错误处理。已在 `clmm-client.ts` 中直接硬编码路径规避
- **Server Action 热重载不可靠**：修改 Server Action 代码后，建议清除 `.next` 缓存并重启 `npm run dev`，而非依赖 HMR
- **CLI 命令参数**：所有参数需与 `client/src/main.rs` 中的 `CommandsName` 枚举保持一致
- **`client_config.ini` 中 mint 格式**：注意 `mint0 =So11...` 等号后可能无空格，解析时需 `.trim()`
