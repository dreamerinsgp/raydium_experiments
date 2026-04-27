import { create } from 'zustand';

interface AppState {
  // Validator
  validatorRunning: boolean;
  validatorSlot: number | null;
  setValidatorStatus: (running: boolean, slot?: number | null) => void;

  // Config
  configLoaded: boolean;
  programId: string;
  mint0: string;
  mint1: string;
  poolId: string;
  ammConfigIndex: number;
  setConfig: (config: {
    programId: string;
    mint0: string;
    mint1: string;
    poolId: string;
    ammConfigIndex: number;
  }) => void;

  // Pool State
  poolStateRaw: string | null;
  poolPrice: number | null;
  poolTick: number | null;
  poolLiquidity: string | null;
  setPoolState: (raw: string, price: number, tick: number, liquidity: string) => void;

  // Last operation result
  lastResult: { success: boolean; stdout: string; timestamp: number } | null;
  setLastResult: (result: { success: boolean; stdout: string }) => void;

  // State diff
  previousPoolStateRaw: string | null;
  setPreviousPoolState: (raw: string | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  validatorRunning: false,
  validatorSlot: null,
  setValidatorStatus: (running, slot) =>
    set({ validatorRunning: running, validatorSlot: slot ?? null }),

  configLoaded: false,
  programId: '',
  mint0: '',
  mint1: '',
  poolId: '',
  ammConfigIndex: 1,
  setConfig: (config) =>
    set({
      configLoaded: true,
      ...config,
    }),

  poolStateRaw: null,
  poolPrice: null,
  poolTick: null,
  poolLiquidity: null,
  setPoolState: (raw, price, tick, liquidity) =>
    set((state) => ({
      previousPoolStateRaw: state.poolStateRaw,
      poolStateRaw: raw,
      poolPrice: price,
      poolTick: tick,
      poolLiquidity: liquidity,
    })),

  lastResult: null,
  setLastResult: (result) =>
    set({ lastResult: { ...result, timestamp: Date.now() } }),

  previousPoolStateRaw: null,
  setPreviousPoolState: (raw) => set({ previousPoolStateRaw: raw }),
}));
