-- ============================================================
-- Notification preferences + delivery channels.
--
-- Each user gets a row holding a JSONB map of notification CATEGORY -> CHANNELS.
-- Channels: in_app, push, sms, email. The `notify` edge function reads this to
-- decide where to deliver each notification; the app's settings screen edits it.
-- ============================================================

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  channels JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- convenience opt-out master switches
  push_enabled BOOLEAN NOT NULL DEFAULT true,
  sms_enabled BOOLEAN NOT NULL DEFAULT true,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own notification prefs" ON notification_preferences;
CREATE POLICY "Users manage own notification prefs" ON notification_preferences
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Sensible defaults: in-app + push on everywhere; SMS off by default (cost);
-- email on for account + payments; marketing opt-in only.
CREATE OR REPLACE FUNCTION public.default_notification_channels()
RETURNS JSONB LANGUAGE sql IMMUTABLE AS $$
  SELECT jsonb_build_object(
    'offers',           jsonb_build_object('in_app',true,'push',true,'sms',false,'email',false),
    'offer_updates',    jsonb_build_object('in_app',true,'push',true,'sms',false,'email',false),
    'delivery_updates', jsonb_build_object('in_app',true,'push',true,'sms',true, 'email',false),
    'messages',         jsonb_build_object('in_app',true,'push',true,'sms',false,'email',false),
    'verification',     jsonb_build_object('in_app',true,'push',true,'sms',false,'email',true),
    'payments',         jsonb_build_object('in_app',true,'push',true,'sms',false,'email',true),
    'account',          jsonb_build_object('in_app',true,'push',true,'sms',false,'email',true),
    'marketing',        jsonb_build_object('in_app',true,'push',false,'sms',false,'email',false)
  );
$$;

-- Auto-create a preferences row whenever a profile is created.
CREATE OR REPLACE FUNCTION public.handle_new_profile_prefs()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.notification_preferences (user_id, channels)
  VALUES (NEW.id, public.default_notification_channels())
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profile_created_prefs ON profiles;
CREATE TRIGGER on_profile_created_prefs
  AFTER INSERT ON profiles
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_profile_prefs();

-- Backfill existing users.
INSERT INTO notification_preferences (user_id, channels)
SELECT id, public.default_notification_channels() FROM profiles
ON CONFLICT (user_id) DO NOTHING;

-- Make sure app_notifications realtime is on (used for the in-app bell).
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE app_notifications;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
