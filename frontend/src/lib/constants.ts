export const PROJECT_ROOT = '/Users/hoshum/codespace/web3/experiment/raydium_experiments';

export const CLI_BINARY = `${PROJECT_ROOT}/target/release/client`;
export const CONFIG_PATH = `${PROJECT_ROOT}/client_config.ini`;

export const LOCALNET_RPC = 'http://127.0.0.1:8899';
export const LOCALNET_WS = 'ws://127.0.0.1:8900';

export const PROGRAM_ID = '2FgV7rXRsUujq2uaArgfuX6YgfYzx6ufWUbiEBNVVJZH';

export const FEE_RATE_DENOMINATOR = 1_000_000;
export const TICK_ARRAY_SIZE = 60;
export const MIN_TICK = -443636;
export const MAX_TICK = 443636;
export const REWARD_NUM = 3;

export const TICK_SPACING_OPTIONS = [
  { value: 10, feeRate: 500, label: '0.05%' },
  { value: 60, feeRate: 3000, label: '0.30%' },
  { value: 200, feeRate: 10000, label: '1.00%' },
];

export const WSOL_MINT = 'So11111111111111111111111111111111111111112';
