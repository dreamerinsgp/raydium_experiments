'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { priceToTick, tickToPrice, tickWithSpacing } from '@/lib/clmm-client';

function priceFromTick(tick: number): number {
  return Math.pow(1.0001, tick);
}

function tickFromPrice(price: number): number {
  return Math.log(price) / Math.log(1.0001);
}

function sqrtPriceX64FromTick(tick: number): string {
  const sqrtPrice = Math.pow(1.0001, tick / 2);
  const x64 = sqrtPrice * Math.pow(2, 64);
  return x64.toExponential(6);
}

export default function TickMathPage() {
  const [tickInput, setTickInput] = useState('0');
  const [priceInput, setPriceInput] = useState('1.0');
  const [tickSpacing, setTickSpacing] = useState('60');
  const [cliOutput, setCliOutput] = useState('');
  const [loading, setLoading] = useState(false);

  const tick = parseInt(tickInput) || 0;
  const price = parseFloat(priceInput) || 1;
  const spacing = parseInt(tickSpacing) || 60;

  const computedPrice = useMemo(() => priceFromTick(tick), [tick]);
  const computedTick = useMemo(() => tickFromPrice(price), [price]);
  const sqrtPriceX64 = useMemo(() => sqrtPriceX64FromTick(tick), [tick]);
  const snappedTick = useMemo(() => Math.round(computedTick / spacing) * spacing, [computedTick, spacing]);

  const handleTickToPrice = useCallback(async () => {
    setLoading(true);
    const result = await tickToPrice(tickInput);
    setCliOutput(result.stdout);
    setLoading(false);
  }, [tickInput]);

  const handlePriceToTick = useCallback(async () => {
    setLoading(true);
    const result = await priceToTick(priceInput);
    setCliOutput(result.stdout);
    setLoading(false);
  }, [priceInput]);

  const handleTickWithSpacing = useCallback(async () => {
    setLoading(true);
    const result = await tickWithSpacing(String(Math.round(computedTick)), spacing);
    setCliOutput(result.stdout);
    setLoading(false);
  }, [computedTick, spacing]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Tick 与价格转换</h2>
        <p className="text-muted-foreground mt-1">
          理解 tick、sqrt_price 和人类可读价格之间的数学关系
        </p>
      </div>

      {/* Formula Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">核心公式</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 font-mono text-sm">
          <p>price = 1.0001<sup>tick</sup></p>
          <p>tick = log<sub>1.0001</sub>(price)</p>
          <p>sqrt_price = 1.0001<sup>tick/2</sup> (存储为 Q64.64 定点数)</p>
          <p className="text-muted-foreground text-xs mt-2">
            tick 范围: [-443636, +443636]，每个 tick 代表 0.01% (1个基点) 的价格变化
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tick -> Price */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tick → 价格</CardTitle>
            <CardDescription>输入 tick 值，计算对应的价格</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Tick 值</Label>
              <Input
                type="number"
                value={tickInput}
                onChange={(e) => setTickInput(e.target.value)}
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">价格 (本地计算)</span>
                <span className="font-semibold">{computedPrice.toFixed(8)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">sqrt_price_x64</span>
                <span className="font-mono text-xs">{sqrtPriceX64}</span>
              </div>
            </div>

            <Button size="sm" onClick={handleTickToPrice} disabled={loading}>
              通过 CLI 验证
            </Button>
          </CardContent>
        </Card>

        {/* Price -> Tick */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">价格 → Tick</CardTitle>
            <CardDescription>输入价格，计算对应的 tick 值</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>价格 (tokenB / tokenA)</Label>
              <Input
                type="number"
                step="0.01"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tick (本地计算)</span>
                <span className="font-semibold">{Math.round(computedTick)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Tick (spacing={spacing} 对齐)
                </span>
                <span className="font-semibold">{snappedTick}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button size="sm" onClick={handlePriceToTick} disabled={loading}>
                CLI 验证 price→tick
              </Button>
              <Button size="sm" variant="outline" onClick={handleTickWithSpacing} disabled={loading}>
                CLI 验证 tick+spacing
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tick Spacing Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tick Spacing 参考表</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div className="bg-muted/50 p-3 rounded-md">
              <div className="font-semibold">spacing = 10</div>
              <div className="text-muted-foreground">费率 0.05%</div>
              <div className="text-xs mt-1">价格精度更高，适合稳定币对</div>
            </div>
            <div className="bg-muted/50 p-3 rounded-md">
              <div className="font-semibold">spacing = 60</div>
              <div className="text-muted-foreground">费率 0.30%</div>
              <div className="text-xs mt-1">通用费率，适合大多数代币对</div>
            </div>
            <div className="bg-muted/50 p-3 rounded-md">
              <div className="font-semibold">spacing = 200</div>
              <div className="text-muted-foreground">费率 1.00%</div>
              <div className="text-xs mt-1">适合高波动性代币对</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {cliOutput && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">CLI 验证结果</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted p-3 rounded-md text-xs font-mono whitespace-pre-wrap">
              {cliOutput}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
