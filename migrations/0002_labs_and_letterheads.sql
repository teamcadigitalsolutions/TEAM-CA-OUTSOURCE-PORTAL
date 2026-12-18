-- ==============================================================================
-- Migration 0002: Diagnostic Labs & PDF Letterhead Templates
-- Supports lab-branded login URLs (/<slug>) and multi-template PDF overlay.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS labs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT,
  logo_data_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#0b78d0',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_labs_org_id ON labs(org_id);
CREATE INDEX IF NOT EXISTS idx_labs_slug ON labs(slug);

CREATE TABLE IF NOT EXISTS letterhead_templates (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lab_id TEXT REFERENCES labs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  header_data_url TEXT,
  footer_data_url TEXT,
  leftside_data_url TEXT,
  watermark_data_url TEXT,
  header_height_pt INTEGER NOT NULL DEFAULT 90,
  header_top_offset_pt INTEGER NOT NULL DEFAULT 86,
  footer_height_pt INTEGER NOT NULL DEFAULT 42,
  leftside_width_pt INTEGER NOT NULL DEFAULT 28,
  watermark_opacity REAL NOT NULL DEFAULT 0.12,
  show_page_numbers INTEGER NOT NULL DEFAULT 1 CHECK (show_page_numbers IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_letterheads_org_id ON letterhead_templates(org_id);
CREATE INDEX IF NOT EXISTS idx_letterheads_lab_id ON letterhead_templates(lab_id);
