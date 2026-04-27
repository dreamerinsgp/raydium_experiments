'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

function priceFromTick(tick: number): number {
  return Math.pow(1.0001, tick);
}

interface Position {
  tickLower: number;
  tickUpper: number;
  liquidity: number;
  color: string;
}

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export default function LiquidityCurvePage() {
  const [currentTick, setCurrentTick] = useState(0);
  const [tickSpacing, setTickSpacing] = useState(60);

  const [positions, setPositions] = useState<Position[]>([
    { tickLower: -600, tickUpper: 600, liquidity: 100, color: COLORS[0] },
    { tickLower: -1200, tickUpper: -200, liquidity: 50, color: COLORS[1] },
    { tickLower: 200, tickUpper: 1200, liquidity: 75, color: COLORS[2] },
  ]);

  const [newLower, setNewLower] = useState(-300);
  const [newUpper, setNewUpper] = useState(300);
  const [newLiquidity, setNewLiquidity] = useState(100);

  const currentPrice = useMemo(() => priceFromTick(currentTick), [currentTick]);

  // Compute liquidity distribution for chart
  const chartData = useMemo(() => {
    const allTicks = new Set<number>();
    allTicks.add(currentTick);
    positions.forEach((p) => {
      allTicks.add(p.tickLower);
      allTicks.add(p.tickUpper);
    });
    const sortedTicks = Array.from(allTicks).sort((a, b) => a - b);

    // Build step function: cumulative liquidity at each tick
    const steps: { tick: number; price: number; liquidity: number }[] = [];
    for (let i = 0; i < sortedTicks.length; i++) {
      const tick = sortedTicks[i];
      let liq = 0;
      positions.forEach((p) => {
        if (tick >= p.tickLower && tick < p.tickUpper) {
          liq += p.liquidity;
        }
      });
      steps.push({
        tick,
        price: priceFromTick(tick),
        liquidity: liq,
      });
    }
    return steps;
  }, [positions, currentTick]);

  const maxLiquidity = useMemo(
    () => Math.max(...chartData.map((d) => d.liquidity), 1),
    [chartData]
  );

  // Token composition for a given position at current price
  const getTokenComposition = (pos: Position) => {
    if (currentTick < pos.tickLower) {
      return { token0: 100, token1: 0, label: '全为 Token0' };
    } else if (currentTick >= pos.tickUpper) {
      return { token0: 0, token1: 100, label: '全为 Token1' };
    } else {
      const range = pos.tickUpper - pos.tickLower;
      const above = currentTick - pos.tickLower;
      const token1Pct = Math.round((above / range) * 100);
      return { token0: 100 - token1Pct, token1: token1Pct, label: '混合' };
    }
  };

  const addPosition = () => {
    setPositions([
      ...positions,
      {
        tickLower: newLower,
        tickUpper: newUpper,
        liquidity: newLiquidity,
        color: COLORS[positions.length % COLORS.length],
      },
    ]);
  };

  const removePosition = (index: number) => {
    setPositions(positions.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">流动性分布曲线</h2>
        <p className="text-muted-foreground mt-1">
          可视化集中流动性在价格轴上的分布，观察不同持仓如何构成阶梯函数
        </p>
      </div>

      {/* Controls */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">参数控制</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">当前 Tick</Label>
              <Input
                type="number"
                value={currentTick}
                onChange={(e) => setCurrentTick(parseInt(e.target.value) || 0)}
              />
              <p className="text-xs text-muted-foreground">
                价格: {currentPrice.toFixed(6)}
              </p>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Tick Spacing</Label>
              <Input
                type="number"
                value={tickSpacing}
                onChange={(e) => setTickSpacing(parseInt(e.target.value) || 60)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Liquidity Distribution Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">流动性分布图</CardTitle>
          <CardDescription>
            X 轴: 价格 (对数), Y 轴: 累计流动性。竖线为当前价格。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative h-64 border border-border rounded-md bg-muted/20">
            {/* SVG Chart */}
            <svg width="100%" height="100%" viewBox="0 0 800 256" preserveAspectRatio="none">
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
                <line
                  key={pct}
                  x1="0"
                  y1={256 * (1 - pct)}
                  x2="800"
                  y2={256 * (1 - pct)}
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeWidth="1"
                />
              ))}

              {/* Position ranges */}
              {positions.map((pos, i) => {
                const minTick = Math.min(...chartData.map((d) => d.tick));
                const maxTick = Math.max(...chartData.map((d) => d.tick));
                const range = maxTick - minTick || 1;
                const x1 = ((pos.tickLower - minTick) / range) * 800;
                const x2 = ((pos.tickUpper - minTick) / range) * 800;
                return (
                  <rect
                    key={i}
                    x={x1}
                    y={256 - (pos.liquidity / maxLiquidity) * 200}
                    width={x2 - x1}
                    height={(pos.liquidity / maxLiquidity) * 200}
                    fill={pos.color}
                    fillOpacity="0.2"
                    stroke={pos.color}
                    strokeWidth="2"
                    strokeOpacity="0.6"
                  />
                );
              })}

              {/* Current price line */}
              {(() => {
                const minTick = Math.min(...chartData.map((d) => d.tick));
                const maxTick = Math.max(...chartData.map((d) => d.tick));
                const range = maxTick - minTick || 1;
                const x = ((currentTick - minTick) / range) * 800;
                return (
                  <line
                    x1={x}
                    y1="0"
                    x2={x}
                    y2="256"
                    stroke="#ef4444"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                );
              })()}
            </svg>

            {/* Current price label */}
            <div className="absolute top-2 right-2 bg-background/80 px-2 py-1 rounded text-xs">
              当前价格: {currentPrice.toFixed(6)}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Positions List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">持仓列表</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {positions.map((pos, i) => {
            const comp = getTokenComposition(pos);
            return (
              <div
                key={i}
                className="flex items-center gap-4 p-3 rounded-md border"
                style={{ borderColor: pos.color + '40' }}
              >
                <div
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: pos.color }}
                />
                <div className="flex-1 grid grid-cols-4 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs">下限</span>
                    <p>{priceFromTick(pos.tickLower).toFixed(4)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">上限</span>
                    <p>{priceFromTick(pos.tickUpper).toFixed(4)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">流动性</span>
                    <p>{pos.liquidity}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">代币构成</span>
                    <div className="flex items-center gap-1">
                      <Badge variant="outline" className="text-xs">
                        {comp.token0}% T0
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {comp.token1}% T1
                      </Badge>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => removePosition(i)}
                  className="text-xs text-muted-foreground hover:text-destructive"
                >
                  删除
                </button>
              </div>
            );
          })}

          <div className="border-t pt-3 mt-3">
            <p className="text-sm font-medium mb-2">添加模拟持仓</p>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <Label className="text-xs">Tick 下限</Label>
                <Input
                  type="number"
                  value={newLower}
                  onChange={(e) => setNewLower(parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label className="text-xs">Tick 上限</Label>
                <Input
                  type="number"
                  value={newUpper}
                  onChange={(e) => setNewUpper(parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label className="text-xs">流动性</Label>
                <Input
                  type="number"
                  value={newLiquidity}
                  onChange={(e) => setNewLiquidity(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="flex items-end">
                <Button size="sm" onClick={addPosition}>
                  添加
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Educational Note */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">关键概念</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2 text-muted-foreground">
          <p>
            <strong className="text-foreground">阶梯函数:</strong> 流动性在每个 tick 边界处突变。
            当 LP 开仓时在 tick_lower 处增加流动性，在 tick_upper 处减少。
          </p>
          <p>
            <strong className="text-foreground">活跃流动性:</strong> 只有当前价格所在区间内的流动性是"活跃的"，
            参与交易赚取手续费。
          </p>
          <p>
            <strong className="text-foreground">资金效率:</strong> 集中在窄区间内的流动性相比均匀分布
            能在相同资金量下提供更深的订单簿。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
