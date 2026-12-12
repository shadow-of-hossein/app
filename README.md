# CommonGround
Responsive international friendship web app built with Next.js, React and Supabase.

## Included in this MVP
- Email/password sign-up and sign-in
- Editable profile with private or discoverable visibility
- Browser-language default with English fallback
- Same-declared-age-group discovery through a database RPC
- Friend requests, accept/decline, friends list and private text chat
- Blocking and scoped profile summaries for existing connections

## Run locally
1. Install Node.js 20+.
2. Run npm install.
3. Copy .env.example to .env.local.
4. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY using the Supabase project URL and publishable/anon key.
5. Run npm run dev and open http://localhost:3000.

## Checks
- npm test
- npx tsc --noEmit
- npm run lint
- npm run build

## Important limitations
Age groups are self-declared and are not independently verified. Database discovery returns profiles only in the same declared age group; this is not a substitute for age assurance or moderation. Keep this as a controlled prototype until age assurance, reporting, moderation, account deletion, abuse response, privacy terms and security review are implemented.

Not yet included: email notifications, video uploads/Canva integration, machine translation, profile verification, reporting/moderation workflows or production-grade account deletion. Selecting a UI language does not translate profile text or messages.

Never put a Supabase service-role key in client-side environment variables. Only a publishable/anon key belongs in the browser.