-- ============================================================
-- Allow a signed-in user to create their OWN profile row.
--
-- Profiles are normally created by the handle_new_user() trigger at signup.
-- This policy lets the app self-heal: if that row is ever missing, the client
-- can recreate it from the auth user's metadata (see authStore.loadProfile).
-- Without it, RLS blocks the insert and the user is locked out with no profile.
-- ============================================================

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
