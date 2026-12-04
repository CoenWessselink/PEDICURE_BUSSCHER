PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS practice_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data_json TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS clients_name_idx ON clients(name COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS clients_email_idx ON clients(email COLLATE NOCASE);
CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id),
  service_id TEXT NOT NULL REFERENCES services(id),
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL DEFAULT '',
  client_phone TEXT NOT NULL DEFAULT '',
  service_name TEXT NOT NULL,
  date TEXT NOT NULL,
  start_minute INTEGER NOT NULL CHECK (start_minute >= 0 AND start_minute < 1440),
  end_minute INTEGER NOT NULL CHECK (end_minute > start_minute AND end_minute <= 1440),
  occupied_end_minute INTEGER NOT NULL CHECK (occupied_end_minute >= end_minute AND occupied_end_minute <= 1440),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  buffer_minutes INTEGER NOT NULL DEFAULT 0 CHECK (buffer_minutes >= 0),
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','arrived','completed','cancelled','no_show')),
  notes TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL,
  manage_token_hash TEXT UNIQUE,
  revision INTEGER NOT NULL DEFAULT 0,
  reminder_sent_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS appointments_calendar_idx ON appointments(date, start_minute);
CREATE INDEX IF NOT EXISTS appointments_client_idx ON appointments(client_id, date);
CREATE TABLE IF NOT EXISTS appointment_occupancy (
  date TEXT NOT NULL,
  minute INTEGER NOT NULL CHECK (minute >= 0 AND minute < 1440),
  appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  PRIMARY KEY (date, minute)
);
CREATE INDEX IF NOT EXISTS occupancy_appointment_idx ON appointment_occupancy(appointment_id);
CREATE TABLE IF NOT EXISTS booking_requests (
  idempotency_key TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  appointment_id TEXT NOT NULL REFERENCES appointments(id),
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS closures (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('closed','extra')),
  date_from TEXT NOT NULL,
  date_to TEXT,
  start_minute INTEGER,
  end_minute INTEGER,
  repeat_rule TEXT NOT NULL DEFAULT 'none' CHECK (repeat_rule IN ('none','weekly','fortnightly')),
  weekday INTEGER CHECK (weekday BETWEEN 0 AND 6),
  label TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  CHECK ((start_minute IS NULL AND end_minute IS NULL) OR
    (start_minute >= 0 AND end_minute <= 1440 AND end_minute > start_minute))
);
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id),
  appointment_id TEXT REFERENCES appointments(id),
  number TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','final','credited')),
  issue_date TEXT,
  due_date TEXT,
  subtotal_cents INTEGER NOT NULL DEFAULT 0,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL DEFAULT 0,
  credit_of TEXT UNIQUE REFERENCES invoices(id),
  notes TEXT NOT NULL DEFAULT '',
  client_snapshot_json TEXT,
  practice_snapshot_json TEXT,
  tax_mode TEXT NOT NULL DEFAULT 'unknown',
  vat_rate REAL NOT NULL DEFAULT 0,
  lines_json TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  finalized_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS one_invoice_per_appointment_idx
  ON invoices(appointment_id) WHERE appointment_id IS NOT NULL AND credit_of IS NULL AND status != 'credited';
CREATE INDEX IF NOT EXISTS invoices_client_idx ON invoices(client_id, created_at);
CREATE TABLE IF NOT EXISTS invoice_appointment_bases (
  invoice_id TEXT PRIMARY KEY REFERENCES invoices(id) ON DELETE CASCADE,
  appointment_id TEXT NOT NULL REFERENCES appointments(id),
  snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS invoice_sequences (
  scope TEXT PRIMARY KEY,
  next_number INTEGER NOT NULL CHECK (next_number >= 1)
);
CREATE TABLE IF NOT EXISTS invoice_payments (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents != 0),
  method TEXT NOT NULL CHECK (method IN ('pin','cash','bank','online')),
  date TEXT NOT NULL,
  reference TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS invoice_payments_invoice_idx ON invoice_payments(invoice_id);
CREATE TABLE IF NOT EXISTS waitlist (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  service_id TEXT NOT NULL REFERENCES services(id),
  preferred_days_json TEXT NOT NULL,
  consent_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','contacted','booked','cancelled')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS outbox (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  to_email TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','sending','cancelled')),
  attempts INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  created_at TEXT NOT NULL,
  sent_at TEXT,
  next_attempt_at TEXT
);
CREATE INDEX IF NOT EXISTS outbox_pending_idx ON outbox(status, next_attempt_at, created_at);
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_id TEXT,
  metadata_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
-- CHECK constraints deliberately abort an entire D1 batch if an optimistic
-- update or balance check lost a race. Guard rows are removed in the same batch.
CREATE TABLE IF NOT EXISTS mutation_guards (
  id TEXT PRIMARY KEY,
  valid INTEGER NOT NULL CHECK (valid = 1)
);

CREATE TRIGGER IF NOT EXISTS invoice_snapshot_immutable
BEFORE UPDATE ON invoices
WHEN OLD.status != 'draft' AND (
  NEW.client_id IS NOT OLD.client_id OR NEW.appointment_id IS NOT OLD.appointment_id OR
  NEW.number IS NOT OLD.number OR NEW.issue_date IS NOT OLD.issue_date OR
  NEW.due_date IS NOT OLD.due_date OR NEW.subtotal_cents IS NOT OLD.subtotal_cents OR
  NEW.tax_cents IS NOT OLD.tax_cents OR NEW.total_cents IS NOT OLD.total_cents OR
  NEW.credit_of IS NOT OLD.credit_of OR NEW.notes IS NOT OLD.notes OR
  NEW.client_snapshot_json IS NOT OLD.client_snapshot_json OR
  NEW.practice_snapshot_json IS NOT OLD.practice_snapshot_json OR
  NEW.tax_mode IS NOT OLD.tax_mode OR NEW.vat_rate IS NOT OLD.vat_rate OR
  NEW.lines_json IS NOT OLD.lines_json OR NEW.status = 'draft'
)
BEGIN SELECT RAISE(ABORT, 'Final invoice snapshot is immutable'); END;
CREATE TRIGGER IF NOT EXISTS invoice_delete_draft_only
BEFORE DELETE ON invoices WHEN OLD.status != 'draft'
BEGIN SELECT RAISE(ABORT, 'Final invoices cannot be deleted'); END;
