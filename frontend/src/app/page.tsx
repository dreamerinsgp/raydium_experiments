'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/pool-store';
import {
  checkValidatorStatus,
  readConfig,
  derivePoolId,
  fetchPoolState,
  runCli,
} from '@/lib/clmm-client';
import { CLI_BINARY, CONFIG_PATH, PROJECT_ROOT } from '@/lib/constants';

const tutorialSteps = [
  { id: 0, label: '简介' },
  { id: 1, label: '安装工具' },
  { id: 2, label: '下载代码' },
  { id: 3, label: '网络配置' },
  { id: 4, label: '启动节点' },
  { id: 5, label: '创建钱包' },
  { id: 6, label: '设置Admin' },
  { id: 7, label: '编译合约' },
  { id: 8, label: '部署合约' },
  { id: 9, label: '创建配置' },
  { id: 10, label: '创建代币' },
  { id: 11, label: '创建池子' },
  { id: 12, label: '添加流动性' },
  { id: 13, label: '执行交换' },
];

export default function DashboardPage() {
  const {
    validatorRunning,
    validatorSlot,
    setValidatorStatus,
    poolPrice,
    poolTick,
    poolLiquidity,
    programId,
    configLoaded,
    setConfig,
  } = useAppStore();

  const [debugLog, setDebugLog] = useState<string>('');

  const refresh = useCallback(async () => {
    const logs: string[] = [];
    try {
      const status = await checkValidatorStatus();
      setValidatorStatus(status.running, status.slot);
      logs.push(`validator: ${status.running ? 'ok' : 'down'}`);
      if (!status.running) { setDebugLog(logs.join('\n')); return; }

      const config = await readConfig();
      logs.push(`paths: ROOT=${PROJECT_ROOT} CLI=${CLI_BINARY}`);
      logs.push(`config: mints=${config.mint0?.slice(0,8)}.../${config.mint1?.slice(0,8)}... idx=${config.ammConfigIndex}`);

      let derivedPoolId: string | null = null;
      if (config.mint0 && config.mint1) {
        // Direct CLI call for debugging
        const cliResult = await runCli(['pool-pda', String(config.ammConfigIndex), config.mint0, config.mint1]);
        logs.push(`pool-pda result: success=${cliResult.success}`);
        logs.push(`pool-pda stdout: ${cliResult.stdout.slice(0, 300)}`);
        const poolMatch = cliResult.stdout.match(/pool_id:\s*([1-9A-HJ-NP-Za-km-z]{32,44})/i);
        derivedPoolId = poolMatch?.[1] || null;
        logs.push(`poolId: ${derivedPoolId || 'null'}`);
      } else {
        logs.push('poolId: skipped (no mints)');
      }

      if (derivedPoolId) {
        const poolState = await fetchPoolState(derivedPoolId);
        logs.push(`poolState: ${poolState ? `price=${poolState.price} tick=${poolState.tick}` : 'null'}`);
        if (poolState) {
          useAppStore.getState().setPoolState(
            poolState.raw,
            poolState.price ?? 0,
            poolState.tick ?? 0,
            poolState.liquidity ?? '0'
          );
        }
      }

      setConfig({
        programId: config.raydiumV3Program,
        mint0: config.mint0 || '',
        mint1: config.mint1 || '',
        poolId: derivedPoolId || '',
        ammConfigIndex: config.ammConfigIndex,
      });
    } catch (e: unknown) {
      logs.push(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
    }
    setDebugLog(logs.join('\n'));
  }, [setValidatorStatus, setConfig]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Raydium CLMM 教学探索器</h2>
          <p className="text-muted-foreground mt-1">
            集中流动性做市商 (Concentrated Liquidity Market Maker) 可视化学习工具
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refresh}>
          刷新状态
        </Button>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              本地验证节点
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant={validatorRunning ? 'default' : 'destructive'}>
                {validatorRunning ? '运行中' : '未启动'}
              </Badge>
              {validatorSlot !== null && (
                <span className="text-xs text-muted-foreground">
                  Slot: {validatorSlot}
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              合约状态
            </CardTitle>
          </CardHeader>
          <CardContent>
            {configLoaded && programId ? (
              <div className="space-y-1">
                <Badge variant="default">已部署</Badge>
                <p className="text-xs font-mono text-muted-foreground truncate">
                  {programId.slice(0, 20)}...
                </p>
              </div>
            ) : (
              <Badge variant="outline">未配置</Badge>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              池子状态
            </CardTitle>
          </CardHeader>
          <CardContent>
            {poolPrice !== null ? (
              <div className="space-y-1">
                <div className="text-lg font-semibold">
                  价格: {poolPrice.toFixed(6)}
                </div>
                <div className="flex gap-3 text-xs text-muted-foreground">
                  <span>Tick: {poolTick}</span>
                  <span>流动性: {Number(poolLiquidity).toLocaleString()}</span>
                </div>
              </div>
            ) : (
              <Badge variant="outline">未创建池子</Badge>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/setup">
          <Card className="hover:border-primary/50 cursor-pointer transition-colors h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">环境设置</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                启动验证节点、部署合约、创建配置
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/pool">
          <Card className="hover:border-primary/50 cursor-pointer transition-colors h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">池子与流动性</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                创建池子、开仓、管理流动性
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/learn">
          <Card className="hover:border-primary/50 cursor-pointer transition-colors h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">CLMM 学习</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Tick 数学、流动性曲线、交换模拟
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Tutorial Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">教程进度</CardTitle>
          <p className="text-sm text-muted-foreground">
            跟随文档教程从零开始搭建 CLMM 测试环境
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {tutorialSteps.map((step) => (
              <div
                key={step.id}
                className="flex flex-col items-center gap-1 p-2 rounded-md bg-muted/50"
              >
                <span className="text-xs font-mono text-muted-foreground">
                  {String(step.id).padStart(2, '0')}
                </span>
                <span className="text-xs text-center leading-tight">
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Debug Log */}
      {debugLog && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">调试日志</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <pre className="bg-muted p-3 rounded-md text-xs font-mono whitespace-pre-wrap">{debugLog}</pre>
            <div className="text-xs text-muted-foreground space-y-1 border-t pt-2">
              <p className="font-medium text-foreground mb-1">参数说明</p>
              <p><code className="bg-muted px-1 rounded">validator: ok/down</code> — 本地验证节点是否运行（通过 RPC 健康检查）</p>
              <p><code className="bg-muted px-1 rounded">paths: ROOT/CLI</code> — 项目根目录和 CLI 二进制路径，Server Action 通过此路径调用 Rust 客户端</p>
              <p><code className="bg-muted px-1 rounded">config: mints</code> — 从 <code>client_config.ini</code> 读取的 Token Mint 地址和 AmmConfig 索引</p>
              <p><code className="bg-muted px-1 rounded">pool-pda result</code> — 调用 <code>pool-pda</code> 命令派生池子地址的结果（success 表示 CLI 执行成功）</p>
              <p><code className="bg-muted px-1 rounded">poolId</code> — 从 CLI 输出中正则匹配到的池子 PDA 地址，为 null 表示未匹配到</p>
              <p><code className="bg-muted px-1 rounded">poolState</code> — 调用 <code>p-pool</code> 查询到的池子状态（价格由 sqrt_price_x64 和 decimals 计算）</p>
              <p className="text-muted-foreground/60 pt-1">如显示 ERROR，说明 Server Action 执行过程中抛出了异常，检查 CLI 二进制是否存在且 client_config.ini 配置正确。</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
