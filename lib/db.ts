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
  `ALTER TABLE items ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT ''`,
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

type SeedItem = { name: string; img: string; aliases?: string[] };
const SANDWICHES: SeedItem[] = [
  { name: "ساندوتش جبنة رومي", img: "sandwich-roumi" },
  { name: "ساندوتش جبنة بيضا بالخيار", img: "sandwich-white-cheese" },
  { name: "ساندوتش تركي", img: "sandwich-turkey" },
  { name: "ساندوتش فراخ بانيه", img: "sandwich-chicken", aliases: ["ساندوتش فراخ"] },
  { name: "ساندوتش بيض", img: "sandwich-egg" },
  { name: "ساندوتش تونة", img: "sandwich-tuna" },
  { name: "ساندوتش لانشون", img: "sandwich-luncheon" },
];

const SEED_MENU: { name: string; emoji: string; min: number; max: number; items: SeedItem[] }[] = [
  { name: "السندوتشات", emoji: "🥪", min: 2, max: 2, items: SANDWICHES },
  { name: "خضار", emoji: "🥕", min: 1, max: 1, items: [
    { name: "خيار وجزر", img: "cucumber-carrot" }, { name: "ذرة", img: "corn" }, { name: "طماطم شيري", img: "cherry-tomato" }] },
  { name: "فاكهة", emoji: "🍎", min: 1, max: 1, items: [
    { name: "موز", img: "banana" }, { name: "تفاح", img: "apple" }, { name: "يوسفي", img: "tangerine" }, { name: "عنب", img: "grapes" }] },
  { name: "سناك", emoji: "🍪", min: 2, max: 2, items: [
    { name: "كوكيز", img: "cookies" }, { name: "كيك", img: "cake" }, { name: "بسكويت", img: "biscuit" },
    { name: "شيبسي بيكد", img: "baked-chips" }, { name: "مكسرات", img: "nuts" }] },
  { name: "مشروب", emoji: "🧃", min: 1, max: 1, items: [
    { name: "مياه", img: "water" }, { name: "عصير برتقال", img: "orange-juice" }, { name: "لبن", img: "milk" }, { name: "لبن شوكولاتة", img: "chocolate-milk" }] },
];

const imgUrl = (slug: string) => `/menu/${slug}.svg`;

export const DEFAULT_SETTINGS: Record<string, string> = {
  brand_name: "LunchBox",
  school_name: "اسم المدرسة",
  price: "65",
  cutoff: "19:00",
  closed_weekdays: "5,6",
  instapay_handle: "01274916710",
  instapay_link: "",
  business_whatsapp: "01274916710",
  classes: "",
};

/** One-time data updates for databases created by earlier versions. Each runs once. */
const MIGRATIONS: { id: string; run: (exec: Executor) => Promise<void> }[] = [
  {
    // 2 sandwiches (required) out of 7, menu illustrations, Instapay number
    id: "menu-v2",
    run: async (exec) => {
      let [main] = await exec(
        `SELECT id FROM categories WHERE name IN ('الوجبة الأساسية', 'السندوتشات') ORDER BY sort, id LIMIT 1`
      );
      if (!main) {
        await exec(`UPDATE categories SET sort = sort + 1`);
        [main] = await exec(`INSERT INTO categories(name, emoji, sort) VALUES ('السندوتشات', '🥪', 0) RETURNING id`);
      }
      await exec(
        `UPDATE categories SET name = 'السندوتشات', emoji = '🥪', min_select = 2, max_select = 2, active = true WHERE id = $1`,
        [main.id]
      );
      await exec(`DELETE FROM images WHERE id IN (SELECT image_id FROM items WHERE category_id = $1 AND name IN ('فطيرة جبنة', 'مكرونة'))`, [main.id]);
      await exec(`DELETE FROM items WHERE category_id = $1 AND name IN ('فطيرة جبنة', 'مكرونة')`, [main.id]);
      for (const [i, sw] of SANDWICHES.entries()) {
        const names = [sw.name, ...(sw.aliases ?? [])];
        const [found] = await exec(`SELECT id FROM items WHERE category_id = $1 AND name = ANY($2::text[]) LIMIT 1`, [main.id, names]);
        if (found) {
          await exec(`UPDATE items SET name = $2, sort = $3, available = true, image_url = $4 WHERE id = $1`, [found.id, sw.name, i, imgUrl(sw.img)]);
        } else {
          await exec(`INSERT INTO items(category_id, name, sort, image_url) VALUES ($1,$2,$3,$4)`, [main.id, sw.name, i, imgUrl(sw.img)]);
        }
      }
      for (const c of SEED_MENU.slice(1)) {
        for (const it of c.items) {
          await exec(`UPDATE items SET image_url = $2 WHERE name = $1 AND image_url = ''`, [it.name, imgUrl(it.img)]);
        }
      }
      await exec(`UPDATE settings SET value = '01274916710' WHERE key = 'instapay_handle'`);
    },
  },
  {
    // Parents send the order summary on WhatsApp to the same number as Instapay
    id: "whatsapp-v1",
    run: async (exec) => {
      await exec(`UPDATE settings SET value = '01274916710' WHERE key = 'business_whatsapp' AND value = ''`);
    },
  },
];

async function seed(exec: Executor) {
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    await exec(`INSERT INTO settings(key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING`, [k, v]);
  }
  await exec(`INSERT INTO settings(key, value) VALUES ('migrations', '') ON CONFLICT (key) DO NOTHING`);
  const [{ n }] = await exec(`SELECT count(*)::int AS n FROM categories`);
  if (n === 0) {
    let cs = 0;
    for (const c of SEED_MENU) {
      const [cat] = await exec(
        `INSERT INTO categories(name, emoji, min_select, max_select, sort) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [c.name, c.emoji, c.min, c.max, cs++]
      );
      let is = 0;
      for (const it of c.items) {
        await exec(`INSERT INTO items(category_id, name, sort, image_url) VALUES ($1,$2,$3,$4)`, [cat.id, it.name, is++, imgUrl(it.img)]);
      }
    }
    await exec(`UPDATE settings SET value = $1 WHERE key = 'migrations'`, [MIGRATIONS.map((m) => m.id).join(",")]);
    return;
  }
  const [{ value }] = await exec(`SELECT value FROM settings WHERE key = 'migrations'`);
  const done = new Set(String(value).split(",").filter(Boolean));
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    await m.run(exec);
    done.add(m.id);
    await exec(`UPDATE settings SET value = $1 WHERE key = 'migrations'`, [[...done].join(",")]);
  }
}
