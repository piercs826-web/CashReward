/*
# Harden grants and function search_path

1. Plain-English summary
A follow-up security pass. Earlier migrations accidentally granted the public
DELETE privilege on every table; this removes the grants the app never uses
(SELECT/INSERT/UPDATE stay, DELETE goes). It also pins the referrer-credit
function's search_path and revokes its PUBLIC execute grant so no role can
call it directly — only the trigger fires it.

2. Security changes
- REVOKE DELETE on players, spins, withdrawals, activity from anon and
  authenticated. RLS already blocked unrelated rows, but clients should not
  hold the privilege at all.
- ALTER FUNCTION credit_referrer SET search_path = '' so its internal
  "players" reference always resolves to public.players and cannot be
  hijacked by a malicious schema.
- REVOKE EXECUTE ON FUNCTION credit_referrer FROM PUBLIC (the trigger runs
  with the inserting role's privileges regardless; EXECUTE is only for
  calling the function directly).

3. Important notes
- No data is changed; this only tightens privileges.
*/

REVOKE DELETE ON players FROM anon, authenticated;
REVOKE DELETE ON spins FROM anon, authenticated;
REVOKE DELETE ON withdrawals FROM anon, authenticated;
REVOKE DELETE ON activity FROM anon, authenticated;

ALTER FUNCTION credit_referrer() SET search_path = '';
REVOKE EXECUTE ON FUNCTION credit_referrer() FROM PUBLIC;
