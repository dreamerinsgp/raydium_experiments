# Raydium CLMM 教学探索器 — 使用文档

## 1. 简介

Raydium CLMM 教学探索器是一个 Web 界面工具，帮助学习者：

- **可视化理解** CLMM（集中流动性做市商）的核心概念
- **图形化操作** 替代命令行，直观地执行链上交易
- **实时观察** 池子状态在每次操作后的变化

底层通过调用已编译的 Rust CLI 客户端与 Solana 本地测试网交互，无需手动输入命令。

---

## 2. 环境准备

### 2.1 前置条件

| 工具 | 版本 | 用途 |
|------|------|------|
| Rust | 1.81.0+ | 编译 CLI 客户端和链上程序 |
| Solana CLI | 2.3.0+ | 本地验证节点、钱包管理 |
| Anchor | 0.32.1 | Solana 开发框架 |
| Node.js | 18+ | 前端运行时 |

### 2.2 编译 Rust CLI 客户端

在**项目根目录**（不是 `frontend/` 目录）执行：

```bash
cargo build --release
```

编译产物位于 `target/release/client`，前端通过此二进制与链上交互。

### 2.3 编译并部署链上程序

```bash
anchor build
anchor keys sync
anchor deploy
```

### 2.4 配置文件

编辑项目根目录的 `client_config.ini`：

```ini
[Global]
http_url = http://127.0.0.1:8899
ws_url = ws://127.0.0.1:8900
payer_path = ~/.config/solana/id.json
admin_path = ~/.config/solana/id.json
raydium_v3_program = <部署后的 Program ID>
slippage = 0.01

[Pool]
mint0 = <Token A 的 Mint 地址>
mint1 = <Token B 的 Mint 地址>
amm_config_index = 1
```

> **注意**：`mint0` / `mint1` 填写后，前端会自动通过 `pool-pda` 命令派生池子地址，无需手动填写 pool ID。

---

## 3. 启动前端

### 3.1 安装依赖（首次）

```bash
cd frontend
npm install
```

### 3.2 启动

```bash
# 终端 1：确保本地验证节点运行
solana-test-validator --reset

# 终端 2：启动前端
cd frontend
npm run dev -- -p 3099
```

打开浏览器访问 **http://localhost:3099**

默认端口 3000，如被占用用 `-p` 指定其他端口。

---

## 4. 页面功能

### 4.1 仪表盘（`/`）

首页自动检测并展示三个状态卡片：

| 卡片 | 显示内容 |
|------|---------|
| **本地验证节点** | 运行状态 + 当前 Slot |
| **合约状态** | 是否已部署 + Program ID |
| **池子状态** | 当前价格、Tick、流动性（从 `client_config.ini` 中的 mint 自动派生池子地址并查询） |

点击右上角 **「刷新状态」** 可重新检测。

### 4.2 环境设置（`/setup`）

引导式 5 步搭建测试环境：

| 步骤 | 操作 | 说明 |
|------|------|------|
| 1 | 启动验证节点 | 终端执行 `solana-test-validator --reset`，点击「检测节点状态」确认 |
| 2 | 钱包与空投 | 创建钱包 + 空投测试 SOL |
| 3 | 编译与部署合约 | 终端执行 `anchor build && anchor deploy`，更新 `client_config.ini` |
| 4 | 创建 AmmConfig | 填写配置参数，点击「创建 AmmConfig」 |

**AmmConfig 参数说明**：

| 参数 | 说明 | 示例 |
|------|------|------|
| 配置索引 | AmmConfig 唯一标识 | `1` |
| Tick Spacing | Tick 间距，与费率绑定 | `60`（0.30%）|
| 交易费率 | 每笔交易费率（百万分之一） | `3000` = 0.30% |
| 协议费率 | 交易费中协议抽取比例 | `1200` |
| 基金费率 | 交易费中基金抽取比例 | `0` |

| Tick Spacing | 费率 | 适用场景 |
|-------------|------|---------|
| 10 | 0.05% | 稳定币对 |
| 60 | 0.30% | 通用代币对 |
| 200 | 1.00% | 高波动性代币对 |

### 4.3 代币管理（`/tokens`）

| 操作 | 说明 |
|------|------|
| **创建代币** | 创建 SPL Token，指定精度（decimals） |
| **铸造代币** | 向指定账户铸造代币。**数量为原始单位**：decimals=6 时 `1000000` = 1 个代币 |
| **创建代币账户** | 为指定 mint 创建 ATA |
| **查询代币账户** | 列出钱包持有的所有代币账户 |

> **原始单位换算**：`人类数量 = 原始数量 / 10^decimals`
>
> | decimals | 1 个代币 | 10 个代币 |
> |----------|---------|----------|
> | 6 | 1000000 | 10000000 |
> | 9 | 1000000000 | 10000000000 |

### 4.4 池子管理（`/pool`）

四个标签页：

#### 创建池子

填写配置索引、初始价格、两个代币的 mint 地址。

**价格公式**：`P = tokenB / tokenA`。如精度不同：`P_human = P_raw × 10^(decimals_A - decimals_B)`

#### 流动性（开仓）

在指定价格区间提供流动性。

**关键规则 — 代币构成取决于当前价格与区间的关系**：

```
当前价格 < 价格下限  →  仅存入 Token 0（单边）
价格下限 ≤ 当前价格 < 价格上限  →  存入 Token 0 + Token 1（双边）
当前价格 ≥ 价格上限  →  仅存入 Token 1（单边）
```

| 参数 | 说明 |
|------|------|
| 价格下限/上限 | 持仓的价格区间 |
| 投入数量 | 原始单位的代币数量 |
| 基准代币 | Token 0 或 Token 1 |

#### 交换

| 参数 | 说明 |
|------|------|
| 输入/输出代币账户 | ATA 地址 |
| 交换数量 | 输入代币的原始数量 |

- **执行交换**：发送链上交易
- **模拟交换**：仅模拟不发送，预览输出数量

#### 查询

- 获取 PoolState — 查看池子所有状态字段
- 查询所有持仓 — 列出钱包的所有 position
- 获取 Tick Arrays — 查看池子的 tick 数组

---

## 5. 操作流程

### 完整流程（从零开始）

```
1. 启动验证节点              →  终端: solana-test-validator --reset
2. 创建钱包 + 空投 SOL        →  /setup 步骤 2
3. 编译 + 部署合约            →  /setup 步骤 3
4. 创建 AmmConfig             →  /setup 步骤 4
5. 创建代币 + 封装 WSOL       →  /setup 步骤 5 或 /tokens
6. 铸造代币到账户              →  /tokens
7. 创建池子                   →  /pool → 创建池子
8. 开仓（添加流动性）          →  /pool → 流动性
9. 执行交换                   →  /pool → 交换
10. 查看状态变化               →  /pool → 查询
```

### 最小流程（已部署合约 + AmmConfig 已创建）

```
1. /tokens — 创建代币 + 铸造
2. /pool — 创建池子
3. /pool — 开仓
4. /pool — 交换
```

---

## 6. 学习模块

### 6.1 Tick 与价格转换（`/learn/tick-math`）

交互式计算器，理解 tick 和价格的数学关系。

**核心公式**：
- `price = 1.0001^tick`
- `tick = log₁.₀₀₀₁(price)`
- `sqrt_price = 1.0001^(tick/2)`，存储为 Q64.64 定点数

**操作**：
1. 左侧输入 tick → 实时计算价格和 sqrt_price_x64
2. 右侧输入价格 → 计算 tick 及 tick_spacing 对齐后的值
3. 点击 **「CLI 验证」** 用链上 CLI 验证本地计算

### 6.2 流动性分布曲线（`/learn/liquidity-curve`）

可视化集中流动性在价格轴上的分布。

- **参数控制**：调整当前 Tick、Tick Spacing
- **流动性分布图**：SVG 图表展示各持仓的覆盖范围和流动性大小
- **持仓列表**：每个持仓的价格区间、代币构成（Token 0/1 百分比）
- **添加/删除**：模拟不同流动性配置

**关键概念**：
- 流动性呈**阶梯函数**分布，在 tick 边界处突变
- 只有当前价格区间内的流动性是**活跃的**（参与交易、赚取手续费）
- 集中在窄区间可提高**资金效率**

### 6.3 交换步骤模拟（`/learn/swap-simulation`）

逐步展示交换穿越 tick 的过程。

- **参数**：起始 Tick、当前流动性、交换数量、费率、方向
- **输出**：总输入/输出/手续费 + 每一步的 tick 变化、价格变化、流动性变化

**关键概念**：
- 交换是循环：每步在当前 tick 区间内计算新价格
- 穿越已初始化 tick 时，`liquidity_net` 增加/减少池子活跃流动性
- 每步扣除交易费，分配给当前区间的流动性提供者

---

## 7. 常见问题

### Q: 页面显示「验证节点未启动」

确认终端正在运行 `solana-test-validator`，点击仪表盘「刷新状态」。

### Q: 池子状态显示「未创建池子」但实际已创建

1. 确认 `client_config.ini` 中的 `mint0` 和 `mint1` 已填写正确地址
2. 确认 `amm_config_index` 与创建池子时使用的索引一致
3. 前端会自动从 mint 地址派生池子 PDA 并查询状态

### Q: 操作报错或输出异常

1. 确认 Rust CLI 已编译：`ls target/release/client`
2. 确认 `client_config.ini` 中的 `raydium_v3_program` 是正确的 Program ID
3. 确认钱包有足够的 SOL：`solana balance`
4. 尝试重启前端：`Ctrl+C` 后重新 `npm run dev -- -p 3099`

### Q: 端口被占用

```bash
npm run dev -- -p <其他端口>
```

### Q: 原始数量怎么换算

所有链上操作使用原始单位（整数）：`人类数量 = 原始数量 / 10^decimals`

- decimals=6：铸造 10 个代币 → 输入 `10000000`
- decimals=9：WSOL 铸造 1 个 → 输入 `1000000000`

### Q: 价格怎么理解

池子价格定义为 `P = tokenB / tokenA`。创建池子输入价格 1.0 = 1 个 tokenA 换 1 个 tokenB。

精度不同时：`P_human = P_raw × 10^(decimals_A - decimals_B)`
