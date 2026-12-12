import { PartyPopper, X } from 'lucide-react';
import { SIGNUP_BONUS_USDT } from '../lib/player';

interface WelcomeModalProps {
  onClose: () => void;
}

export default function WelcomeModal({ onClose }: WelcomeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="card relative w-full max-w-sm animate-pop-in border-brand-500/30 p-8 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-500/15 ring-1 ring-brand-500/40">
          <PartyPopper size={40} className="animate-float-y text-brand-400" />
        </div>

        <p className="mt-5 font-display text-sm font-semibold uppercase tracking-widest text-brand-400">
          Welcome aboard
        </p>
        <h3 className="mt-2 font-display text-3xl font-bold text-white">
          +{SIGNUP_BONUS_USDT}.00 USDT
        </h3>
        <p className="mt-3 leading-relaxed text-slate-300">
          Your signup bonus is already in your balance. Spin the wheel daily and invite friends to earn even more.
        </p>

        <button onClick={onClose} className="btn-primary mt-7 w-full">
          Let's spin
        </button>
      </div>
    </div>
  );
}
