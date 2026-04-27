export interface PoolState {
  bump: number;
  ammConfig: string;
  owner: string;
  tokenMint0: string;
  tokenMint1: string;
  tokenVault0: string;
  tokenVault1: string;
  observationKey: string;
  mintDecimals0: number;
  mintDecimals1: number;
  tickSpacing: number;
  liquidity: string;
  sqrtPriceX64: string;
  tickCurrent: number;
  feeGrowthGlobal0X64: string;
  feeGrowthGlobal1X64: string;
  protocolFeesToken0: string;
  protocolFeesToken1: string;
  swapInAmountToken0: string;
  swapOutAmountToken1: string;
  swapInAmountToken1: string;
  swapOutAmountToken0: string;
  status: number;
  totalFeesToken0: string;
  totalFeesClaimedToken0: string;
  totalFeesToken1: string;
  totalFeesClaimedToken1: string;
  fundFeesToken0: string;
  fundFeesToken1: string;
  openTime: string;
  rewardInfos: RewardInfo[];
}

export interface RewardInfo {
  rewardState: number;
  openTime: string;
  endTime: string;
  lastUpdateTime: string;
  emissionsPerSecondX64: string;
  rewardTotalEmissioned: string;
  rewardClaimed: string;
  tokenMint: string;
  tokenVault: string;
  authority: string;
  rewardGrowthGlobalX64: string;
}

export interface AmmConfig {
  bump: number;
  index: number;
  owner: string;
  protocolFeeRate: number;
  tradeFeeRate: number;
  tickSpacing: number;
  fundFeeRate: number;
  fundOwner: string;
}

export interface PersonalPosition {
  bump: number;
  nftMint: string;
  poolId: string;
  tickLowerIndex: number;
  tickUpperIndex: number;
  liquidity: string;
  feeGrowthInside0LastX64: string;
  feeGrowthInside1LastX64: string;
  tokenFeesOwed0: string;
  tokenFeesOwed1: string;
  rewardInfos: PositionRewardInfo[];
}

export interface PositionRewardInfo {
  growthInsideLastX64: string;
  rewardAmountOwed: string;
}

export interface TickState {
  tick: number;
  liquidityNet: string;
  liquidityGross: string;
  feeGrowthOutside0X64: string;
  feeGrowthOutside1X64: string;
  rewardGrowthsOutsideX64: string[];
}

export interface TickArrayState {
  poolId: string;
  startTickIndex: number;
  ticks: TickState[];
  initializedTickCount: number;
}

export interface CliResult {
  success: boolean;
  signature?: string;
  stdout: string;
  parsed?: Record<string, string>;
}

export interface ClientConfig {
  httpUrl: string;
  wsUrl: string;
  payerPath: string;
  adminPath: string;
  raydiumV3Program: string;
  slippage: number;
  mint0?: string;
  mint1?: string;
  ammConfigIndex: number;
}
