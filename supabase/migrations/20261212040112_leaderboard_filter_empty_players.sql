/*
# Show only players with activity on leaderboards

1. Plain-English summary
Empty player profiles (zero lifetime earnings, no spins) were cluttering the
Top Earners board with blank rows. This change filters them out: only players
who have actually won something appear, and any board entry without a display
name falls back to "Anonymous" instead of showing a blank name.

2. Modified functions
- `get_leaderboards()` — recreated with:
  - `top_earners`: restricted to players with total_earned_usdt > 0.
  - `top_referrers` and `biggest_wins`: unchanged logic.
  - All three lists coalesce null names to 'Anonymous'.

3. Security changes
- Same as before: SECURITY DEFINER with pinned search_path, EXECUTE granted
  only to anon + authenticated, PUBLIC revoked. No table policy changes.

4. Important notes
- No data changes; this only adjusts what the function returns.
*/

CREATE OR REPLACE FUNCTION get_leaderboards() RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN jsonb_build_object(
    'top_earners', (
      SELECT COALESCE(
        jsonb_agg(jsonb_build_object('name', COALESCE(t.display_name, 'Anonymous'), 'value', t.total_earned_usdt) ORDER BY t.total_earned_usdt DESC),
        '[]'::jsonb
      )
      FROM (
        SELECT display_name, total_earned_usdt
        FROM public.players
        WHERE total_earned_usdt > 0
        ORDER BY total_earned_usdt DESC, created_at ASC
        LIMIT 10
      ) t
    ),
    'biggest_wins', (
      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object('name', COALESCE(p.display_name, 'Anonymous'), 'label', s.prize_label, 'value', s.prize_value_usdt)
          ORDER BY s.prize_value_usdt DESC, s.created_at DESC
        ),
        '[]'::jsonb
      )
      FROM (
        SELECT player_id, prize_label, prize_value_usdt, created_at
        FROM public.spins
        WHERE prize_type = 'usdt'
        ORDER BY prize_value_usdt DESC, created_at DESC
        LIMIT 10
      ) s
      JOIN public.players p ON p.id = s.player_id
    ),
    'top_referrers', (
      SELECT COALESCE(
        jsonb_agg(jsonb_build_object('name', COALESCE(t.display_name, 'Anonymous'), 'value', t.referral_count) ORDER BY t.referral_count DESC, t.ref_earnings_usdt DESC),
        '[]'::jsonb
      )
      FROM (
        SELECT display_name, referral_count, ref_earnings_usdt
        FROM public.players
        WHERE referral_count > 0
        ORDER BY referral_count DESC, ref_earnings_usdt DESC
        LIMIT 10
      ) t
    )
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION get_leaderboards() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_leaderboards() TO anon, authenticated;
