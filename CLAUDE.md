# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Raydium AMM v3 — 基于 Anchor 框架的 Solana 集中流动性做市商 (CLMM) 程序。支持自定义价格区间的流动性提供、单池/路由交换、Token2022、流动性挖矿奖励等。

## 构建与测试命令

```bash
# 构建 on-chain 程序
anchor build

# 运行所有测试（会启动本地 validator）
anchor test

# 部署到 localnet
anchor deploy

# Docker 构建（避免本地环境问题）
docker-compose run --rm solana-dev anchor build
docker-compose run --rm solana-dev anchor test
```

程序构建产物位于 `target/deploy/`，ID 位于 `target/idl/`。

## 工具链版本

- **Anchor**: 0.32.1
- **Solana CLI**: 2.3.0
- **Rust**: 1.81.0（Solana BPF 兼容）
- Docker 镜像: `solanafoundation/anchor:v0.32.1`

## 架构

### On-chain 程序 (`programs/amm/`)

单程序 crate，入口 `src/lib.rs`，Program ID: `2FgV7rXRsUujq2uaArgfuX6YgfYzx6ufWUbiEBNVVJZH`。

**指令模块** (`src/instructions/`)：
- 池管理: `create_pool`, `update_pool_status`
- 持仓操作: `open_position` / `open_position_v2` / `open_position_with_token22_nft`, `close_position`, `increase_liquidity` / `increase_liquidity_v2`, `decrease_liquidity` / `decrease_liquidity_v2`
- 交换: `swap` / `swap_v2` (单池), `swap_router_base_in` (路由)
- 奖励: `initialize_reward`, `set_reward_params`, `collect_remaining_rewards`, `update_reward_info`
- 费用: `collect_protocol_fee`, `collect_fund_fee`
- 管理: `admin/` 目录下的 `create_amm_config`, `update_amm_config`, `create_operation_account`, `update_operation_account`, `transfer_reward_owner`, `create_support_mint_associated`, `close_protocol_position`

V2 版本指令增加 Token2022 支持。`base_flag` 参数允许通过单边代币数量自动计算流动性。

**状态账户** (`src/states/`)：
- `config.rs` — AmmConfig: 费率、tick_spacing、协议所有者
- `pool.rs` — PoolState: 交易对、价格、流动性、奖励信息
- `protocol_position.rs` — ProtocolPosition: 链上跟踪的持仓 tick 状态
- `personal_position.rs` — PersonalPositionState: 用户持仓 (NFT 绑定)
- `tick_array.rs` — TickArrayState: 连续 tick 区间存储
- `tickarray_bitmap_extension.rs` — 扩展 bitmap 用于跨更大价格范围
- `operation_account.rs` — 操作账户 (白名单等)
- `oracle.rs` — 价格预言机数据

**数学库** (`src/libraries/`)：
- `tick_math.rs` — tick ↔ sqrt_price 相互转换
- `sqrt_price_math.rs` — sqrt 价格计算
- `liquidity_math.rs` — 流动性 amount 计算
- `swap_math.rs` — 交换步骤计算
- `full_math.rs` / `unsafe_math.rs` — 256位精度乘除法
- `fixed_point_64.rs` — Q64.64 定点数运算
- `big_num.rs` — 大数运算
- `tick_array_bit_map.rs` — tick array bitmap 操作

**工具** (`src/util/`)：账户加载、系统指令、Token 操作辅助。

### 客户端 (`client/`)

Rust CLI 客户端，使用 `anchor-client` 与链上程序交互。配置通过 `client_config.ini` 读取。

- `src/main.rs` — CLI 入口，定义 `ClientConfig` 和 `PoolAccounts` 结构
- `src/instructions/amm_instructions.rs` — 构造并发送 AMM 指令
- `src/instructions/rpc.rs` — RPC 查询封装
- `src/instructions/token_instructions.rs` — Token 操作
- `src/instructions/utils.rs` — 工具函数
- `src/instructions/events_instructions_parse.rs` — 事件解析

### Feature Flags

- `no-entrypoint` — 纯库模式（client 依赖时使用）
- `client` — 客户端侧编译
- `cpi` — CPI 调用模式
- `devnet` — 使用 devnet 地址
- `enable-log` / `no-log-ix-name` / `paramset` — 调试和参数集

## 关键约定

- 价格使用 Q64.64 定点数格式（`sqrt_price_x64`）
- tick_spacing 与费率绑定：10 (0.05%), 60 (0.30%), 200 (1.00%)
- 持仓通过 NFT (SPL Token / Token2022) 表示所有权
- `amm_config_index` 对应预定义的费率配置
- 客户端配置文件 `client_config.ini` 使用绝对路径指向 keypair
