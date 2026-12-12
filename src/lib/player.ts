import { getSupabaseClient } from './supabase';

const STORAGE_KEY = 'usdtcash_player_id';
const NAME_KEY = 'usdtcash_player_name';
const REF_KEY = 'usdtcash_referrer';
const NEW_KEY = 'usdtcash_new_player';

export const REFERRAL_COMMISSION_USDT = 0.10;
export const SIGNUP_BONUS_USDT = 5;

export interface Player {
  id: string;
  balance_usdt: number;
  total_earned_usdt: number;
  last_free_spin_at: string | null;
  bonus_spins: number;
  referral_count: number;
  ref_earnings_usdt: number;
  signup_bonus_usdt: number;
  display_name: string | null;
}

export function storeReferrerFromUrl(): void {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');
  if (ref) {
    window.localStorage.setItem(REF_KEY, ref);
    params.delete('ref');
    const clean = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (clean ? `?${clean}` : ''));
  }
}

function randomId(): string {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function getStoredPlayerId(): string | null {
  return window.localStorage.getItem(STORAGE_KEY);
}

export function getDisplayName(): string {
  return window.localStorage.getItem(NAME_KEY) ?? 'Player';
}

export function setDisplayName(name: string) {
  window.localStorage.setItem(NAME_KEY, name);
}

export async function ensurePlayer(): Promise<Player> {
  let id = getStoredPlayerId();
  if (!id) {
    id = randomId();
    window.localStorage.setItem(STORAGE_KEY, id);
  }
  if (!window.localStorage.getItem(NAME_KEY)) {
    window.localStorage.setItem(NAME_KEY, `Lucky${id.slice(0, 4)}`);
  }

  const PLAYER_COLUMNS =
    'id, balance_usdt, total_earned_usdt, last_free_spin_at, bonus_spins, referral_count, ref_earnings_usdt, signup_bonus_usdt, display_name';

  const { data: existing, error: readError } = await getSupabaseClient()
    .from('players')
    .select(PLAYER_COLUMNS)
    .eq('id', id)
    .maybeSingle();

  if (readError) throw readError;
  if (existing) return existing as Player;

  const insert: { id: string; display_name: string; referred_by?: string } = {
    id,
    display_name: window.localStorage.getItem(NAME_KEY)!.slice(0, 24),
  };
  const referrer = window.localStorage.getItem(REF_KEY);
  if (referrer && referrer !== id) insert.referred_by = referrer;

  const isNewPlayer = !getStoredPlayerId();

  const { data: created, error: insertError } = await getSupabaseClient()
    .from('players')
    .insert(insert)
    .select(PLAYER_COLUMNS)
    .single();

  // A second tab may have created the row first; re-read instead of failing.
  let createdPlayer: Player;
  if (insertError) {
    const { data: reread, error: rereadError } = await getSupabaseClient()
      .from('players')
      .select(PLAYER_COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (rereadError || !reread) throw insertError;
    createdPlayer = reread as Player;
  } else {
    createdPlayer = created as Player;
  }
  if (isNewPlayer) window.localStorage.setItem(NEW_KEY, '1');
  return createdPlayer;
}

export function isNewPlayer(): boolean {
  return window.localStorage.getItem(NEW_KEY) === '1';
}

export function clearNewPlayerFlag(): void {
  window.localStorage.removeItem(NEW_KEY);
}

export function getReferralLink(player: Player): string {
  return `${window.location.origin}${window.location.pathname}?ref=${player.id}`;
}

export async function syncDisplayName(id: string, name: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('players')
    .update({ display_name: name.slice(0, 24) })
    .eq('id', id);
  if (error) throw error;
}

export function hasFreeSpin(player: Player): boolean {
  if (!player.last_free_spin_at) return true;
  const last = new Date(player.last_free_spin_at).getTime();
  return Date.now() - last >= 24 * 60 * 60 * 1000;
}

export function msUntilNextFreeSpin(player: Player): number {
  if (hasFreeSpin(player)) return 0;
  const last = new Date(player.last_free_spin_at!).getTime();
  return last + 24 * 60 * 60 * 1000 - Date.now();
}

export function canSpin(player: Player): boolean {
  return hasFreeSpin(player) || player.bonus_spins > 0;
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
