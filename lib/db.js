import pg from 'pg';

const { Pool } = pg;
const globalForPg = globalThis;
const DB_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || process.env.DATABASE_URL_UNPOOLED;
const pool = globalForPg.pgPool || new Pool({
  connectionString: DB_URL,
  ssl: process.env.DATABASE_SSL === 'false' || /localhost|127\.0\.0\.1|@db(?::|\/)/i.test(DB_URL || '') ? false : { rejectUnauthorized: false },
  max: 5,
});
if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;

export async function query(text, params) {
  if (!DB_URL) throw new Error('Database is not configured. Set DATABASE_URL (or connect Neon/Vercel Postgres) and redeploy.');
  return pool.query(text, params);
}
export async function withClient(fn) {
  if (!DB_URL) throw new Error('Database is not configured. Set DATABASE_URL (or connect Neon/Vercel Postgres) and redeploy.');
  const client = await pool.connect();
  try { return await fn(client); } finally { client.release(); }
}

let ready;
export async function ensureSchema() {
  if (!ready) ready = (async () => {
    await query(`CREATE TABLE IF NOT EXISTS appointment_slots (
      id TEXT PRIMARY KEY, date DATE NOT NULL, time TEXT NOT NULL,
      clinician TEXT NOT NULL CHECK (clinician IN ('GP','Nurse'))
    );
    CREATE TABLE IF NOT EXISTS requests (
      id BIGSERIAL PRIMARY KEY, message TEXT NOT NULL,
      patient_name TEXT, date_of_birth TEXT, phone TEXT, reason TEXT,
      clinician TEXT CHECK (clinician IN ('GP','Nurse')),
      urgency TEXT CHECK (urgency IN ('Routine','Soon','Emergency')),
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Booked','Escalated','Rejected')),
      suggested_slot_id TEXT REFERENCES appointment_slots(id),
      staff_instruction TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      decided_at TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id BIGSERIAL PRIMARY KEY, request_id BIGINT NOT NULL UNIQUE REFERENCES requests(id),
      slot_id TEXT NOT NULL UNIQUE REFERENCES appointment_slots(id), booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE requests ADD COLUMN IF NOT EXISTS added_by TEXT;
    ALTER TABLE requests ADD COLUMN IF NOT EXISTS decided_by TEXT;
    CREATE INDEX IF NOT EXISTS requests_priority_idx ON requests(status, created_at DESC);`);
    await query(`INSERT INTO appointment_slots(id,date,time,clinician) VALUES
      ('S1','2027-01-05','09:00','Nurse'),('S2','2027-01-05','14:30','Nurse'),
      ('S3','2027-01-05','10:00','GP'),('S4','2027-01-06','11:00','GP'),
      ('S5','2027-01-07','09:30','GP'),('S6','2027-01-07','15:00','GP'),
      ('S7','2027-01-08','08:30','Nurse') ON CONFLICT (id) DO NOTHING`);
  })();
  try { await ready; } catch (error) { ready = null; throw error; }
}

export async function availableSlots(clinician) {
  await ensureSchema();
  const result = await query(`SELECT s.id, to_char(s.date,'Dy DD Mon YYYY') AS date, s.time, s.clinician
    FROM appointment_slots s LEFT JOIN bookings b ON b.slot_id=s.id
    WHERE b.id IS NULL AND ($1::text IS NULL OR s.clinician=$1)
      AND NOT EXISTS (SELECT 1 FROM requests r WHERE r.suggested_slot_id=s.id AND r.status='Pending')
    ORDER BY s.date,s.time`, [clinician || null]);
  return result.rows;
}
