# Auth, Guest Mode & Onboarding

## Sign-in methods
- **Email + password** — `signUp` / `signInWithPassword` (welcome + reset emails via Supabase Auth).
- **Social** — Google + Apple via `signInWithProvider()` (`lib/api/socialAuth.ts`),
  using `expo-web-browser` + PKCE (`flowType: 'pkce'` on the client). Buttons:
  `components/ui/SocialAuthButtons.tsx`, shown on sign-in and (for the user role)
  sign-up.

### One-time Supabase setup for social login
1. **Auth → Providers:** enable Google and Apple, paste their client IDs/secrets.
2. **Auth → URL Configuration → Redirect URLs:** add
   - `sendy://auth-callback` (standalone/dev-build)
   - `exp://*` (Expo Go during development; tighten for production)
3. Apple also needs an Apple Developer Services ID + key; Google needs an OAuth
   consent screen. Providers that aren't configured simply error in the UI.

## Guest mode ("do everything up to confirm")
- On the role screen, **"I need a delivery"** enters **guest mode**
  (`stores/guestStore.ts`) and drops the visitor straight into the user app — no
  account required. Drivers still sign up (their role + verification need an account).
- A guest can move through the entire **Post an Errand** wizard. At the final
  **confirm**, if there's no session the draft is saved (`pendingErrand`) and they're
  invited to sign in / create an account (any method, incl. social).
- After auth, `AuthGate` detects the saved draft and **auto-posts it**, then drops
  them on their errands — so the guest's work is never lost.
- The Profile tab shows a friendly "browsing as a guest" sign-in prompt instead of
  account data. Sign-out clears guest state.

## Onboarding
- First launch shows an **interactive, swipeable carousel** (`app/(auth)/onboarding.tsx`):
  animated paging, growing dots, the animated mascot, brand type. "Skip"/"Get Started"
  set a one-time flag (`SecureStore` `sendy_onboarded_v1`) so it only shows once.
- Reset locally for testing by deleting that SecureStore key (or reinstalling).
