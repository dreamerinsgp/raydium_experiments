'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  checkValidatorStatus,
  createAmmConfig,
  readConfig,
  runCli,
} from '@/lib/clmm-client';
import { useAppStore } from '@/store/pool-store';
import { TICK_SPACING_OPTIONS } from '@/lib/constants';

export default function SetupPage() {
  const { validatorRunning, validatorSlot, setValidatorStatus, setConfig } = useAppStore();
  const [loading, setLoading] = useState<string | null>(null);
  const [output, setOutput] = useState<string>('');

  const [configIndex, setConfigIndex] = useState('1');
  const [tickSpacing, setTickSpacing] = useState('60');
  const [tradeFee, setTradeFee] = useState('3000');
  const [protocolFee, setProtocolFee] = useState('1200');
  const [fundFee, setFundFee] = useState('0');

  const [solAmount, setSolAmount] = useState('100');

  const handleCheckValidator = useCallback(async () => {
    setLoading('validator');
    const status = await checkValidatorStatus();
    setValidatorStatus(status.running, status.slot);
    setOutput(status.running ? `验证节点运行中，当前 Slot: ${status.slot}` : '验证节点未启动。请先运行: solana-test-validator --reset');
    setLoading(null);
  }, [setValidatorStatus]);

  const handleAirdrop = useCallback(async () => {
    setLoading('airdrop');
    const result = await runCli(['--help']); // placeholder: real airdrop via solana CLI
    setOutput('使用 solana CLI 执行: solana airdrop 200');
    setLoading(null);
  }, []);

  const handleCreateConfig = useCallback(async () => {
    setLoading('config');
    const result = await createAmmConfig(
      parseInt(configIndex),
      parseInt(tickSpacing),
      parseInt(tradeFee),
      parseInt(protocolFee),
      parseInt(fundFee)
    );
    setOutput(result.stdout);
    setLoading(null);
  }, [configIndex, tickSpacing, tradeFee, protocolFee, fundFee]);

  const handleWrapSol = useCallback(async () => {
    setLoading('wrap');
    const lamports = String(parseFloat(solAmount) * 1_000_000_000);
    const result = await runCli(['wrap-sol', lamports]);
    setOutput(result.stdout);
    setLoading(null);
  }, [solAmount]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">环境设置</h2>
        <p className="text-muted-foreground mt-1">
          按顺序完成以下步骤，搭建 CLMM 本地测试环境
        </p>
      </div>

      {/* Step 1: Validator */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">步骤 1</Badge>
            <CardTitle className="text-base">启动本地验证节点</CardTitle>
          </div>
          <CardDescription>
            在终端运行 <code className="bg-muted px-1 py-0.5 rounded text-xs">solana-test-validator --reset</code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <Button
              onClick={handleCheckValidator}
              disabled={loading === 'validator'}
              size="sm"
            >
              {loading === 'validator' ? '检测中...' : '检测节点状态'}
            </Button>
            <Badge variant={validatorRunning ? 'default' : 'destructive'}>
              {validatorRunning ? `运行中 (Slot: ${validatorSlot})` : '未启动'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Wallet */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">步骤 2</Badge>
            <CardTitle className="text-base">钱包与空投</CardTitle>
          </div>
          <CardDescription>
            创建钱包并获取测试 SOL
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <Button
              onClick={handleAirdrop}
              disabled={loading === 'airdrop'}
              size="sm"
            >
              空投 SOL
            </Button>
            <span className="text-sm text-muted-foreground">
              在终端运行: <code className="bg-muted px-1 py-0.5 rounded text-xs">solana airdrop 200</code>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Step 3: Deploy */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">步骤 3</Badge>
            <CardTitle className="text-base">编译与部署合约</CardTitle>
          </div>
          <CardDescription>
            构建并部署 CLMM 程序到本地验证节点
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="bg-muted p-3 rounded-md font-mono text-xs space-y-1">
            <p>$ cd {process.env.PROJECT_ROOT || '/path/to/raydium_experiments'}</p>
            <p>$ anchor build</p>
            <p>$ anchor keys sync</p>
            <p>$ anchor deploy</p>
          </div>
        </CardContent>
      </Card>

      {/* Step 4: AmmConfig */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">步骤 4</Badge>
            <CardTitle className="text-base">创建 AmmConfig</CardTitle>
          </div>
          <CardDescription>
            配置交易费率、协议费率和 tick spacing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">配置索引</Label>
              <Input
                value={configIndex}
                onChange={(e) => setConfigIndex(e.target.value)}
                placeholder="1"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Tick Spacing</Label>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={tickSpacing}
                onChange={(e) => setTickSpacing(e.target.value)}
              >
                {TICK_SPACING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value} (费率 {opt.label})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">交易费率 (ppm)</Label>
              <Input
                value={tradeFee}
                onChange={(e) => setTradeFee(e.target.value)}
                placeholder="3000"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">协议费率 (ppm)</Label>
              <Input
                value={protocolFee}
                onChange={(e) => setProtocolFee(e.target.value)}
                placeholder="1200"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">基金费率 (ppm)</Label>
              <Input
                value={fundFee}
                onChange={(e) => setFundFee(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <Button
            onClick={handleCreateConfig}
            disabled={loading === 'config'}
          >
            {loading === 'config' ? '创建中...' : '创建 AmmConfig'}
          </Button>
        </CardContent>
      </Card>

      {/* Step 5: Wrap SOL */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">步骤 5</Badge>
            <CardTitle className="text-base">准备代币</CardTitle>
          </div>
          <CardDescription>
            封装 SOL 为 WSOL 或创建新的 SPL 代币
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-end gap-3">
            <div className="space-y-2 flex-1">
              <Label className="text-xs">封装 SOL 数量</Label>
              <Input
                value={solAmount}
                onChange={(e) => setSolAmount(e.target.value)}
                placeholder="100"
                type="number"
              />
            </div>
            <Button
              onClick={handleWrapSol}
              disabled={loading === 'wrap'}
            >
              {loading === 'wrap' ? '封装中...' : 'Wrap SOL'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Output */}
      {output && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">输出结果</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted p-3 rounded-md text-xs font-mono whitespace-pre-wrap overflow-auto max-h-64">
              {output}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
