-- Esquema de AquaSense (SQLite). Se aplica en cada arranque; es idempotente.
CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  auth_method TEXT NOT NULL CHECK (auth_method IN ('google', 'email', 'guest')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS tanks (
  id                  TEXT PRIMARY KEY,
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  capacity_liters     INTEGER NOT NULL CHECK (capacity_liters >= 100),
  current_percent     REAL NOT NULL CHECK (current_percent BETWEEN 0 AND 100),
  low_alert_threshold INTEGER NOT NULL DEFAULT 20 CHECK (low_alert_threshold BETWEEN 0 AND 100),
  source_type         TEXT NOT NULL CHECK (source_type IN ('red_municipal', 'bomba_automatica', 'turno_programado')),
  turn_schedule       TEXT NOT NULL DEFAULT '',
  measurement_mode    TEXT NOT NULL CHECK (measurement_mode IN ('sensor', 'manual')),
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_tanks_user ON tanks(user_id);

CREATE TABLE IF NOT EXISTS sensors (
  id           TEXT PRIMARY KEY,
  sensor_code  TEXT NOT NULL UNIQUE,
  tank_id      TEXT NOT NULL REFERENCES tanks(id) ON DELETE CASCADE,
  mode         TEXT NOT NULL DEFAULT 'simulated' CHECK (mode IN ('simulated', 'physical')),
  status       TEXT NOT NULL DEFAULT 'linked' CHECK (status IN ('linked', 'online', 'offline')),
  last_seen_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_sensors_tank ON sensors(tank_id);

CREATE TABLE IF NOT EXISTS sensor_readings (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  sensor_code   TEXT NOT NULL,
  tank_id       TEXT NOT NULL REFERENCES tanks(id) ON DELETE CASCADE,
  water_percent REAL NOT NULL CHECK (water_percent BETWEEN 0 AND 100),
  liters        REAL NOT NULL,
  source        TEXT NOT NULL CHECK (source IN ('simulator', 'hardware')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_readings_tank_time ON sensor_readings(tank_id, created_at);
