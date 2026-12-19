# CommonGround
Responsive international friendship web app built with Next.js, React and Supabase.

## Included in this MVP
- Email/password sign-up and sign-in
- Editable profile with private or discoverable visibility
- Browser-language default with English fallback
- Exact age-range discovery is allowed only when both profiles have age information imported from ChatGPT context and have mutually compatible age preferences. Users under 18 are separated from adults at the database level.
- Friend requests, accept/decline, friends list and private text chat
- Blocking and scoped profile summaries for existing connections
- Authenticated ChatGPT profile-import endpoint at `POST /api/chatgpt/import-profile`

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Set `CHATGPT_IMPORT_SECRET` to a strong secret shared only with the trusted ChatGPT integration service. Set `SUPABASE_SERVICE_ROLE_KEY` as a server-only secret; never expose it with a `NEXT_PUBLIC_` prefix. The import endpoint rejects unsigned requests and uses the server-only key to write imported age data.
6. Run `npm run dev` and open http://localhost:3000.

## Checks
- `npm test`
- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`

## Important limitations
The standalone website cannot read ChatGPT conversation history or the email on a ChatGPT account. A separately implemented ChatGPT App/integration must obtain the user's consent, prepare the approved profile data and send a signed request to the import endpoint. The age-import endpoint is prepared but the ChatGPT App connection, its signing secret and the server-only Supabase service-role secret still need to be configured. Until that connection is active, age-based discovery remains disabled for profiles without imported age information. The exact age is private and is used only for matching.

The email shown in the app is the CommonGround sign-in email. It will match the ChatGPT account email only if the user signs up with that same address. Friend-request email delivery is implemented through the deployed `friend-request-email` Edge Function and Resend. Set the server-side `RESEND_API_KEY` and `COMMON_GROUND_FROM_EMAIL` secrets in Supabase; the sender address must be verified with Resend. Until those secrets are configured, friend requests are still created but email delivery reports as pending setup.

This remains a controlled prototype, not a production-ready social network. Age context import is not identity verification. Reporting, moderation, abuse response, privacy terms, deletion workflows, realtime chat, video uploads/Canva integration and machine translation are not yet implemented. Selecting a UI language does not translate profile text or messages.

Never put a Supabase service-role key in client-side environment variables. Only a publishable/anon key belongs in the browser.
