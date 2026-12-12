import { useState } from 'react';
import { Users, Copy, Check, Coins, Ticket } from 'lucide-react';
import { getReferralLink, REFERRAL_COMMISSION_USDT, type Player } from '../lib/player';

interface ReferralCardProps {
  player: Player;
}

export default function ReferralCard({ player }: ReferralCardProps) {
  const [copied, setCopied] = useState(false);
  const link = getReferralLink(player);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const input = document.createElement('input');
      input.value = link;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="card p-6">
      <div className="flex items-center gap-3">
        <Users size={22} className="text-accent-400" />
        <h3 className="font-display font-semibold text-white">Invite friends, earn together</h3>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">
        Share your link and get{' '}
        <span className="font-semibold text-brand-300">{REFERRAL_COMMISSION_USDT} USDT</span> plus{' '}
        <span className="font-semibold text-brand-300">1 bonus spin</span> for every friend who joins. They get a
        bonus spin too.
      </p>

      <div className="mt-4 flex gap-2">
        <input readOnly value={link} onFocus={(e) => e.target.select()} className="input-dark flex-1 text-sm" />
        <button onClick={copy} className="btn-ghost shrink-0 px-4" aria-label="Copy referral link">
          {copied ? <Check size={18} className="text-brand-400" /> : <Copy size={18} />}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-ink-900 px-3 py-3">
          <Users size={16} className="mx-auto text-slate-500" />
          <p className="mt-1 font-display text-lg font-bold text-white">{player.referral_count}</p>
          <p className="text-[11px] text-slate-500">Friends</p>
        </div>
        <div className="rounded-xl bg-ink-900 px-3 py-3">
          <Coins size={16} className="mx-auto text-brand-400" />
          <p className="mt-1 font-display text-lg font-bold text-brand-300">{player.ref_earnings_usdt.toFixed(2)}</p>
          <p className="text-[11px] text-slate-500">USDT earned</p>
        </div>
        <div className="rounded-xl bg-ink-900 px-3 py-3">
          <Ticket size={16} className="mx-auto text-warning-400" />
          <p className="mt-1 font-display text-lg font-bold text-white">{player.bonus_spins}</p>
          <p className="text-[11px] text-slate-500">Bonus spins</p>
        </div>
      </div>
    </div>
  );
}
