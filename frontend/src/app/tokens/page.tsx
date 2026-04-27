'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { createMint, mintTo, createTokenAccount, listAtas } from '@/lib/clmm-client';

export default function TokensPage() {
  const [loading, setLoading] = useState<string | null>(null);
  const [output, setOutput] = useState<string>('');

  const [decimals, setDecimals] = useState('6');
  const [mintAddress, setMintAddress] = useState('');
  const [tokenAccount, setTokenAccount] = useState('');
  const [mintAmount, setMintAmount] = useState('');
  const [ownerPubkey, setOwnerPubkey] = useState('');

  const handleCreateMint = useCallback(async () => {
    setLoading('mint');
    const result = await createMint(parseInt(decimals));
    setOutput(result.stdout);
    if (result.success) {
      const match = result.stdout.match(/mint[:\s]+([1-9A-HJ-NP-Za-km-z]{32,44})/i);
      if (match) setMintAddress(match[1]);
    }
    setLoading(null);
  }, [decimals]);

  const handleMintTo = useCallback(async () => {
    setLoading('mint-to');
    const result = await mintTo(mintAddress, tokenAccount, mintAmount);
    setOutput(result.stdout);
    setLoading(null);
  }, [mintAddress, tokenAccount, mintAmount]);

  const handleCreateTokenAccount = useCallback(async () => {
    setLoading('new-token');
    const result = await createTokenAccount(mintAddress, ownerPubkey);
    setOutput(result.stdout);
    setLoading(null);
  }, [mintAddress, ownerPubkey]);

  const handleListAtas = useCallback(async () => {
    setLoading('list');
    const result = await listAtas(ownerPubkey || undefined);
    setOutput(result.stdout);
    setLoading(null);
  }, [ownerPubkey]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">代币管理</h2>
        <p className="text-muted-foreground mt-1">
          创建 SPL 代币、铸造代币、管理代币账户
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Mint */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">创建代币 (Mint)</CardTitle>
            <CardDescription>创建新的 SPL Token</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs">精度 (Decimals)</Label>
              <Input
                type="number"
                value={decimals}
                onChange={(e) => setDecimals(e.target.value)}
                placeholder="6"
              />
            </div>
            <Button
              onClick={handleCreateMint}
              disabled={loading === 'mint'}
              className="w-full"
            >
              {loading === 'mint' ? '创建中...' : '创建代币'}
            </Button>
          </CardContent>
        </Card>

        {/* Mint To */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">铸造代币</CardTitle>
            <CardDescription>向指定账户铸造代币</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs">Mint 地址</Label>
              <Input
                value={mintAddress}
                onChange={(e) => setMintAddress(e.target.value)}
                placeholder="代币 mint 地址"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">目标账户</Label>
              <Input
                value={tokenAccount}
                onChange={(e) => setTokenAccount(e.target.value)}
                placeholder="代币账户地址"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">数量 (原始单位)</Label>
              <Input
                type="number"
                value={mintAmount}
                onChange={(e) => setMintAmount(e.target.value)}
                placeholder="1000000000 (1 token, 6 decimals)"
              />
              {decimals && (
                <p className="text-xs text-muted-foreground">
                  输入 10^{decimals} = 1 个代币
                </p>
              )}
            </div>
            <Button
              onClick={handleMintTo}
              disabled={loading === 'mint-to' || !mintAddress || !tokenAccount || !mintAmount}
              className="w-full"
            >
              {loading === 'mint-to' ? '铸造中...' : '铸造代币'}
            </Button>
          </CardContent>
        </Card>

        {/* Create Token Account */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">创建代币账户</CardTitle>
            <CardDescription>为指定 mint 创建 ATA 账户</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs">Mint 地址</Label>
              <Input
                value={mintAddress}
                onChange={(e) => setMintAddress(e.target.value)}
                placeholder="代币 mint 地址"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Owner 地址 (可选)</Label>
              <Input
                value={ownerPubkey}
                onChange={(e) => setOwnerPubkey(e.target.value)}
                placeholder="默认使用 payer"
              />
            </div>
            <Button
              onClick={handleCreateTokenAccount}
              disabled={loading === 'new-token' || !mintAddress}
              className="w-full"
            >
              {loading === 'new-token' ? '创建中...' : '创建代币账户'}
            </Button>
          </CardContent>
        </Card>

        {/* List ATAs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">查询代币账户</CardTitle>
            <CardDescription>列出钱包持有的所有代币账户</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="text-xs">Owner 地址 (可选)</Label>
              <Input
                value={ownerPubkey}
                onChange={(e) => setOwnerPubkey(e.target.value)}
                placeholder="默认使用 payer"
              />
            </div>
            <Button
              onClick={handleListAtas}
              disabled={loading === 'list'}
              className="w-full"
            >
              {loading === 'list' ? '查询中...' : '查询代币账户'}
            </Button>
          </CardContent>
        </Card>
      </div>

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
