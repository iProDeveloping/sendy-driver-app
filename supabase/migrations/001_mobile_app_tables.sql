-- ============================================================
-- Sendy Driver App — Mobile Schema
-- Run this migration against your existing Supabase project
-- ============================================================

-- Profiles (all authenticated users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'driver', 'admin')),
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  push_token TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Public profiles are viewable" ON profiles FOR SELECT USING (true);
CREATE POLICY "Admins can update any profile" ON profiles FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Driver profiles
CREATE TABLE IF NOT EXISTS driver_profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('bicycle','motorcycle','car','van','truck')),
  vehicle_make TEXT,
  vehicle_model TEXT,
  license_plate TEXT,
  drivers_license_url TEXT,
  vehicle_registration_url TEXT,
  profile_photo_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending','under_review','verified','rejected')),
  rejection_reason TEXT,
  bio TEXT,
  is_available BOOLEAN DEFAULT false,
  rating_avg NUMERIC(3,2) DEFAULT 0,
  total_trips INTEGER DEFAULT 0,
  total_earnings NUMERIC(10,2) DEFAULT 0,
  current_lat DOUBLE PRECISION,
  current_lng DOUBLE PRECISION,
  last_location_update TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE driver_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Drivers can view own profile" ON driver_profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Drivers can update own profile" ON driver_profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Verified driver profiles are public" ON driver_profiles FOR SELECT
  USING (verification_status = 'verified');
CREATE POLICY "Admins can manage all driver profiles" ON driver_profiles FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Errands (user-posted tasks)
CREATE TABLE IF NOT EXISTS errands (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN (
    'package_delivery','personal_errand','grocery_run','airport_trip','moving','other'
  )),
  pickup_address TEXT NOT NULL,
  pickup_lat DOUBLE PRECISION,
  pickup_lng DOUBLE PRECISION,
  pickup_unit TEXT,
  delivery_address TEXT NOT NULL,
  delivery_lat DOUBLE PRECISION,
  delivery_lng DOUBLE PRECISION,
  delivery_unit TEXT,
  distance_miles NUMERIC(8,2),
  package_size TEXT CHECK (package_size IN ('small','medium','large','extra_large')),
  weight_lbs NUMERIC(6,2),
  suggested_price NUMERIC(10,2),
  photos TEXT[],
  special_instructions TEXT,
  deadline TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN (
    'open','offers_received','assigned','in_progress','completed','cancelled','expired'
  )),
  assigned_driver_id UUID REFERENCES auth.users,
  agreed_price NUMERIC(10,2),
  offer_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE errands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own errands" ON errands FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Open errands visible to verified drivers" ON errands FOR SELECT
  USING (status = 'open' OR status = 'offers_received');
CREATE POLICY "Admins can manage all errands" ON errands FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Driver offers on errands
CREATE TABLE IF NOT EXISTS errand_offers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  errand_id UUID REFERENCES errands ON DELETE CASCADE NOT NULL,
  driver_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  proposed_price NUMERIC(10,2) NOT NULL,
  message TEXT,
  eta_minutes INTEGER,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','rejected','withdrawn','expired')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(errand_id, driver_id)
);

ALTER TABLE errand_offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Drivers manage own offers" ON errand_offers FOR ALL USING (auth.uid() = driver_id);
CREATE POLICY "Errand owners see their offers" ON errand_offers FOR SELECT
  USING (EXISTS (SELECT 1 FROM errands WHERE id = errand_id AND user_id = auth.uid()));
CREATE POLICY "Admins can manage all offers" ON errand_offers FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Active deliveries
CREATE TABLE IF NOT EXISTS deliveries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  errand_id UUID REFERENCES errands ON DELETE CASCADE UNIQUE NOT NULL,
  driver_id UUID REFERENCES auth.users NOT NULL,
  user_id UUID REFERENCES auth.users NOT NULL,
  agreed_price NUMERIC(10,2) NOT NULL,
  tracking_code TEXT UNIQUE DEFAULT UPPER(SUBSTRING(gen_random_uuid()::TEXT, 1, 8)),
  status TEXT NOT NULL DEFAULT 'accepted' CHECK (status IN (
    'accepted','driver_heading_to_pickup','arrived_at_pickup',
    'picked_up','in_transit','arrived_at_dropoff','delivered','cancelled','failed'
  )),
  driver_lat DOUBLE PRECISION,
  driver_lng DOUBLE PRECISION,
  pickup_photo_url TEXT,
  delivery_photo_url TEXT,
  driver_notes TEXT,
  started_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own deliveries" ON deliveries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Drivers see own deliveries" ON deliveries FOR SELECT USING (auth.uid() = driver_id);
CREATE POLICY "Drivers update own deliveries" ON deliveries FOR UPDATE USING (auth.uid() = driver_id);
CREATE POLICY "Admins manage all deliveries" ON deliveries FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Ratings / Reviews
CREATE TABLE IF NOT EXISTS reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID REFERENCES deliveries ON DELETE CASCADE NOT NULL,
  errand_id UUID REFERENCES errands NOT NULL,
  reviewer_id UUID REFERENCES auth.users NOT NULL,
  reviewee_id UUID REFERENCES auth.users NOT NULL,
  reviewer_role TEXT NOT NULL CHECK (reviewer_role IN ('user','driver')),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(delivery_id, reviewer_id)
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view reviews" ON reviews FOR SELECT USING (true);
CREATE POLICY "Reviewers manage own reviews" ON reviews FOR ALL USING (auth.uid() = reviewer_id);
CREATE POLICY "Admins manage all reviews" ON reviews FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Transactions
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID REFERENCES deliveries,
  errand_id UUID REFERENCES errands,
  user_id UUID REFERENCES auth.users NOT NULL,
  driver_id UUID REFERENCES auth.users,
  amount NUMERIC(10,2) NOT NULL,
  platform_fee NUMERIC(10,2) DEFAULT 0,
  driver_earnings NUMERIC(10,2),
  type TEXT NOT NULL CHECK (type IN ('payment','refund','payout','adjustment')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','completed','failed','refunded')),
  payment_method TEXT DEFAULT 'cash',
  payment_reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own transactions" ON transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Drivers see own transactions" ON transactions FOR SELECT USING (auth.uid() = driver_id);
CREATE POLICY "Admins manage all transactions" ON transactions FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- App notifications
CREATE TABLE IF NOT EXISTS app_notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  data JSONB,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE app_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own notifications" ON app_notifications FOR ALL USING (auth.uid() = user_id);

-- In-app messages per delivery
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID REFERENCES deliveries ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES auth.users NOT NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Delivery participants see messages" ON messages FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM deliveries
    WHERE id = delivery_id
    AND (user_id = auth.uid() OR driver_id = auth.uid())
  ));
CREATE POLICY "Delivery participants send messages" ON messages FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM deliveries
    WHERE id = delivery_id
    AND (user_id = auth.uid() OR driver_id = auth.uid())
  ));
CREATE POLICY "Admins manage all messages" ON messages FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Trigger: auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    COALESCE(NEW.raw_user_meta_data->>'role', 'user')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Trigger: update offer_count on errands
CREATE OR REPLACE FUNCTION update_errand_offer_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE errands SET
    offer_count = (SELECT COUNT(*) FROM errand_offers WHERE errand_id = NEW.errand_id AND status = 'pending'),
    status = CASE
      WHEN (SELECT COUNT(*) FROM errand_offers WHERE errand_id = NEW.errand_id AND status = 'pending') > 0
      THEN 'offers_received'
      ELSE 'open'
    END
  WHERE id = NEW.errand_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_offer_created
  AFTER INSERT OR UPDATE ON errand_offers
  FOR EACH ROW EXECUTE PROCEDURE update_errand_offer_count();

-- Trigger: update driver rating after review
CREATE OR REPLACE FUNCTION update_driver_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE driver_profiles SET
    rating_avg = (
      SELECT ROUND(AVG(rating)::NUMERIC, 2)
      FROM reviews
      WHERE reviewee_id = NEW.reviewee_id AND reviewer_role = 'user'
    ),
    total_trips = (
      SELECT COUNT(*) FROM deliveries
      WHERE driver_id = NEW.reviewee_id AND status = 'delivered'
    )
  WHERE id = NEW.reviewee_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_review_created
  AFTER INSERT ON reviews
  FOR EACH ROW EXECUTE PROCEDURE update_driver_rating();

-- Enable Realtime on key tables
ALTER PUBLICATION supabase_realtime ADD TABLE deliveries;
ALTER PUBLICATION supabase_realtime ADD TABLE errand_offers;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE app_notifications;
