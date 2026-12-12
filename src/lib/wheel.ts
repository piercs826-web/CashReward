export type PrizeType = 'usdt' | 'jackpot' | 'retry' | 'explosive' | 'nothing';

export interface Prize {
  key: string;
  label: string;
  short: string;
  type: PrizeType;
  valueUsdt: number;
  color: string;
  glow: string;
}

export const PRIZES: Prize[] = [
  { key: 'usdt_0.01', label: '0.01 USDT', short: '0.01', type: 'usdt', valueUsdt: 0.01, color: '#134e4a', glow: 'rgba(52,211,153,0.5)' },
  { key: 'retry', label: 'Retry', short: 'Retry', type: 'retry', valueUsdt: 0, color: '#1e3a8a', glow: 'rgba(96,165,250,0.5)' },
  { key: 'usdt_0.10', label: '0.10 USDT', short: '0.10', type: 'usdt', valueUsdt: 0.1, color: '#065f46', glow: 'rgba(52,211,153,0.5)' },
  { key: 'explosive', label: 'Explosive', short: 'BOOM', type: 'explosive', valueUsdt: 0, color: '#7f1d1d', glow: 'rgba(248,113,113,0.6)' },
  { key: 'usdt_1', label: '1 USDT', short: '1', type: 'usdt', valueUsdt: 1, color: '#047857', glow: 'rgba(16,185,129,0.6)' },
  { key: 'nothing', label: 'Nothing', short: '—', type: 'nothing', valueUsdt: 0, color: '#1f2937', glow: 'rgba(148,163,184,0.3)' },
  { key: 'usdt_10', label: '10 USDT', short: '10', type: 'usdt', valueUsdt: 10, color: '#0d9488', glow: 'rgba(45,212,191,0.6)' },
  { key: 'iphone', label: 'iPhone 18', short: 'iPhone', type: 'jackpot', valueUsdt: 0, color: '#6b21a8', glow: 'rgba(192,132,252,0.5)' },
  { key: 'usdt_50', label: '50 USDT', short: '50', type: 'usdt', valueUsdt: 50, color: '#0f766e', glow: 'rgba(20,184,166,0.7)' },
  { key: 'samsung_fold', label: 'Samsung Fold', short: 'Fold', type: 'jackpot', valueUsdt: 0, color: '#9d174d', glow: 'rgba(244,114,182,0.5)' },
];

// Weighted odds (per 10,000 spins). House edge favors small cash prizes;
// devices are extremely rare, "explosive" and "nothing" are common.
const ODDS: Record<string, number> = {
  'usdt_0.01': 3000,
  retry: 1700,
  'usdt_0.10': 2000,
  explosive: 1200,
  usdt_1: 1100,
  nothing: 600,
  usdt_10: 250,
  iphone: 4,
  usdt_50: 120,
  samsung_fold: 3,
};

export function pickPrizeIndex(): number {
  const total = PRIZES.reduce((sum, p) => sum + ODDS[p.key], 0);
  let roll = Math.random() * total;
  for (let i = 0; i < PRIZES.length; i++) {
    roll -= ODDS[PRIZES[i].key];
    if (roll < 0) return i;
  }
  return PRIZES.length - 1;
}

/** Rotation (deg) that lands the pointer on segment i, plus spin flourish. */
export function rotationForIndex(index: number, currentRotation: number): number {
  const segment = 360 / PRIZES.length;
  // Segment i center sits at i*segment measured from angle 0 (pointer at top).
  const target = 360 - index * segment - segment / 2;
  const base = currentRotation - (currentRotation % 360);
  return base + 360 * 6 + target;
}

