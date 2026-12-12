import { X, RotateCcw, Zap, Gift, CircleDollarSign, Bomb } from 'lucide-react';
import type { Prize } from '../lib/wheel';

interface PrizeModalProps {
  prize: Prize;
  onClose: () => void;
}

export default function PrizeModal({ prize, onClose }: PrizeModalProps) {
  const isWin = prize.type === 'usdt' || prize.type === 'jackpot';
  const isExplosive = prize.type === 'explosive';
  const isRetry = prize.type === 'retry';
  const isNothing = prize.type === 'nothing';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="card relative w-full max-w-sm animate-pop-in border-white/10 p-8 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full">
          {isWin && <Gift size={64} className="animate-float-y text-brand-400" />}
          {isExplosive && <Bomb size={64} className="text-error-400" />}
          {isRetry && <RotateCcw size={64} className="text-sky-400" />}
          {isNothing && <CircleDollarSign size={64} className="text-slate-500" />}
        </div>

        {isWin && (
          <>
            <p className="font-display text-sm font-semibold uppercase tracking-widest text-brand-400">
              {prize.type === 'jackpot' ? 'Jackpot draw!' : 'You won'}
            </p>
            <h3 className="mt-2 font-display text-4xl font-bold text-white">{prize.label}</h3>
            {prize.type === 'usdt' ? (
              <p className="mt-3 text-slate-300">
                <span className="font-semibold text-brand-300">+{prize.valueUsdt} USDT</span> added to your balance.
              </p>
            ) : (
              <p className="mt-3 text-slate-300">
                You are entered in the <span className="font-semibold text-fuchsia-300">{prize.label}</span> device
                draw. Winners announced weekly — keep your wallet ready.
              </p>
            )}
          </>
        )}

        {isExplosive && (
          <>
            <h3 className="font-display text-3xl font-bold text-error-400">BOOM! Explosive</h3>
            <p className="mt-3 text-slate-300">
              The bomb wiped out <span className="font-semibold text-error-400">half of your balance</span>. Spin
              again to win it back.
            </p>
          </>
        )}

        {isRetry && (
          <>
            <h3 className="font-display text-3xl font-bold text-sky-300">Retry!</h3>
            <p className="mt-3 text-slate-300">No win, no loss — your spin is refunded. Go again!</p>
          </>
        )}

        {isNothing && (
          <>
            <h3 className="font-display text-3xl font-bold text-slate-400">Nothing…</h3>
            <p className="mt-3 text-slate-300">Better luck on the next spin.</p>
          </>
        )}

        <button onClick={onClose} className="btn-primary mt-7 w-full">
          {isWin ? 'Claim' : 'Got it'}
        </button>
      </div>
    </div>
  );
}
