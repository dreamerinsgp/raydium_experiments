'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  createPool,
  getPoolState,
  getPoolPda,
  getPositionsByOwner,
  openPosition,
  increaseLiquidity,
  decreaseLiquidity,
  executeSwap,
  getTickArraysByPool,
  readConfig,
  derivePoolId,
  fetchPoolState,
} from '@/lib/clmm-client';
import { useAppStore } from '@/store/pool-store';

export default function PoolPage() {
  const { poolId, mint0, mint1, poolPrice: currentPoolPrice, poolTick, poolLiquidity, setConfig } = useAppStore();
  const [loading, setLoading] = useState<string | null>(null);
  const [output, setOutput] = useState<string>('');

  // Create Pool
  const [newPoolPrice, setNewPoolPrice] = useState('1.0');
  const [poolMint0, setPoolMint0] = useState('');
  const [poolMint1, setPoolMint1] = useState('');
  const [poolConfigIndex, setPoolConfigIndex] = useState('1');

  // Open Position
  const [posLower, setPosLower] = useState('0.8');
  const [posUpper, setPosUpper] = useState('1.2');
  const [posAmount, setPosAmount] = useState('1000000000');
  const [posIsBase0, setPosIsBase0] = useState(true);

  // Swap
  const [swapInput, setSwapInput] = useState('');
  const [swapOutput, setSwapOutput] = useState('');
  const [swapAmount, setSwapAmount] = useState('1000000');

  const refreshConfig = useCallback(async () => {
    const config = await readConfig();
    const poolId = config.mint0 && config.mint1
      ? await derivePoolId(config.ammConfigIndex, config.mint0, config.mint1)
      : null;
    setConfig({
      programId: config.raydiumV3Program,
      mint0: config.mint0 || '',
      mint1: config.mint1 || '',
      poolId: poolId || '',
      ammConfigIndex: config.ammConfigIndex,
    });
  }, [setConfig]);

  const handleCreatePool = useCallback(async () => {
    setLoading('create-pool');
    const result = await createPool(
      parseInt(poolConfigIndex),
      newPoolPrice,
      poolMint0,
      poolMint1
    );
    setOutput(result.stdout);
    if (result.success) await refreshConfig();
    setLoading(null);
  }, [poolConfigIndex, newPoolPrice, poolMint0, poolMint1, refreshConfig]);

  const handleGetPoolState = useCallback(async () => {
    setLoading('p-pool');
    const result = await getPoolState(poolId || undefined);
    setOutput(result.stdout);
    setLoading(null);
  }, [poolId]);

  const handlePoolPda = useCallback(async () => {
    setLoading('pda');
    const result = await getPoolPda(parseInt(poolConfigIndex), poolMint0, poolMint1);
    setOutput(result.stdout);
    setLoading(null);
  }, [poolConfigIndex, poolMint0, poolMint1]);

  const handleOpenPosition = useCallback(async () => {
    setLoading('open-pos');
    const result = await openPosition({
      tickLowerPrice: posLower,
      tickUpperPrice: posUpper,
      isBase0: posIsBase0,
      inputAmount: posAmount,
      withMetadata: true,
    });
    setOutput(result.stdout);
    setLoading(null);
  }, [posLower, posUpper, posIsBase0, posAmount]);

  const handleSwap = useCallback(async () => {
    setLoading('swap');
    const result = await executeSwap({
      inputToken: swapInput,
      outputToken: swapOutput,
      amount: swapAmount,
      baseIn: true,
    });
    setOutput(result.stdout);
    setLoading(null);
  }, [swapInput, swapOutput, swapAmount]);

  const handleGetPositions = useCallback(async () => {
    setLoading('positions');
    const result = await getPositionsByOwner('');
    setOutput(result.stdout);
    setLoading(null);
  }, []);

  const handleGetTickArrays = useCallback(async () => {
    setLoading('ticks');
    const result = await getTickArraysByPool(poolId || undefined);
    setOutput(result.stdout);
    setLoading(null);
  }, [poolId]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">池子管理</h2>
        <p className="text-muted-foreground mt-1">
          创建 CLMM 池子、管理流动性、执行交换
        </p>
      </div>

      {/* Current Pool Info */}
      {poolId && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">当前池子</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Pool ID: </span>
                <code className="text-xs">{poolId.slice(0, 16)}...</code>
              </div>
              <div>
                <span className="text-muted-foreground">价格: </span>
                <span className="font-semibold">{currentPoolPrice?.toFixed(6) || '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Tick: </span>
                <span>{poolTick ?? '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">流动性: </span>
                <span>{poolLiquidity ? Number(poolLiquidity).toLocaleString() : '-'}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="create">
        <TabsList>
          <TabsTrigger value="create">创建池子</TabsTrigger>
          <TabsTrigger value="position">流动性</TabsTrigger>
          <TabsTrigger value="swap">交换</TabsTrigger>
          <TabsTrigger value="query">查询</TabsTrigger>
        </TabsList>

        {/* Create Pool Tab */}
        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">创建 CLMM 池子</CardTitle>
              <CardDescription>
                输入初始价格和代币对，创建集中流动性池
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs">配置索引</Label>
                  <Input value={poolConfigIndex} onChange={(e) => setPoolConfigIndex(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">初始价格</Label>
                  <Input
                    type="number"
                    value={newPoolPrice}
                    onChange={(e) => setNewPoolPrice(e.target.value)}
                    placeholder="1.0"
                  />
                  <p className="text-xs text-muted-foreground">
                    P = tokenB / tokenA
                  </p>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Mint A</Label>
                  <Input value={poolMint0} onChange={(e) => setPoolMint0(e.target.value)} placeholder="代币 A 地址" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">Mint B</Label>
                  <Input value={poolMint1} onChange={(e) => setPoolMint1(e.target.value)} placeholder="代币 B 地址" />
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleCreatePool}
                  disabled={loading === 'create-pool' || !poolMint0 || !poolMint1}
                >
                  {loading === 'create-pool' ? '创建中...' : '创建池子'}
                </Button>
                <Button
                  variant="outline"
                  onClick={handlePoolPda}
                  disabled={loading === 'pda' || !poolMint0 || !poolMint1}
                >
                  计算池子 PDA
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Position Tab */}
        <TabsContent value="position">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">集中流动性持仓</CardTitle>
              <CardDescription>
                在指定价格区间内提供流动性。当前价格低于区间则仅需 token0，高于则仅需 token1。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted/50 p-3 rounded-md text-xs space-y-1">
                <p><strong>价格 &lt; 下限:</strong> 仅存入 token0 (单边)</p>
                <p><strong>下限 ≤ 价格 &lt; 上限:</strong> 存入 token0 + token1 (双边)</p>
                <p><strong>价格 ≥ 上限:</strong> 仅存入 token1 (单边)</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs">价格下限</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={posLower}
                    onChange={(e) => setPosLower(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">价格上限</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={posUpper}
                    onChange={(e) => setPosUpper(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">投入数量 (原始单位)</Label>
                  <Input
                    type="number"
                    value={posAmount}
                    onChange={(e) => setPosAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">基准代币</Label>
                  <select
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                    value={posIsBase0 ? 'true' : 'false'}
                    onChange={(e) => setPosIsBase0(e.target.value === 'true')}
                  >
                    <option value="true">Token 0</option>
                    <option value="false">Token 1</option>
                  </select>
                </div>
              </div>
              <Button
                onClick={handleOpenPosition}
                disabled={loading === 'open-pos'}
              >
                {loading === 'open-pos' ? '开仓中...' : '开仓 (Open Position)'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Swap Tab */}
        <TabsContent value="swap">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">代币交换</CardTitle>
              <CardDescription>
                在池子中交换代币，支持滑点保护
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs">输入代币账户</Label>
                  <Input
                    value={swapInput}
                    onChange={(e) => setSwapInput(e.target.value)}
                    placeholder="ATA 地址"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">输出代币账户</Label>
                  <Input
                    value={swapOutput}
                    onChange={(e) => setSwapOutput(e.target.value)}
                    placeholder="ATA 地址"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">交换数量</Label>
                  <Input
                    type="number"
                    value={swapAmount}
                    onChange={(e) => setSwapAmount(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleSwap}
                  disabled={loading === 'swap' || !swapInput || !swapOutput}
                >
                  {loading === 'swap' ? '交换中...' : '执行交换'}
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    setLoading('swap-sim');
                    const result = await executeSwap({
                      inputToken: swapInput,
                      outputToken: swapOutput,
                      amount: swapAmount,
                      baseIn: true,
                      simulate: true,
                    });
                    setOutput(result.stdout);
                    setLoading(null);
                  }}
                  disabled={loading === 'swap-sim' || !swapInput || !swapOutput}
                >
                  模拟交换
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Query Tab */}
        <TabsContent value="query">
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">查询池子状态</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  size="sm"
                  onClick={handleGetPoolState}
                  disabled={loading === 'p-pool'}
                >
                  获取 PoolState
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">查询持仓</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  size="sm"
                  onClick={handleGetPositions}
                  disabled={loading === 'positions'}
                >
                  查询所有持仓
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">查询 Tick 数组</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  size="sm"
                  onClick={handleGetTickArrays}
                  disabled={loading === 'ticks'}
                >
                  获取 Tick Arrays
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Output */}
      {output && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">输出结果</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted p-3 rounded-md text-xs font-mono whitespace-pre-wrap overflow-auto max-h-96">
              {output}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
