-- Scout: Lead Qualification System
-- Run this in your Supabase SQL editor to set up the database

CREATE TABLE IF NOT EXISTS leads (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT        NOT NULL,
  phone            TEXT        NOT NULL,
  email            TEXT,
  case_type        TEXT,
  source           TEXT,
  call_id          TEXT        UNIQUE,
  call_status      TEXT        NOT NULL DEFAULT 'pending',
  transcript       TEXT,
  structured_data  JSONB,
  score            TEXT        CHECK (score IN ('Hot', 'Warm', 'Cold')),
  booking_status   TEXT,
  calendar_event_id TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_call_id    ON leads (call_id);
CREATE INDEX IF NOT EXISTS idx_leads_score      ON leads (score);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at DESC);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_leads_updated_at ON leads;
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
