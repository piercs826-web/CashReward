import { useEffect, useState } from 'react';
import { Trophy, Coins, Crown, Users, Medal, RefreshCw } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

interface Entry {
  name: string;
  label?: string;
  value: number;
}

interface Leaderboards {
  top_earners: Entry[];
  biggest_wins: Entry[];
  top_referrers: Entry[];
}

interface LeaderboardTab {
  key: keyof Leaderboards;
  title: string;
  subtitle: string;
  icon: typeof Trophy;
  format: (entry: Entry, rank: number) => string;
}

const TABS: LeaderboardTab[] = [
  {
    key: 'top_earners',
    title: 'Top Earners',
    subtitle: 'Lifetime USDT won from the wheel',
    icon: Coins,
    format: (e) => `${e.value.toFixed(2)} USDT`,
  },
  {
    key: 'biggest_wins',
    title: 'Biggest Wins',
    subtitle: 'Largest single cash wheel hits',
    icon: Crown,
    format: (e) => `${e.value.toFixed(2)} USDT`,
  },
  {
    key: 'top_referrers',
    title: 'Top Referrers',
    subtitle: 'Most friends invited to play',
    icon: Users,
    format: (e) => `${e.value} ${e.value === 1 ? 'friend' : 'friends'}`,
  },
];

const RANK_STYLES = [
  'bg-warning-500/15 text-warning-400 ring-warning-500/40',
  'bg-slate-400/15 text-slate-300 ring-slate-400/40',
  'bg-amber-700/20 text-amber-500 ring-amber-700/40',
];

export default function Leaderboard() {
  const [data, setData] = useState<Leaderboards | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<keyof Leaderboards>('top_earners');

  const load = () => {
    setLoading(true);
    setError(false);
    getSupabaseClient()
      .rpc('get_leaderboards')
      .then(({ data: result, error: err }) => {
        if (err || !result) {
          setError(true);
        } else {
          setData(result as Leaderboards);
        }
        setLoading(false);
      });
  };

  useEffect(load, []);

  const tab = TABS.find((t) => t.key === activeTab)!;
  const entries = data?.[activeTab] ?? [];
  const max = Math.max(...entries.map((e) => e.value), 1);

  return (
    <main className="mx-auto max-w-3xl px-4 pb-20">
      <section className="py-10 text-center">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/15 ring-1 ring-brand-500/40">
          <Trophy size={28} className="text-brand-400" />
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">Leaderboards</h1>
        <p className="mx-auto mt-2 max-w-md text-slate-400">
          Climb the ranks. Top earners, biggest wheel hits, and the referrers building their army.
        </p>
      </section>

      <div className="flex justify-center gap-2">
        {TABS.map(({ key, title, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-display text-sm font-semibold transition ${
              activeTab === key
                ? 'bg-brand-500 text-ink-950'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Icon size={16} />
            <span className="hidden sm:inline">{title}</span>
          </button>
        ))}
      </div>

      <p className="mt-3 text-center text-sm text-slate-500">{tab.subtitle}</p>

      {loading && (
        <div className="card mt-6 flex items-center justify-center gap-3 p-10 text-slate-400">
          <RefreshCw size={20} className="animate-spin" />
          Loading rankings…
        </div>
      )}

      {error && (
        <div className="card mt-6 p-10 text-center">
          <p className="font-semibold text-white">Could not load the leaderboards</p>
          <p className="mt-1 text-sm text-slate-400">Check your connection and try again.</p>
          <button onClick={load} className="btn-ghost mt-5">
            <RefreshCw size={16} />
            Retry
          </button>
        </div>
      )}

      {!loading && !error && entries.length === 0 && (
        <div className="card mt-6 p-10 text-center">
          <Medal size={40} className="mx-auto text-slate-600" />
          <p className="mt-3 font-semibold text-white">No rankings here yet</p>
          <p className="mt-1 text-sm text-slate-400">Be the first — spin the wheel to get on the board.</p>
        </div>
      )}

      {!loading && !error && entries.length > 0 && (
        <ol className="mt-6 space-y-2.5">
          {entries.map((entry, i) => {
            const width = Math.max(8, (entry.value / max) * 100);
            return (
              <li
                key={`${entry.name}-${i}`}
                className="card relative overflow-hidden p-4 transition hover:border-brand-500/30"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-brand-500/15 to-transparent"
                  style={{ width: `${width}%` }}
                  aria-hidden
                />
                <div className="relative flex items-center gap-4">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold ring-1 ${
                      RANK_STYLES[i] ?? 'bg-white/5 text-slate-400 ring-white/10'
                    }`}
                  >
                    {i + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display font-semibold text-white">{entry.name || 'Anonymous'}</p>
                    {entry.label && <p className="text-xs text-slate-500">{entry.label}</p>}
                  </div>
                  <p className="shrink-0 font-display text-sm font-bold text-brand-300">
                    {tab.format(entry, i)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}
