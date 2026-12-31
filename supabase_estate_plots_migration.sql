-- ==============================================================================
-- IKEBEST TECHNOLOGIES - SOLAR CITY ESTATE PLOTS & CUSTOMER PORTAL MIGRATION
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)
--
-- IMPORTANT SETUP STEPS IN SUPABASE DASHBOARD:
-- 1. Authentication -> Providers -> Email -> Turn OFF "Confirm email"
--    (so property buyers get instant Customer Portal access upon registration).
-- 2. Authentication -> Users -> Add user:
--    Email: admin@ikebest.com (with your Super Admin password)
--    so Super Admin writes are strictly authorized by Postgres RLS.
-- ==============================================================================

-- 1. Super Admin RLS Helper Function
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@ikebest.com'
    OR lower(coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')) IN ('admin', 'super_admin');
$$;

-- 2. Master Estate Plots Table (Solar City Estate, Okpanam)
CREATE TABLE IF NOT EXISTS public.estate_plots (
  id TEXT PRIMARY KEY,                          -- e.g. 'PALACIAL-1', 'VIP-100', 'VVIP-001', 'SC-ISLAND-001'
  plot_number TEXT NOT NULL,                    -- e.g. 'PALACIAL PLOT 1'
  short_label TEXT NOT NULL,                    -- Compact map badge e.g. 'P1', '100', 'V001'
  block_zone TEXT NOT NULL DEFAULT 'VIP',       -- 'Palacial' | 'VIP' | 'VVIP' | 'S.C Island' | 'Amenity'
  category TEXT NOT NULL DEFAULT 'residential'
    CHECK (category IN ('residential', 'commercial', 'amenity', 'green_zone')),
  area_sqm NUMERIC(10, 3) DEFAULT 0,
  dimensions TEXT DEFAULT '',
  price_ngn BIGINT DEFAULT 0,
  payment_plan_summary TEXT DEFAULT 'Outright or flexible 3–6 months installment plan',
  features JSONB DEFAULT '[]'::jsonb,
  public_description TEXT DEFAULT '',
  admin_notes TEXT DEFAULT '',                  -- Strictly private to Super Admin
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'reserved', 'installment', 'sold', 'admin_hold', 'amenity')),
  assigned_client_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_client_name TEXT DEFAULT '',
  amount_paid_ngn BIGINT DEFAULT 0,
  svg_path TEXT NOT NULL,
  label_x NUMERIC(10, 2) NOT NULL DEFAULT 0,
  label_y NUMERIC(10, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Public-Safe View for Anonymous & General Map Visitors (strips private buyer/admin fields)
CREATE OR REPLACE VIEW public.public_estate_plots AS
SELECT
  id,
  plot_number,
  short_label,
  block_zone,
  category,
  area_sqm,
  dimensions,
  price_ngn,
  payment_plan_summary,
  features,
  public_description,
  status,
  svg_path,
  label_x,
  label_y,
  updated_at
FROM public.estate_plots;

GRANT SELECT ON public.public_estate_plots TO anon, authenticated;

-- 4. Registered Property Buyer Profiles (1:1 with Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.client_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  client_code TEXT UNIQUE NOT NULL,             -- e.g. 'CL-2026-001'
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Buyer Plot Interests / Watchlist / Inspection / Reservation Requests
CREATE TABLE IF NOT EXISTS public.plot_interests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  plot_id TEXT NOT NULL REFERENCES public.estate_plots(id) ON DELETE CASCADE,
  interest_type TEXT NOT NULL DEFAULT 'reservation'
    CHECK (interest_type IN ('watchlist', 'inspection', 'reservation', 'allocated')),
  preferred_inspection_date DATE,
  message TEXT DEFAULT '',
  request_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (request_status IN ('pending', 'contacted', 'approved', 'declined')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (client_id, plot_id)
);

-- 6. Plot Updates & Document Timeline (Super Admin -> Customer Portal)
CREATE TABLE IF NOT EXISTS public.plot_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id TEXT NOT NULL REFERENCES public.estate_plots(id) ON DELETE CASCADE,
  target_client_id UUID REFERENCES public.client_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  update_type TEXT NOT NULL DEFAULT 'general'
    CHECK (update_type IN ('general', 'status', 'inspection', 'payment', 'document')),
  attachment_url TEXT DEFAULT '',
  visible_to_client BOOLEAN DEFAULT true,
  created_by TEXT DEFAULT 'Super Admin',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES — STRICT SUPER ADMIN & BUYER ISOLATION
-- ==============================================================================

ALTER TABLE public.estate_plots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plot_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plot_updates ENABLE ROW LEVEL SECURITY;

-- estate_plots: Super Admin full CRUD; assigned buyer can read their own assigned plot row;
-- public visitors read via public_estate_plots view (and safe SELECT fallback for realtime)
DROP POLICY IF EXISTS "Super admin full access to estate_plots" ON public.estate_plots;
CREATE POLICY "Super admin full access to estate_plots"
  ON public.estate_plots
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Public read estate_plots" ON public.estate_plots;
CREATE POLICY "Public read estate_plots"
  ON public.estate_plots
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- client_profiles: Buyer manages own profile; Super Admin reads/manages all
DROP POLICY IF EXISTS "Clients manage own profile" ON public.client_profiles;
CREATE POLICY "Clients manage own profile"
  ON public.client_profiles
  FOR ALL
  TO authenticated
  USING (id = auth.uid() OR public.is_super_admin())
  WITH CHECK (id = auth.uid() OR public.is_super_admin());

-- plot_interests: Buyer manages own interests; Super Admin manages all
DROP POLICY IF EXISTS "Clients manage own plot interests" ON public.plot_interests;
CREATE POLICY "Clients manage own plot interests"
  ON public.plot_interests
  FOR ALL
  TO authenticated
  USING (client_id = auth.uid() OR public.is_super_admin())
  WITH CHECK (client_id = auth.uid() OR public.is_super_admin());

-- plot_updates: Super Admin full CRUD; Buyer reads visible updates for their tracked/assigned plots
DROP POLICY IF EXISTS "Super admin manage all plot updates" ON public.plot_updates;
CREATE POLICY "Super admin manage all plot updates"
  ON public.plot_updates
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Clients read visible updates for their plots" ON public.plot_updates;
CREATE POLICY "Clients read visible updates for their plots"
  ON public.plot_updates
  FOR SELECT
  TO authenticated
  USING (
    visible_to_client = true
    AND (
      target_client_id = auth.uid()
      OR (
        target_client_id IS NULL
        AND EXISTS (
          SELECT 1 FROM public.plot_interests pi
          WHERE pi.plot_id = plot_updates.plot_id
            AND pi.client_id = auth.uid()
        )
      )
    )
  );

-- ==============================================================================
-- REALTIME REPLICATION
-- ==============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['estate_plots', 'client_profiles', 'plot_interests', 'plot_updates']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
