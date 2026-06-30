
## Audit

### Before the codex/gemini commit (`1beb90b`)
- **Design**: strict B&W brutalist — pure black on white, `border-radius: 0 !important` globally, no shadows, no gradients. Monastic.
- **Landing** (`Index.tsx`): 4 small sections — Hero, DualRole (seekers/listeners), footer chrome. Spare and quiet.
- **Routing**: eager imports; `BrowserRouter`.

### After the codex/gemini commit (`6fd1180`)
- **Design**: warm "cream paper + forest green" — bg `36 38% 96%`, primary `145 23% 22%`, radius 18px, paper shadows, radial gradients on body, hover-lift micro-interaction. New utilities `.echo-paper`, `.echo-widget`, `.echo-forest-panel`, `.echo-desk-glow`.
- **Landing**: blown up to ~7 sections — Hero, Pillars (Write/Reflect/Connect), Room features, Soft notes, How it works, Listening promises, Dual-role CTA, footer. Loses the calm.
- **Routing**: lazy + `Suspense` with a branded `RouteFallback` ("Opening the room") — a clear improvement.
- **Risk reintroduced**: `BrowserRouter` is back (was `HashRouter` previously). Per Lovable hosting, BrowserRouter is fine, so this is OK — but we'll keep it consistent and remove the stale `404.html`/`_redirects` Netlify-isms.

### Current site state vs. project principles
Per Project Knowledge ("minimalist & calm, muted accessible palette, avoid anxiety triggers"):
- New palette ✅ calm, more on-brand for "Heart to Heart" than brutalist B&W.
- New landing density ❌ too marketing-loud; six bulleted sections risk anxiety, not calm.
- Hover lift + radial gradients ✅ cozy, but slightly over-designed; fine if dialed back.
- No `prefers-reduced-motion` guard ❌.
- `.echo-paper` hardcoded cream — breaks dark mode ❌.
- TS errors from a stray TanStack Start `auth-middleware.ts` and a bad destructure in `use-theme-init.ts` (just fixed in build mode previously — verify still clean).

## Goal

Best of both worlds: keep the **warm, handcrafted, cozy** mood from the new commit, restore the **precise, monastic restraint** from before. Refined, not loud. Charming, not busy.

## Plan

### 1. `src/index.css` — refine the design system
- Keep the cream + forest palette (light + dark).
- Soften `--radius` from `18px` → `14px` (more refined, less consumer-app).
- Simplify body background to a single subtle wash (drop the 3-layer radial stack); keep paper warmth.
- Add dark-mode variants of `.echo-paper`, `.echo-widget` (currently hardcoded to cream → invisible/broken in dark).
- Add `@media (prefers-reduced-motion: reduce)` guard on `.echo-fade` transform.
- Keep `Cormorant Garamond` display + `DM Mono` body (already on-brand and distinctive).

### 2. `src/pages/Index.tsx` — restore monastic rhythm
Collapse 7 sections → 3 strong ones, mirroring the pre-commit cadence but in the new palette:
1. **Hero** — keep the new typography scale but ease down (hero italic ~56–64px, not 72), restore the pre-commit copy "A space to write what you carry." and the closing line "Some come to be heard. Others come to listen."
2. **Dual-role** (Seeker / Listener) — restore the pre-commit two-column "You need to talk / You want to listen" with the em-dash bullets, but rendered on `.echo-paper` cards with the new radius and forest CTA.
3. **Quiet promise + footer** — a single short paragraph (one of the new `softNotes` lines feels right) + footer.
Drop: pillars trio, roomFeatures list, howItWorks list, listeningPromises list. The principle stays implicit; the page breathes.
Keep the new `Header` with sticky blur and the daily-quote element if present.

### 3. `src/App.tsx` — keep the good, tighten the rest
- Keep lazy imports + `Suspense` + branded `RouteFallback` (genuine UX win).
- Keep `BrowserRouter` (matches Lovable hosting SPA fallback; per platform docs).
- Add React Router v7 future flags (`v7_startTransition`, `v7_relativeSplatPath`) to silence console warnings.

### 4. Operational cleanup
- Delete `public/404.html` and `public/_redirects` — they were Netlify-era band-aids; Lovable hosting handles SPA fallback automatically and these can cause confusion.
- Verify the earlier typecheck fixes (`auth-middleware.ts` removed, `use-theme-init.ts` destructure) are still in place.
- Quick smoke-test pass with Playwright: load `/`, `/login`, `/about` in light + dark; screenshot for visual confirmation.

### 5. Out of scope (this turn)
- No business-logic changes, no Supabase schema work, no new features. The user asked for balance and polish, not new functionality.
- Data migration from the source "Cor Ad Cor" Supabase still pending the service_role key — unchanged.

## Files touched

```text
src/index.css         — palette kept, radius/bg refined, dark variants, motion guard
src/pages/Index.tsx   — 7 sections → 3; restore pre-commit copy in new skin
src/App.tsx           — future flags; keep lazy + Suspense
public/404.html       — delete (Netlify leftover)
public/_redirects     — delete (Netlify leftover)
```

## Verification
- `tsgo` clean.
- Playwright screenshots of `/`, `/login`, `/about` in both themes saved under `/tmp/browser/audit/`.
- Console free of React Router future-flag warnings.
