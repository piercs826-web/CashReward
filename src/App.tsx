import { useCallback, useEffect, useState } from 'react';
import {
  Coins,
  Sparkles,
  Trophy,
  Wallet,
  Clock,
  Smartphone,
  ShieldCheck,
  Zap,
  ChevronRight,
  Gift,
} from 'lucide-react';
import Wheel from './components/Wheel';
import PrizeModal from './components/PrizeModal';
import WithdrawModal from './components/WithdrawModal';
import ActivityTicker from './components/ActivityTicker';
import ReferralCard from './components/ReferralCard';
import Leaderboard from './components/Leaderboard';
import WelcomeModal from './components/WelcomeModal';
import {
  ensurePlayer,
  hasFreeSpin,
  canSpin as playerCanSpin,
  msUntilNextFreeSpin,
  formatCountdown,
  getDisplayName,
  setDisplayName,
  syncDisplayName,
  storeReferrerFromUrl,
  isNewPlayer,
  clearNewPlayerFlag,
  SIGNUP_BONUS_USDT,
  type Player,
} from './lib/player';
import { getSupabaseClient, getSupabaseConfigError } from './lib/supabase';
import type { Prize } from './lib/wheel';

const FOLD_IMG =
  'https://images.pexels.com/photos/4716356/pexels-photo-4716356.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const IPHONE_IMG =
  'https://images.pexels.com/photos/10885666/pexels-photo-10885666.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

export default function App() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [loadError, setLoadError] = useState<string | null>(() => getSupabaseConfigError());
  const [result, setResult] = useState<Prize | null>(null);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [tickerKey, setTickerKey] = useState(0);
  const [countdown, setCountdown] = useState('');
  const [name, setName] = useState('');
  const [view, setView] = useState<'play' | 'leaderboard'>(() =>
    window.location.hash === '#leaderboard' ? 'leaderboard' : 'play'
  );
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    if (getSupabaseConfigError()) return;
    storeReferrerFromUrl();
    ensurePlayer()
      .then((p) => {
        setPlayer(p);
        setName(getDisplayName());
        if (isNewPlayer()) setShowWelcome(true);
      })
      .catch((error: unknown) => {
        setLoadError(error instanceof Error ? error.message : 'Could not load the game. Please try again later.');
      });
  }, []);

  useEffect(() => {
    if (!player || hasFreeSpin(player)) return;
    const t = setInterval(() => {
      const ms = msUntilNextFreeSpin(player);
      if (ms <= 0) {
        setCountdown('');
        setPlayer({ ...player, last_free_spin_at: null });
      } else {
        setCountdown(formatCountdown(ms));
      }
    }, 1000);
    return () => clearInterval(t);
  }, [player]);

  const freeAvailable = player ? hasFreeSpin(player) : false;
  const spinAvailable = player ? playerCanSpin(player) : false;

  const handleResult = useCallback(
    async (prize: Prize) => {
      if (!player) return;
      setResult(prize);

      const usedBonusSpin = !freeAvailable && player.bonus_spins > 0;
      const explosive = prize.type === 'explosive';
      const cash = prize.type === 'usdt' ? prize.valueUsdt : 0;
      const newBalance = Math.max(
        0,
        Number((player.balance_usdt + cash - (explosive ? player.balance_usdt / 2 : 0)).toFixed(2))
      );
      const newTotal =
        prize.type === 'usdt'
          ? Number((player.total_earned_usdt + cash).toFixed(2))
          : player.total_earned_usdt;

      const updates: Partial<Player> = {
        balance_usdt: newBalance,
        total_earned_usdt: newTotal,
      };
      if (freeAvailable) updates.last_free_spin_at = new Date().toISOString();
      if (usedBonusSpin) updates.bonus_spins = player.bonus_spins - 1;

      const { error } = await getSupabaseClient().from('players').update(updates).eq('id', player.id);
      if (error) return;

      await getSupabaseClient().from('spins').insert({
        prize_key: prize.key,
        prize_label: prize.label,
        prize_type: prize.type,
        prize_value_usdt: cash,
      });

      if (freeAvailable) {
        await getSupabaseClient().from('activity').insert({
          display_name: getDisplayName(),
          prize_label: prize.label,
          prize_value_usdt: cash,
        });
        setTickerKey((k) => k + 1);
      }

      setPlayer({ ...player, ...updates });
    },
    [player, freeAvailable]
  );

  const handleWithdrawn = (amount: number) => {
    if (!player) return;
    const updated = { ...player, balance_usdt: Number((player.balance_usdt - amount).toFixed(2)) };
    setPlayer(updated);
    getSupabaseClient()
      .from('players')
      .update({ balance_usdt: updated.balance_usdt })
      .eq('id', player.id)
      .then(() => undefined);
  };

  const handleNameChange = (value: string) => {
    setName(value);
    setDisplayName(value);
    if (player) {
      syncDisplayName(player.id, value).catch(() => undefined);
    }
  };

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="card max-w-md p-8 text-center">
          <p className="text-lg font-semibold text-white">Could not load the game</p>
          <p className="mt-2 text-slate-400">{loadError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/15 ring-1 ring-brand-500/40">
              <Coins size={20} className="text-brand-400" />
            </div>
            <span className="font-display text-xl font-bold text-white">
              USDT<span className="text-brand-400">Cash</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <nav className="flex items-center gap-1 rounded-xl border border-white/10 bg-ink-850 p-1">
              {([
                ['play', 'Play'],
                ['leaderboard', 'Leaderboard'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    setView(key);
                    window.location.hash = key;
                    window.scrollTo({ top: 0 });
                  }}
                  className={`rounded-lg px-3.5 py-1.5 font-display text-sm font-semibold transition ${
                    view === key ? 'bg-brand-500 text-ink-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div className="rounded-xl border border-white/10 bg-ink-850 px-4 py-2 text-right">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Balance</p>
              <p className="font-display text-sm font-bold text-brand-300">
                {(player?.balance_usdt ?? 0).toFixed(2)} USDT
              </p>
            </div>
            <button
              onClick={() => setShowWithdraw(true)}
              disabled={!player || player.balance_usdt <= 0}
              className="btn-primary px-4 py-2.5 text-sm"
            >
              <Wallet size={16} />
              Withdraw
            </button>
          </div>
        </div>
      </header>

      <ActivityTicker refreshKey={tickerKey} />

      {view === 'leaderboard' ? (
        <Leaderboard />
      ) : (
      <main className="mx-auto max-w-6xl px-4 pb-20">
        <section className="grid items-center gap-10 py-12 lg:grid-cols-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-sm font-medium text-brand-300">
              <Sparkles size={15} />
              Sweepstakes wheel — real USDT prizes
            </div>
            <h1 className="mt-5 font-display text-4xl font-bold leading-tight text-white sm:text-5xl">
              Spin the wheel.
              <br />
              Win <span className="text-brand-400">real USDT</span> & phones.
            </h1>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-400">
              Get <span className="font-semibold text-brand-300">{SIGNUP_BONUS_USDT} USDT free</span> when you join.
              One free spin every 24 hours, cash prizes from 0.01 up to 50 USDT, or land the jackpot for a
              Samsung Fold or iPhone 18. No surveys, no offers — just spin.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <div className="card flex items-center gap-3 px-5 py-3.5">
                <Clock size={20} className="text-warning-400" />
                <div>
                  <p className="text-xs text-slate-500">Free spin</p>
                  <p className="font-display text-sm font-semibold text-white">
                    {freeAvailable ? 'Available now' : countdown || 'Available now'}
                  </p>
                </div>
              </div>
              <div className="card flex items-center gap-3 px-5 py-3.5">
                <Trophy size={20} className="text-brand-400" />
                <div>
                  <p className="text-xs text-slate-500">Total earned</p>
                  <p className="font-display text-sm font-semibold text-white">
                    {(player?.total_earned_usdt ?? 0).toFixed(2)} USDT
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-5 py-4">
            <Wheel onResult={handleResult} canSpin={spinAvailable && !!player} />
            <p className="text-sm text-slate-500">
              {!player
                ? 'Loading the wheel…'
                : spinAvailable
                  ? freeAvailable
                    ? 'Your free daily spin is ready — good luck!'
                    : `Bonus spin${player.bonus_spins > 1 ? `s (${player.bonus_spins} left)` : ''} ready — spin now!`
                  : countdown
                    ? `Next free spin in ${countdown}`
                    : 'Come back tomorrow for your next free spin.'}
            </p>
          </div>
        </section>

        {/* Prize showcase */}
        <section className="py-8">
          <h2 className="font-display text-2xl font-bold text-white">Jackpot devices</h2>
          <p className="mt-1 text-slate-400">Land a jackpot segment and you are entered into the weekly device draw.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="card group overflow-hidden">
              <div className="h-52 overflow-hidden">
                <img
                  src={FOLD_IMG}
                  alt="Samsung Fold smartphone"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <div className="flex items-center justify-between p-5">
                <div className="flex items-center gap-3">
                  <Smartphone size={20} className="text-fuchsia-400" />
                  <div>
                    <p className="font-display font-semibold text-white">Samsung Fold</p>
                    <p className="text-xs text-slate-500">Jackpot segment</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-600" />
              </div>
            </div>
            <div className="card group overflow-hidden">
              <div className="h-52 overflow-hidden">
                <img
                  src={IPHONE_IMG}
                  alt="iPhone 18 smartphone"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <div className="flex items-center justify-between p-5">
                <div className="flex items-center gap-3">
                  <Smartphone size={20} className="text-fuchsia-400" />
                  <div>
                    <p className="font-display font-semibold text-white">iPhone 18</p>
                    <p className="text-xs text-slate-500">Jackpot segment</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-600" />
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-8">
          <h2 className="font-display text-2xl font-bold text-white">How it works</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {[
              { icon: Gift, title: 'Spin free daily', text: 'Every 24 hours you get one free spin of the sweepstakes wheel.' },
              { icon: Zap, title: 'Watch for BOOM', text: 'The Explosive segment burns half your balance — cash out early!' },
              { icon: Wallet, title: 'Cash out in USDT', text: 'Withdraw your balance straight to your USDT wallet, from 0.01 up.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/15 ring-1 ring-brand-500/30">
                  <Icon size={22} className="text-brand-400" />
                </div>
                <h3 className="mt-4 font-display font-semibold text-white">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Name / trust footer */}
        <section className="mt-6 grid gap-5 lg:grid-cols-3">
          {player && <ReferralCard player={player} />}
          <div className="card p-6">
            <div className="flex items-center gap-3">
              <ShieldCheck size={22} className="text-brand-400" />
              <h3 className="font-display font-semibold text-white">Your winner name</h3>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              This is the name shown on the live wins feed when you win. Pick something fun.
            </p>
            <input
              type="text"
              value={name}
              maxLength={24}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Your display name"
              className="input-dark mt-4"
            />
          </div>
          <div className="card flex flex-col justify-center p-6">
            <div className="flex items-center gap-3">
              <Trophy size={22} className="text-warning-400" />
              <h3 className="font-display font-semibold text-white">Provably fair play</h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Every spin is recorded with a timestamp in the prize ledger. Prize odds favor small cash amounts —
              devices are rare jackpot draws. Play for fun; balances are in USDT units.
            </p>
          </div>
        </section>
      </main>
      )}

      <footer className="border-t border-white/5 py-8 text-center text-sm text-slate-600">
        USBTCash — sweepstakes for entertainment. No purchase necessary. 18+
      </footer>

      {result && <PrizeModal prize={result} onClose={() => setResult(null)} />}
      {showWelcome && player && (
        <WelcomeModal
          onClose={() => {
            setShowWelcome(false);
            clearNewPlayerFlag();
          }}
        />
      )}
      {showWithdraw && player && (
        <WithdrawModal balance={player.balance_usdt} onClose={() => setShowWithdraw(false)} onSuccess={handleWithdrawn} />
      )}
    </div>
  );
}
