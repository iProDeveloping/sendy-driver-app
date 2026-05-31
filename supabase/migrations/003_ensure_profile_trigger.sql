-- ============================================================
-- Ensure the auto-create-profile trigger exists, and backfill any
-- auth users that are missing a profile row.
--
-- The trigger was defined in 001_mobile_app_tables.sql but was never applied
-- to the live project, so signups created auth users with NO matching profile
-- row. That left users able to authenticate but unable to load a profile, which
-- the app surfaced as a stuck sign-in. This migration is idempotent and safe to
-- re-run.
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    COALESCE(NEW.raw_user_meta_data->>'role', 'user')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Backfill profiles for existing auth users missing one.
INSERT INTO public.profiles (id, full_name, phone, role)
SELECT u.id,
       u.raw_user_meta_data->>'full_name',
       u.raw_user_meta_data->>'phone',
       COALESCE(u.raw_user_meta_data->>'role', 'user')
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;
