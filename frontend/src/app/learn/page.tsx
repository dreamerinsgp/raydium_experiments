'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

const learnModules = [
  {
    href: '/learn/tick-math',
    title: 'Tick 与价格转换',
    description: '理解 tick 如何表示价格：price = 1.0001^tick。交互式转换器，实时计算 tick、sqrt_price、人类可读价格之间的关系。',
    icon: '⇌',
  },
  {
    href: '/learn/liquidity-curve',
    title: '流动性分布曲线',
    description: '可视化集中流动性在价格轴上的分布。观察不同价格区间内 token0/token1 的构成如何变化。',
    icon: '⌇',
  },
  {
    href: '/learn/swap-simulation',
    title: '交换步骤模拟',
    description: '逐步动画展示交换如何穿越 tick，价格如何在每个步骤中变化，费用如何累积。',
    icon: '⟿',
  },
];

export default function LearnPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">CLMM 学习模块</h2>
        <p className="text-muted-foreground mt-1">
          通过交互式可视化理解集中流动性做市商的核心概念
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {learnModules.map((mod) => (
          <Link key={mod.href} href={mod.href}>
            <Card className="hover:border-primary/50 cursor-pointer transition-colors h-full">
              <CardHeader>
                <div className="text-2xl mb-2">{mod.icon}</div>
                <CardTitle className="text-base">{mod.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{mod.description}</CardDescription>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Key Concepts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">核心概念</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <h3 className="font-semibold">什么是集中流动性 (CLMM)?</h3>
            <p className="text-muted-foreground mt-1">
              与传统 AMM（流动性分布在 0 到 ∞ 的全部价格范围）不同，CLMM 允许 LP 选择特定价格区间提供流动性，
              大幅提高资金效率。类似于 Uniswap V3。
            </p>
          </div>
          <div>
            <h3 className="font-semibold">什么是 Tick?</h3>
            <p className="text-muted-foreground mt-1">
              Tick 是价格的离散表示。每个 tick 对应一个价格点: <code className="bg-muted px-1 rounded">price = 1.0001^tick</code>。
              Tick 间距 (tick_spacing) 决定了可用的 tick 密度，与费率绑定。
            </p>
          </div>
          <div>
            <h3 className="font-semibold">持仓的代币构成</h3>
            <p className="text-muted-foreground mt-1">
              当前价格决定了持仓中两种代币的比例：价格低于区间时全为 token0，高于时全为 token1，区间内则两者皆有。
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
