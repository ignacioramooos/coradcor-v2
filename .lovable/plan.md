# Languages, Philosophy section, and free navigation

## 1. Full translation (EN / ES / FR / PT)
- Every page except chat messages gets its text moved into the language files, with English, Spanish, French and Portuguese versions. Mixed-language pages (Recursos, Informe 2026, Thank you wall, landing page, dashboards, My Room, journal, auth pages, footer, menus) get fixed so each version is fully in one language — e.g. "Resources" in English, "Recursos" in Spanish, "Ressources" in French.
- Language picker in the top bar shows only these 4 languages (other languages are hidden for now, kept for later).
- Page addresses stay the same (e.g. /recursos keeps working, /resources too).
- Chat messages themselves are left untouched.

## 2. New "Philosophy" section (/philosophy)
- Added to the top bar of the landing page and to the signed-in navigation.
- **Marcus Aurelius block**: a featured "quote of the day" from your API, a "another quote" button, and a browser by book (I–XII) with every passage. Each quote shows its reference (e.g. Meditaciones VII.11).
- Quotes are shown in the original Spanish in every language version (with a small note "original in Spanish"), since the API only provides Spanish. Built so more philosophers can be added later.
- **Forum of essays**: signed-in users can publish an essay (title + text) or upload a document (PDF/DOCX/TXT). Everyone can read; only the author can edit or delete their own. Posts show the author's chosen username only (anonymity rule). Optional comments under each post.
- Crisis keyword detection runs on essays and comments like everywhere else.

## 3. Walk freely around the site when signed in
- Remove the automatic redirect that sends signed-in people from the landing page to their dashboard.
- Clicking "● Cor ad Cor" in the top-left corner goes to the landing page everywhere (dashboards included).
- When signed in, the landing page top bar shows the person's username (with avatar) and a "My dashboard" button instead of "Login"; it opens a small menu with Dashboard / Sign out.
- Public pages (Recursos, Philosophy, Thanks, Informe) show the same signed-in indicator.

## Technical details
- i18n: extend `src/locales/{en,es,fr,pt}.json`; wrap all hardcoded strings in `t()`; restrict picker in `src/lib/i18n.ts` config.
- Quotes: client fetch to `https://marcus-api.foroagora.org/v1/quotes/daily`, `/random`, `/books`, `/books/:book` via React Query (cached). Verify CORS first; if blocked, proxy through a small edge function.
- DB migration: `philosophy_posts` (id, user_id, title, body, file_path, created_at, updated_at) and `philosophy_comments`, with GRANTs + RLS (public read, owner write). Private-free storage bucket `philosophy-docs` with owner-only upload/delete policies, size limit ~10MB.
- `Index.tsx`: drop the `navigate(dashboardForRole(role))` effect; add a shared `SiteHeaderAuth` piece used on public pages; logo links to `/` in `SharedFeatureNav` and dashboard headers.
