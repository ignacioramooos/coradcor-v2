## Referral system + Thank You wall

### User flow
1. Logged-in user visits a new **"Invite"** section (linked from their dashboard).
2. They see their unique referral link: `https://coradcor.org/?ref=<code>` and a copy button, plus progress: "X / 5 friends joined".
3. A visitor who lands with `?ref=<code>` has the code stored in `localStorage` (survives the signup flow, OAuth roundtrip, etc.).
4. When that visitor completes signup (seeker or listener), the referral is recorded and attributed to the inviter.
5. Once an inviter reaches **5 confirmed signups**, their display name is automatically added to the public **Thank You wall** at `/thanks` (also linked from the footer).

### Data model (new)

- `referral_codes` — one row per user
  - `user_id` (PK, FK auth.users)
  - `code` (unique, short slug, generated on first visit to Invite page)
  - `display_name` (what shows on the wall; defaults to username, editable)
  - `created_at`

- `referrals` — one row per successful signup attributed to a code
  - `id`, `referrer_user_id`, `referred_user_id` (unique), `code`, `created_at`

- `thank_you_wall` — view (or table populated by trigger) of users with `count(referrals) >= 5`, exposing only `display_name` + `reached_at`. Publicly readable.

### RLS & grants
- `referral_codes`: owner can SELECT/INSERT/UPDATE their own row; `anon` gets SELECT on `(code, user_id)` only via a `SECURITY DEFINER` RPC `resolve_referral_code(code)` — the table itself is not anon-readable.
- `referrals`: no direct client writes. Inserted by `SECURITY DEFINER` RPC `claim_referral(code)` called by the newly-signed-up user (so `auth.uid()` = referred user). Prevents self-referrals, duplicates, and referring an already-referred user.
- `thank_you_wall`: `anon` + `authenticated` SELECT — only exposes `display_name` and the date they crossed 5.

### Frontend pieces
- `src/lib/referral.ts` — helpers: `captureRefFromUrl()`, `getStoredRef()`, `clearStoredRef()`, `claimReferralAfterSignup()`.
- `src/pages/Index.tsx` — on mount, if `?ref=` present, store it in `localStorage` under `cac_ref`.
- Signup success paths (`SeekerSignup`, `ListenerSignup`, `AuthCallback` for Google OAuth) — after session is confirmed, call `claim_referral` RPC with the stored code, then clear it.
- `src/pages/Invite.tsx` (new) — protected route. Shows link, copy button, progress bar (`count / 5`), editable display name, and a live "you're on the wall!" state once 5 is reached.
- `src/pages/ThankYou.tsx` (new) — public `/thanks` route rendering the wall (simple list, alphabetical or by date).
- Add "Invite friends" entry in both dashboards; add "Thank You wall" link in the footer.

### Edge cases handled
- Ref code captured before login persists across OAuth redirect (localStorage, not sessionStorage).
- Self-referral blocked in the RPC.
- One referred user can only count once (unique on `referred_user_id`).
- Claim is idempotent — safe to call on every post-signup mount.
- Wall shows `display_name` only; no emails, no user IDs — preserves anonymity ethos.
- i18n: all new strings go through `t()` and English locale file.

### Order of work
1. Migration: tables, RLS, grants, `resolve_referral_code` + `claim_referral` RPCs, `thank_you_wall` view.
2. `src/lib/referral.ts` + capture on `Index.tsx`.
3. Wire `claim_referral` call into seeker signup, listener signup, and `AuthCallback`.
4. Build `Invite.tsx` + route + dashboard links.
5. Build `ThankYou.tsx` + `/thanks` route + footer link.
6. Add English i18n strings.
