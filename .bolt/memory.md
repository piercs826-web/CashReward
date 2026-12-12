# Project memory

## Product intent & audience

- FreeCash-style gamified rewards site, crypto-only: everything denominated and paid in USDT. Explicitly not a survey site.
- Core feature: sweepstakes prize wheel — segments: 0.01, 0.10, 1, 10, 50 USDT, Samsung Fold, iPhone 18, Retry, Explosive (loses half balance), and a dud ("nothing").
- Weighted odds: small cash wins common; phones are rare jackpots feeding a weekly device draw.
- One free spin per 24h with live countdown; Retry refunds a spin; Explosive halves balance; bonus spins (from referrals) act as extra free spins; "cash out early" nudge in How It Works plays on that tension.
- Referral program: per-player invite link; friend's first play earns inviter 0.10 USDT + 1 bonus spin, credited server-side. Referral card shows friends invited, USDT earned, bonus spins banked.
- 5 USDT signup bonus: every new player's balance starts at 5.00 USDT, credited by DB trigger on profile creation. Celebratory welcome modal announces it; landing headline advertises it. Counts as spendable/withdrawable balance but excluded from Top Earners ranking.
- Withdrawal flow: user submits a USDT wallet address; payout requests logged in DB; referral commissions accumulate in balance via the same flow.
- Anonymous play — no sign-up; browser-based identity with editable fun display name shown on wins feed and leaderboards.
- Live leaderboard screen: Play/Leaderboard view switch with three tabs — Top Earners (actual wheel winnings only, excludes zero-win players), Biggest Wins (with prize label), Top Referrers — to drive competition.

## Brand personality & voice

- Playful, high-energy casino/fintech hybrid; tension and FOMO are intentional design levers (Explosive vs. cash-out nudge; competitive leaderboards).
- Live wins ticker, jackpot showcase, top-10 rankings create social proof; referral program + leaderboard + signup bonus drive growth loops.
- Friendly empty states ("Be the first — spin the wheel…") suit the early-stage community feel.

## Visual design & UX direction

- Dark fintech theme with USDT-green accent.
- Smooth animated wheel with pop-in prize reveal modal; live wins ticker across the top; jackpot phone cards use real photos.
- Header shows balance; display name editable inline.
- Leaderboard: three tabs; medal-style rank badges (gold/silver/bronze), subtle green progress bars between ranks.
- Welcome bonus modal pops for first-time players; "Invite friends" card near bottom with one-tap copyable link and three live stat counters; wheel signals when a bonus spin is ready.

## Decisions, constraints & rationale

- Stack: Vite React (JSX, Tailwind, lucide-react icons, `@/` alias) per `.bolt/prompt` instructions.
- Supabase persistence: players, spins, withdrawals, referrals, leaderboard stats. Env vars in place.
- Referral credits and signup bonus both applied by locked-down database triggers on their official paths, so credits can't be missed or faked client-side.
- Leaderboard rankings computed by a security-definer DB function exposing only top-10 lists — never balances, IDs, or other players' data; fully qualified table references (locked search_path).
- Display names synced to player profile on edit; existing players backfilled so leaderboards show names.
- Signup bonus deliberately excluded from Top Earners so bonuses can't inflate rankings.
- Fixed duplicate-player race on profile creation; security pass done on DB grants; referral-credit function restricted.
- All balances, spin history, and withdrawal requests stored server-side.

## Open questions & assumptions

- iPhone "18" taken literally as prize name per user request.
- Withdrawal requests logged only — actual USDT payout processing not implemented.
- "Weekly device draw" for phone winners implied; no admin/draw mechanism yet.
- Anonymous identity is weak: clearing storage creates a fresh profile and thus a farmable 5 USDT bonus; user has been offered lightweight sign-in as a future fix.
- No referral reward tiers or caps — flat 0.10 USDT + 1 spin per invite.
- Leaderboard: all-time only (no time windows), no anti-cheat filtering; zero-win players may appear on Biggest Wins/Referrers tabs where applicable.