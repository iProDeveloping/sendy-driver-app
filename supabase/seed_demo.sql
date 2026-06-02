-- ============================================================
-- Demo seed: gives both the APP and the WEBSITE visible data.
--   - app  -> errands + deliveries (driver feed, My Jobs, user Track tab)
--   - web  -> trip_requests (admin Trips list / public tracking)
--
-- Picks the first existing user + driver from profiles. Safe to run once; it
-- adds rows each run, so don't run repeatedly. Run in the Supabase SQL Editor.
-- ============================================================

DO $$
DECLARE
  v_user   uuid;
  v_driver uuid;
  v_errand uuid;
BEGIN
  SELECT id INTO v_user   FROM profiles WHERE role = 'user'   ORDER BY created_at LIMIT 1;
  SELECT id INTO v_driver FROM profiles WHERE role = 'driver' ORDER BY created_at LIMIT 1;

  -- ---- APP DATA --------------------------------------------------------------
  IF v_user IS NOT NULL THEN
    -- Open errands -> show in the driver "Find Jobs" feed.
    INSERT INTO errands (user_id, title, category, pickup_address, delivery_address, suggested_price, status, package_size)
    VALUES
      (v_user, 'Deliver a birthday cake', 'package_delivery', '120 W 45th St, New York, NY', '55 Hudson Yards, New York, NY', 25, 'open', 'small'),
      (v_user, 'Grocery run from Whole Foods', 'grocery_run', '10 Columbus Cir, New York, NY', '200 Central Park S, New York, NY', 18, 'open', 'medium'),
      (v_user, 'Airport document drop-off', 'airport_trip', '1 Penn Plaza, New York, NY', 'JFK Airport, Queens, NY', 60, 'open', 'small');

    -- An active delivery -> shows in the user "Track" tab AND driver "My Jobs".
    INSERT INTO errands (user_id, title, category, pickup_address, delivery_address, agreed_price, status, assigned_driver_id, package_size)
    VALUES (v_user, 'Move a desk across town', 'moving', '88 Greenwich St, New York, NY', '15 Park Row, New York, NY', 75, 'in_progress', v_driver, 'large')
    RETURNING id INTO v_errand;

    IF v_driver IS NOT NULL THEN
      INSERT INTO deliveries (errand_id, driver_id, user_id, agreed_price, status, driver_lat, driver_lng)
      VALUES (v_errand, v_driver, v_user, 75, 'in_transit', 40.7128, -74.0060);
    END IF;
  ELSE
    RAISE NOTICE 'No user profile found - skipped app errand/delivery seed.';
  END IF;

  -- ---- WEBSITE DATA (trip_requests) -----------------------------------------
  -- This is the table the website admin / tracking reads.
  INSERT INTO trip_requests (customer_name, customer_phone, pickup_address, delivery_address, status, total_price, distance_miles, trip_number, source)
  VALUES
    ('Test User',       '+13479882562', '120 W 45th St, New York, NY',  '55 Hudson Yards, New York, NY',   'pending',    25, 2.1, 9001, 'app'),
    ('Test User',       '+13479882562', '88 Greenwich St, New York, NY','15 Park Row, New York, NY',        'in_transit', 75, 1.4, 9002, 'app'),
    ('Walk-in Customer','+12125550148', '10 Columbus Cir, New York, NY','200 Central Park S, New York, NY', 'delivered',  18, 0.8, 9003, 'web');
END $$;

-- Verify:
--   SELECT title, status FROM errands ORDER BY created_at DESC LIMIT 5;
--   SELECT status FROM deliveries ORDER BY created_at DESC LIMIT 3;
--   SELECT trip_number, status, total_price FROM trip_requests ORDER BY trip_number DESC LIMIT 5;
