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

interface SwapStep {
  stepNumber: number;
  tickStart: number;
  tickEnd: number;
  priceStart: number;
  priceEnd: number;
  amountIn: number;
  amountOut: number;
  fee: number;
  liquidityBefore: number;
  liquidityAfter: number;
}

export default function SwapSimulationPage() {
  const [startTick, setStartTick] = useState(0);
  const [startLiquidity, setStartLiquidity] = useState(1000);
  const [swapAmount, setSwapAmount] = useState(100);
  const [feeRate, setFeeRate] = useState(3000); // ppm
  const [zeroForOne, setZeroForOne] = useState(true);
  const [simulated, setSimulated] = useState(false);

  // Simulate swap steps (simplified, for educational purposes)
  const steps = useMemo(() => {
    if (!simulated) return [];

    const result: SwapStep[] = [];
    let currentTick = startTick;
    let currentLiquidity = startLiquidity;
    let remaining = swapAmount;
    const feePct = feeRate / 1_000_000;
    const tickSpacing = 60;
    let stepNum = 0;

    while (remaining > 0 && stepNum < 10) {
      stepNum++;
      const amountLessFee = remaining * (1 - feePct);
      const fee = remaining - amountLessFee;

      // Simplified: each step moves one tick_spacing
      const ticksPerStep = zeroForOne ? -tickSpacing : tickSpacing;
      const nextTick = currentTick + ticksPerStep;

      // Simplified output calculation
      const priceDelta = Math.abs(priceFromTick(nextTick) - priceFromTick(currentTick));
      const amountOut = Math.min(
        amountLessFee * priceDelta * currentLiquidity * 0.001,
        amountLessFee
      );
      const amountIn = amountLessFee;

      result.push({
        stepNumber: stepNum,
        tickStart: currentTick,
        tickEnd: nextTick,
        priceStart: priceFromTick(currentTick),
        priceEnd: priceFromTick(nextTick),
        amountIn: Math.round(amountIn * 100) / 100,
        amountOut: Math.round(amountOut * 100) / 100,
        fee: Math.round(fee * 100) / 100,
        liquidityBefore: currentLiquidity,
        liquidityAfter: currentLiquidity,
      });

      currentTick = nextTick;
      remaining -= amountIn;
    }

    return result;
  }, [simulated, startTick, startLiquidity, swapAmount, feeRate, zeroForOne]);

  const totalIn = steps.reduce((s, step) => s + step.amountIn, 0);
  const totalOut = steps.reduce((s, step) => s + step.amountOut, 0);
  const totalFee = steps.reduce((s, step) => s + step.fee, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">交换步骤模拟</h2>
        <p className="text-muted-foreground mt-1">
          逐步展示交换如何穿越 tick，价格如何在每个步骤中变化
        </p>
      </div>

      {/* Parameters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">模拟参数</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">起始 Tick</Label>
              <Input
                type="number"
                value={startTick}
                onChange={(e) => setStartTick(parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">当前流动性</Label>
              <Input
                type="number"
                value={startLiquidity}
                onChange={(e) => setStartLiquidity(parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">交换数量</Label>
              <Input
                type="number"
                value={swapAmount}
                onChange={(e) => setSwapAmount(parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">费率 (ppm)</Label>
              <Input
                type="number"
                value={feeRate}
                onChange={(e) => setFeeRate(parseInt(e.target.value) || 0)}
              />
              <p className="text-xs text-muted-foreground">
                3000 = 0.3%
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <Label className="text-xs">方向</Label>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={zeroForOne ? 'default' : 'outline'}
                onClick={() => setZeroForOne(true)}
              >
                Token0 → Token1
              </Button>
              <Button
                size="sm"
                variant={!zeroForOne ? 'default' : 'outline'}
                onClick={() => setZeroForOne(false)}
              >
                Token1 → Token0
              </Button>
            </div>
          </div>
          <div className="mt-4">
            <Button onClick={() => setSimulated(true)}>
              模拟交换
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Steps Visualization */}
      {simulated && steps.length > 0 && (
        <>
          {/* Summary */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">交换总结</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-xs text-muted-foreground">总输入</p>
                  <p className="text-lg font-semibold">{totalIn.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">总输出</p>
                  <p className="text-lg font-semibold">{totalOut.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">总手续费</p>
                  <p className="text-lg font-semibold">{totalFee.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">步骤数</p>
                  <p className="text-lg font-semibold">{steps.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step-by-step */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">逐步详情</CardTitle>
              <CardDescription>
                每一步跨越一个 tick_spacing 的价格区间
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {steps.map((step, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 p-3 rounded-md border text-sm animate-in"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <Badge variant="outline" className="shrink-0">
                      Step {step.stepNumber}
                    </Badge>
                    <div className="flex-1 grid grid-cols-6 gap-2 text-xs">
                      <div>
                        <span className="text-muted-foreground">Tick</span>
                        <p>{step.tickStart} → {step.tickEnd}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">价格</span>
                        <p>{step.priceStart.toFixed(4)} → {step.priceEnd.toFixed(4)}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">输入</span>
                        <p>{step.amountIn}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">输出</span>
                        <p>{step.amountOut}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">手续费</span>
                        <p>{step.fee}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">流动性</span>
                        <p>{step.liquidityBefore}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Educational Note */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">交换过程解析</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-2 text-muted-foreground">
              <p>
                <strong className="text-foreground">核心循环:</strong> 每次交换步骤在当前 tick 区间内计算新的 sqrt_price。
                如果剩余数量足以推价格到下一个 tick，则跨越该 tick 并更新流动性。
              </p>
              <p>
                <strong className="text-foreground">费用计算:</strong> 每一步从输入中扣除 {(feeRate / 10000).toFixed(2)}% 作为交易费。
                费用的一部分分配给协议，剩余分配给在当前区间提供流动性的 LP。
              </p>
              <p>
                <strong className="text-foreground">Tick 穿越:</strong> 当价格跨越一个已初始化的 tick 时，
                该 tick 的 <code className="bg-muted px-1 rounded">liquidity_net</code> 会从池子活跃流动性中加上或减去。
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
