const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const scrypt = promisify(crypto.scrypt);
const formatIstDateTime = (date = new Date()) => new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true
}).format(date);
const DEFAULT_CORPORATE_COMPANIES = [
  {
    id: 'comp-infosys',
    name: 'Infosys Limited',
    client_type: 'CORPORATE',
    gstin: '29AAACI4798L1Z2',
    phone: '9900046809',
    address: 'Electronics City Phase 1, Bengaluru, Karnataka - 560100',
    place_of_supply: '29-Karnataka',
    default_vehicle_type: 'SEDAN',
    default_vehicle_model: '2024 / ETIOS',
    default_vehicle_reg: '',
    default_item_name: 'Corporate Staff Shuttle & Shift Route',
    default_hsn_sac: '9964',
    default_rate_per_unit: 650,
    default_gst_rate: 5
  },
  {
    id: 'comp-janani',
    name: 'JANANI TOURS AND TRAVELS PRIVETE LIMITED',
    client_type: 'CORPORATE',
    gstin: '29AAACJ9953G1Z5',
    phone: '9900046809',
    address: 'Ground floor L-171 Outer Ring Road Bengaluru, Karnataka - 560102',
    place_of_supply: '29-Karnataka',
    default_vehicle_type: 'SEDAN',
    default_vehicle_model: '2024 / ETIOS',
    default_vehicle_reg: 'KA 05 AB 1234',
    default_item_name: 'SEDAN ROUTE',
    default_hsn_sac: '9964',
    default_rate_per_unit: 650,
    default_gst_rate: 18
  },
  {
    id: 'comp-kridl',
    name: 'KRIDL BBMP BANGALORE',
    client_type: 'CORPORATE',
    gstin: '29BBMPK8921B1Z3',
    phone: '9845012345',
    address: 'BBMP Head Office, Corporation Circle, Bengaluru, Karnataka - 560002',
    place_of_supply: '29-Karnataka',
    default_vehicle_type: 'INNOVA / MOTORCAB',
    default_vehicle_model: '2023 / INNOVA CRYSTA',
    default_vehicle_reg: 'KA 04 MP 5678',
    default_item_name: 'Vehicle Hire Charges',
    default_hsn_sac: '9964',
    default_rate_per_unit: 44667,
    default_gst_rate: 5
  },
  {
    id: 'comp-wipro',
    name: 'Wipro Technologies',
    client_type: 'CORPORATE',
    gstin: '29AAACW0387R1Z4',
    phone: '9900975920',
    address: 'Sarjapur Road, Doddakannelli, Bengaluru, Karnataka - 560035',
    place_of_supply: '29-Karnataka',
    default_vehicle_type: 'SEDAN',
    default_vehicle_model: '2024 / ETIOS',
    default_vehicle_reg: '',
    default_item_name: 'Employee Shift Transport',
    default_hsn_sac: '9964',
    default_rate_per_unit: 650,
    default_gst_rate: 5
  },
  {
    id: 'comp-amazon',
    name: 'Amazon Development Centre India',
    client_type: 'CORPORATE',
    gstin: '29AAACA0011B1Z9',
    phone: '9900975920',
    address: 'World Trade Center, Brigade Gateway, Bengaluru, Karnataka - 560055',
    place_of_supply: '29-Karnataka',
    default_vehicle_type: 'SEDAN',
    default_vehicle_model: '2024 / ETIOS',
    default_vehicle_reg: '',
    default_item_name: 'Night & Day Shift Shuttle',
    default_hsn_sac: '9964',
    default_rate_per_unit: 650,
    default_gst_rate: 5
  }
];
const isPasswordHash = value => typeof value === 'string' && value.startsWith('scrypt$');
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${derived.toString('hex')}`;
}
async function verifyPassword(password, stored) {
  if (isPasswordHash(stored)) {
    const [, salt, expectedHex] = stored.split('$');
    if (!salt || !/^[0-9a-f]{128}$/i.test(expectedHex || '')) return { valid: false, needsRehash: false };
    const expected = Buffer.from(expectedHex, 'hex');
    const actual = await scrypt(password, salt, expected.length);
    return { valid: crypto.timingSafeEqual(actual, expected), needsRehash: false };
  }
  const supplied = Buffer.from(String(password));
  const legacy = Buffer.from(String(stored || ''));
  const valid = supplied.length === legacy.length && crypto.timingSafeEqual(supplied, legacy);
  return { valid, needsRehash: valid };
}

// Official 7 Fleet Vehicles
const OFFICIAL_VEHICLES = [
  {
    id: 'etios',
    name: 'Toyota Etios / Sedan',
    category: 'Sedans',
    seats: 4,
    ac: true,
    rate_per_day: 2200,
    rate_per_km: 12,
    min_km_per_day: 250,
    driver_allowance_per_day: 400,
    image: '/etios.jpg',
    reg_number: 'KA01AE1234',
    features: ['Air Conditioning', '4 Passenger Comfort', 'Spacious Boot (400L)'],
    status: 'AVAILABLE'
  },
  {
    id: 'ertiga',
    name: 'Maruti Suzuki Ertiga',
    category: 'Ertiga MPV',
    seats: 6,
    ac: true,
    rate_per_day: 2800,
    rate_per_km: 14,
    min_km_per_day: 250,
    driver_allowance_per_day: 450,
    image: '/ertiga.jpg',
    reg_number: 'KA04ME5678',
    features: ['Dual AC Vents', '6 Passenger Seating', 'Foldable 3rd Row'],
    status: 'AVAILABLE'
  },
  {
    id: 'innova',
    name: 'Toyota Innova Crysta',
    category: 'Innova Crysta / Hycross',
    seats: 7,
    ac: true,
    rate_per_day: 3500,
    rate_per_km: 17,
    min_km_per_day: 300,
    driver_allowance_per_day: 500,
    image: '/innova.jpg',
    reg_number: 'KA05NB9012',
    features: ['Captain Seat Comfort', 'Powerful AC Climatic Control', 'Luxury Executive Ride'],
    status: 'AVAILABLE'
  },
  {
    id: 'hycross',
    name: 'Toyota Innova Hycross',
    category: 'Innova Crysta / Hycross',
    seats: 6,
    ac: true,
    rate_per_day: 4500,
    rate_per_km: 22,
    min_km_per_day: 300,
    driver_allowance_per_day: 600,
    image: '/hycross.jpg',
    reg_number: 'KA03MH3456',
    features: ['Hybrid Silent Luxury', 'Ottoman Reclining Seats', 'Panoramic Sunroof'],
    status: 'AVAILABLE'
  },
  {
    id: 'tempo',
    name: 'Tempo Traveller (12 Seater)',
    category: 'Tempo Travellers',
    seats: 12,
    ac: true,
    rate_per_day: 4500,
    rate_per_km: 24,
    min_km_per_day: 300,
    driver_allowance_per_day: 600,
    image: '/tempo.jpg',
    reg_number: 'KA02TT7890',
    features: ['Individual Pushback Seats', '2x1 Luxury Layout', 'High Roof Standing Height'],
    status: 'AVAILABLE'
  },
  {
    id: 'tempo17',
    name: 'Tempo Traveller (17 Seater)',
    category: 'Tempo Travellers',
    seats: 17,
    ac: true,
    rate_per_day: 7500,
    rate_per_km: 28,
    min_km_per_day: 350,
    driver_allowance_per_day: 700,
    image: '/tempo17.jpg',
    reg_number: 'KA01TL2345',
    features: ['17 Luxury Reclining Seats', 'Twin High-Power AC Blowers', 'Large Luggage Boot'],
    status: 'AVAILABLE'
  },
  {
    id: 'minibus',
    name: 'Mini Bus (25 Seater)',
    category: 'Mini Bus',
    seats: 25,
    ac: true,
    rate_per_day: 8500,
    rate_per_km: 34,
    min_km_per_day: 350,
    driver_allowance_per_day: 800,
    image: '/minibus.jpg',
    reg_number: 'KA51MB6789',
    features: ['25 Deluxe Pushback Seats', 'Air Suspension Ride', 'PA Mic & Audio System'],
    status: 'AVAILABLE'
  },
  {
    id: 'bus',
    name: 'Luxury Tourist Coach Bus (45 Seater)',
    category: 'Bus',
    seats: 45,
    ac: true,
    rate_per_day: 12000,
    rate_per_km: 42,
    min_km_per_day: 400,
    driver_allowance_per_day: 1000,
    image: '/bus.jpg',
    reg_number: 'KA53CB9988',
    features: ['45 Luxury Reclining Coach Seats', 'Chilled AC & Air Suspension', 'Large Luggage Bay', 'PA Microphone & Stereo'],
    status: 'AVAILABLE'
  }
];

// Development-only bootstrap administrator. Production requires an explicit administrator provisioned in PostgreSQL.
const INITIAL_USERS = [];


// Persistent Local Backup Store (ensures zero data loss during cloud maintenance/downtime)
const DATA_DIR = process.env.SJT_DATA_DIR || path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let localStore = {
  vehicles: [...OFFICIAL_VEHICLES],
  users: process.env.NODE_ENV === 'production' ? [] : [...INITIAL_USERS],
  auth_sessions: [],
  driver_kyc: [],
  driver_kyc_audit: [],
  bookings: [],
  booking_payments: [],
  company_duties: [],
  invoices: [],
  transactions: []
};

function loadStore() {
  try {
    if (process.env.NODE_ENV === 'production') return;
    if (fs.existsSync(STORE_FILE)) {
      const data = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      localStore = {
        vehicles: data.vehicles?.length ? data.vehicles : [...OFFICIAL_VEHICLES],
        users: (data.users || []).filter(u => u.id !== '00000000-0000-0000-0000-000000000001' && u.email !== 'ramesh.kumar@sjttravels.com'),
        auth_sessions: data.auth_sessions || [],
        driver_kyc: data.driver_kyc || [],
        driver_kyc_audit: data.driver_kyc_audit || [],
        bookings: data.bookings || [],
        booking_payments: data.booking_payments || [],
        company_duties: data.company_duties || [],
        invoices: (data.invoices || []).filter(item => !['inv-001', 'inv-002'].includes(item.id)),
        transactions: (data.transactions || []).filter(item => !['tx-001', 'tx-002', 'tx-003', 'tx-004', 'tx-005', 'tx-006'].includes(item.id))
      };
    } else {
      saveStore();
    }
  } catch (err) {
    console.error('[LOCAL STORE]: Error reading local store file:', err.message);
  }
}

function saveStore() {
  if (process.env.NODE_ENV === 'production') return;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(localStore, null, 2), 'utf8');
  } catch (err) {
    console.error('[LOCAL STORE]: Error saving store file:', err.message);
  }
}

loadStore();

// --- POSTGRESQL CONNECTION POOL SETUP ---
let currentDatabaseUrl = process.env.DATABASE_URL || '';
let pool = null;
let isConnected = false;
let lastPingLatency = 0;
let initializationPromise = null;
let connectionInfo = {
  host: 'Not Connected',
  database: 'None',
  port: 5432,
  user: 'None',
  provider: 'Local Storage Engine (Pending Database URL)'
};

function parseDatabaseUrl(url) {
  try {
    if (!url) return null;
    const parsed = new URL(url);
    const isVoroa = parsed.hostname.includes('voroa') || parsed.hostname.includes('internal');
    return {
      host: parsed.hostname,
      port: parsed.port || 5432,
      database: parsed.pathname.replace(/^\//, ''),
      user: parsed.username,
      provider: isVoroa ? 'Voroa Managed PostgreSQL (India)' : 'PostgreSQL Cloud Database'
    };
  } catch (e) {
    return {
      host: 'Custom Host',
      port: 5432,
      database: 'sjt_travels',
      user: 'postgres',
      provider: 'PostgreSQL Database'
    };
  }
}

function initPool(connString) {
  if (pool) {
    try { pool.end(); } catch (e) { }
    pool = null;
    isConnected = false;
  }

  if (!connString || !connString.trim()) {
    connectionInfo = {
      host: 'localhost (Offline fallback)',
      database: 'local_store',
      port: 5432,
      user: 'local',
      provider: 'Local Persistent Engine (Awaiting Voroa PostgreSQL URL)'
    };
    return;
  }

  currentDatabaseUrl = connString.trim();
  const info = parseDatabaseUrl(currentDatabaseUrl);
  if (info) connectionInfo = info;

  console.log(`>>> [POSTGRES]: Initializing connection pool to ${connectionInfo.host}... <<<`);

  const isLocalhost = connectionInfo.host === 'localhost' || connectionInfo.host === '127.0.0.1';

  pool = new Pool({
    connectionString: currentDatabaseUrl,
    ssl: isLocalhost ? false : { rejectUnauthorized: false },
    max: 3,
    idleTimeoutMillis: 3000,
    connectionTimeoutMillis: 8000
  });

  pool.on('error', (err) => {
    console.error('>>> [POSTGRES ERROR]: Unexpected idle client error:', err.message);
    isConnected = false;
  });

  initializationPromise = verifyAndMigrateSchema();
}

async function verifyAndMigrateSchema() {
  if (!pool) return false;
  const start = Date.now();
  try {
    const client = await pool.connect();
    lastPingLatency = Date.now() - start;
    isConnected = true;
    console.log(`>>> [POSTGRES CONNECTED]: Ping latency ${lastPingLatency}ms | Provider: ${connectionInfo.provider} <<<`);

    // 1. Auto-create all tables if they don't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('ADMIN', 'EMPLOYEE', 'DRIVER', 'CUSTOMER')),
        designation TEXT DEFAULT 'Operations Staff',
        permissions TEXT[] DEFAULT '{"bookings","cancellations","drivers","duties","attendance","payroll","fleet"}',
        assigned_vehicle TEXT,
        duty_mode TEXT DEFAULT 'OFF_DUTY',
        is_online BOOLEAN NOT NULL DEFAULT FALSE,
        service_area TEXT,
        status TEXT DEFAULT 'ACTIVE',
        salary NUMERIC DEFAULT 25000,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_online BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS service_area TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS kyc_status TEXT DEFAULT 'NOT_SUBMITTED';

      CREATE TABLE IF NOT EXISTS auth_sessions (
        session_id UUID PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_auth_sessions_expiry ON auth_sessions(expires_at);

      CREATE TABLE IF NOT EXISTS vehicles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        seats INTEGER NOT NULL,
        ac BOOLEAN DEFAULT TRUE,
        rate_per_day NUMERIC NOT NULL,
        rate_per_km NUMERIC NOT NULL,
        min_km_per_day INTEGER NOT NULL,
        driver_allowance_per_day NUMERIC NOT NULL,
        image TEXT NOT NULL,
        reg_number TEXT NOT NULL,
        features TEXT[] DEFAULT '{}',
        status TEXT DEFAULT 'AVAILABLE',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS driver_kyc (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        driver_id UUID,
        driver_name TEXT NOT NULL,
        driver_phone TEXT NOT NULL,
        driver_email TEXT NOT NULL,
        license_number TEXT NOT NULL,
        badge_number TEXT,
        aadhar_number TEXT NOT NULL,
        pan_number TEXT,
        vehicle_preference TEXT NOT NULL,
        experience_years INTEGER DEFAULT 3,
        license_doc_url TEXT,
        license_back_doc_url TEXT,
        aadhar_doc_url TEXT,
        aadhar_back_doc_url TEXT,
        psv_badge_doc_url TEXT,
        police_verification_url TEXT,
        medical_fitness_doc_url TEXT,
        live_face_photo_url TEXT,
        face_match_score NUMERIC,
        face_verified BOOLEAN DEFAULT FALSE,
        govt_verified BOOLEAN DEFAULT FALSE,
        rto_dl_status TEXT DEFAULT 'NOT_VERIFIED',
        uidai_aadhar_status TEXT DEFAULT 'NOT_VERIFIED',
        police_clearance_status TEXT DEFAULT 'NOT_VERIFIED',
        kyc_status TEXT DEFAULT 'PENDING' CHECK (kyc_status IN ('PENDING', 'APPROVED', 'REJECTED')),
        rejection_reason TEXT,
        address TEXT,
        vehicle_reg TEXT,
        vehicle_type TEXT,
        vehicle_details JSONB NOT NULL DEFAULT '{}'::jsonb,
        documents JSONB NOT NULL DEFAULT '{}'::jsonb,
        face_document JSONB,
        reviewed_by TEXT,
        assigned_vehicle_reg TEXT,
        submitted_at TIMESTAMPTZ DEFAULT NOW(),
        verified_at TIMESTAMPTZ
      );

      ALTER TABLE driver_kyc ADD COLUMN IF NOT EXISTS address TEXT;
      ALTER TABLE driver_kyc ADD COLUMN IF NOT EXISTS pan_number TEXT;
      ALTER TABLE driver_kyc ADD COLUMN IF NOT EXISTS vehicle_reg TEXT;
      ALTER TABLE driver_kyc ADD COLUMN IF NOT EXISTS vehicle_type TEXT;
      ALTER TABLE driver_kyc ADD COLUMN IF NOT EXISTS vehicle_details JSONB NOT NULL DEFAULT '{}'::jsonb;
      ALTER TABLE driver_kyc ADD COLUMN IF NOT EXISTS documents JSONB NOT NULL DEFAULT '{}'::jsonb;
      ALTER TABLE driver_kyc ADD COLUMN IF NOT EXISTS face_document JSONB;
      ALTER TABLE driver_kyc ADD COLUMN IF NOT EXISTS reviewed_by TEXT;

      CREATE TABLE IF NOT EXISTS driver_kyc_audit (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        kyc_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        actor_email TEXT NOT NULL,
        action TEXT NOT NULL,
        document_key TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_driver_kyc_audit_kyc ON driver_kyc_audit(kyc_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS bookings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        booking_code TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        customer_email TEXT,
        trip_type TEXT NOT NULL,
        pickup TEXT NOT NULL,
        destination TEXT NOT NULL,
        journey_date TEXT NOT NULL,
        journey_time TEXT DEFAULT '06:00 AM',
        passengers INTEGER DEFAULT 1,
        vehicle_id TEXT REFERENCES vehicles(id) ON DELETE SET NULL,
        vehicle_name TEXT NOT NULL,
        vehicle_reg TEXT,
        quoted_amount NUMERIC NOT NULL,
        advance_paid NUMERIC DEFAULT 0,
        balance_amount NUMERIC DEFAULT 0,
        payment_method TEXT DEFAULT 'UPI / Cash',
        payment_status TEXT DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID', 'PARTIAL', 'REFUNDED')),
        status TEXT DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
        assigned_driver_id UUID,
        assigned_driver_name TEXT,
        assigned_driver_phone TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS start_odometer NUMERIC;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS end_odometer NUMERIC;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS actual_km NUMERIC;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS start_otp TEXT;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS otp_attempts INTEGER DEFAULT 0;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS otp_verified BOOLEAN DEFAULT FALSE;

      CREATE TABLE IF NOT EXISTS booking_payments (
        id UUID PRIMARY KEY,
        booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
        booking_code TEXT NOT NULL,
        driver_id TEXT NOT NULL,
        driver_name TEXT NOT NULL,
        amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
        payment_method TEXT NOT NULL CHECK (payment_method IN ('CASH', 'UPI')),
        idempotency_key TEXT NOT NULL UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS company_duties (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        duty_code TEXT UNIQUE NOT NULL,
        driver_id UUID,
        driver_name TEXT NOT NULL,
        company_name TEXT NOT NULL,
        external_trip_id TEXT NOT NULL,
        pickup_location TEXT,
        destination_location TEXT,
        route_details TEXT,
        vehicle_reg TEXT NOT NULL,
        login_time TEXT NOT NULL,
        logout_time TEXT,
        start_km NUMERIC NOT NULL,
        end_km NUMERIC,
        daily_km NUMERIC DEFAULT 0,
        toll_parking_allowance NUMERIC DEFAULT 0,
        food_allowance NUMERIC DEFAULT 0,
        duty_selfie_url TEXT,
        duty_face_verified BOOLEAN DEFAULT FALSE,
        duty_face_match_score NUMERIC,
        status TEXT DEFAULT 'ON_DUTY' CHECK (status IN ('ON_DUTY', 'SUBMITTED', 'VERIFIED_BY_ADMIN', 'REJECTED')),
        duty_date TEXT NOT NULL,
        admin_note TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE company_duties ALTER COLUMN duty_face_verified SET DEFAULT FALSE;
      ALTER TABLE company_duties ALTER COLUMN duty_face_match_score DROP DEFAULT;
      ALTER TABLE company_duties ADD COLUMN IF NOT EXISTS pickup_location TEXT;
      ALTER TABLE company_duties ADD COLUMN IF NOT EXISTS destination_location TEXT;
      ALTER TABLE company_duties ADD COLUMN IF NOT EXISTS route_details TEXT;
      ALTER TABLE company_duties ADD COLUMN IF NOT EXISTS shift_name TEXT;

      CREATE TABLE IF NOT EXISTS invoices (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        invoice_number TEXT UNIQUE NOT NULL,
        client_type TEXT NOT NULL,
        client_name TEXT NOT NULL,
        billing_period TEXT NOT NULL,
        total_trips INTEGER DEFAULT 1,
        total_km NUMERIC DEFAULT 0,
        subtotal NUMERIC NOT NULL,
        cgst NUMERIC DEFAULT 0,
        sgst NUMERIC DEFAULT 0,
        grand_total NUMERIC NOT NULL,
        status TEXT DEFAULT 'ISSUED' CHECK (status IN ('DRAFT', 'ISSUED', 'PAID', 'OVERDUE')),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS company_transactions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL CHECK (type IN ('PAY_IN', 'PAY_OUT')),
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        amount NUMERIC NOT NULL,
        payment_mode TEXT NOT NULL,
        reference_no TEXT,
        party_name TEXT NOT NULL,
        party_type TEXT NOT NULL,
        related_booking_code TEXT,
        related_invoice_no TEXT,
        related_duty_code TEXT,
        date TEXT NOT NULL,
        time TEXT,
        status TEXT DEFAULT 'COMPLETED',
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS companies (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        client_type TEXT DEFAULT 'CORPORATE',
        gstin TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        address TEXT DEFAULT '',
        place_of_supply TEXT DEFAULT '29-Karnataka',
        default_vehicle_type TEXT DEFAULT 'SEDAN',
        default_vehicle_model TEXT DEFAULT '',
        default_vehicle_reg TEXT DEFAULT '',
        default_item_name TEXT DEFAULT 'Passenger Transport Services',
        default_hsn_sac TEXT DEFAULT '9964',
        default_rate_per_unit NUMERIC DEFAULT 650,
        default_gst_rate NUMERIC DEFAULT 18,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE company_transactions ADD COLUMN IF NOT EXISTS driver_id TEXT;
      ALTER TABLE company_transactions ALTER COLUMN id TYPE TEXT;
      ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_vehicle_id_fkey;
      ALTER TABLE bookings ALTER COLUMN assigned_driver_id TYPE TEXT;
      ALTER TABLE company_duties ALTER COLUMN driver_id TYPE TEXT;
      ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
      ALTER TABLE company_duties DROP CONSTRAINT IF EXISTS company_duties_status_check;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS return_date TEXT;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS admin_message TEXT;
      ALTER TABLE bookings ADD COLUMN IF NOT EXISTS admin_message_time TIMESTAMPTZ;

      -- Fast Lookup Indexes
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_bookings_code ON bookings(booking_code);
      CREATE INDEX IF NOT EXISTS idx_bookings_cust_email ON bookings(customer_email);
      CREATE INDEX IF NOT EXISTS idx_booking_payments_booking ON booking_payments(booking_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_company_duties_code ON company_duties(duty_code);
      CREATE INDEX IF NOT EXISTS idx_company_duties_driver ON company_duties(driver_id);
      CREATE INDEX IF NOT EXISTS idx_company_duties_date ON company_duties(duty_date);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_company_duties_one_active_per_driver
        ON company_duties(driver_id) WHERE status = 'ON_DUTY' AND driver_id IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_transactions_type ON company_transactions(type);
      CREATE INDEX IF NOT EXISTS idx_transactions_date ON company_transactions(date);
    `);

    // Seed default corporate clients only when companies table is empty
    const compCountRes = await client.query('SELECT COUNT(*)::int AS cnt FROM companies').catch(() => ({ rows: [{ cnt: 1 }] }));
    if ((compCountRes.rows[0]?.cnt || 0) === 0) {
      for (const c of DEFAULT_CORPORATE_COMPANIES) {
        await client.query(
          `INSERT INTO companies (
             id, name, client_type, gstin, phone, address, place_of_supply,
             default_vehicle_type, default_vehicle_model, default_vehicle_reg,
             default_item_name, default_hsn_sac, default_rate_per_unit, default_gst_rate
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (id) DO NOTHING`,
          [
            c.id, c.name, c.client_type, c.gstin, c.phone, c.address, c.place_of_supply,
            c.default_vehicle_type, c.default_vehicle_model, c.default_vehicle_reg,
            c.default_item_name, c.default_hsn_sac, c.default_rate_per_unit, c.default_gst_rate
          ]
        ).catch(() => {});
      }
    }

    // 2. Seed & Sync Official Fleet Vehicles (ensures all 8 vehicles with current rates & images)
    for (const v of OFFICIAL_VEHICLES) {
      await client.query(`
        INSERT INTO vehicles (id, name, category, seats, ac, rate_per_day, rate_per_km, min_km_per_day, driver_allowance_per_day, image, reg_number, features, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (id) DO UPDATE SET 
          name = EXCLUDED.name, 
          category = EXCLUDED.category,
          seats = EXCLUDED.seats,
          rate_per_day = EXCLUDED.rate_per_day, 
          rate_per_km = EXCLUDED.rate_per_km,
          min_km_per_day = EXCLUDED.min_km_per_day,
          driver_allowance_per_day = EXCLUDED.driver_allowance_per_day,
          image = EXCLUDED.image,
          reg_number = EXCLUDED.reg_number,
          features = EXCLUDED.features,
          status = EXCLUDED.status
      `, [v.id, v.name, v.category, v.seats, v.ac, v.rate_per_day, v.rate_per_km, v.min_km_per_day, v.driver_allowance_per_day, v.image, v.reg_number, v.features, v.status]).catch(e => console.error('Vehicle sync error:', e.message));
    }

    // Ensure official administrator accounts are always provisioned
    const defaultAdmins = [
      { email: 'sjttravels2025@gmai.com', name: 'SJT Chief Administrator', phone: '+91 99000 46809' },
      { email: 'sjttravels2025@gmail.com', name: 'SJT Chief Administrator', phone: '+91 99000 46809' },
      { email: 'admin@sjttravels.com', name: 'SJT Chief Administrator', phone: '+91 99000 46809' }
    ];
    for (const adm of defaultAdmins) {
      const checkAdmin = await client.query('SELECT id FROM users WHERE LOWER(email) = $1', [adm.email]);
      if (checkAdmin.rows.length === 0) {
        const storedPassword = await hashPassword('55Sharanu@');
        await client.query(`
          INSERT INTO users (id, email, password, name, phone, role, status)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (email) DO NOTHING
        `, [crypto.randomUUID(), adm.email, storedPassword, adm.name, adm.phone, 'ADMIN', 'ACTIVE']);
      }
    }

    // Demo drivers are intentionally NOT auto-seeded so only real KYC chauffeurs remain.

    const verifiedAdmin = await client.query("SELECT id FROM users WHERE role = 'ADMIN' AND status = 'ACTIVE' LIMIT 1");
    if (verifiedAdmin.rows.length === 0) throw new Error('Administrator bootstrap did not create an active admin account.');

    // Only development may sync its local demo fixtures into PostgreSQL.
    if (process.env.NODE_ENV !== 'production') for (const u of localStore.users) {
      if (u.email !== 'admin@sjttravels.com') {
        const storedPassword = isPasswordHash(u.password) ? u.password : await hashPassword(u.password || crypto.randomBytes(32).toString('hex'));
        await client.query(`
          INSERT INTO users (id, email, password, name, phone, role, assigned_vehicle, duty_mode, status)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT (email) DO NOTHING
        `, [u.id || crypto.randomUUID(), u.email, storedPassword, u.name, u.phone, u.role || 'CUSTOMER', u.assigned_vehicle || null, u.duty_mode || 'OFF_DUTY', u.status || 'ACTIVE']).catch(() => { });
      }
    }

    // Zero dummy bookings seeding - All bookings start clean and fresh from user reservations

    client.release();
    console.log('>>> [POSTGRES READY]: Required tables verified & live on PostgreSQL! <<<');
    return true;
  } catch (err) {
    isConnected = false;
    console.warn(`>>> [POSTGRES NOTICE]: PostgreSQL not currently reachable (${err.message}). Seamlessly running on High-Performance Local Database with zero downtime. <<<`);
    return false;
  }
}

// Background auto-reconnect and health check heartbeat (every 15 seconds)
const healthTimer = setInterval(async () => {
  if (pool) {
    const start = Date.now();
    try {
      const res = await pool.query('SELECT 1');
      if (res) {
        lastPingLatency = Date.now() - start;
        if (!isConnected) {
          console.log(`>>> [POSTGRES RECONNECTED]: Database back online (ping: ${lastPingLatency}ms). <<<`);
        }
        isConnected = true;
      }
    } catch (e) {
      isConnected = false;
    }
  }
}, 15000);
healthTimer.unref();

// Initialize on startup
initPool(currentDatabaseUrl);

// --- UNIFIED DATABASE ADAPTER API ---
module.exports = {
  async initDatabase() {
    if (!pool) {
      initPool(currentDatabaseUrl);
    }
    const success = initializationPromise ? await initializationPromise : await verifyAndMigrateSchema();
    if (!success && !isConnected) {
      throw new Error(`Database connection failed (${connectionInfo.provider}). Please verify host and credentials.`);
    }
    return {
      success: true,
      provider: connectionInfo.provider,
      latency: lastPingLatency
    };
  },

  getPool: () => pool,
  async close() {
    clearInterval(healthTimer);
    if (pool) await pool.end();
    pool = null;
    isConnected = false;
  },
  isRemoteActive: () => isConnected,
  async createAuthSession({ sessionId, userId, expiresAt }) {
    if (isConnected && pool) {
      await pool.query('DELETE FROM auth_sessions WHERE expires_at < NOW()');
      await pool.query(
        'INSERT INTO auth_sessions (session_id, user_id, expires_at) VALUES ($1, $2, $3)',
        [sessionId, userId, expiresAt]
      );
      return;
    }
    localStore.auth_sessions = localStore.auth_sessions.filter(session => new Date(session.expires_at).getTime() > Date.now());
    localStore.auth_sessions.push({ session_id: sessionId, user_id: String(userId), expires_at: expiresAt });
    saveStore();
  },
  async isAuthSessionActive(sessionId, userId) {
    if (isConnected && pool) {
      const result = await pool.query(
        'SELECT 1 FROM auth_sessions WHERE session_id = $1 AND user_id::text = $2 AND expires_at > NOW()',
        [sessionId, String(userId)]
      );
      return result.rowCount > 0;
    }
    return localStore.auth_sessions.some(session =>
      session.session_id === sessionId &&
      String(session.user_id) === String(userId) &&
      new Date(session.expires_at).getTime() > Date.now()
    );
  },
  async revokeAuthSession(sessionId, userId) {
    if (isConnected && pool) {
      const result = await pool.query(
        'DELETE FROM auth_sessions WHERE session_id = $1 AND user_id::text = $2',
        [sessionId, String(userId)]
      );
      return result.rowCount > 0;
    }
    const previousLength = localStore.auth_sessions.length;
    localStore.auth_sessions = localStore.auth_sessions.filter(session =>
      session.session_id !== sessionId || String(session.user_id) !== String(userId)
    );
    if (localStore.auth_sessions.length !== previousLength) saveStore();
    return localStore.auth_sessions.length !== previousLength;
  },
  getDatabaseUrl: () => currentDatabaseUrl,
  verifyPassword,
  async setUserPassword(id, password) {
    const hashed = await hashPassword(password);
    await this.updateUser(id, { password: hashed });
    return true;
  },
  async recordKycAudit({ kyc_id, actor_id, actor_email, action, document_key }) {
    const entry = { id: crypto.randomUUID(), kyc_id: String(kyc_id), actor_id: String(actor_id), actor_email, action, document_key: document_key || null, created_at: new Date().toISOString() };
    if (isConnected && pool) {
      await pool.query('INSERT INTO driver_kyc_audit (id, kyc_id, actor_id, actor_email, action, document_key, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)', [entry.id, entry.kyc_id, entry.actor_id, entry.actor_email, entry.action, entry.document_key, entry.created_at]);
    } else {
      localStore.driver_kyc_audit.unshift(entry);
      saveStore();
    }
    return entry;
  },
  getConnectionInfo: () => ({
    ...connectionInfo,
    isConnected,
    lastPingLatency
  }),

  // Allows setting the database URL dynamically at runtime (e.g. from admin panel)
  setDatabaseUrl(newUrl) {
    initPool(newUrl);
    // Also save to .env
    try {
      const envPath = path.join(__dirname, '.env');
      let envContent = '';
      if (fs.existsSync(envPath)) {
        envContent = fs.readFileSync(envPath, 'utf8');
      }
      if (envContent.includes('DATABASE_URL=')) {
        envContent = envContent.replace(/DATABASE_URL=.*/, `DATABASE_URL="${newUrl}"`);
      } else {
        envContent += `\nDATABASE_URL="${newUrl}"\n`;
      }
      fs.writeFileSync(envPath, envContent.trim() + '\n', 'utf8');
    } catch (e) {
      console.error('Failed to update .env:', e.message);
    }
    return this.getConnectionInfo();
  },

  // --- VEHICLES ---
  async getVehicles() {
    if (isConnected && pool) {
      try {
        const res = await pool.query('SELECT * FROM vehicles ORDER BY seats ASC');
        if (res.rows && res.rows.length > 0) return res.rows;
      } catch (e) { }
    }
    return localStore.vehicles;
  },

  async getVehicleById(id) {
    if (isConnected && pool) {
      try {
        const res = await pool.query('SELECT * FROM vehicles WHERE id = $1', [id]);
        if (res.rows.length > 0) return res.rows[0];
      } catch (e) { }
    }
    return localStore.vehicles.find(v => v.id === id);
  },

  async createVehicle(vehData) {
    const id = vehData.id || vehData.name.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 15) + '-' + Math.floor(100 + Math.random() * 900);
    const newVeh = {
      id,
      name: vehData.name,
      category: vehData.category || 'Sedans',
      seats: Number(vehData.seats) || 4,
      ac: vehData.ac !== false,
      rate_per_day: Number(vehData.rate_per_day) || 2500,
      rate_per_km: Number(vehData.rate_per_km) || 14,
      min_km_per_day: Number(vehData.min_km_per_day) || 250,
      driver_allowance_per_day: Number(vehData.driver_allowance_per_day) || 400,
      image: vehData.image || '/etios.jpg',
      reg_number: vehData.reg_number || 'KA01SJ' + Math.floor(1000 + Math.random() * 9000),
      features: Array.isArray(vehData.features) ? vehData.features : ['Air Conditioning', 'Comfort Seating'],
      status: vehData.status || 'AVAILABLE',
      created_at: new Date().toISOString()
    };
    localStore.vehicles.push(newVeh);
    saveStore();

    if (isConnected && pool) {
      try {
        await pool.query(`
          INSERT INTO vehicles (id, name, category, seats, ac, rate_per_day, rate_per_km, min_km_per_day, driver_allowance_per_day, image, reg_number, features, status)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        `, [newVeh.id, newVeh.name, newVeh.category, newVeh.seats, newVeh.ac, newVeh.rate_per_day, newVeh.rate_per_km, newVeh.min_km_per_day, newVeh.driver_allowance_per_day, newVeh.image, newVeh.reg_number, newVeh.features, newVeh.status]);
      } catch (e) {
        console.error('PostgreSQL vehicle insert err:', e.message);
      }
    }
    return newVeh;
  },

  async updateVehicle(id, updates) {
    const vIdx = localStore.vehicles.findIndex(v => v.id === id);
    if (vIdx !== -1) {
      localStore.vehicles[vIdx] = { ...localStore.vehicles[vIdx], ...updates };
      saveStore();
    }
    if (isConnected && pool) {
      try {
        const fields = [];
        const values = [];
        let i = 1;
        for (const [k, v] of Object.entries(updates)) {
          fields.push(`${k} = $${i++}`);
          values.push(v);
        }
        values.push(id);
        await pool.query(`UPDATE vehicles SET ${fields.join(', ')} WHERE id = $${i}`, values);
      } catch (e) {
        console.error('PostgreSQL vehicle update err:', e.message);
      }
    }
    return vIdx !== -1 ? localStore.vehicles[vIdx] : null;
  },

  async deleteVehicle(id) {
    const vIdx = localStore.vehicles.findIndex(v => v.id === id);
    if (vIdx !== -1) {
      localStore.vehicles.splice(vIdx, 1);
      saveStore();
    }
    if (isConnected && pool) {
      try {
        await pool.query('DELETE FROM vehicles WHERE id = $1', [id]);
      } catch (e) {
        console.error('PostgreSQL vehicle delete err:', e.message);
      }
    }
    return true;
  },

  // --- USERS / AUTH ---
  async getUserByEmail(email) {
    if (!email) return null;
    const cleanEmail = email.toLowerCase().trim();
    if (isConnected && pool) {
      const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1 OR phone = $1 OR phone = $2', [cleanEmail, `+91 ${cleanEmail.replace(/\D/g, '').slice(-10)}`]);
      return res.rows[0] || null;
    }
    return localStore.users.find(u => u.email.toLowerCase() === cleanEmail || u.phone === cleanEmail) || null;
  },

  async getUserByPhone(phone) {
    if (!phone) return null;
    const cleanDigits = String(phone).replace(/\D/g, '').slice(-10);
    if (!cleanDigits || cleanDigits.length < 10) return null;
    if (isConnected && pool) {
      const res = await pool.query("SELECT * FROM users WHERE REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g') LIKE '%' || $1 LIMIT 1", [cleanDigits]);
      return res.rows[0] || null;
    }
    return localStore.users.find(u => String(u.phone || '').replace(/\D/g, '').slice(-10) === cleanDigits) || null;
  },

  async getUserById(id) {
    if (!id) return null;
    if (isConnected && pool) {
      const res = await pool.query('SELECT * FROM users WHERE id::text = $1', [String(id)]);
      return res.rows[0] || null;
    }
    return localStore.users.find(u => String(u.id) === String(id)) || null;
  },

  async checkDuplicateKyc({ phone, license_number, vehicle_reg, aadhar_number, excludeDriverId }) {
    const cleanDigits = String(phone || '').replace(/\D/g, '').slice(-10);
    const cleanLic = String(license_number || '').trim().toLowerCase();
    const cleanReg = String(vehicle_reg || '').replace(/\s+/g, '').toUpperCase();
    const cleanAadhaar = String(aadhar_number || '').replace(/\D/g, '').slice(-12);
    const excludeId = excludeDriverId ? String(excludeDriverId) : null;

    if (isConnected && pool) {
      // 1. Check Driving License uniqueness across different drivers
      if (cleanLic && cleanLic !== 'ka-04-pending') {
        const dlCheck = await pool.query(`
          SELECT driver_name, driver_phone FROM driver_kyc 
          WHERE LOWER(license_number) = $1 AND ($2::text IS NULL OR driver_id::text <> $2)
          LIMIT 1
        `, [cleanLic, excludeId]);
        if (dlCheck.rows[0]) {
          return { duplicate: true, field: 'Driving License', message: `Driving License (${cleanLic.toUpperCase()}) is already submitted by driver ${dlCheck.rows[0].driver_name}. A document cannot be submitted twice.` };
        }
      }

      // 2. Check Vehicle Registration uniqueness
      if (cleanReg && cleanReg !== 'KA05AB1234') {
        const regCheck = await pool.query(`
          SELECT driver_name, driver_phone FROM driver_kyc 
          WHERE REPLACE(UPPER(vehicle_reg), ' ', '') = $1 AND ($2::text IS NULL OR driver_id::text <> $2)
          LIMIT 1
        `, [cleanReg, excludeId]);
        if (regCheck.rows[0]) {
          return { duplicate: true, field: 'Vehicle Registration', message: `Vehicle Registration (${cleanReg}) is already submitted by driver ${regCheck.rows[0].driver_name}.` };
        }
      }

      // 3. Check Aadhaar uniqueness
      if (cleanAadhaar && cleanAadhaar.length >= 12 && cleanAadhaar !== '000000000000') {
        const aadharCheck = await pool.query(`
          SELECT driver_name, driver_phone FROM driver_kyc 
          WHERE REPLACE(aadhar_number, ' ', '') LIKE '%' || $1 AND ($2::text IS NULL OR driver_id::text <> $2)
          LIMIT 1
        `, [cleanAadhaar, excludeId]);
        if (aadharCheck.rows[0]) {
          return { duplicate: true, field: 'Aadhaar Number', message: `This Aadhaar number is already submitted by driver ${aadharCheck.rows[0].driver_name}.` };
        }
      }

      // 4. Check Phone Number in KYC
      if (cleanDigits && cleanDigits.length >= 10) {
        const phoneCheck = await pool.query(`
          SELECT driver_name, driver_phone FROM driver_kyc 
          WHERE REGEXP_REPLACE(COALESCE(driver_phone, ''), '\\D', '', 'g') LIKE '%' || $1 AND ($2::text IS NULL OR driver_id::text <> $2)
          LIMIT 1
        `, [cleanDigits, excludeId]);
        if (phoneCheck.rows[0]) {
          return { duplicate: true, field: 'Mobile Phone', message: `This mobile number (${cleanDigits}) already has a submitted KYC dossier. Documents cannot be submitted multiple times.` };
        }
      }
    }

    return { duplicate: false };
  },

  async createUser(userData) {
    const storedPassword = isPasswordHash(userData.password) ? userData.password : await hashPassword(userData.password);
    const newUser = {
      id: userData.id || crypto.randomUUID(),
      email: userData.email.toLowerCase().trim(),
      password: storedPassword,
      name: userData.name,
      phone: userData.phone,
      role: userData.role || 'CUSTOMER',
      assigned_vehicle: userData.assigned_vehicle || null,
      duty_mode: userData.duty_mode || 'OFF_DUTY',
      is_online: false,
      service_area: null,
      status: 'ACTIVE',
      kyc_status: userData.kyc_status || (userData.role === 'DRIVER' ? 'NOT_SUBMITTED' : 'N/A'),
      created_at: new Date().toISOString()
    };

    if (isConnected && pool) {
      await pool.query(`
        INSERT INTO users (id, email, password, name, phone, role, assigned_vehicle, duty_mode, is_online, service_area, status, kyc_status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      `, [newUser.id, newUser.email, newUser.password, newUser.name, newUser.phone, newUser.role, newUser.assigned_vehicle, newUser.duty_mode, newUser.is_online, newUser.service_area, newUser.status, newUser.kyc_status]);
      return newUser;
    }
    localStore.users.push(newUser);
    saveStore();
    return newUser;
  },

  async updateUser(id, updates) {
    const uIdx = localStore.users.findIndex(u => String(u.id) === String(id));
    if (isConnected && pool) {
      const fields = [];
      const values = [];
      let i = 1;
      for (const [k, v] of Object.entries(updates)) {
        if (!/^[a-z_]+$/.test(k)) throw new Error('Invalid user update field.');
        fields.push(`${k} = $${i++}`);
        values.push(v);
      }
      if (!fields.length) return await this.getUserById(id);
      values.push(String(id));
      const result = await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id::text = $${i} RETURNING *`, values);
      return result.rows[0] || null;
    }
    if (uIdx !== -1) {
      localStore.users[uIdx] = { ...localStore.users[uIdx], ...updates };
      saveStore();
    }
    return uIdx !== -1 ? localStore.users[uIdx] : null;
  },

  async getAllUsers() {
    if (isConnected && pool) {
      const res = await pool.query('SELECT id, email, name, phone, role, assigned_vehicle, duty_mode, status, created_at FROM users');
      return res.rows;
    }
    return localStore.users.map(({ password, ...rest }) => rest);
  },

  // --- STAFF & EMPLOYEES ---
  async getEmployees() {
    if (isConnected && pool) {
      const res = await pool.query('SELECT * FROM users WHERE role = $1', ['EMPLOYEE']);
      return res.rows.map(({ password, ...rest }) => ({
        ...rest,
        designation: rest.designation || 'Operations Staff',
        permissions: rest.permissions || ['bookings', 'cancellations', 'drivers', 'duties', 'attendance', 'payroll', 'fleet', 'accounts'],
        salary: rest.salary || 25000
      }));
    }
    return localStore.users.filter(u => u.role === 'EMPLOYEE').map(({ password, ...rest }) => ({
      ...rest,
      designation: rest.designation || 'Operations Staff',
      permissions: rest.permissions || ['bookings', 'cancellations', 'drivers', 'duties', 'attendance', 'payroll', 'fleet', 'accounts'],
      salary: rest.salary || 25000
    }));
  },

  async createEmployee(empData) {
    const storedPassword = isPasswordHash(empData.password) ? empData.password : await hashPassword(empData.password);
    const newEmp = {
      id: crypto.randomUUID(),
      email: empData.email.toLowerCase().trim(),
      password: storedPassword,
      name: empData.name,
      phone: empData.phone || '+91 98450 00000',
      role: 'EMPLOYEE',
      designation: empData.designation || 'Operations Staff',
      permissions: Array.isArray(empData.permissions) ? empData.permissions : ['bookings', 'cancellations', 'drivers', 'duties', 'attendance', 'payroll', 'fleet', 'accounts'],
      salary: Number(empData.salary) || 25000,
      assigned_vehicle: null,
      duty_mode: 'ACTIVE',
      status: 'ACTIVE',
      created_at: new Date().toISOString()
    };

    if (isConnected && pool) {
      await pool.query(`
          INSERT INTO users (id, email, password, name, phone, role, designation, permissions, salary, status)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `, [newEmp.id, newEmp.email, newEmp.password, newEmp.name, newEmp.phone, newEmp.role, newEmp.designation, newEmp.permissions, newEmp.salary, newEmp.status]);
    } else {
      localStore.users.push(newEmp);
      saveStore();
    }
    const { password, ...safeEmp } = newEmp;
    return safeEmp;
  },

  async updateEmployee(id, updates) {
    return this.updateUser(id, updates);
  },

  async deleteEmployee(id) {
    const uIdx = localStore.users.findIndex(u => String(u.id) === String(id) && u.role === 'EMPLOYEE');
    if (uIdx !== -1) {
      localStore.users.splice(uIdx, 1);
      saveStore();
    }
    if (isConnected && pool) {
      try {
        await pool.query('DELETE FROM users WHERE id::text = $1', [String(id)]);
      } catch (e) {
        console.error('PostgreSQL employee delete err:', e.message);
      }
    }
    return true;
  },

  async deleteDriver(id) {
    const uIdx = localStore.users.findIndex(u => String(u.id) === String(id) && u.role === 'DRIVER');
    if (uIdx !== -1) {
      localStore.users.splice(uIdx, 1);
      localStore.driver_kyc = localStore.driver_kyc.filter(k => String(k.driver_id) !== String(id));
      saveStore();
    }
    if (isConnected && pool) {
      try {
        await pool.query('DELETE FROM users WHERE id::text = $1', [String(id)]);
        await pool.query('DELETE FROM driver_kyc WHERE driver_id::text = $1', [String(id)]);
      } catch (e) {
        console.error('PostgreSQL driver delete err:', e.message);
      }
    }
    return true;
  },

  async getDrivers() {
    let driverUsers = [];
    if (isConnected && pool) {
      const res = await pool.query('SELECT * FROM users WHERE role = $1', ['DRIVER']);
      driverUsers = res.rows;
    } else {
      driverUsers = localStore.users.filter(u => u.role === 'DRIVER');
    }

    const allKyc = await this.getAllKycRequests({ lite: true });

    return driverUsers.map(u => {
      const uDigits = String(u.phone || '').replace(/\D/g, '').slice(-10);
      const kyc = allKyc.find(k =>
        String(k.driver_id) === String(u.id) ||
        (u.email && k.driver_email && String(k.driver_email).toLowerCase() === String(u.email).toLowerCase()) ||
        (uDigits.length >= 10 && String(k.driver_phone || '').replace(/\D/g, '').slice(-10) === uDigits)
      );
      return {
        id: u.id,
        _id: u.id,
        name: u.name,
        phone: u.phone,
        email: u.email,
        driverMode: u.duty_mode || kyc?.vehicle_details?.duty_mode || 'OFF_DUTY',
        isOnline: Boolean(u.is_online),
        serviceArea: u.service_area || '',
        status: u.status || 'AVAILABLE',
        assignedVehicleReg: u.assigned_vehicle || kyc?.assigned_vehicle_reg || kyc?.vehicle_reg || 'Not Assigned',
        rating: 4.9,
        experienceYears: kyc?.experience_years ? Number(kyc.experience_years) : 0,
        kycStatus: kyc?.kyc_status || u.kyc_status || 'NOT_SUBMITTED',
        monthlySalarySettings: { baseSalary: 0, perKmRate: 0, perDutyAllowance: 0, overtimeHourly: 0 }
      };
    });
  },

  // --- DRIVER KYC & ONBOARDING ---
  async submitKyc(kycData) {
    const kycDriverId = kycData.driver_id || crypto.randomUUID();
    const liveFace = kycData.live_face_photo_url || kycData.face_document?.data || kycData.face_document?.data_url || kycData.documents?.passport_photo?.data || kycData.documents?.passport_photo?.data_url || null;
    const licenseDoc = kycData.license_doc_url || kycData.documents?.dl?.data || kycData.documents?.dl?.data_url || null;
    const newKyc = {
      id: kycData.id || crypto.randomUUID(),
      driver_id: kycDriverId,
      driver_name: kycData.driver_name,
      driver_phone: kycData.driver_phone,
      driver_email: kycData.driver_email || `driver.${String(kycData.driver_phone || '').replace(/\D/g, '')}@sjttravels.com`,
      license_number: kycData.license_number || '',
      badge_number: kycData.badge_number || '',
      aadhar_number: kycData.aadhar_number || '',
      pan_number: kycData.pan_number || '',
      vehicle_preference: kycData.vehicle_preference || 'Sedans (Toyota Etios)',
      experience_years: parseInt(kycData.experience_years, 10) || 3,
      address: kycData.address || '',
      vehicle_reg: kycData.vehicle_reg || '',
      vehicle_type: kycData.vehicle_type || kycData.vehicle_preference || '',
      vehicle_details: kycData.vehicle_details || {},
      documents: kycData.documents || {},
      face_document: kycData.face_document || null,
      license_doc_url: licenseDoc,
      license_back_doc_url: kycData.license_back_doc_url || null,
      aadhar_doc_url: kycData.aadhar_doc_url || null,
      aadhar_back_doc_url: kycData.aadhar_back_doc_url || null,
      psv_badge_doc_url: kycData.psv_badge_doc_url || null,
      police_verification_url: kycData.police_verification_url || null,
      medical_fitness_doc_url: kycData.medical_fitness_doc_url || null,
      live_face_photo_url: liveFace,
      face_match_score: kycData.face_match_score || null,
      face_verified: Boolean(kycData.face_verified),
      govt_verified: Boolean(kycData.govt_verified),
      rto_dl_status: kycData.rto_dl_status || 'NOT_VERIFIED',
      uidai_aadhar_status: kycData.uidai_aadhar_status || 'NOT_VERIFIED',
      police_clearance_status: kycData.police_clearance_status || 'NOT_VERIFIED',
      kyc_status: kycData.preserveApprovedStatus ? 'APPROVED' : 'PENDING',
      rejection_reason: null,
      assigned_vehicle_reg: kycData.preserveApprovedStatus ? (kycData.vehicle_reg || null) : null,
      submitted_at: new Date().toISOString(),
      verified_at: kycData.preserveApprovedStatus ? new Date().toISOString() : null
    };

    if (isConnected && pool) {
      const jsonColumns = ['vehicle_details', 'documents', 'face_document'];
      const columns = ['driver_name', 'driver_phone', 'driver_email', 'license_number', 'badge_number', 'aadhar_number', 'pan_number', 'vehicle_preference', 'experience_years', 'address', 'vehicle_reg', 'vehicle_type', 'vehicle_details', 'documents', 'face_document', 'license_doc_url', 'license_back_doc_url', 'aadhar_doc_url', 'aadhar_back_doc_url', 'psv_badge_doc_url', 'police_verification_url', 'medical_fitness_doc_url', 'live_face_photo_url', 'face_match_score', 'face_verified', 'govt_verified', 'rto_dl_status', 'uidai_aadhar_status', 'police_clearance_status', 'kyc_status', 'rejection_reason', 'assigned_vehicle_reg', 'reviewed_by', 'submitted_at', 'verified_at'];
      const values = columns.map(column => jsonColumns.includes(column) ? JSON.stringify(newKyc[column]) : newKyc[column]);
      const phoneDigits = String(newKyc.driver_phone || '').replace(/\D/g, '').slice(-10);
      const existing = await pool.query(
        `SELECT * FROM driver_kyc
         WHERE driver_id::text = $1 OR LOWER(driver_email) = LOWER($2)
            OR ($3 <> '' AND REGEXP_REPLACE(COALESCE(driver_phone, ''), '\\D', '', 'g') LIKE '%' || $3)
         ORDER BY submitted_at DESC LIMIT 1`,
        [String(newKyc.driver_id), newKyc.driver_email, phoneDigits]
      );
      if (existing.rows[0]) {
        const oldRow = existing.rows[0];
        newKyc.id = oldRow.id;
        newKyc.documents = { ...(oldRow.documents && typeof oldRow.documents === 'object' ? oldRow.documents : {}), ...(newKyc.documents || {}) };
        newKyc.vehicle_details = { ...(oldRow.vehicle_details && typeof oldRow.vehicle_details === 'object' ? oldRow.vehicle_details : {}), ...(newKyc.vehicle_details || {}) };
        if (!newKyc.license_number) newKyc.license_number = oldRow.license_number || '';
        if (!newKyc.aadhar_number) newKyc.aadhar_number = oldRow.aadhar_number || '';
        if (!newKyc.pan_number) newKyc.pan_number = oldRow.pan_number || '';
        if (!newKyc.address) newKyc.address = oldRow.address || '';
        if (!newKyc.vehicle_reg) newKyc.vehicle_reg = oldRow.vehicle_reg || '';
        if (!newKyc.face_document) newKyc.face_document = oldRow.face_document || null;
        if (!newKyc.live_face_photo_url) newKyc.live_face_photo_url = oldRow.live_face_photo_url || null;
        if (!newKyc.license_doc_url) newKyc.license_doc_url = oldRow.license_doc_url || null;
        if (kycData.preserveApprovedStatus && oldRow.assigned_vehicle_reg) {
          newKyc.assigned_vehicle_reg = oldRow.assigned_vehicle_reg;
        }
        const mergedValues = columns.map(column => jsonColumns.includes(column) ? JSON.stringify(newKyc[column]) : newKyc[column]);
        const assignments = columns.map((column, index) => `${column} = $${index + 1}${jsonColumns.includes(column) ? '::jsonb' : ''}`).join(', ');
        const result = await pool.query(`UPDATE driver_kyc SET ${assignments} WHERE id::text = $${columns.length + 1} RETURNING *`, [...mergedValues, String(newKyc.id)]);
        return result.rows[0] || newKyc;
      }
      const result = await pool.query(`INSERT INTO driver_kyc (id, driver_id, ${columns.join(', ')}) VALUES ($1, $2, ${columns.map((column, index) => `$${index + 3}${jsonColumns.includes(column) ? '::jsonb' : ''}`).join(', ')}) RETURNING *`, [newKyc.id, newKyc.driver_id, ...values]);
      return result.rows[0] || newKyc;
    }
    const existingIdx = localStore.driver_kyc.findIndex(k => String(k.driver_id) === String(newKyc.driver_id) || k.driver_email === newKyc.driver_email);
    if (existingIdx !== -1) {
      localStore.driver_kyc[existingIdx] = { ...localStore.driver_kyc[existingIdx], ...newKyc, id: localStore.driver_kyc[existingIdx].id };
      saveStore();
      return localStore.driver_kyc[existingIdx];
    }
    localStore.driver_kyc.push(newKyc);
    saveStore();
    return newKyc;
  },

  async getKycByDriverId(driverId, extra = {}) {
    if (!driverId && !extra?.email && !extra?.phone) return null;
    const cleanId = String(driverId || '').trim();
    const cleanEmail = String(extra?.email || '').trim().toLowerCase();
    const phoneDigits = String(extra?.phone || (/\d{10}$/.test(cleanId) ? cleanId : '')).replace(/\D/g, '').slice(-10);
    if (isConnected && pool) {
      const res = await pool.query(
        `SELECT * FROM driver_kyc
         WHERE ($1 <> '' AND (driver_id::text = $1 OR id::text = $1 OR LOWER(driver_email) = LOWER($1) OR LOWER(driver_name) = LOWER($1)))
            OR ($2 <> '' AND LOWER(driver_email) = $2)
            OR ($3 <> '' AND REGEXP_REPLACE(COALESCE(driver_phone, ''), '\\D', '', 'g') LIKE '%' || $3)
         ORDER BY submitted_at DESC LIMIT 1`,
        [cleanId, cleanEmail, phoneDigits]
      );
      if (res.rows && res.rows[0]) return res.rows[0];
    }
    return localStore.driver_kyc.find(k => {
      const kPhone = String(k.driver_phone || '').replace(/\D/g, '').slice(-10);
      return (
        (cleanId && (String(k.driver_id) === cleanId || String(k.id) === cleanId || String(k.driver_email || '').toLowerCase() === cleanId.toLowerCase() || String(k.driver_name || '').toLowerCase() === cleanId.toLowerCase())) ||
        (cleanEmail && String(k.driver_email || '').toLowerCase() === cleanEmail) ||
        (phoneDigits && kPhone === phoneDigits)
      );
    }) || null;
  },

  async getAllKycRequests({ lite = false } = {}) {
    if (isConnected && pool) {
      if (lite) {
        const res = await pool.query(`
          SELECT
            id, driver_id, driver_name, driver_phone, driver_email,
            license_number, badge_number, aadhar_number, pan_number,
            vehicle_preference, experience_years, address, vehicle_reg, vehicle_type,
            vehicle_details, face_verified, govt_verified, rto_dl_status,
            uidai_aadhar_status, police_clearance_status, kyc_status, rejection_reason,
            assigned_vehicle_reg, reviewed_by, submitted_at, verified_at,
            (COALESCE(live_face_photo_url, '') <> '') AS has_face_photo,
            (COALESCE(license_doc_url, '') <> '') AS has_license_doc,
            CASE
              WHEN jsonb_typeof(documents) = 'object' AND documents <> '{}'::jsonb THEN (
                SELECT jsonb_object_agg(
                  k,
                  jsonb_build_object(
                    'file_name', v->>'file_name',
                    'status', v->>'status',
                    'expires_at', v->>'expires_at',
                    'storage_key', v->>'storage_key',
                    'has_data', (v ? 'data' OR v ? 'data_url' OR v ? 'storage_key')
                  )
                )
                FROM jsonb_each(documents) AS t(k, v)
              )
              ELSE '{}'::jsonb
            END AS documents,
            CASE
              WHEN face_document IS NOT NULL AND jsonb_typeof(face_document) = 'object' THEN
                jsonb_build_object(
                  'file_name', face_document->>'file_name',
                  'status', face_document->>'status',
                  'storage_key', face_document->>'storage_key',
                  'has_data', (face_document ? 'data' OR face_document ? 'data_url' OR face_document ? 'storage_key')
                )
              ELSE NULL
            END AS face_document
          FROM driver_kyc
          ORDER BY submitted_at DESC
        `);
        return res.rows;
      }
      const res = await pool.query('SELECT * FROM driver_kyc ORDER BY submitted_at DESC');
      return res.rows;
    }
    return [...localStore.driver_kyc].sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
  },

  async getKycDocumentData(kycId, docKey) {
    let rec = null;
    if (isConnected && pool) {
      const res = await pool.query('SELECT id, documents, face_document, live_face_photo_url, license_doc_url FROM driver_kyc WHERE id::text = $1 OR driver_id::text = $1 LIMIT 1', [String(kycId)]);
      rec = res.rows[0] || null;
    } else {
      rec = localStore.driver_kyc.find(k => String(k.id) === String(kycId) || String(k.driver_id) === String(kycId)) || null;
    }
    if (!rec) return null;
    if (docKey === 'face' || docKey === 'passport_photo') {
      const item = rec.face_document?.data || rec.face_document?.data_url ? rec.face_document : (rec.documents?.passport_photo || rec.face_document);
      const url = item?.data || item?.data_url || rec.live_face_photo_url || null;
      return { data: url, file_name: item?.file_name || 'passport_photo.jpg', storage_key: item?.storage_key || null, status: item?.status || 'PENDING' };
    }
    const item = rec.documents?.[docKey];
    if (!item && docKey === 'dl' && rec.license_doc_url) {
      return { data: rec.license_doc_url, file_name: 'driving_license.jpg', storage_key: null, status: 'PENDING' };
    }
    if (!item) return null;
    return {
      data: item.data || item.data_url || (docKey === 'dl' ? rec.license_doc_url : null) || null,
      file_name: item.file_name || `${docKey}.jpg`,
      storage_key: item.storage_key || null,
      status: item.status || 'PENDING'
    };
  },

  async reviewKyc(kycId, { action, assigned_vehicle_reg, rejection_reason, reviewed_by, login_id, password }) {
    const isApproved = action === 'APPROVE';
    const updates = {
      kyc_status: isApproved ? 'APPROVED' : 'REJECTED',
      assigned_vehicle_reg: isApproved ? assigned_vehicle_reg : null,
      rejection_reason: isApproved ? null : (rejection_reason || 'Document verification failed. Please re-upload clear copies.'),
      reviewed_by,
      verified_at: new Date().toISOString()
    };

    let updatedKyc = null;
    let createdCredentials = null;

    if (isConnected && pool) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Load existing record to get existing documents & face_document
        const existingRes = await client.query('SELECT * FROM driver_kyc WHERE id::text = $1 OR driver_id::text = $1 LIMIT 1', [String(kycId)]);
        const existingKyc = existingRes.rows[0];

        let docs = existingKyc?.documents || {};
        let faceDoc = existingKyc?.face_document || {};
        if (isApproved) {
          for (const key of Object.keys(docs)) {
            if (docs[key] && typeof docs[key] === 'object') {
              docs[key].status = 'APPROVED';
            }
          }
          if (faceDoc && typeof faceDoc === 'object') {
            faceDoc.status = 'APPROVED';
          }
        }

        const result = await client.query(`
          UPDATE driver_kyc 
          SET kyc_status = $1, assigned_vehicle_reg = $2, rejection_reason = $3, verified_at = $4, reviewed_by = $5,
              documents = $6::jsonb, face_document = $7::jsonb
          WHERE id::text = $8 OR driver_id::text = $8
          RETURNING *
        `, [
          updates.kyc_status,
          updates.assigned_vehicle_reg || existingKyc?.assigned_vehicle_reg || existingKyc?.vehicle_reg || null,
          updates.rejection_reason,
          updates.verified_at,
          reviewed_by,
          JSON.stringify(docs),
          JSON.stringify(faceDoc),
          String(kycId)
        ]);
        updatedKyc = result.rows[0];

        if (updatedKyc && !isApproved) {
          const rejectDigits = String(updatedKyc.driver_phone || '').replace(/\D/g, '').slice(-10);
          await client.query(
            `UPDATE users SET kyc_status = 'REJECTED' WHERE id::text = $1 OR ($2 <> '' AND REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g') LIKE '%' || $2)`,
            [String(updatedKyc.driver_id || ''), rejectDigits]
          );
        }

        if (updatedKyc && isApproved) {
          const finalLoginEmail = String(login_id || updatedKyc.driver_email || `driver.${String(updatedKyc.driver_phone || '').replace(/\D/g, '')}@sjttravels.com`).toLowerCase().trim();
          const explicitPassword = String(password || '').trim();
          const rawPassword = explicitPassword || 'driver123';
          const hashedPassword = await hashPassword(rawPassword);
          const phoneDigits = String(updatedKyc.driver_phone || '').replace(/\D/g, '').slice(-10);

          // Check if user already exists (by id, email, or phone digits)
          const existingUserRes = await client.query(
            `SELECT * FROM users WHERE id::text = $1 OR LOWER(email) = $2 OR ($3 <> '' AND REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g') LIKE '%' || $3) LIMIT 1`,
            [String(updatedKyc.driver_id || ''), finalLoginEmail, phoneDigits]
          );

          const finalVehicleReg = updatedKyc.assigned_vehicle_reg || updatedKyc.vehicle_reg || null;
          if (existingUserRes.rows[0]) {
            const u = existingUserRes.rows[0];
            const uId = u.id;
            // Keep driver's own password created at signup unless admin explicitly passed a new password
            const finalPassword = explicitPassword ? hashedPassword : u.password;
            await client.query(`
              UPDATE users 
              SET email = $1, password = $2, name = $3, phone = $4, assigned_vehicle = $5, role = 'DRIVER', status = 'ACTIVE', kyc_status = 'APPROVED'
              WHERE id = $6
            `, [finalLoginEmail, finalPassword, updatedKyc.driver_name, updatedKyc.driver_phone, finalVehicleReg, uId]);
            await client.query('UPDATE driver_kyc SET driver_id = $1 WHERE id = $2', [uId, updatedKyc.id]);
            updatedKyc.driver_id = uId;
          } else {
            const newDriverUserId = /^[0-9a-f-]{36}$/i.test(String(updatedKyc.driver_id || '')) ? updatedKyc.driver_id : crypto.randomUUID();
            await client.query(`
              INSERT INTO users (id, email, password, name, phone, role, assigned_vehicle, duty_mode, is_online, status, kyc_status)
              VALUES ($1, $2, $3, $4, $5, 'DRIVER', $6, $7, FALSE, 'ACTIVE', 'APPROVED')
            `, [newDriverUserId, finalLoginEmail, hashedPassword, updatedKyc.driver_name, updatedKyc.driver_phone, finalVehicleReg, updatedKyc.vehicle_details?.duty_mode || 'COMPANY_DUTY']);
            await client.query('UPDATE driver_kyc SET driver_id = $1 WHERE id = $2', [newDriverUserId, updatedKyc.id]);
            updatedKyc.driver_id = newDriverUserId;
          }

          createdCredentials = {
            login_id: finalLoginEmail,
            phone: updatedKyc.driver_phone,
            password: explicitPassword || '(Driver Signup Password / PIN)',
            name: updatedKyc.driver_name,
            assigned_vehicle: finalVehicleReg
          };
        }
        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK').catch(() => { });
        throw e;
      } finally {
        client.release();
      }
    }

    const kIndex = localStore.driver_kyc.findIndex(k => String(k.id) === String(kycId) || String(k.driver_id) === String(kycId));
    if (kIndex !== -1) {
      localStore.driver_kyc[kIndex] = { ...localStore.driver_kyc[kIndex], ...updates };
      if (!updatedKyc) updatedKyc = localStore.driver_kyc[kIndex];
    }
    if (isApproved && updatedKyc) {
      const finalLoginEmail = String(login_id || updatedKyc.driver_email || `driver.${String(updatedKyc.driver_phone || '').replace(/\D/g, '')}@sjttravels.com`).toLowerCase().trim();
      const rawPassword = String(password || 'driver123').trim();
      const uIndex = localStore.users.findIndex(u => String(u.id) === String(updatedKyc.driver_id) || u.email.toLowerCase() === finalLoginEmail);
      if (uIndex !== -1) {
        localStore.users[uIndex].assigned_vehicle = updatedKyc.assigned_vehicle_reg;
        localStore.users[uIndex].status = 'ACTIVE';
        localStore.users[uIndex].role = 'DRIVER';
        localStore.users[uIndex].email = finalLoginEmail;
      } else {
        localStore.users.push({
          id: updatedKyc.driver_id || crypto.randomUUID(),
          email: finalLoginEmail,
          password: await hashPassword(rawPassword),
          name: updatedKyc.driver_name,
          phone: updatedKyc.driver_phone,
          role: 'DRIVER',
          assigned_vehicle: updatedKyc.assigned_vehicle_reg,
          duty_mode: 'OFF_DUTY',
          is_online: false,
          status: 'ACTIVE',
          created_at: new Date().toISOString()
        });
      }
      if (!createdCredentials) {
        createdCredentials = {
          login_id: finalLoginEmail,
          password: rawPassword,
          name: updatedKyc.driver_name,
          phone: updatedKyc.driver_phone,
          assigned_vehicle: updatedKyc.assigned_vehicle_reg
        };
      }
    }
    saveStore();
    return { kyc: updatedKyc, credentials: createdCredentials };
  },

  async reviewKycDocument(kycId, { document_key, action, rejection_reason, reviewed_by }) {
    const record = await this.getKycById(kycId);
    if (!record) return null;
    const face = document_key === 'face';
    const collection = face ? 'face_document' : 'documents';
    const item = face ? record.face_document : (record.documents || {})[document_key];
    if (!item || (!item.storage_key && !item.data && !item.data_url && !item.url)) return null;
    const reviewed = { ...item, status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED', rejection_reason: action === 'REJECT' ? (rejection_reason || 'Please upload a clearer document.') : null, reviewed_at: new Date().toISOString(), reviewed_by };
    const updated = face ? { ...record, face_document: reviewed } : { ...record, documents: { ...(record.documents || {}), [document_key]: reviewed } };
    if (isConnected && pool) {
      const column = face ? 'face_document' : 'documents';
      const json = face ? JSON.stringify(reviewed) : JSON.stringify(updated.documents);
      const status = action === 'REJECT' ? 'REJECTED' : 'PENDING';
      const reason = action === 'REJECT' ? (rejection_reason || 'Please upload a clearer document.') : null;
      const result = await pool.query(`UPDATE driver_kyc SET ${column} = $1::jsonb, kyc_status = $2, rejection_reason = $3 WHERE id::text = $4 RETURNING *`, [json, status, reason, String(kycId)]);
      return result.rows[0] || updated;
    }
    const index = localStore.driver_kyc.findIndex(k => String(k.id) === String(kycId));
    if (index >= 0) { localStore.driver_kyc[index] = updated; saveStore(); }
    return updated;
  },

  async adminUpdateKycAndDocs(kycId, payload = {}) {
    if (isConnected && pool) {
      const existingRes = await pool.query('SELECT * FROM driver_kyc WHERE id::text = $1 OR driver_id::text = $1 LIMIT 1', [String(kycId)]);
      const existing = existingRes.rows[0];
      if (!existing) return null;

      const baseDocs = payload.replace_all_documents ? {} : ((existing.documents && typeof existing.documents === 'object') ? { ...existing.documents } : {});
      const incomingDocs = (payload.documents && typeof payload.documents === 'object') ? payload.documents : {};
      const nextDocs = { ...baseDocs };
      for (const [k, v] of Object.entries(incomingDocs)) {
        if (v && typeof v === 'object') {
          nextDocs[k] = {
            ...v,
            file_name: v.file_name || v.name || `${k}.jpg`,
            status: existing.kyc_status === 'APPROVED' ? 'APPROVED' : (v.status || 'PENDING')
          };
        }
      }
      let nextFace = payload.replace_all_documents ? null : (existing.face_document || null);
      if (payload.face_document && typeof payload.face_document === 'object') {
        nextFace = { ...payload.face_document, status: existing.kyc_status === 'APPROVED' ? 'APPROVED' : (payload.face_document.status || 'PENDING') };
        if (!nextDocs.passport_photo) nextDocs.passport_photo = nextFace;
      } else if (incomingDocs.passport_photo) {
        nextFace = nextDocs.passport_photo;
      }

      const nextLiveFaceUrl = nextFace?.data || nextFace?.data_url || nextDocs.passport_photo?.data || nextDocs.passport_photo?.data_url || (payload.replace_all_documents ? null : existing.live_face_photo_url);
      const nextLicenseUrl = nextDocs.dl?.data || nextDocs.dl?.data_url || (payload.replace_all_documents ? null : existing.license_doc_url);
      const nextVehicleDetails = {
        ...(existing.vehicle_details && typeof existing.vehicle_details === 'object' ? existing.vehicle_details : {}),
        ...(payload.vehicle_details && typeof payload.vehicle_details === 'object' ? payload.vehicle_details : {}),
        ...(payload.father_name !== undefined ? { father_name: payload.father_name } : {}),
        ...(payload.dob !== undefined ? { dob: payload.dob } : {}),
        ...(payload.education !== undefined ? { education: payload.education } : {}),
        ...(payload.vehicle_model !== undefined ? { vehicle_model: payload.vehicle_model, make_model: payload.vehicle_model } : {}),
        ...(payload.vehicle_reg !== undefined ? { reg: payload.vehicle_reg } : {})
      };

      const nextName = payload.driver_name !== undefined && String(payload.driver_name).trim() ? String(payload.driver_name).trim() : existing.driver_name;
      const nextPhone = payload.driver_phone !== undefined && String(payload.driver_phone).trim() ? String(payload.driver_phone).trim() : existing.driver_phone;
      const nextLic = payload.license_number !== undefined ? String(payload.license_number).trim() : existing.license_number;
      const nextAadhaar = payload.aadhar_number !== undefined ? String(payload.aadhar_number).trim() : (payload.aadhaar_number !== undefined ? String(payload.aadhaar_number).trim() : existing.aadhar_number);
      const nextPan = payload.pan_number !== undefined ? String(payload.pan_number).trim() : existing.pan_number;
      const nextVehReg = payload.vehicle_reg !== undefined && String(payload.vehicle_reg).trim() ? String(payload.vehicle_reg).trim().toUpperCase() : existing.vehicle_reg;
      const nextExp = payload.experience_years !== undefined && payload.experience_years !== '' ? Number(payload.experience_years) : existing.experience_years;
      const nextAddress = payload.address !== undefined ? String(payload.address).trim() : existing.address;

      const upd = await pool.query(`
        UPDATE driver_kyc SET
          driver_name = $1, driver_phone = $2, license_number = $3, aadhar_number = $4, pan_number = $5,
          vehicle_reg = $6, assigned_vehicle_reg = CASE WHEN kyc_status = 'APPROVED' THEN COALESCE(NULLIF($6, ''), assigned_vehicle_reg) ELSE assigned_vehicle_reg END,
          experience_years = $7, address = $8, vehicle_details = $9::jsonb,
          documents = $10::jsonb, face_document = $11::jsonb, live_face_photo_url = $12, license_doc_url = $13,
          submitted_at = NOW()
        WHERE id = $14
        RETURNING *
      `, [
        nextName, nextPhone, nextLic, nextAadhaar, nextPan, nextVehReg,
        Number.isFinite(nextExp) ? nextExp : (existing.experience_years || 0), nextAddress,
        JSON.stringify(nextVehicleDetails), JSON.stringify(nextDocs),
        nextFace ? JSON.stringify(nextFace) : null, nextLiveFaceUrl, nextLicenseUrl, existing.id
      ]);

      if (existing.driver_id) {
        await pool.query(
          `UPDATE users SET name = COALESCE(NULLIF($1, ''), name), phone = COALESCE(NULLIF($2, ''), phone), assigned_vehicle = COALESCE(NULLIF($3, ''), assigned_vehicle) WHERE id::text = $4`,
          [nextName, nextPhone, nextVehReg, String(existing.driver_id)]
        ).catch(() => {});
      }
      return upd.rows[0] || null;
    }
    return null;
  },

  async getKycById(kycId) {
    if (isConnected && pool) {
      const result = await pool.query('SELECT * FROM driver_kyc WHERE id::text = $1 OR driver_id::text = $1 LIMIT 1', [String(kycId)]);
      return result.rows[0] || null;
    }
    return localStore.driver_kyc.find(k => String(k.id) === String(kycId) || String(k.driver_id) === String(kycId)) || null;
  },

  async updateKycOnboardingFee({ kyc_id, driver_id, driver_email, driver_phone, duty_mode, amount_rupees, razorpay_order_id, razorpay_payment_id }) {
    const phoneDigits = String(driver_phone || '').replace(/\D/g, '').slice(-10);
    const cleanEmail = String(driver_email || '').trim().toLowerCase();
    const cleanKycId = String(kyc_id || '').trim();
    const cleanDriverId = String(driver_id || '').trim();
    const paidAt = new Date().toISOString();
    const normalizedMode = String(duty_mode || '').toUpperCase() === 'REGULAR' || String(duty_mode || '').toUpperCase() === 'DAILY_TRIPS'
      ? 'REGULAR'
      : 'COMPANY_DUTY';
    const feeAmount = Number(amount_rupees) > 0 ? Number(amount_rupees) : (normalizedMode === 'REGULAR' ? 499 : 199);

    const buildFeeFields = (oldVd = {}) => ({
      ...oldVd,
      duty_mode: oldVd.duty_mode || normalizedMode,
      onboarding_fee_paid: true,
      onboarding_fee_status: 'PAID',
      onboarding_fee_amount: feeAmount,
      onboarding_fee_duty_mode: normalizedMode,
      razorpay_order_id: String(razorpay_order_id || ''),
      razorpay_payment_id: String(razorpay_payment_id || ''),
      razorpay_signature_verified: true,
      onboarding_fee_paid_at: paidAt
    });

    if (isConnected && pool) {
      const existing = await pool.query(
        `SELECT * FROM driver_kyc
         WHERE ($1 <> '' AND (id::text = $1 OR driver_id::text = $1))
            OR ($2 <> '' AND driver_id::text = $2)
            OR ($3 <> '' AND LOWER(driver_email) = $3)
            OR ($4 <> '' AND REGEXP_REPLACE(COALESCE(driver_phone, ''), '\\D', '', 'g') LIKE '%' || $4)
         ORDER BY submitted_at DESC LIMIT 1`,
        [cleanKycId, cleanDriverId, cleanEmail, phoneDigits]
      );
      if (!existing.rows[0]) return null;
      const row = existing.rows[0];
      const nextVd = buildFeeFields(row.vehicle_details && typeof row.vehicle_details === 'object' ? row.vehicle_details : {});
      const upd = await pool.query(
        'UPDATE driver_kyc SET vehicle_details = $1::jsonb WHERE id = $2 RETURNING *',
        [JSON.stringify(nextVd), row.id]
      );
      return upd.rows[0] || null;
    }

    const idx = localStore.driver_kyc.findIndex(k => {
      const kDigits = String(k.driver_phone || '').replace(/\D/g, '').slice(-10);
      return (
        (cleanKycId && (String(k.id) === cleanKycId || String(k.driver_id) === cleanKycId)) ||
        (cleanDriverId && String(k.driver_id) === cleanDriverId) ||
        (cleanEmail && String(k.driver_email || '').toLowerCase() === cleanEmail) ||
        (phoneDigits.length >= 10 && kDigits === phoneDigits)
      );
    });
    if (idx === -1) return null;
    const oldRow = localStore.driver_kyc[idx];
    const nextVd = buildFeeFields(oldRow.vehicle_details || {});
    localStore.driver_kyc[idx] = { ...oldRow, vehicle_details: nextVd };
    saveStore();
    return localStore.driver_kyc[idx];
  },

  async deleteKyc(kycId) {
    if (isConnected && pool) {
      const result = await pool.query('DELETE FROM driver_kyc WHERE id::text = $1 OR driver_id::text = $1 RETURNING id, driver_name', [String(kycId)]);
      return result.rows[0] || null;
    }
    const idx = localStore.driver_kyc.findIndex(k => String(k.id) === String(kycId) || String(k.driver_id) === String(kycId));
    if (idx >= 0) {
      const [removed] = localStore.driver_kyc.splice(idx, 1);
      saveStore();
      return removed;
    }
    return null;
  },

  // --- BOOKINGS ---
  async getBookings(filters = {}) {
    if (isConnected && pool) {
      let sql = 'SELECT * FROM bookings WHERE 1=1';
      const params = [];
      let i = 1;
      if (filters.customer_email) {
        sql += ` AND LOWER(customer_email) = $${i++}`;
        params.push(filters.customer_email.toLowerCase());
      }
      if (filters.assigned_driver_id) {
        sql += ` AND assigned_driver_id::text = $${i++}`;
        params.push(String(filters.assigned_driver_id));
      }
      sql += ' ORDER BY created_at DESC';
      const res = await pool.query(sql, params);
      return res.rows;
    }

    let bookingsList = [...localStore.bookings].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    if (filters.customer_email) {
      bookingsList = bookingsList.filter(b => (b.customer_email || '').toLowerCase() === filters.customer_email.toLowerCase());
    }
    if (filters.assigned_driver_id) {
      bookingsList = bookingsList.filter(b => String(b.assigned_driver_id) === String(filters.assigned_driver_id));
    }
    return bookingsList;
  },

  async createBooking(bookingData) {
    const bookingCode = `SJT-${Math.floor(100000 + Math.random() * 900000)}`;
    const newBooking = {
      id: bookingData.id || crypto.randomUUID(),
      booking_code: bookingCode,
      customer_name: bookingData.customer_name,
      customer_phone: bookingData.customer_phone,
      customer_email: bookingData.customer_email || null,
      trip_type: bookingData.trip_type || 'Outstation',
      pickup: bookingData.pickup || bookingData.pickup_location || bookingData.pickupLocation || 'Bangalore',
      destination: bookingData.destination || bookingData.destination_location || bookingData.drop_location || bookingData.destinationLocation || 'Kempegowda International Airport (BLR)',
      journey_date: bookingData.journey_date || bookingData.journeyDate || new Date().toISOString().slice(0, 10),
      return_date: bookingData.return_date || null,
      journey_time: bookingData.journey_time || '06:00 AM',
      passengers: parseInt(bookingData.passengers, 10) || 1,
      vehicle_id: bookingData.vehicle_id || null,
      vehicle_name: bookingData.vehicle_name || 'Toyota Etios / Sedan',
      vehicle_reg: bookingData.vehicle_reg || null,
      quoted_amount: Number(bookingData.quoted_amount) || 2500,
      advance_paid: Number(bookingData.advance_paid) || 0,
      balance_amount: (Number(bookingData.quoted_amount) || 2500) - (Number(bookingData.advance_paid) || 0),
      payment_method: bookingData.payment_method || 'UPI / Cash',
      payment_status: Number(bookingData.advance_paid) > 0 ? 'PARTIAL' : 'PENDING',
      status: 'CONFIRMED',
      assigned_driver_id: bookingData.assigned_driver_id || null,
      assigned_driver_name: bookingData.assigned_driver_name || null,
      assigned_driver_phone: bookingData.assigned_driver_phone || null,
      start_otp: bookingData.start_otp || Math.floor(1000 + Math.random() * 9000).toString(),
      notes: bookingData.notes || '',
      created_at: new Date().toISOString()
    };

    // ATOMIC TRANSACTION: Guarantees booking creation and advance ledger entry succeed or fail as one unit
    if (isConnected && pool) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Idempotency: Check if booking_code already exists to prevent duplicates
        const existing = await client.query('SELECT * FROM bookings WHERE booking_code = $1', [newBooking.booking_code]);
        if (existing.rows.length > 0) {
          await client.query('ROLLBACK');
          return existing.rows[0];
        }

        // 1. Insert booking row
        await client.query(`
          INSERT INTO bookings (
            id, booking_code, customer_name, customer_phone, customer_email, trip_type,
            pickup, destination, journey_date, return_date, journey_time, passengers, vehicle_id,
            vehicle_name, vehicle_reg, quoted_amount, advance_paid, balance_amount,
            payment_method, payment_status, status, assigned_driver_id, assigned_driver_name,
            assigned_driver_phone, notes, start_otp, created_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27
          )
        `, [
          newBooking.id, newBooking.booking_code, newBooking.customer_name, newBooking.customer_phone, newBooking.customer_email,
          newBooking.trip_type, newBooking.pickup, newBooking.destination, newBooking.journey_date, newBooking.return_date, newBooking.journey_time,
          newBooking.passengers, newBooking.vehicle_id, newBooking.vehicle_name, newBooking.vehicle_reg, newBooking.quoted_amount,
          newBooking.advance_paid, newBooking.balance_amount, newBooking.payment_method, newBooking.payment_status,
          newBooking.status, newBooking.assigned_driver_id, newBooking.assigned_driver_name, newBooking.assigned_driver_phone,
          newBooking.notes, newBooking.start_otp, newBooking.created_at
        ]);

        // 2. Atomically record Pay-In in Accounts Ledger if advance paid
        if (newBooking.advance_paid > 0) {
          const txId = `tx-adv-${newBooking.booking_code}`;
          const refNo = `ADV-${newBooking.booking_code}`;
          await client.query(`
            INSERT INTO company_transactions (
              id, type, category, title, amount, payment_mode, reference_no,
              party_name, party_type, related_booking_code, related_invoice_no,
              related_duty_code, date, time, status, notes, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
            ON CONFLICT (id) DO NOTHING
          `, [
            txId, 'PAY_IN', 'CUSTOMER_BOOKING_ADVANCE',
            `Online Booking Advance - ${newBooking.pickup} to ${newBooking.destination} (${newBooking.vehicle_name})`,
            newBooking.advance_paid, newBooking.payment_method || 'UPI',
            refNo, newBooking.customer_name || 'Customer', 'CUSTOMER',
            newBooking.booking_code, null, null,
            newBooking.journey_date || new Date().toISOString().split('T')[0],
            new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            'COMPLETED', `Automated Pay-in ledger record for booking #${newBooking.booking_code}`,
            newBooking.created_at
          ]);

          if (!localStore.transactions) localStore.transactions = [];
          localStore.transactions.unshift({
            id: txId,
            type: 'PAY_IN',
            category: 'CUSTOMER_BOOKING_ADVANCE',
            title: `Online Booking Advance - ${newBooking.pickup} to ${newBooking.destination} (${newBooking.vehicle_name})`,
            amount: newBooking.advance_paid,
            payment_mode: newBooking.payment_method || 'UPI',
            reference_no: refNo,
            party_name: newBooking.customer_name || 'Customer',
            party_type: 'CUSTOMER',
            related_booking_code: newBooking.booking_code,
            date: newBooking.journey_date || new Date().toISOString().split('T')[0],
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            status: 'COMPLETED',
            created_at: newBooking.created_at
          });
        }

        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        console.error('PostgreSQL atomic booking transaction rollback err:', e.message);
        throw e;
      } finally {
        client.release();
      }
    }

    localStore.bookings.unshift(newBooking);
    saveStore();
    return newBooking;
  },

  async getBookingPayments(bookingId) {
    if (isConnected && pool) {
      const result = await pool.query(
        'SELECT * FROM booking_payments WHERE booking_id::text = $1 ORDER BY created_at DESC',
        [String(bookingId)]
      );
      return result.rows;
    }
    return (localStore.booking_payments || [])
      .filter(payment => String(payment.booking_id) === String(bookingId))
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  },

  async recordBookingPayment({ bookingId, driverId, driverName, amount, paymentMethod, idempotencyKey }) {
    const roundMoney = value => Math.round(Number(value || 0) * 100) / 100;
    const paymentId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const date = createdAt.slice(0, 10);
    const time = new Date(createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    if (isConnected && pool) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [idempotencyKey]);

        const existing = await client.query(
          'SELECT * FROM booking_payments WHERE idempotency_key = $1',
          [idempotencyKey]
        );
        if (existing.rows.length) {
          const prior = existing.rows[0];
          const sameRequest = String(prior.booking_id) === String(bookingId)
            && String(prior.driver_id) === String(driverId)
            && roundMoney(prior.amount) === roundMoney(amount)
            && prior.payment_method === paymentMethod;
          if (!sameRequest) {
            await client.query('ROLLBACK');
            return { error: 'IDEMPOTENCY_CONFLICT' };
          }
          const booking = await client.query('SELECT * FROM bookings WHERE id::text = $1', [String(bookingId)]);
          await client.query('COMMIT');
          return { payment: prior, booking: booking.rows[0] || null, replayed: true };
        }

        const bookingResult = await client.query(
          'SELECT * FROM bookings WHERE id::text = $1 FOR UPDATE',
          [String(bookingId)]
        );
        const booking = bookingResult.rows[0];
        if (!booking) {
          await client.query('ROLLBACK');
          return { error: 'NOT_FOUND' };
        }
        if (String(booking.assigned_driver_id) !== String(driverId)) {
          await client.query('ROLLBACK');
          return { error: 'FORBIDDEN' };
        }
        if (booking.status === 'CANCELLED') {
          await client.query('ROLLBACK');
          return { error: 'BOOKING_CANCELLED' };
        }

        const quote = roundMoney(booking.quoted_amount);
        const paid = roundMoney(booking.advance_paid);
        const balance = roundMoney(quote - paid);
        if (amount > balance) {
          await client.query('ROLLBACK');
          return { error: 'AMOUNT_EXCEEDS_BALANCE', balance };
        }

        const nextPaid = roundMoney(paid + amount);
        const nextBalance = roundMoney(quote - nextPaid);
        const paymentResult = await client.query(`
          INSERT INTO booking_payments (
            id, booking_id, booking_code, driver_id, driver_name, amount,
            payment_method, idempotency_key, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING *
        `, [
          paymentId, booking.id, booking.booking_code, String(driverId), driverName,
          amount, paymentMethod, idempotencyKey, createdAt
        ]);
        const updatedBooking = await client.query(`
          UPDATE bookings
          SET advance_paid = $1, balance_amount = $2, payment_status = $3,
              payment_method = $4, updated_at = NOW()
          WHERE id = $5
          RETURNING *
        `, [
          nextPaid,
          nextBalance,
          nextBalance === 0 ? 'PAID' : 'PARTIAL',
          paymentMethod,
          booking.id
        ]);
        await client.query(`
          INSERT INTO company_transactions (
            id, type, category, title, amount, payment_mode, reference_no,
            party_name, party_type, related_booking_code, date, time, status, notes, created_at
          ) VALUES ($1, 'PAY_IN', 'CUSTOMER_BOOKING_COLLECTION', $2, $3, $4, $5, $6, 'CUSTOMER', $7, $8, $9, 'COMPLETED', $10, $11)
        `, [
          `tx-bpay-${paymentId}`,
          `Customer payment collected for booking ${booking.booking_code}`,
          amount,
          paymentMethod,
          `BOOKING-${booking.booking_code}-${paymentId.slice(0, 8)}`,
          booking.customer_name,
          booking.booking_code,
          date,
          time,
          `Recorded by driver ${driverName} (${driverId})`,
          createdAt
        ]);
        await client.query('COMMIT');
        return { payment: paymentResult.rows[0], booking: updatedBooking.rows[0], replayed: false };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    const existing = (localStore.booking_payments || []).find(payment => payment.idempotency_key === idempotencyKey);
    if (existing) {
      const sameRequest = String(existing.booking_id) === String(bookingId)
        && String(existing.driver_id) === String(driverId)
        && roundMoney(existing.amount) === roundMoney(amount)
        && existing.payment_method === paymentMethod;
      if (!sameRequest) return { error: 'IDEMPOTENCY_CONFLICT' };
      const booking = localStore.bookings.find(item => String(item.id) === String(bookingId)) || null;
      return { payment: existing, booking, replayed: true };
    }

    const booking = localStore.bookings.find(item => String(item.id) === String(bookingId));
    if (!booking) return { error: 'NOT_FOUND' };
    if (String(booking.assigned_driver_id) !== String(driverId)) return { error: 'FORBIDDEN' };
    if (booking.status === 'CANCELLED') return { error: 'BOOKING_CANCELLED' };

    const quote = roundMoney(booking.quoted_amount);
    const paid = roundMoney(booking.advance_paid);
    const balance = roundMoney(quote - paid);
    if (amount > balance) return { error: 'AMOUNT_EXCEEDS_BALANCE', balance };

    const nextPaid = roundMoney(paid + amount);
    const nextBalance = roundMoney(quote - nextPaid);
    const payment = {
      id: paymentId,
      booking_id: booking.id,
      booking_code: booking.booking_code,
      driver_id: String(driverId),
      driver_name: driverName,
      amount,
      payment_method: paymentMethod,
      idempotency_key: idempotencyKey,
      created_at: createdAt
    };
    const updatedBooking = {
      ...booking,
      advance_paid: nextPaid,
      balance_amount: nextBalance,
      payment_status: nextBalance === 0 ? 'PAID' : 'PARTIAL',
      payment_method: paymentMethod,
      updated_at: createdAt
    };
    const transaction = {
      id: `tx-bpay-${paymentId}`,
      type: 'PAY_IN',
      category: 'CUSTOMER_BOOKING_COLLECTION',
      title: `Customer payment collected for booking ${booking.booking_code}`,
      amount,
      payment_mode: paymentMethod,
      reference_no: `BOOKING-${booking.booking_code}-${paymentId.slice(0, 8)}`,
      party_name: booking.customer_name,
      party_type: 'CUSTOMER',
      related_booking_code: booking.booking_code,
      date,
      time,
      status: 'COMPLETED',
      notes: `Recorded by driver ${driverName} (${driverId})`,
      created_at: createdAt
    };

    localStore.booking_payments = [payment, ...(localStore.booking_payments || [])];
    localStore.transactions = [transaction, ...(localStore.transactions || [])];
    localStore.bookings[localStore.bookings.indexOf(booking)] = updatedBooking;
    saveStore();
    return { payment, booking: updatedBooking, replayed: false };
  },

  async updateBookingStatus(id, status) {
    const rawId = String(id || '');
    const cleanId = rawId.replace(/^#/, '');
    const persistedStatus = status === 'ON_TRIP' ? 'IN_PROGRESS' : status;
    let updatedBooking = null;

    if (isConnected && pool) {
      try {
        const result = await pool.query(
          'UPDATE bookings SET status = $1, updated_at = NOW() WHERE id::text = $2 OR UPPER(booking_code) = UPPER($2) OR UPPER(booking_code) = UPPER($3) RETURNING *',
          [persistedStatus, cleanId, `#${cleanId}`]
        );
        if (result.rows && result.rows[0]) {
          updatedBooking = result.rows[0];
        }
      } catch (e) {
        console.error('PostgreSQL update booking status err:', e.message);
      }
    }

    const bIndex = localStore.bookings.findIndex(b =>
      String(b.id) === rawId ||
      String(b.id) === cleanId ||
      String(b.booking_code || '').toUpperCase() === cleanId.toUpperCase() ||
      String(b.booking_code || '').toUpperCase() === `#${cleanId}`.toUpperCase()
    );
    if (bIndex !== -1) {
      localStore.bookings[bIndex].status = persistedStatus;
      saveStore();
      if (!updatedBooking) updatedBooking = localStore.bookings[bIndex];
    }
    return updatedBooking;
  },

  async updateBooking(id, updates) {
    if (isConnected && pool) {
      const fields = [];
      const values = [];
      for (const [key, value] of Object.entries(updates)) {
        if (!/^[a-z_]+$/.test(key)) throw new Error('Unsupported booking update field.');
        fields.push(`${key} = $${values.length + 1}`);
        values.push(value);
      }
      if (updates.quoted_amount !== undefined) {
        values.push(Number(updates.quoted_amount));
        const quoteParameter = `$${values.length}`;
        fields.push(`balance_amount = ${quoteParameter} - advance_paid`);
        fields.push(`payment_status = CASE WHEN advance_paid >= ${quoteParameter} THEN 'PAID' WHEN advance_paid > 0 THEN 'PARTIAL' ELSE 'PENDING' END`);
      }
      const cleanId = String(id || '').replace(/^#/, '').trim();
      values.push(cleanId);
      const idParam = `$${values.length}`;
      if (fields.length === 0) {
        const existing = await pool.query(`SELECT * FROM bookings WHERE id::text = ${idParam} OR booking_code = ${idParam} OR UPPER(booking_code) = UPPER(${idParam})`, [cleanId]);
        return existing.rows[0] || null;
      }
      const result = await pool.query(
        `UPDATE bookings SET ${fields.join(', ')}, updated_at = NOW() WHERE id::text = ${idParam} OR booking_code = ${idParam} OR UPPER(booking_code) = UPPER(${idParam}) RETURNING *`,
        values
      );
      return result.rows[0] || null;
    }
    const cleanId = String(id || '').replace(/^#/, '').trim();
    const bIndex = localStore.bookings.findIndex(b =>
      String(b.id) === String(id) ||
      String(b.id) === cleanId ||
      String(b.booking_code || '').toUpperCase() === cleanId.toUpperCase()
    );
    if (bIndex !== -1) {
      const cur = localStore.bookings[bIndex];
      const quoted = updates.quoted_amount !== undefined ? Number(updates.quoted_amount) : Number(cur.quoted_amount);
      const advance = updates.advance_paid !== undefined ? Number(updates.advance_paid) : Number(cur.advance_paid);
      const balance = quoted - advance;

      localStore.bookings[bIndex] = {
        ...cur,
        ...updates,
        quoted_amount: quoted,
        advance_paid: advance,
        balance_amount: balance,
        payment_status: balance <= 0 ? 'PAID' : (advance > 0 ? 'PARTIAL' : 'PENDING'),
        updated_at: new Date().toISOString()
      };
      saveStore();
    }
    return bIndex !== -1 ? localStore.bookings[bIndex] : null;
  },

  async deleteBooking(id) {
    const rawId = String(id || '').trim();
    const cleanId = rawId.replace(/^#/, '').trim();
    const bookingCodeFormatted = cleanId.startsWith('SJT-') ? cleanId : `SJT-${cleanId}`;

    if (localStore.bookings) {
      const bIndex = localStore.bookings.findIndex(b =>
        String(b.id) === rawId ||
        String(b.id) === cleanId ||
        String(b.booking_code || '').toUpperCase() === cleanId.toUpperCase() ||
        String(b.booking_code || '').toUpperCase() === `#${cleanId}`.toUpperCase() ||
        String(b.booking_code || '').toUpperCase() === bookingCodeFormatted.toUpperCase()
      );
      if (bIndex !== -1) {
        localStore.bookings.splice(bIndex, 1);
        saveStore();
      }
    }
    if (isConnected && pool) {
      try {
        await pool.query(`
          DELETE FROM booking_payments 
          WHERE booking_id IN (
            SELECT id FROM bookings 
            WHERE id::text = $1 OR booking_code = $1 OR UPPER(booking_code) = UPPER($1) OR UPPER(booking_code) = UPPER($2) OR UPPER(booking_code) = UPPER($3)
          )
        `, [cleanId, `#${cleanId}`, bookingCodeFormatted]);

        await pool.query(`
          DELETE FROM bookings 
          WHERE id::text = $1 
             OR booking_code = $1 
             OR UPPER(booking_code) = UPPER($1) 
             OR UPPER(booking_code) = UPPER($2)
             OR UPPER(booking_code) = UPPER($3)
             OR UPPER(booking_code) = UPPER($4)
        `, [cleanId, `#${cleanId}`, bookingCodeFormatted, `#${bookingCodeFormatted}`]);
      } catch (e) {
        console.error('PostgreSQL booking delete err:', e.message);
      }
    }
    return true;
  },

  async setBookingAdminMessage(id, message) {
    const rawId = String(id || '');
    const cleanId = rawId.replace(/^#/, '').trim();
    const cleanMsg = message ? String(message).trim() : null;
    let updatedBooking = null;

    if (isConnected && pool) {
      try {
        const res = await pool.query(`
          UPDATE bookings
          SET admin_message = $1::text, 
              admin_message_time = CASE WHEN $1::text IS NOT NULL THEN NOW() ELSE NULL END, 
              updated_at = NOW()
          WHERE id::text = $2 OR booking_code = $2 OR UPPER(booking_code) = UPPER($2) OR UPPER(booking_code) = UPPER($3)
          RETURNING *
        `, [cleanMsg, cleanId, `#${cleanId}`]);
        if (res.rows && res.rows[0]) updatedBooking = res.rows[0];
      } catch (e) {
        console.error('PostgreSQL set admin message err:', e.message);
      }
    }

    const bIndex = localStore.bookings.findIndex(b =>
      String(b.id) === rawId ||
      String(b.id) === cleanId ||
      String(b.booking_code || '').toUpperCase() === cleanId.toUpperCase()
    );
    if (bIndex !== -1) {
      localStore.bookings[bIndex] = {
        ...localStore.bookings[bIndex],
        admin_message: cleanMsg,
        admin_message_time: cleanMsg ? new Date().toISOString() : null,
        updated_at: new Date().toISOString()
      };
      saveStore();
      if (!updatedBooking) updatedBooking = localStore.bookings[bIndex];
    }
    return updatedBooking;
  },

  async assignDriverToBooking(bookingId, { driver_id, driver_name, driver_phone, vehicle_reg }) {
    const rawId = String(bookingId || '');
    const cleanId = rawId.replace(/^#/, '');
    const updates = {
      assigned_driver_id: driver_id,
      assigned_driver_name: driver_name,
      assigned_driver_phone: driver_phone,
      vehicle_reg: vehicle_reg || null,
      admin_message: null,
      admin_message_time: null,
      status: 'ASSIGNED'
    };
    let updatedBooking = null;

    if (isConnected && pool) {
      try {
        const result = await pool.query(`
          UPDATE bookings
          SET assigned_driver_id = $1, assigned_driver_name = $2, assigned_driver_phone = $3,
              vehicle_reg = $4, status = 'ASSIGNED', admin_message = NULL, admin_message_time = NULL, updated_at = NOW()
          WHERE id::text = $5 OR UPPER(booking_code) = UPPER($5) OR UPPER(booking_code) = UPPER($6)
          RETURNING *
        `, [driver_id, driver_name, driver_phone, vehicle_reg || null, cleanId, `#${cleanId}`]);
        if (result.rows && result.rows[0]) {
          updatedBooking = result.rows[0];
        }
      } catch (e) {
        console.error('PostgreSQL assign driver err:', e.message);
      }
    }

    const bIndex = localStore.bookings.findIndex(b =>
      String(b.id) === rawId ||
      String(b.id) === cleanId ||
      String(b.booking_code || '').toUpperCase() === cleanId.toUpperCase() ||
      String(b.booking_code || '').toUpperCase() === `#${cleanId}`.toUpperCase()
    );
    if (bIndex !== -1) {
      localStore.bookings[bIndex] = { ...localStore.bookings[bIndex], ...updates };
      saveStore();
      if (!updatedBooking) updatedBooking = localStore.bookings[bIndex];
    }

    return updatedBooking;
  },

  async claimOpenBooking(bookingId, { driver_id, driver_name, driver_phone, vehicle_reg }) {
    const rawId = String(bookingId || '');
    const cleanId = rawId.replace(/^#/, '');
    if (isConnected && pool) {
      try {
        const result = await pool.query(`
          UPDATE bookings
          SET assigned_driver_id = $1, assigned_driver_name = $2, assigned_driver_phone = $3,
              vehicle_reg = $4, status = 'ASSIGNED', admin_message = NULL, admin_message_time = NULL,
              start_otp = COALESCE(start_otp, LPAD(FLOOR(RANDOM() * 9000 + 1000)::text, 4, '0')),
              updated_at = NOW()
          WHERE (id::text = $5 OR UPPER(booking_code) = UPPER($5) OR UPPER(booking_code) = UPPER($6))
            AND assigned_driver_id IS NULL AND status IN ('CONFIRMED', 'REQUESTED', 'PENDING')
          RETURNING *
        `, [driver_id, driver_name, driver_phone, vehicle_reg || null, cleanId, `#${cleanId}`]);
        if (result.rows && result.rows[0]) return result.rows[0];
      } catch (e) {
        console.error('claimOpenBooking pg err:', e.message);
      }
    }

    const bIndex = localStore.bookings.findIndex(b =>
      String(b.id) === rawId ||
      String(b.id) === cleanId ||
      String(b.booking_code || '').toUpperCase() === cleanId.toUpperCase()
    );
    if (bIndex < 0 || localStore.bookings[bIndex].assigned_driver_id || !['CONFIRMED', 'REQUESTED', 'PENDING'].includes(String(localStore.bookings[bIndex].status).toUpperCase())) return null;
    localStore.bookings[bIndex] = {
      ...localStore.bookings[bIndex],
      assigned_driver_id: driver_id,
      assigned_driver_name: driver_name,
      assigned_driver_phone: driver_phone,
      vehicle_reg: vehicle_reg || null,
      start_otp: localStore.bookings[bIndex].start_otp || Math.floor(1000 + Math.random() * 9000).toString(),
      status: 'ASSIGNED'
    };
    saveStore();
    return localStore.bookings[bIndex];
  },

  // --- COMPANY DUTIES ---
  async getDuties(filters = {}) {
    if (isConnected && pool) {
      let sql = 'SELECT * FROM company_duties WHERE 1=1';
      const params = [];
      let i = 1;
      if (filters.driver_id) {
        sql += ` AND driver_id::text = $${i++}`;
        params.push(String(filters.driver_id));
      }
      sql += ' ORDER BY created_at DESC';
      const res = await pool.query(sql, params);
      return res.rows;
    }

    let dutiesList = [...localStore.company_duties].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    if (filters.driver_id) {
      dutiesList = dutiesList.filter(d => String(d.driver_id) === String(filters.driver_id));
    }
    return dutiesList;
  },

  async startDuty(dutyData) {
    const dutyNow = new Date();
    const dutyDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(dutyNow);
    const loginTime = formatIstDateTime(dutyNow);
    const dutyCode = `DUTY-${Math.floor(1000 + Math.random() * 9000)}`;
    const newDuty = {
      id: dutyData.id || crypto.randomUUID(),
      duty_code: dutyCode,
      shift_name: dutyData.shift_name || (dutyData.external_trip_id?.includes('Shift') ? dutyData.external_trip_id : 'Shift 1'),
      driver_id: dutyData.driver_id || null,
      driver_name: dutyData.driver_name || 'Driver',
      company_name: dutyData.company_name,
      external_trip_id: dutyData.external_trip_id,
      pickup_location: dutyData.pickup_location,
      destination_location: dutyData.destination_location,
      route_details: dutyData.shift_name && !String(dutyData.route_details || '').startsWith(`[${dutyData.shift_name}]`) ? `[${dutyData.shift_name}] ${dutyData.route_details || ''}` : (dutyData.route_details || ''),
      vehicle_reg: dutyData.vehicle_reg,
      login_time: loginTime,
      logout_time: null,
      start_km: Number(dutyData.start_km),
      end_km: null,
      daily_km: 0,
      toll_parking_allowance: 0,
      food_allowance: 0,
      duty_selfie_url: dutyData.duty_selfie_url || null,
      duty_face_verified: Boolean(dutyData.duty_face_verified),
      duty_face_match_score: dutyData.duty_face_match_score || null,
      status: 'ON_DUTY',
      duty_date: dutyDate,
      admin_note: null,
      created_at: new Date().toISOString()
    };

    if (isConnected && pool) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const active = await client.query("SELECT id FROM company_duties WHERE driver_id::text = $1 AND status = 'ON_DUTY' LIMIT 1", [String(newDuty.driver_id)]);
        if (active.rows.length) {
          const error = new Error('You already have an active company duty. Check out before starting another.');
          error.code = 'DUTY_ALREADY_ACTIVE';
          throw error;
        }
        const result = await client.query(`
          INSERT INTO company_duties (
            id, duty_code, shift_name, driver_id, driver_name, company_name, external_trip_id, pickup_location, destination_location, route_details,
            vehicle_reg, login_time, start_km, duty_selfie_url, duty_face_verified,
            duty_face_match_score, status, duty_date, created_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
          ) RETURNING *
        `, [
          newDuty.id, newDuty.duty_code, newDuty.shift_name, newDuty.driver_id, newDuty.driver_name, newDuty.company_name,
          newDuty.external_trip_id, newDuty.pickup_location, newDuty.destination_location, newDuty.route_details,
          newDuty.vehicle_reg, newDuty.login_time, newDuty.start_km,
          newDuty.duty_selfie_url, newDuty.duty_face_verified, newDuty.duty_face_match_score,
          newDuty.status, newDuty.duty_date, newDuty.created_at
        ]);
        await client.query('COMMIT');
        return result.rows[0] || newDuty;
      } catch (e) {
        await client.query('ROLLBACK').catch(() => { });
        throw e;
      } finally {
        client.release();
      }
    }
    if (localStore.company_duties.some(d => String(d.driver_id) === String(newDuty.driver_id) && d.status === 'ON_DUTY')) {
      const error = new Error('You already have an active company duty. Check out before starting another.');
      error.code = 'DUTY_ALREADY_ACTIVE';
      throw error;
    }
    localStore.company_duties.unshift(newDuty);
    saveStore();
    return newDuty;
  },

  async endDuty(dutyId, { end_km, toll_parking, food_allowance }) {
    if (isConnected && pool) {
      const logoutTime = formatIstDateTime(new Date());
      const result = await pool.query(`
        UPDATE company_duties
        SET end_km = $1, daily_km = $1 - start_km, toll_parking_allowance = $2,
            food_allowance = $3, logout_time = $4, status = 'SUBMITTED'
        WHERE (id::text = $5 OR duty_code = $5) AND status = 'ON_DUTY' AND $1 >= start_km
        RETURNING *
      `, [Number(end_km), Number(toll_parking) || 0, Number(food_allowance) || 0, logoutTime, String(dutyId)]);
      return result.rows[0] || null;
    }
    const dIndex = localStore.company_duties.findIndex(d => String(d.id) === String(dutyId) || d.duty_code === dutyId);
    let updatedDuty = null;

    if (dIndex !== -1) {
      const duty = localStore.company_duties[dIndex];
      const startKm = Number(duty.start_km);
      const endKmNum = Number(end_km);
      if (endKmNum < startKm) return null;
      const totalKm = endKmNum - startKm;

      const updates = {
        end_km: endKmNum,
        daily_km: totalKm,
        toll_parking_allowance: Number(toll_parking) || 0,
        food_allowance: Number(food_allowance) || 0,
        logout_time: formatIstDateTime(new Date()),
        status: 'SUBMITTED'
      };

      localStore.company_duties[dIndex] = { ...duty, ...updates };
      updatedDuty = localStore.company_duties[dIndex];
      saveStore();

    }
    return updatedDuty;
  },

  async verifyDuty(dutyId, { action, admin_note }) {
    const rawId = String(dutyId || '');
    const cleanId = rawId.replace(/^#/, '');
    const isApproved = action === 'APPROVE';
    const status = isApproved ? 'VERIFIED_BY_ADMIN' : 'REJECTED';

    const dIndex = localStore.company_duties.findIndex(d =>
      String(d.id) === rawId ||
      String(d.id) === cleanId ||
      String(d.duty_code) === rawId ||
      String(d.duty_code) === cleanId ||
      String(d.duty_code) === `#${cleanId}`
    );
    let updatedDuty = null;
    if (dIndex !== -1) {
      localStore.company_duties[dIndex].status = status;
      localStore.company_duties[dIndex].admin_note = admin_note || null;
      updatedDuty = localStore.company_duties[dIndex];
      saveStore();
    }

    if (isConnected && pool) {
      try {
        const pRes = await pool.query(`
          UPDATE company_duties 
          SET status = $1, admin_note = $2 
          WHERE id::text = $3 OR UPPER(duty_code) = UPPER($3) OR UPPER(duty_code) = UPPER($4)
          RETURNING *
        `, [status, admin_note || null, cleanId, `#${cleanId}`]);
        if (pRes.rows && pRes.rows[0]) {
          updatedDuty = pRes.rows[0];
        }
      } catch (e) {
        console.error('PostgreSQL verify duty err:', e.message);
      }
    }
    return updatedDuty;
  },

  async updateDuty(id, updates) {
    const rawId = String(id || '').trim();
    const cleanId = rawId.replace(/^#/, '').trim();
    const dutyCodeFormatted = cleanId.startsWith('DUTY-') ? cleanId : `DUTY-${cleanId}`;
    let updatedDuty = null;

    if (isConnected && pool) {
      try {
        const fields = [];
        const values = [];
        let i = 1;
        for (const [k, v] of Object.entries(updates)) {
          if (v !== undefined) {
            fields.push(`${k} = $${i++}`);
            values.push(v);
          }
        }
        if (updates.start_km !== undefined && updates.end_km !== undefined) {
          const s = Number(updates.start_km);
          const e = Number(updates.end_km);
          if (e >= s) {
            fields.push(`daily_km = $${i++}`);
            values.push(e - s);
          }
        }
        if (fields.length > 0) {
          values.push(cleanId);
          values.push(`#${cleanId}`);
          values.push(dutyCodeFormatted);
          values.push(`#${dutyCodeFormatted}`);
          const pRes = await pool.query(`
            UPDATE company_duties 
            SET ${fields.join(', ')} 
            WHERE id::text = $${i} 
               OR duty_code = $${i} 
               OR duty_code = $${i + 1}
               OR UPPER(duty_code) = UPPER($${i}) 
               OR UPPER(duty_code) = UPPER($${i + 1})
               OR UPPER(duty_code) = UPPER($${i + 2})
               OR UPPER(duty_code) = UPPER($${i + 3})
            RETURNING *
          `, values);
          if (pRes.rows && pRes.rows[0]) {
            updatedDuty = pRes.rows[0];
          }
        }
        if (!updatedDuty) {
          const fetchRes = await pool.query(`
            SELECT * FROM company_duties 
            WHERE id::text = $1 
               OR duty_code = $1 
               OR duty_code = $2 
               OR UPPER(duty_code) = UPPER($1) 
               OR UPPER(duty_code) = UPPER($2)
               OR UPPER(duty_code) = UPPER($3)
               OR UPPER(duty_code) = UPPER($4)
            LIMIT 1
          `, [cleanId, `#${cleanId}`, dutyCodeFormatted, `#${dutyCodeFormatted}`]);
          if (fetchRes.rows && fetchRes.rows[0]) {
            updatedDuty = fetchRes.rows[0];
          }
        }
      } catch (e) {
        console.error('PostgreSQL update duty err:', e.message);
      }
    }

    if (localStore.company_duties) {
      const dIdx = localStore.company_duties.findIndex(d =>
        String(d.id) === rawId ||
        String(d.id) === cleanId ||
        String(d.duty_code) === rawId ||
        String(d.duty_code) === cleanId ||
        String(d.duty_code) === `#${cleanId}` ||
        String(d.duty_code) === dutyCodeFormatted ||
        String(d.duty_code) === `#${dutyCodeFormatted}`
      );
      if (dIdx !== -1) {
        const cur = localStore.company_duties[dIdx];
        const startKm = updates.start_km !== undefined ? Number(updates.start_km) : Number(cur.start_km);
        const endKm = updates.end_km !== undefined ? Number(updates.end_km) : Number(cur.end_km);
        const dailyKm = endKm >= startKm ? (endKm - startKm) : cur.daily_km;

        localStore.company_duties[dIdx] = {
          ...cur,
          ...updates,
          start_km: startKm,
          end_km: endKm,
          daily_km: dailyKm
        };
        if (!updatedDuty) updatedDuty = localStore.company_duties[dIdx];
        saveStore();
      }
    }
    return updatedDuty;
  },

  async deleteDuty(id) {
    const rawId = String(id || '').trim();
    const cleanId = rawId.replace(/^#/, '').trim();
    const dutyCodeFormatted = cleanId.startsWith('DUTY-') ? cleanId : `DUTY-${cleanId}`;

    if (localStore.company_duties) {
      const dIdx = localStore.company_duties.findIndex(d =>
        String(d.id) === rawId ||
        String(d.id) === cleanId ||
        String(d.duty_code) === rawId ||
        String(d.duty_code) === cleanId ||
        String(d.duty_code) === `#${cleanId}` ||
        String(d.duty_code) === dutyCodeFormatted ||
        String(d.duty_code) === `#${dutyCodeFormatted}`
      );
      if (dIdx !== -1) {
        localStore.company_duties.splice(dIdx, 1);
        saveStore();
      }
    }
    if (isConnected && pool) {
      try {
        await pool.query(`
          DELETE FROM company_duties 
          WHERE id::text = $1 
             OR duty_code = $1 
             OR duty_code = $2 
             OR UPPER(duty_code) = UPPER($1) 
             OR UPPER(duty_code) = UPPER($2)
             OR UPPER(duty_code) = UPPER($3)
             OR UPPER(duty_code) = UPPER($4)
        `, [cleanId, `#${cleanId}`, dutyCodeFormatted, `#${dutyCodeFormatted}`]);
      } catch (e) {
        console.error('PostgreSQL delete duty err:', e.message);
      }
    }
    return true;
  },

  // --- STATS, REVENUE & PAYROLL ---
  async getLiveStats() {
    const [vehicles, bookings, duties, kyc, drivers] = await Promise.all([
      this.getVehicles(),
      this.getBookings(),
      this.getDuties(),
      this.getAllKycRequests({ lite: true }),
      this.getDrivers()
    ]);

    const confirmedBookings = bookings.filter(b => b.status !== 'CANCELLED');
    const totalRevenue = confirmedBookings.reduce((sum, b) => sum + (Number(b.quoted_amount) || 0), 0);
    const activeTripsCount = confirmedBookings.filter(b => ['CONFIRMED', 'ASSIGNED', 'IN_PROGRESS'].includes(b.status)).length;
    const verifiedDutiesCount = duties.filter(d => d.status === 'VERIFIED_BY_ADMIN').length;
    const pendingKycCount = kyc.filter(k => k.kyc_status === 'PENDING').length;

    return {
      activeFleetCount: vehicles.length,
      activeTripsCount,
      totalBookings: confirmedBookings.length,
      verifiedDutiesCount,
      pendingKycCount,
      totalDrivers: drivers.length,
      totalRevenue,
      databaseProvider: isConnected ? connectionInfo.provider : 'Local Persistent Engine (Awaiting Voroa Database URL)',
      supabaseProject: 'voroa-postgres',
      supabaseHost: connectionInfo.host,
      isSupabaseRemoteTableActive: isConnected,
      pingLatency: lastPingLatency
    };
  },

  async calculatePayroll() {
    const duties = await this.getDuties();
    const verifiedDuties = duties.filter(d => d.status === 'VERIFIED_BY_ADMIN');

    const driverPayMap = {};

    verifiedDuties.forEach(d => {
      if (!driverPayMap[d.driver_name]) {
        driverPayMap[d.driver_name] = {
          driver_name: d.driver_name,
          driver_id: d.driver_id,
          vehicle_reg: d.vehicle_reg,
          total_duties: 0,
          total_km: 0,
          total_allowance: 0,
          base_pay: 18000,
          per_km_incentive: 0,
          gross_salary: 0
        };
      }
      driverPayMap[d.driver_name].total_duties += 1;
      driverPayMap[d.driver_name].total_km += Number(d.daily_km) || 0;
      driverPayMap[d.driver_name].total_allowance += (Number(d.toll_parking_allowance) || 0) + (Number(d.food_allowance) || 0);
    });

    return Object.values(driverPayMap).map(p => {
      p.per_km_incentive = Math.round(p.total_km * 2.5);
      p.gross_salary = p.base_pay + p.per_km_incentive + p.total_allowance;
      return p;
    });
  },

  async getRevenueAnalytics() {
    const toDateStr = (val) => {
      if (!val) return '';
      if (val instanceof Date) return val.toISOString();
      return String(val);
    };

    const bookings = await this.getBookings();
    const duties = await this.getDuties();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yestStr = yesterday.toISOString().slice(0, 10);

    const todayBookings = bookings.filter(b => b.status !== 'CANCELLED' && (toDateStr(b.created_at).startsWith(todayStr) || toDateStr(b.journey_date) === todayStr));
    const todayDuties = duties.filter(d => toDateStr(d.duty_date).startsWith(todayStr) || toDateStr(d.created_at).startsWith(todayStr));
    const todayRevenue = todayBookings.reduce((sum, b) => sum + (Number(b.quoted_amount) || 0), 0) +
      todayDuties.reduce((sum, d) => sum + ((Number(d.daily_km) || 0) * 16), 0);

    const yestBookings = bookings.filter(b => b.status !== 'CANCELLED' && (toDateStr(b.created_at).startsWith(yestStr) || toDateStr(b.journey_date) === yestStr));
    const yestDuties = duties.filter(d => toDateStr(d.duty_date).startsWith(yestStr) || toDateStr(d.created_at).startsWith(yestStr));
    const yestRevenue = yestBookings.reduce((sum, b) => sum + (Number(b.quoted_amount) || 0), 0) +
      yestDuties.reduce((sum, d) => sum + ((Number(d.daily_km) || 0) * 16), 0);

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().slice(0, 10);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      const dayB = bookings.filter(b => b.status !== 'CANCELLED' && (toDateStr(b.created_at).startsWith(ds) || toDateStr(b.journey_date) === ds));
      const dayD = duties.filter(dut => toDateStr(dut.duty_date).startsWith(ds) || toDateStr(dut.created_at).startsWith(ds));
      const rev = dayB.reduce((s, b) => s + (Number(b.quoted_amount) || 0), 0) +
        dayD.reduce((s, dut) => s + ((Number(dut.daily_km) || 0) * 16), 0);
      last7Days.push({
        date: ds,
        label: dayName,
        revenue: rev,
        bookingsCount: dayB.length,
        dutiesCount: dayD.length
      });
    }

    const currentYear = now.getFullYear();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyBreakdown = months.map((mName, mIdx) => {
      const monthPrefix = `${currentYear}-${String(mIdx + 1).padStart(2, '0')}`;
      const mBookings = bookings.filter(b => b.status !== 'CANCELLED' && (toDateStr(b.created_at).startsWith(monthPrefix) || toDateStr(b.journey_date).startsWith(monthPrefix)));
      const mDuties = duties.filter(d => toDateStr(d.duty_date).startsWith(monthPrefix) || toDateStr(d.created_at).startsWith(monthPrefix));
      const bRev = mBookings.reduce((s, b) => s + (Number(b.quoted_amount) || 0), 0);
      const dRev = mDuties.reduce((s, d) => s + ((Number(d.daily_km) || 0) * 16), 0);
      const totalRev = bRev + dRev;
      const driverExpense = mDuties.reduce((s, d) => s + ((Number(d.toll_parking_allowance) || 0) + (Number(d.food_allowance) || 0) + ((Number(d.daily_km) || 0) * 2.5)), 0);

      return {
        month: mName,
        key: monthPrefix,
        bookingsRevenue: bRev,
        dutyRevenue: dRev,
        totalRevenue: totalRev,
        driverExpense: driverExpense,
        netMargin: totalRev - driverExpense,
        tripsCount: mBookings.length + mDuties.length
      };
    });

    const curMonthData = monthlyBreakdown[now.getMonth()] || { totalRevenue: 0, driverExpense: 0, netMargin: 0, tripsCount: 0 };

    const yearlyTotals = {
      [currentYear]: monthlyBreakdown.reduce((s, m) => s + m.totalRevenue, 0)
    };

    const confirmedBookings = bookings.filter(b => b.status !== 'CANCELLED');
    const totalBookingsRevenue = confirmedBookings.reduce((s, b) => s + (Number(b.quoted_amount) || 0), 0);
    const totalAdvanceCollected = confirmedBookings.reduce((s, b) => s + (Number(b.advance_paid) || 0), 0);
    const totalPendingBalances = confirmedBookings.reduce((s, b) => s + (Number(b.balance_amount) || 0), 0);
    const totalDutyKM = duties.reduce((s, d) => s + (Number(d.daily_km) || 0), 0);
    const totalDutyRevenue = totalDutyKM * 16;
    const totalGrossRevenue = totalBookingsRevenue;

    const totalAllowancesPaid = duties.reduce((s, d) => s + (Number(d.toll_parking_allowance) || 0) + (Number(d.food_allowance) || 0), 0);
    const totalDriverKmBonus = Math.round(totalDutyKM * 2.5);
    const totalDriverPayouts = totalAllowancesPaid + totalDriverKmBonus;
    const estimatedNetProfit = totalGrossRevenue - totalDriverPayouts;

    return {
      daily: {
        todayRevenue,
        todayBookingsCount: todayBookings.length,
        todayDutiesCount: todayDuties.length,
        yesterdayRevenue: yestRevenue,
        trend7Days: last7Days
      },
      monthly: {
        currentMonthName: months[now.getMonth()],
        currentMonthRevenue: curMonthData.totalRevenue,
        currentMonthTrips: curMonthData.tripsCount,
        currentMonthNetMargin: curMonthData.netMargin,
        monthlyBreakdown
      },
      yearly: {
        currentYear,
        currentYearTotal: yearlyTotals[currentYear],
        annualComparison: yearlyTotals
      },
      financialSummary: {
        totalGrossRevenue,
        totalBookingsRevenue,
        totalDutyRevenue,
        totalAdvanceCollected,
        totalPendingBalances,
        totalDriverPayouts,
        estimatedNetProfit,
        profitMarginPercent: totalGrossRevenue > 0 ? Math.round((estimatedNetProfit / totalGrossRevenue) * 100) : 78
      }
    };
  },

  async getDriverAttendanceAndPayroll(monthYear) {
    const [drivers, duties, bookings, payoutTxs] = await Promise.all([
      this.getDrivers(),
      this.getDuties(),
      this.getBookings(),
      this.getTransactions({ type: 'PAY_OUT' })
    ]);
    const now = new Date();
    const indiaDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
    const selectedMonth = monthYear && /^\d{4}-\d{2}$/.test(String(monthYear)) ? String(monthYear) : indiaDate.slice(0, 7);
    const [yrNum, moNum] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(yrNum, moNum, 0).getDate();

    const weekBuckets = [
      { week: 1, label: 'Week 1 (1–7)', startDay: 1, endDay: 7 },
      { week: 2, label: 'Week 2 (8–14)', startDay: 8, endDay: 14 },
      { week: 3, label: 'Week 3 (15–21)', startDay: 15, endDay: 21 },
      { week: 4, label: 'Week 4 (22–28)', startDay: 22, endDay: 28 },
      { week: 5, label: `Week 5 (29–${daysInMonth})`, startDay: 29, endDay: daysInMonth }
    ].filter(w => w.startDay <= daysInMonth);

    return drivers.map(drv => {
      const driverNameLower = String(drv.name || '').trim().toLowerCase();
      const driverVehClean = String(drv.assignedVehicleReg || '').replace(/\s+/g, '').toUpperCase();

      const driverDuties = duties.filter(d => {
        const dDate = String(d.duty_date || (d.created_at ? new Date(d.created_at).toISOString().slice(0, 10) : ''));
        return (
          (String(d.driver_id) === String(drv.id) || (d.driver_name && String(d.driver_name).trim().toLowerCase() === driverNameLower)) &&
          dDate.startsWith(selectedMonth) &&
          String(d.status).toUpperCase() !== 'REJECTED'
        );
      });

      const uniqueDays = new Set(driverDuties.map(d => String(d.duty_date || (d.created_at ? String(d.created_at).slice(0, 10) : ''))));
      uniqueDays.delete('');
      const daysWorked = uniqueDays.size;

      const completedDuties = driverDuties.filter(d => d.logout_time && Number(d.end_km) >= Number(d.start_km) && ['SUBMITTED', 'VERIFIED', 'VERIFIED_BY_ADMIN'].includes(String(d.status).toUpperCase()));
      const totalKm = completedDuties.reduce((s, d) => s + (Number(d.daily_km) || 0), 0);
      const totalTollParking = driverDuties.reduce((s, d) => s + (Number(d.toll_parking_allowance) || 0), 0);
      const totalFoodAllowance = driverDuties.reduce((s, d) => s + (Number(d.food_allowance) || 0), 0);
      const totalDutyAllowance = totalTollParking + totalFoodAllowance;

      // Daily Pay-Outs (CNG Fuel, Cash Advances, Tolls, Driver Daily Payouts) recorded in company_transactions
      const matchedPayouts = (payoutTxs || []).filter(tx => {
        const txDate = String(tx.date || (tx.created_at ? String(tx.created_at).slice(0, 10) : ''));
        if (!txDate.startsWith(selectedMonth)) return false;
        const cat = String(tx.category || '').toUpperCase();
        if (cat === 'MONTHLY_SALARY_SETTLEMENT') return false;
        if (tx.driver_id && String(tx.driver_id) === String(drv.id)) return true;
        const partyLower = String(tx.party_name || '').toLowerCase();
        const titleLower = String(tx.title || '').toLowerCase();
        const notesLower = String(tx.notes || '').toLowerCase();
        const nameMatch = driverNameLower.length >= 3 && (partyLower.includes(driverNameLower) || titleLower.includes(driverNameLower) || notesLower.includes(driverNameLower));
        const vehMatch = driverVehClean.length >= 6 && driverVehClean !== 'NOTASSIGNED' && (
          partyLower.replace(/\s+/g, '').toUpperCase().includes(driverVehClean) ||
          titleLower.replace(/\s+/g, '').toUpperCase().includes(driverVehClean)
        );
        return nameMatch || vehMatch;
      });
      const payoutDeductions = matchedPayouts.reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
      const payoutItems = matchedPayouts.map(tx => ({
        id: tx.id,
        date: String(tx.date || String(tx.created_at || '').slice(0, 10)),
        category: tx.category || 'DRIVER_PAYOUT',
        title: tx.title || tx.party_name,
        amount: Number(tx.amount) || 0,
        payment_mode: tx.payment_mode || 'CASH'
      }));

      // Daily Calendar Breakdown for ALL dates of the selected month (01..daysInMonth)
      const dailyBreakdown = [];
      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${selectedMonth}-${String(day).padStart(2, '0')}`;
        const dayDuties = driverDuties.filter(d => String(d.duty_date || String(d.created_at || '').slice(0, 10)) === dateStr);
        const dayPayouts = payoutItems.filter(p => p.date === dateStr);
        const dayKm = dayDuties.reduce((s, d) => s + (Number(d.daily_km) || 0), 0);
        const dayAllowances = dayDuties.reduce((s, d) => s + (Number(d.toll_parking_allowance) || 0) + (Number(d.food_allowance) || 0), 0);
        const dayPayoutSum = dayPayouts.reduce((s, p) => s + p.amount, 0);
        dailyBreakdown.push({
          date: dateStr,
          day,
          shifts_count: dayDuties.length,
          completed_shifts: dayDuties.filter(d => d.logout_time).length,
          total_km: dayKm,
          allowances: dayAllowances,
          payout_deductions: dayPayoutSum,
          companies: Array.from(new Set(dayDuties.map(d => d.company_name).filter(Boolean))),
          trip_ids: dayDuties.map(d => d.external_trip_id).filter(Boolean),
          duties: dayDuties.map(d => ({
            id: d.id,
            duty_code: d.duty_code,
            shift_name: d.shift_name || 'Shift 1',
            company_name: d.company_name,
            trip_id: d.external_trip_id || '',
            pickup_location: d.pickup_location || '',
            destination_location: d.destination_location || '',
            login_time: d.login_time || '',
            logout_time: d.logout_time || '',
            start_km: Number(d.start_km) || 0,
            end_km: d.end_km !== null && d.end_km !== undefined ? Number(d.end_km) : null,
            daily_km: Number(d.daily_km) || 0,
            status: d.status
          }))
        });
      }

      // Weekly Breakdown (Weeks 1..5)
      const weeklyBreakdown = weekBuckets.map(wb => {
        const weekDays = dailyBreakdown.filter(d => d.day >= wb.startDay && d.day <= wb.endDay);
        return {
          week: wb.week,
          label: wb.label,
          days_worked: weekDays.filter(d => d.shifts_count > 0).length,
          shifts_count: weekDays.reduce((s, d) => s + d.shifts_count, 0),
          completed_shifts: weekDays.reduce((s, d) => s + d.completed_shifts, 0),
          total_km: weekDays.reduce((s, d) => s + d.total_km, 0),
          allowances: weekDays.reduce((s, d) => s + d.allowances, 0),
          payout_deductions: weekDays.reduce((s, d) => s + d.payout_deductions, 0)
        };
      });

      const salarySettings = drv.monthlySalarySettings || {};
      const baseSalary = Number(salarySettings.baseSalary) || 0;
      const perKmRate = Number(salarySettings.perKmRate) || 0;
      const perDutyAllowance = Number(salarySettings.perDutyAllowance) || 0;
      const attendanceBonus = daysWorked * 250;
      const kmIncentive = Math.round(totalKm * perKmRate);
      const grossSalary = baseSalary + attendanceBonus + kmIncentive + (completedDuties.length * perDutyAllowance) + totalDutyAllowance;
      const deductions = payoutDeductions;
      const netPayable = Math.max(0, grossSalary - deductions);

      const assignedTrips = bookings.filter(b =>
        (String(b.assigned_driver_id) === String(drv.id) || b.assigned_driver_name === drv.name) &&
        String(b.journey_date || b.created_at || '').startsWith(selectedMonth)
      );

      return {
        driver_id: drv.id,
        driver_name: drv.name,
        phone: drv.phone,
        email: drv.email,
        assigned_vehicle: drv.assignedVehicleReg,
        month: selectedMonth,
        days_present: daysWorked,
        total_duties_completed: completedDuties.length,
        total_shifts_all: driverDuties.length,
        total_passenger_trips: assignedTrips.length,
        total_km: totalKm,
        base_salary: baseSalary,
        attendance_bonus: attendanceBonus,
        km_incentive: kmIncentive,
        per_km_rate: perKmRate,
        per_duty_allowance: completedDuties.length * perDutyAllowance,
        daily_allowances: totalDutyAllowance,
        payout_deductions: payoutDeductions,
        payout_items: payoutItems,
        deductions,
        gross_salary: grossSalary,
        net_payable: netPayable,
        salary_status: 'PENDING_APPROVAL',
        duty_dates: Array.from(uniqueDays),
        daily_breakdown: dailyBreakdown,
        weekly_breakdown: weeklyBreakdown
      };
    });
  },

  // --- GST INVOICES & BILLING ---
  async getInvoices() {
    if (isConnected && pool) {
      try {
        const res = await pool.query('SELECT * FROM invoices ORDER BY created_at DESC');
        if (res.rows && res.rows.length > 0) return res.rows;
      } catch (e) { }
    }
    return localStore.invoices;
  },

  async generateInvoice(params) {
    const {
      client_name,
      client_type,
      client_gstin,
      client_address,
      client_phone,
      billing_period,
      invoice_date,
      invoice_time,
      invoice_number,
      due_date,
      total_trips,
      total_km,
      subtotal,
      cgst,
      sgst,
      grand_total,
      items,
      vehicle_name,
      vehicle_reg,
      vehicle_type,
      vehicle_model,
      supervisor_name,
      indication_date,
      transport_company_name,
      place_of_supply,
      hsn_sac,
      quantity,
      rate_per_unit,
      gst_rate,
      gsp_rent,
      tds_cgst,
      tds_amount,
      round_off,
      amount_in_words,
      payment_method,
      notes,
      status
    } = params;
    const sub = Number(subtotal);
    const rateGst = Number(gst_rate || 5);
    const calcCgst = cgst !== undefined ? Number(cgst) : Math.round(sub * (rateGst / 200));
    const calcSgst = sgst !== undefined ? Number(sgst) : Math.round(sub * (rateGst / 200));
    const total = grand_total !== undefined ? Number(grand_total) : (sub + calcCgst + calcSgst);

    const newInv = {
      id: crypto.randomUUID(),
      invoice_number: invoice_number || `26-27/${54 + (localStore.invoices?.length || 0)}`,
      client_name: String(client_name || '').trim(),
      client_type: client_type || 'CORPORATE',
      client_gstin: client_gstin || '',
      client_address: client_address || '',
      client_phone: client_phone || '',
      place_of_supply: place_of_supply || '29-Karnataka',
      billing_period: billing_period || `${new Date().toLocaleString('default', { month: 'short' })} ${new Date().getFullYear()}`,
      invoice_date: invoice_date || new Date().toISOString().split('T')[0],
      invoice_time: invoice_time || '11:37 AM',
      due_date: due_date || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
      total_trips: Number(total_trips) || 1,
      total_km: Number(total_km) || 0,
      subtotal: sub,
      cgst: calcCgst,
      sgst: calcSgst,
      grand_total: total,
      vehicle_name: vehicle_name || '',
      vehicle_reg: vehicle_reg || '',
      vehicle_type: vehicle_type || 'SEDAN',
      vehicle_model: vehicle_model || '2024 / ETIOS',
      supervisor_name: supervisor_name || 'SHARANAPPA',
      indication_date: indication_date || invoice_date || new Date().toISOString().split('T')[0],
      transport_company_name: transport_company_name || client_name,
      hsn_sac: hsn_sac || '9964',
      quantity: Number(quantity) || Number(total_trips) || 76,
      rate_per_unit: Number(rate_per_unit) || (sub && quantity ? Math.round(sub / quantity) : 650),
      gst_rate: rateGst,
      gsp_rent: Number(gsp_rent || 0),
      tds_cgst: Number(tds_cgst || 0),
      tds_amount: Number(tds_amount || 0),
      round_off: Number(round_off || 0),
      amount_in_words: amount_in_words || '',
      items: items && items.length > 0 ? items : [
        {
          description: params.item_name || `Passenger Transport - ${client_name || 'Corporate Duty'}`,
          vehicleName: vehicle_name || '',
          daysOrKm: Number(quantity) || Number(total_km) || 76,
          rate: Number(rate_per_unit) || 650,
          amount: sub
        }
      ],
      payment_method: payment_method || 'NEFT / RTGS / Razorpay',
      notes: notes || 'GST SAC Code: 9964 - Passenger Transport Services',
      status: status || 'ISSUED',
      created_at: new Date().toISOString()
    };

    localStore.invoices.unshift(newInv);
    saveStore();

    if (isConnected && pool) {
      try {
        await pool.query(`
          INSERT INTO invoices (id, invoice_number, client_type, client_name, billing_period, total_trips, total_km, subtotal, cgst, sgst, grand_total, status, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        `, [
          newInv.id, newInv.invoice_number, newInv.client_type, newInv.client_name, newInv.billing_period,
          newInv.total_trips, newInv.total_km, newInv.subtotal, newInv.cgst, newInv.sgst, newInv.grand_total,
          newInv.status, newInv.created_at
        ]);
      } catch (e) {
        console.error('PostgreSQL invoice insert err:', e.message);
      }
    }
    return newInv;
  },

  async updateInvoiceStatus(id, status) {
    const idx = localStore.invoices.findIndex(inv => String(inv.id) === String(id) || inv.invoice_number === id);
    if (idx !== -1) {
      localStore.invoices[idx].status = status;
      saveStore();
      return localStore.invoices[idx];
    }
    return null;
  },

  async deleteInvoice(id) {
    localStore.invoices = localStore.invoices.filter(inv => String(inv.id) !== String(id) && inv.invoice_number !== id);
    saveStore();
    return true;
  },

  // --- COMPANY ACCOUNTS: PAY-INS & PAY-OUTS TRANSACTIONS ---
  async getTransactions(filters = {}) {
    if (isConnected && pool) {
      try {
        let q = 'SELECT * FROM company_transactions';
        const params = [];
        if (filters.type) {
          params.push(filters.type);
          q += ' WHERE type = $1';
        }
        q += ' ORDER BY created_at DESC';
        const res = await pool.query(q, params);
        if (res.rows && res.rows.length > 0) return res.rows;
      } catch (e) { }
    }

    let list = localStore.transactions || [];
    if (filters.type) {
      list = list.filter(t => t.type === filters.type);
    }
    if (filters.category) {
      list = list.filter(t => t.category === filters.category);
    }
    return list;
  },

  async createTransaction(txData) {
    const newTx = {
      id: txData.id || `tx-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      type: txData.type === 'PAY_OUT' ? 'PAY_OUT' : 'PAY_IN',
      category: txData.category || (txData.type === 'PAY_OUT' ? 'OTHER_OUTFLOW' : 'OTHER_INFLOW'),
      title: txData.title || (txData.type === 'PAY_OUT' ? 'Company Expense / Payout' : 'Company Billing Pay-in'),
      amount: Number(txData.amount) || 0,
      payment_mode: txData.payment_mode || 'UPI',
      reference_no: txData.reference_no || `REF-${Math.floor(100000 + Math.random() * 900000)}`,
      party_name: txData.party_name || 'SJT Tours & Travels',
      party_type: txData.party_type || 'CUSTOMER',
      driver_id: txData.driver_id || null,
      related_booking_code: txData.related_booking_code || null,
      related_invoice_no: txData.related_invoice_no || null,
      related_duty_code: txData.related_duty_code || null,
      date: txData.date || new Date().toISOString().split('T')[0],
      time: txData.time || formatIstDateTime(new Date()),
      status: txData.status || 'COMPLETED',
      notes: txData.notes || '',
      created_at: new Date().toISOString()
    };

    if (!localStore.transactions) localStore.transactions = [];
    localStore.transactions.unshift(newTx);
    saveStore();

    if (isConnected && pool) {
      try {
        await pool.query(`
          INSERT INTO company_transactions (
            id, type, category, title, amount, payment_mode, reference_no,
            party_name, party_type, driver_id, related_booking_code, related_invoice_no,
            related_duty_code, date, time, status, notes, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        `, [
          newTx.id, newTx.type, newTx.category, newTx.title, newTx.amount, newTx.payment_mode,
          newTx.reference_no, newTx.party_name, newTx.party_type, newTx.driver_id, newTx.related_booking_code,
          newTx.related_invoice_no, newTx.related_duty_code, newTx.date, newTx.time,
          newTx.status, newTx.notes, newTx.created_at
        ]);
      } catch (e) {
        console.error('PostgreSQL transaction insert err:', e.message);
      }
    }
    return newTx;
  },

  async updateTransaction(id, updates) {
    const idx = (localStore.transactions || []).findIndex(t => String(t.id) === String(id));
    if (idx !== -1) {
      localStore.transactions[idx] = { ...localStore.transactions[idx], ...updates };
      saveStore();
      return localStore.transactions[idx];
    }
    return null;
  },

  async deleteTransaction(id) {
    if (!localStore.transactions) return true;
    localStore.transactions = localStore.transactions.filter(t => String(t.id) !== String(id));
    saveStore();
    if (isConnected && pool) {
      try {
        await pool.query('DELETE FROM company_transactions WHERE id = $1', [id]);
      } catch (e) { }
    }
    return true;
  },

  async getAccountsSummary() {
    const [txs, invoices] = await Promise.all([
      this.getTransactions(),
      this.getInvoices()
    ]);

    let totalPayIn = 0;
    let totalPayOut = 0;
    let pendingPayIn = 0;
    let pendingPayOut = 0;

    for (const t of (txs || [])) {
      const amt = Number(t.amount) || 0;
      if (t.type === 'PAY_IN') {
        if (t.status === 'COMPLETED') totalPayIn += amt;
        else if (t.status === 'PENDING') pendingPayIn += amt;
      } else if (t.type === 'PAY_OUT') {
        if (t.status === 'COMPLETED') totalPayOut += amt;
        else if (t.status === 'PENDING') pendingPayOut += amt;
      }
    }

    let totalInvoiced = 0;
    let unpaidInvoiced = 0;
    for (const inv of (invoices || [])) {
      const amt = Number(inv.grand_total || inv.totalAmount) || 0;
      totalInvoiced += amt;
      if (inv.status !== 'PAID') {
        unpaidInvoiced += amt;
      }
    }

    const netCashMovement = totalPayIn - totalPayOut;
    const estimatedGstLiability = Math.round((totalPayIn * 5) / 105);

    return {
      totalPayIn,
      totalPayOut,
      netCashMovement,
      netProfit: netCashMovement,
      estimatedGstLiability,
      totalInvoiced,
      unpaidInvoiced,
      pendingPayIn,
      pendingPayOut,
      transactionCount: (txs || []).length,
      invoiceCount: (invoices || []).length
    };
  },

  // --- CORPORATE CLIENT COMPANIES DIRECTORY ---
  async getCompanies() {
    if (isConnected && pool) {
      try {
        const res = await pool.query('SELECT * FROM companies ORDER BY created_at DESC, name ASC');
        if (res.rows && res.rows.length > 0) return res.rows;
      } catch (e) { }
    }
    if (!localStore.companies || localStore.companies.length === 0) {
      localStore.companies = [...DEFAULT_CORPORATE_COMPANIES];
    }
    return localStore.companies;
  },

  async saveCompany(compData) {
    const cleanName = String(compData.name || '').trim();
    if (!cleanName) throw new Error('Company name is required');
    const rec = {
      id: compData.id || `comp-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      name: cleanName,
      client_type: compData.client_type || compData.clientType || 'CORPORATE',
      gstin: String(compData.gstin || '').trim(),
      phone: String(compData.phone || '').trim(),
      address: String(compData.address || '').trim(),
      place_of_supply: String(compData.place_of_supply || compData.placeOfSupply || '29-Karnataka').trim(),
      default_vehicle_type: String(compData.default_vehicle_type || compData.defaultVehicleType || 'SEDAN').trim(),
      default_vehicle_model: String(compData.default_vehicle_model || compData.defaultVehicleModel || '').trim(),
      default_vehicle_reg: String(compData.default_vehicle_reg || compData.defaultVehicleReg || '').trim(),
      default_item_name: String(compData.default_item_name || compData.defaultItemName || 'Passenger Transport Services').trim(),
      default_hsn_sac: String(compData.default_hsn_sac || compData.defaultHsnSac || '9964').trim(),
      default_rate_per_unit: Number(compData.default_rate_per_unit ?? compData.defaultRatePerUnit) || 650,
      default_gst_rate: Number(compData.default_gst_rate ?? compData.defaultGstRate) || 18,
      created_at: new Date().toISOString()
    };

    if (!localStore.companies) localStore.companies = [...DEFAULT_CORPORATE_COMPANIES];
    localStore.companies = [rec, ...localStore.companies.filter(c => c.id !== rec.id && c.name.toLowerCase() !== rec.name.toLowerCase())];
    saveStore();

    if (isConnected && pool) {
      try {
        await pool.query(
          `INSERT INTO companies (
             id, name, client_type, gstin, phone, address, place_of_supply,
             default_vehicle_type, default_vehicle_model, default_vehicle_reg,
             default_item_name, default_hsn_sac, default_rate_per_unit, default_gst_rate, created_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name, client_type = EXCLUDED.client_type, gstin = EXCLUDED.gstin,
             phone = EXCLUDED.phone, address = EXCLUDED.address, place_of_supply = EXCLUDED.place_of_supply,
             default_vehicle_type = EXCLUDED.default_vehicle_type, default_vehicle_model = EXCLUDED.default_vehicle_model,
             default_vehicle_reg = EXCLUDED.default_vehicle_reg, default_item_name = EXCLUDED.default_item_name,
             default_hsn_sac = EXCLUDED.default_hsn_sac, default_rate_per_unit = EXCLUDED.default_rate_per_unit,
             default_gst_rate = EXCLUDED.default_gst_rate`,
          [
            rec.id, rec.name, rec.client_type, rec.gstin, rec.phone, rec.address, rec.place_of_supply,
            rec.default_vehicle_type, rec.default_vehicle_model, rec.default_vehicle_reg,
            rec.default_item_name, rec.default_hsn_sac, rec.default_rate_per_unit, rec.default_gst_rate, rec.created_at
          ]
        );
      } catch (e) { console.error('PostgreSQL saveCompany err:', e.message); }
    }
    return rec;
  },

  async deleteCompany(id) {
    if (localStore.companies) {
      localStore.companies = localStore.companies.filter(c => String(c.id) !== String(id));
      saveStore();
    }
    if (isConnected && pool) {
      try { await pool.query('DELETE FROM companies WHERE id = $1', [String(id)]); } catch {}
    }
    return true;
  }
};
