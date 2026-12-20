// สร้างข้อมูลร้านค้าจำลองด้วย SQL generate_series (เร็วกว่า prisma.createMany หลายเท่า)
//   pnpm seed          ข้ามถ้ามีข้อมูลครบแล้ว
//   pnpm seed --force  ลบข้อมูลเดิมแล้วสร้างใหม่
import 'dotenv/config';
import argon2 from 'argon2';
import { Client } from 'pg';

const USERS = 100_000;
const PRODUCTS = 2_000;
const ORDERS = 1_000_000;
const ITEMS_PER_ORDER = 3;
const TARGET_USER = 123; // user ที่ใช้ในสไลด์และ lab A: มี 12 ออเดอร์พอดี
const TARGET_USER_ORDERS = 12;

const force = process.argv.includes('--force');
const db = new Client({ connectionString: process.env.DATABASE_URL });

async function step(label: string, sql: string, params: unknown[] = []) {
  const t = performance.now();
  process.stdout.write(`  ${label} ... `);
  await db.query(sql, params);
  console.log(`${((performance.now() - t) / 1000).toFixed(1)} วินาที`);
}

async function main() {
  await db.connect();

  const { rows } = await db.query<{ n: string }>('SELECT count(*) AS n FROM orders');
  if (!force && Number(rows[0].n) >= ORDERS) {
    console.log(`มีข้อมูลครบแล้ว (orders ${Number(rows[0].n).toLocaleString()} แถว) ข้าม seed · ใช้ --force ถ้าต้องการสร้างใหม่`);
    return;
  }

  console.log('seed ข้อมูลร้านค้า (ครั้งแรกใช้เวลาประมาณ 1–2 นาที)');
  const started = performance.now();
  const hash = await argon2.hash('password123');

  // ปิดการเช็ค foreign key ระหว่าง seed เพื่อให้เร็วขึ้น (ข้อมูลที่สร้างถูกต้องอยู่แล้ว)
  await db.query("SET session_replication_role = 'replica'");
  await db.query('SELECT setseed(0.42)');

  await step(
    'ล้างข้อมูลเดิม',
    'TRUNCATE sent_emails, order_items, orders, products, users RESTART IDENTITY CASCADE',
  );

  await step(
    `users ${USERS.toLocaleString()} คน`,
    `INSERT INTO users (email, name, password_hash, created_at)
     SELECT 'user' || g || '@example.com', 'User ' || g, $1,
            now() - random() * interval '3 years'
     FROM generate_series(1, $2::int) g`,
    [hash, USERS],
  );

  await step(
    `products ${PRODUCTS.toLocaleString()} ชิ้น`,
    `INSERT INTO products (name, category, price)
     SELECT (ARRAY['เสื้อ','กางเกง','รองเท้า','กระเป๋า','หมวก','แก้ว','หูฟัง','สายชาร์จ','สมุด','ปากกา'])[1 + g % 10]
            || ' รุ่น ' || g,
            (ARRAY['แฟชั่น','ไอที','เครื่องเขียน','ของใช้'])[1 + g % 4],
            50 + floor(random() * 4950)::int
     FROM generate_series(1, $1::int) g`,
    [PRODUCTS],
  );

  // ออเดอร์ทั่วไปสุ่ม user โดยเว้น user 123 ไว้ ส่วน user 123 ได้ออเดอร์ทุกๆ STRIDE ใบ
  // ออเดอร์ของ user 123 จึงกระจายอยู่ทั่วตาราง เหมือนข้อมูลจริงที่ลูกค้าสั่งเป็นระยะ
  const stride = Math.floor(ORDERS / TARGET_USER_ORDERS);
  await step(
    `orders ${ORDERS.toLocaleString()} ใบ`,
    `INSERT INTO orders (user_id, status, total, shipping_address, email_sent, created_at)
     SELECT CASE WHEN g % $4::int = 0 AND g / $4::int <= $5::int THEN $1
                 WHEN u >= $1 THEN u + 1 ELSE u END,
            (ARRAY['paid','shipped','delivered','cancelled'])[1 + floor(random() * 4)::int],
            100 + floor(random() * 19900)::int,
            'บ้านเลขที่ ' || (1 + g % 999) || '/' || (1 + g % 97) || ' ซอย ' || (1 + g % 120) || ' ถนน'
              || (ARRAY['สุขุมวิท','พหลโยธิน','รัชดาภิเษก','ลาดพร้าว','เพชรบุรี','สาทร'])[1 + g % 6]
              || ' แขวง' || (ARRAY['คลองตันเหนือ','จตุจักร','ห้วยขวาง','สามเสนใน','บางรัก','ทุ่งมหาเมฆ'])[1 + g % 6]
              || ' เขต' || (ARRAY['วัฒนา','จตุจักร','ห้วยขวาง','พญาไท','บางรัก','สาทร'])[1 + g % 6]
              || ' กรุงเทพมหานคร ' || (10100 + (g % 40) * 10),
            true,
            now() - random() * interval '2 years'
     FROM (SELECT g, 1 + floor(random() * ($2::int - 1))::int AS u
           FROM generate_series(1, $3::int) g) s`,
    [TARGET_USER, USERS, ORDERS, stride, TARGET_USER_ORDERS],
  );

  // สินค้าเลขต้นๆ ขายดีกว่า (power 3) เพื่อให้ "ขายดี 10 อันดับ" มีความหมาย
  await step(
    `order_items ${(ORDERS * ITEMS_PER_ORDER).toLocaleString()} รายการ`,
    `INSERT INTO order_items (order_id, product_id, quantity, price)
     SELECT o.id,
            1 + floor(power(random(), 3) * $1::int)::int,
            1 + floor(random() * 3)::int,
            50 + floor(random() * 4950)::int
     FROM orders o CROSS JOIN generate_series(1, $2::int)`,
    [PRODUCTS, ITEMS_PER_ORDER],
  );

  await step('อัปเดตสถิติให้ query planner (ANALYZE)', 'ANALYZE');

  console.log(`เสร็จใน ${((performance.now() - started) / 1000).toFixed(1)} วินาที`);
}

main()
  .catch((err) => {
    console.error('seed ไม่สำเร็จ:', err.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
