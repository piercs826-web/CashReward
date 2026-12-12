import { useEffect, useState } from 'react';
import { getSupabaseClient } from '../lib/supabase';

interface ActivityItem {
  id: string;
  display_name: string;
  prize_label: string;
  prize_value_usdt: number;
}

export default function ActivityTicker({ refreshKey }: { refreshKey: number }) {
  const [items, setItems] = useState<ActivityItem[]>([]);

  useEffect(() => {
    getSupabaseClient()
      .from('activity')
      .select('id, display_name, prize_label, prize_value_usdt')
      .order('created_at', { ascending: false })
      .limit(15)
      .then(({ data, error }) => {
        if (!error && data) setItems(data as ActivityItem[]);
      });
  }, [refreshKey]);

  if (items.length === 0) return null;

  const doubled = [...items, ...items];

  return (
    <div className="overflow-hidden border-y border-white/5 bg-ink-900/80 py-2.5">
      <div className="ticker-track flex w-max animate-ticker-scroll gap-8">
        {doubled.map((item, i) => (
          <div key={`${item.id}-${i}`} className="flex items-center gap-2 whitespace-nowrap text-sm">
            <span className="font-semibold text-brand-300">{item.display_name}</span>
            <span className="text-slate-400">won</span>
            <span className="font-semibold text-white">{item.prize_label}</span>
            {item.prize_value_usdt > 0 && (
              <span className="text-xs text-slate-500">({item.prize_value_usdt} USDT)</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
