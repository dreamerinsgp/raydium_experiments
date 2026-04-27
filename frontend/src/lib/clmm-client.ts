'use server';

import { execFile } from 'child_process';
import { promisify } from 'util';
import { readFile, writeFile } from 'fs/promises';
import { CONFIG_PATH, LOCALNET_RPC } from './constants';
import type { CliResult, ClientConfig } from './types';

const execFileAsync = promisify(execFile);

const CLI_BINARY = '/Users/hoshum/codespace/web3/experiment/raydium_experiments/target/release/client';
const CWD = '/Users/hoshum/codespace/web3/experiment/raydium_experiments';

const CLI_TIMEOUT = 60_000;

export async function runCli(args: string[]): Promise<CliResult> {
  try {
    const { stdout, stderr } = await execFileAsync(CLI_BINARY, args, {
      timeout: CLI_TIMEOUT,
      maxBuffer: 10 * 1024 * 1024,
      cwd: CWD,
    });

    const output = stdout.trim();
    const parsed = parseCliOutput(output);
    const signature = extractSignature(output);

    return {
      success: true,
      signature,
      stdout: output,
      parsed,
    };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; message: string };
    return {
      success: false,
      stdout: err.stdout || err.stderr || err.message,
    };
  }
}

function parseCliOutput(output: string): Record<string, string> | undefined {
  const result: Record<string, string> = {};
  const lines = output.split('\n');

  for (const line of lines) {
    const match = line.match(/^(\w[\w\s]*?):\s*(.+)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      result[key] = value;
    }
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

function extractSignature(output: string): string | undefined {
  const match = output.match(/signature[:\s]+([1-9A-HJ-NP-Za-km-z]{87,88})/i);
  return match?.[1];
}

// --- Config Management ---

export async function readConfig(): Promise<ClientConfig> {
  const content = await readFile(CONFIG_PATH, 'utf-8');
  const config: ClientConfig = {
    httpUrl: '',
    wsUrl: '',
    payerPath: '',
    adminPath: '',
    raydiumV3Program: '',
    slippage: 0.01,
    ammConfigIndex: 1,
  };

  let section = '';
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('[')) {
      section = trimmed.replace(/[\[\]]/g, '');
      continue;
    }
    const [key, ...rest] = trimmed.split('=');
    if (!key || rest.length === 0) continue;
    const value = rest.join('=').trim();
    const k = key.trim().toLowerCase();

    if (section.toLowerCase() === 'global') {
      if (k === 'http_url') config.httpUrl = value;
      else if (k === 'ws_url') config.wsUrl = value;
      else if (k === 'payer_path') config.payerPath = value;
      else if (k === 'admin_path') config.adminPath = value;
      else if (k === 'raydium_v3_program') config.raydiumV3Program = value;
      else if (k === 'slippage') config.slippage = parseFloat(value);
    } else if (section.toLowerCase() === 'pool') {
      if (k === 'mint0') config.mint0 = value || undefined;
      else if (k === 'mint1') config.mint1 = value || undefined;
      else if (k === 'amm_config_index') config.ammConfigIndex = parseInt(value);
    }
  }

  return config;
}

export async function derivePoolId(configIndex: number, mint0: string, mint1: string): Promise<string | null> {
  try {
    const result = await runCli(['pool-pda', String(configIndex), mint0, mint1]);
    if (!result.success) return null;
    // Parse output like: "pool_id: EZqS1wWWosZrieQgPN7N5ginEXQKf5zFrNMJidgoUsto"
    const match = result.stdout.match(/pool_id:\s*([1-9A-HJ-NP-Za-km-z]{32,44})/i);
    return match?.[1] || null;
  } catch {
    return null;
  }
}

export async function fetchPoolState(poolId: string): Promise<{
  price: number | null;
  tick: number | null;
  liquidity: string | null;
  raw: string;
} | null> {
  try {
    const result = await runCli(['p-pool', poolId]);
    if (!result.success) return null;

    const output = result.stdout;
    const tickMatch = output.match(/tick_current:\s*(-?\d+)/i);
    const sqrtMatch = output.match(/sqrt_price_x64:\s*(\d+)/i);
    const liqMatch = output.match(/liquidity:\s*(\d+)/i);
    const dec0Match = output.match(/mint_decimals_0:\s*(\d+)/i);
    const dec1Match = output.match(/mint_decimals_1:\s*(\d+)/i);

    let price: number | null = null;
    if (sqrtMatch) {
      const sqrtPriceX64 = BigInt(sqrtMatch[1]);
      const dec0 = dec0Match ? parseInt(dec0Match[1]) : 0;
      const dec1 = dec1Match ? parseInt(dec1Match[1]) : 0;
      // sqrt_price_x64 = sqrt(price) * 2^64
      // price = (sqrt_price_x64 / 2^64)^2 * 10^(dec0 - dec1)
      const sqrtPriceFloat = Number(sqrtPriceX64) / Math.pow(2, 64);
      price = sqrtPriceFloat * sqrtPriceFloat * Math.pow(10, dec0 - dec1);
    }

    return {
      price,
      tick: tickMatch ? parseInt(tickMatch[1]) : null,
      liquidity: liqMatch?.[1] || null,
      raw: output,
    };
  } catch {
    return null;
  }
}

export async function writeConfig(config: Partial<ClientConfig>): Promise<void> {
  const current = await readConfig();
  const merged = { ...current, ...config };

  const lines = [
    '[Global]',
    `http_url = ${merged.httpUrl || LOCALNET_RPC}`,
    `ws_url = ${merged.wsUrl || 'ws://127.0.0.1:8900'}`,
    `payer_path = ${merged.payerPath}`,
    `admin_path = ${merged.adminPath}`,
    `raydium_v3_program = ${merged.raydiumV3Program}`,
    `slippage = ${merged.slippage}`,
    '',
    '[Pool]',
    `mint0 = ${merged.mint0 || ''}`,
    `mint1 = ${merged.mint1 || ''}`,
    `amm_config_index = ${merged.ammConfigIndex}`,
  ];

  await writeFile(CONFIG_PATH, lines.join('\n') + '\n', 'utf-8');
}

// --- Validator Status ---

export async function checkValidatorStatus(): Promise<{
  running: boolean;
  slot?: number;
  version?: string;
}> {
  try {
    const response = await fetch(LOCALNET_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getHealth',
      }),
    });
    const data = await response.json();
    if (data.result === 'ok') {
      const slotResp = await fetch(LOCALNET_RPC, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getSlot',
        }),
      });
      const slotData = await slotResp.json();
      return { running: true, slot: slotData.result };
    }
    return { running: false };
  } catch {
    return { running: false };
  }
}

// --- Token Operations ---

export async function createMint(decimals: number): Promise<CliResult> {
  return runCli(['new-mint', '--decimals', String(decimals)]);
}

export async function mintTo(mint: string, toToken: string, amount: string): Promise<CliResult> {
  return runCli(['mint-to', mint, toToken, amount]);
}

export async function wrapSol(amount: string): Promise<CliResult> {
  return runCli(['wrap-sol', amount]);
}

export async function createTokenAccount(mint: string, owner: string): Promise<CliResult> {
  return runCli(['new-token', mint, owner]);
}

export async function listAtas(owner?: string): Promise<CliResult> {
  const args = owner ? ['list-atas', owner] : ['list-atas'];
  return runCli(args);
}

// --- AMM Config ---

export async function createAmmConfig(
  index: number,
  tickSpacing: number,
  tradeFeeRate: number,
  protocolFeeRate: number,
  fundFeeRate: number
): Promise<CliResult> {
  return runCli([
    'create-config',
    String(index),
    String(tickSpacing),
    String(tradeFeeRate),
    String(protocolFeeRate),
    String(fundFeeRate),
  ]);
}

export async function getAmmConfig(index: number): Promise<CliResult> {
  return runCli(['p-config', String(index)]);
}

// --- Pool Operations ---

export async function createPool(
  configIndex: number,
  price: string,
  mint0: string,
  mint1: string
): Promise<CliResult> {
  return runCli(['create-pool', String(configIndex), price, mint0, mint1]);
}

export async function getPoolState(poolId?: string): Promise<CliResult> {
  const args = poolId ? ['p-pool', poolId] : ['p-pool'];
  return runCli(args);
}

export async function getPoolPda(
  configIndex: number,
  mintA: string,
  mintB: string
): Promise<CliResult> {
  return runCli(['pool-pda', String(configIndex), mintA, mintB]);
}

// --- Position Operations ---

export async function openPosition(params: {
  tickLowerPrice: string;
  tickUpperPrice: string;
  isBase0: boolean;
  inputAmount: string;
  withMetadata: boolean;
  poolId?: string;
}): Promise<CliResult> {
  const args = [
    'open-position',
    params.tickLowerPrice,
    params.tickUpperPrice,
    '--is-base-0',
    String(params.isBase0),
    params.inputAmount,
  ];
  if (params.withMetadata) args.push('--with-metadata');
  if (params.poolId) args.push('--pool', params.poolId);
  return runCli(args);
}

export async function increaseLiquidity(params: {
  tickLowerPrice: string;
  tickUpperPrice: string;
  isBase0: boolean;
  inputAmount: string;
}): Promise<CliResult> {
  return runCli([
    'increase-liquidity',
    params.tickLowerPrice,
    params.tickUpperPrice,
    '--is-base-0',
    String(params.isBase0),
    params.inputAmount,
  ]);
}

export async function decreaseLiquidity(params: {
  tickLowerIndex: string;
  tickUpperIndex: string;
  liquidity?: string;
  simulate?: boolean;
}): Promise<CliResult> {
  const args = ['decrease-liquidity', params.tickLowerIndex, params.tickUpperIndex];
  if (params.liquidity) args.push(params.liquidity);
  if (params.simulate) args.push('--simulate');
  return runCli(args);
}

export async function getPositionsByOwner(wallet: string): Promise<CliResult> {
  return runCli(['p-position-by-owner', wallet]);
}

export async function getPersonalPositionsByPool(poolId?: string): Promise<CliResult> {
  const args = poolId ? ['p-personal-position-by-pool', poolId] : ['p-personal-position-by-pool'];
  return runCli(args);
}

// --- Swap Operations ---

export async function executeSwap(params: {
  inputToken: string;
  outputToken: string;
  amount: string;
  baseIn?: boolean;
  simulate?: boolean;
  limitPrice?: string;
}): Promise<CliResult> {
  const args = ['swap', params.inputToken, params.outputToken];
  if (params.baseIn !== false) args.push('--base-in');
  args.push(params.amount);
  if (params.limitPrice) args.push(params.limitPrice);
  if (params.simulate) args.push('--simulate');
  return runCli(args);
}

// --- Query Operations ---

export async function getTickArraysByPool(poolId?: string): Promise<CliResult> {
  const args = poolId ? ['p-tick-array-by-pool', poolId] : ['p-tick-array-by-pool'];
  return runCli(args);
}

export async function getTickState(tick: number, poolId?: string): Promise<CliResult> {
  const args = poolId ? ['p-tick-state', String(tick), poolId] : ['p-tick-state', String(tick)];
  return runCli(args);
}

export async function getObservation(poolId?: string): Promise<CliResult> {
  const args = poolId ? ['p-observation', poolId] : ['p-observation'];
  return runCli(args);
}

// --- Math Operations ---

export async function priceToTick(price: string): Promise<CliResult> {
  return runCli(['price-to-tick', price]);
}

export async function tickToPrice(tick: string): Promise<CliResult> {
  return runCli(['tick-to-price', tick]);
}

export async function tickWithSpacing(tick: string, tickSpacing: number): Promise<CliResult> {
  return runCli(['tick-with-spacing', tick, String(tickSpacing)]);
}

export async function liquidityToAmounts(
  tickLower: string,
  tickUpper: string,
  liquidity: string
): Promise<CliResult> {
  return runCli(['liquidity-to-amounts', tickLower, tickUpper, liquidity]);
}

// --- Decode Operations ---

export async function decodeTransaction(txId: string): Promise<CliResult> {
  return runCli(['decode-tx-log', txId]);
}
