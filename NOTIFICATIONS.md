# Notifications & OTA — setup

The app delivers notifications across **in-app, push, SMS, and email**, per each
user's preferences, plus supports **over-the-air (OTA) updates** via EAS Update.

## How it works
- Every notification goes through one Supabase Edge Function, **`notify`**
  (`supabase/functions/notify/index.ts`). It reads `notification_preferences`,
  then delivers to the channels the user enabled:
  - **in-app** → row in `app_notifications` (the bell screen, realtime).
  - **push** → Expo push API using `profiles.push_token`.
  - **SMS** → Twilio REST (same account as the website) using `profiles.phone`.
  - **email** → Resend using the auth user's email.
- The app calls it via `notify()` in `lib/api/notifications.ts` at key moments:
  new offer, offer accepted/declined, every delivery status change, delivery
  complete (earnings), driver verification result, and welcome on sign-up.
- **Welcome / password-reset / email-confirm** also use **Supabase Auth's** native
  emails (`signUp`, `resetPasswordForEmail`) — no extra setup.
- Users control everything in **Profile → Notification Settings**
  (`app/settings/notifications.tsx`): a per-category × per-channel matrix plus
  master push/SMS/email switches.

## One-time backend setup
1. **DB:** run `supabase/migrations/004_notifications.sql` (creates
   `notification_preferences`, defaults, backfill, realtime).
2. **Deploy the function:**
   ```bash
   supabase functions deploy notify
   ```
3. **Set secrets** (Twilio reuses the website's values; Resend is for email):
   ```bash
   supabase secrets set \
     TWILIO_ACCOUNT_SID=ACxxx \
     TWILIO_AUTH_TOKEN=xxx \
     TWILIO_MESSAGING_SERVICE_SID=MGxxx \
     RESEND_API_KEY=re_xxx \
     NOTIFY_FROM_EMAIL="Sendy <noreply@sendylogistics.com>"
   ```
   (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are injected automatically.
   If you have no Messaging Service, set `TWILIO_PHONE_NUMBER` instead. SMS/email
   are skipped gracefully if their secrets are absent.)
4. **Email domain:** verify your sending domain in Resend (or keep the
   `onboarding@resend.dev` sandbox sender for testing).

## Push notifications
- Registered automatically on login (`hooks/usePushNotifications.ts`) — the Expo
  push token is saved to `profiles.push_token`. Requires a **dev/standalone build**
  (Expo Go can receive Expo push, but a real build is recommended for production).
- Uses the EAS `projectId` already in `app.json` (`extra.eas.projectId`).

## OTA updates (EAS Update)
- `app.json` has `updates.url` + `runtimeVersion.policy = appVersion`;
  `eas.json` maps build profiles to channels (`development`/`preview`/`production`).
- First-time:
  ```bash
  npm i -g eas-cli
  eas login
  eas update:configure        # if not already
  ```
- Ship a JS-only update without an app-store release:
  ```bash
  eas update --branch production -m "Your change notes"
  ```
- Native changes (new native module, permissions, `runtimeVersion` bump) still
  require a new build: `eas build -p android --profile production`.

## Notification categories
`offers`, `offer_updates`, `delivery_updates`, `messages`, `verification`,
`payments`, `account`, `marketing`. Defaults: in-app + push on; SMS off (except
delivery updates); email on for verification/payments/account; marketing opt-in.
