import "server-only";

type Row = Record<string, any>;
type Executor = (text: string, params?: unknown[]) => Promise<Row[]>;

const g = globalThis as unknown as { __lbDb?: Promise<Executor> };

async function connect(): Promise<Executor> {
  let url = process.env.DATABASE_URL?.trim().replace(/^["']|["']$/g, "");
  if (!url && process.env.VERCEL) {
    throw new Error("DATABASE_URL is missing: add it in Vercel → Settings → Environment Variables, then Redeploy");
  }
  if (url) {
    if (url.includes("[YOUR-PASSWORD]")) throw new Error("DATABASE_URL still contains [YOUR-PASSWORD]: replace it with the real password");
    // sslmode in the URL overrides our ssl option and makes pg reject Supabase's certificate chain
    url = url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "");
    const { Pool } = await import("pg");
    const pool = new Pool({
      connectionString: url,
      connectionTimeoutMillis: 10000,
      max: 3,
      ssl: url.includes("localhost") ? undefined : { rejectUnauthorized: false },
    });
    return async (text, params = []) => (await pool.query(text, params as any[])).rows;
  }
  // Local fallback: embedded Postgres stored on disk (no setup needed)
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  mkdirSync("./.data", { recursive: true });
  const pg = new PGlite("./.data/pglite");
  await pg.waitReady;
  return async (text, params = []) => (await pg.query<Row>(text, params as any[])).rows;
}

async function init(): Promise<Executor> {
  const exec = await connect();
  for (const stmt of SCHEMA) await exec(stmt);
  await seed(exec);
  return exec;
}

export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  if (!g.__lbDb) {
    g.__lbDb = init().catch((e) => {
      g.__lbDb = undefined;
      throw e;
    });
  }
  const exec = await g.__lbDb;
  return (await exec(text, params)) as T[];
}

export async function q1<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS images (
     id SERIAL PRIMARY KEY,
     kind TEXT NOT NULL,
     mime TEXT NOT NULL,
     data BYTEA NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS categories (
     id SERIAL PRIMARY KEY,
     name TEXT NOT NULL,
     emoji TEXT NOT NULL DEFAULT '🍽️',
     min_select INT NOT NULL DEFAULT 1,
     max_select INT NOT NULL DEFAULT 1,
     sort INT NOT NULL DEFAULT 0,
     active BOOLEAN NOT NULL DEFAULT true)`,
  `CREATE TABLE IF NOT EXISTS items (
     id SERIAL PRIMARY KEY,
     category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     description TEXT NOT NULL DEFAULT '',
     image_id INT,
     available BOOLEAN NOT NULL DEFAULT true,
     sort INT NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS holidays (day TEXT PRIMARY KEY, note TEXT NOT NULL DEFAULT '')`,
  `CREATE SEQUENCE IF NOT EXISTS order_no START 1001`,
  `CREATE TABLE IF NOT EXISTS orders (
     id INT PRIMARY KEY DEFAULT nextval('order_no'),
     phone TEXT NOT NULL,
     delivery_date TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending',
     unit_price INT NOT NULL,
     total INT NOT NULL,
     payment_image_id INT,
     admin_note TEXT NOT NULL DEFAULT '',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS orders_date_idx ON orders(delivery_date)`,
  `CREATE INDEX IF NOT EXISTS orders_phone_idx ON orders(phone)`,
  `CREATE TABLE IF NOT EXISTS order_boxes (
     id SERIAL PRIMARY KEY,
     order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
     child_name TEXT NOT NULL,
     child_class TEXT NOT NULL,
     allergies TEXT NOT NULL DEFAULT '',
     items JSONB NOT NULL)`,
];

const SEED_MENU: { name: string; emoji: string; min: number; max: number; items: string[] }[] = [
  { name: "الوجبة الأساسية", emoji: "🥪", min: 1, max: 1, items: ["ساندوتش جبنة رومي", "ساندوتش تركي", "ساندوتش فراخ", "ساندوتش بيض", "فطيرة جبنة", "مكرونة"] },
  { name: "خضار", emoji: "🥕", min: 1, max: 1, items: ["خيار وجزر", "ذرة", "طماطم شيري"] },
  { name: "فاكهة", emoji: "🍎", min: 1, max: 1, items: ["موز", "تفاح", "يوسفي", "عنب"] },
  { name: "سناك", emoji: "🍪", min: 2, max: 2, items: ["كوكيز", "كيك", "بسكويت", "شيبسي بيكد", "مكسرات"] },
  { name: "مشروب", emoji: "🧃", min: 1, max: 1, items: ["مياه", "عصير برتقال", "لبن", "لبن شوكولاتة"] },
];

export const DEFAULT_SETTINGS: Record<string, string> = {
  brand_name: "LunchBox",
  school_name: "اسم المدرسة",
  price: "65",
  cutoff: "19:00",
  closed_weekdays: "5,6",
  instapay_handle: "",
  instapay_link: "",
  business_whatsapp: "",
  classes: "",
};

async function seed(exec: Executor) {
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    await exec(`INSERT INTO settings(key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING`, [k, v]);
  }
  const [{ n }] = await exec(`SELECT count(*)::int AS n FROM categories`);
  if (n > 0) return;
  let cs = 0;
  for (const c of SEED_MENU) {
    const [cat] = await exec(
      `INSERT INTO categories(name, emoji, min_select, max_select, sort) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [c.name, c.emoji, c.min, c.max, cs++]
    );
    let is = 0;
    for (const it of c.items) {
      await exec(`INSERT INTO items(category_id, name, sort) VALUES ($1,$2,$3)`, [cat.id, it, is++]);
    }
  }
}
