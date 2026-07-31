-- ============================================================
-- Naili Marketplace schema (Phase 2-5)
-- Applies safely on top of the existing AI-estimate schema.
-- All statements idempotent (IF NOT EXISTS / ADD COLUMN IF NOT EXISTS).
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- 1. LEADS — extend for marketplace flow
-- ────────────────────────────────────────────────────────────
ALTER TABLE leads ADD COLUMN IF NOT EXISTS qualifying_answers JSONB;      -- per-trade config answers
ALTER TABLE leads ADD COLUMN IF NOT EXISTS photo_urls_extra JSONB;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS budget_min NUMERIC;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS budget_max NUMERIC;

-- TCPA + lead hygiene
ALTER TABLE leads ADD COLUMN IF NOT EXISTS sms_consent BOOLEAN DEFAULT FALSE;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS call_consent BOOLEAN DEFAULT FALSE;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS consent_text TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS consent_ip TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS consent_user_agent TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS honeypot_triggered BOOLEAN DEFAULT FALSE;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS spam_score INTEGER DEFAULT 0;   -- 0-100, higher = more suspicious
ALTER TABLE leads ADD COLUMN IF NOT EXISTS quarantine_status TEXT DEFAULT 'clean'
  CHECK (quarantine_status IN ('clean','quarantined','reviewed','rejected'));
ALTER TABLE leads ADD COLUMN IF NOT EXISTS quarantined_reason TEXT;

-- OTP verification
ALTER TABLE leads ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMPTZ;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS phone_verify_method TEXT;      -- 'sms' | 'email' | null
ALTER TABLE leads ADD COLUMN IF NOT EXISTS dedupe_key TEXT;               -- phone+category within 72h window

-- lead status extension: matching lifecycle
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_status_check;
ALTER TABLE leads ADD CONSTRAINT leads_status_check CHECK (status IN (
  'new','verified','routing','matched','accepted','declined','expired',
  'converted','closed','routed_to_prybar','outbound','quarantined','cancelled'
));

CREATE INDEX IF NOT EXISTS idx_leads_dedupe_key ON leads(dedupe_key);
CREATE INDEX IF NOT EXISTS idx_leads_quarantine ON leads(quarantine_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_phone_verified ON leads(phone_verified_at);

-- ────────────────────────────────────────────────────────────
-- 2. LEAD OTP CODES
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lead_otp_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  email TEXT,
  code_hash TEXT NOT NULL,               -- never store raw code
  purpose TEXT DEFAULT 'lead_verify',
  attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 5,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_otp_phone ON lead_otp_codes(phone, created_at DESC);
ALTER TABLE lead_otp_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role otp" ON lead_otp_codes;
CREATE POLICY "service role otp" ON lead_otp_codes FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- ────────────────────────────────────────────────────────────
-- 3. CONTRACTOR PROFILES (marketplace)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contractor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  signup_id UUID REFERENCES contractor_signups(id) ON DELETE SET NULL,
  -- identity
  business_name TEXT,
  contact_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  website TEXT,
  -- trades + coverage
  trades TEXT[] DEFAULT '{}',
  service_zip_codes TEXT[] DEFAULT '{}',
  service_radius_miles INTEGER DEFAULT 30,
  -- business details
  license_number TEXT,
  license_state TEXT,
  license_status TEXT DEFAULT 'unverified' CHECK (license_status IN ('unverified','verified','expired','rejected')),
  license_verified_at TIMESTAMPTZ,
  insurance_cert_url TEXT,
  insurance_expiry TIMESTAMPTZ,
  insurance_status TEXT DEFAULT 'unverified' CHECK (insurance_status IN ('unverified','verified','expired','rejected')),
  crew_size INTEGER,
  years_experience INTEGER,
  -- operations
  current_capacity INTEGER,              -- open jobs they can take
  preferred_lead_volume INTEGER,         -- leads/week they want
  notification_prefs JSONB DEFAULT '{"sms":true,"email":true,"accept_from_sms":true}',
  -- verification / lifecycle
  verification_status TEXT DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified','pending','approved','rejected','request_more_info','suspended')),
  verification_notes TEXT,
  admin_reviewed_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  -- public profile
  is_claimed BOOLEAN DEFAULT TRUE,       -- FALSE = imported/unclaimed directory profile
  is_public BOOLEAN DEFAULT FALSE,       -- shows on directory/city pages only after approval
  is_active BOOLEAN DEFAULT TRUE,        -- paused = FALSE (stops receiving leads)
  paused_until TIMESTAMPTZ,
  -- performance (maintained by matching engine)
  response_score DECIMAL DEFAULT 0,      -- 0-100 composite
  accept_rate DECIMAL DEFAULT 0,
  win_rate DECIMAL DEFAULT 0,
  review_score DECIMAL DEFAULT 0,        -- avg of verified reviews (NULL-safe)
  review_count INTEGER DEFAULT 0,
  last_lead_at TIMESTAMPTZ,
  lead_count INTEGER DEFAULT 0,
  accepted_count INTEGER DEFAULT 0,
  won_count INTEGER DEFAULT 0,
  -- prybar
  prybar_account_id TEXT,                -- provisioned Prybar account id
  prybar_provisioned_at TIMESTAMPTZ,
  prybar_tier TEXT DEFAULT 'free',       -- free | paid
  prybar_tier_changed_at TIMESTAMPTZ,
  -- meta
  source TEXT DEFAULT 'signup',          -- 'signup' | 'import'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cp_email ON contractor_profiles(email);
CREATE INDEX IF NOT EXISTS idx_cp_verification ON contractor_profiles(verification_status);
CREATE INDEX IF NOT EXISTS idx_cp_trades ON contractor_profiles USING GIN(trades);
CREATE INDEX IF NOT EXISTS idx_cp_active ON contractor_profiles(is_active, verification_status);
ALTER TABLE contractor_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role cp" ON contractor_profiles;
CREATE POLICY "service role cp" ON contractor_profiles FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
DROP POLICY IF EXISTS "owner reads own cp" ON contractor_profiles;
CREATE POLICY "owner reads own cp" ON contractor_profiles FOR SELECT USING (auth.uid() = auth_user_id);
DROP POLICY IF EXISTS "owner updates own cp" ON contractor_profiles FOR UPDATE USING (auth.uid() = auth_user_id);

-- ────────────────────────────────────────────────────────────
-- 4. VERIFICATION / INSURANCE EVENTS (audit + expiry tracking)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contractor_verification_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contractor_id UUID REFERENCES contractor_profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,              -- license_checked | insurance_uploaded | insurance_approved | insurance_expired | review_requested | approved | rejected
  detail JSONB,
  performed_by_admin UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE contractor_verification_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role cve" ON contractor_verification_events;
CREATE POLICY "service role cve" ON contractor_verification_events FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- ────────────────────────────────────────────────────────────
-- 5. LEAD ROUTING / MATCHING
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lead_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE NOT NULL,
  contractor_id UUID REFERENCES contractor_profiles(id) ON DELETE CASCADE NOT NULL,
  rank INTEGER,                          -- 1..3 slot
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','sent','accepted','declined','expired','won','lost')),
  decline_reason TEXT,
  response_deadline TIMESTAMPTZ,         -- 15-min first, secondary later
  sent_at TIMESTAMPTZ,
  responded_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  -- tracking
  notification_channel TEXT,             -- sms | email | push | dashboard
  notification_sent_at TIMESTAMPTZ,
  notification_error TEXT,
  score_snapshot JSONB,                  -- inputs that produced this match (for debugging/tuning)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lm_lead ON lead_matches(lead_id);
CREATE INDEX IF NOT EXISTS idx_lm_contractor ON lead_matches(contractor_id, status);
CREATE INDEX IF NOT EXISTS idx_lm_status ON lead_matches(status, response_deadline);
ALTER TABLE lead_matches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role lm" ON lead_matches;
CREATE POLICY "service role lm" ON lead_matches FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Routing decision log (every routing decision + inputs)
CREATE TABLE IF NOT EXISTS routing_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE,
  event TEXT NOT NULL,                   -- routed | rerouted | escalated | expired | accepted | declined
  candidate_contractors UUID[],
  chosen_contractor UUID,
  reason TEXT,
  score_inputs JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_routing_lead ON routing_log(lead_id, created_at);
ALTER TABLE routing_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role rl" ON routing_log;
CREATE POLICY "service role rl" ON routing_log FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- ────────────────────────────────────────────────────────────
-- 6. REVIEWS (flywheel — verified job reviews only)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contractor_id UUID REFERENCES contractor_profiles(id) ON DELETE CASCADE NOT NULL,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  homeowner_name TEXT,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  body TEXT,
  is_verified_job BOOLEAN DEFAULT FALSE,  -- ONLY true when tied to real Naili-sourced completed job (Prybar review loop)
  source TEXT DEFAULT 'naili' CHECK (source IN ('naili','prybar')),
  prybar_job_id TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','published','hidden','rejected')),
  moderation_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_reviews_contractor ON reviews(contractor_id, status, published_at);
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role rev" ON reviews;
CREATE POLICY "service role rev" ON reviews FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
DROP POLICY IF EXISTS "public published reviews" ON reviews;
CREATE POLICY "public published reviews" ON reviews FOR SELECT USING (status = 'published');

-- ────────────────────────────────────────────────────────────
-- 7. PRYBAR INTEGRATION (outbox / dead-letter — config-ready)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prybar_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operation TEXT NOT NULL,               -- provision | push_lead | update_status | push_review
  payload JSONB,
  source_ref TEXT,                       -- e.g. contractor id or lead id
  idempotency_key TEXT UNIQUE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','delivering','delivered','dead_lettered','failed')),
  attempts INTEGER DEFAULT 0,
  last_error TEXT,
  delivered_at TIMESTAMPTZ,
  next_attempt_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_outbox_status ON prybar_outbox(status, next_attempt_at);
ALTER TABLE prybar_outbox ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role outbox" ON prybar_outbox;
CREATE POLICY "service role outbox" ON prybar_outbox FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Attribution funnel (Naili -> Prybar paid conversion)
CREATE TABLE IF NOT EXISTS attribution_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  contractor_id UUID REFERENCES contractor_profiles(id) ON DELETE SET NULL,
  stage TEXT NOT NULL,                   -- lead_created | matched | accepted | prybar_record | prybar_activated | prybar_paid
  detail JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_attr_lead ON attribution_events(lead_id);
CREATE INDEX IF NOT EXISTS idx_attr_contractor ON attribution_events(contractor_id, stage);
ALTER TABLE attribution_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role attr" ON attribution_events;
CREATE POLICY "service role attr" ON attribution_events FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- ────────────────────────────────────────────────────────────
-- 8. ADMIN ACTIONS (audit trail)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  detail JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE admin_actions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role admin" ON admin_actions;
CREATE POLICY "service role admin" ON admin_actions FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- ────────────────────────────────────────────────────────────
-- 9. DATA DELETION REQUESTS (CCPA/CPRA)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS data_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  phone TEXT,
  ip TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','denied')),
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);
ALTER TABLE data_deletion_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service role ddr" ON data_deletion_requests;
CREATE POLICY "service role ddr" ON data_deletion_requests FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
