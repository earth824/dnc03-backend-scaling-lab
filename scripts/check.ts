// เช็คว่าเครื่องพร้อมทำ lab: pnpm check
// ทุกข้อต้องขึ้น ✅ ถ้ามี ❌ ให้ทำตามคำแนะนำที่พิมพ์ออกมา หรือส่งภาพหน้าจอให้ผู้สอน
import 'dotenv/config';
import { Redis } from 'ioredis';
import { Client } from 'pg';

const API = `http://localhost:${process.env.PORT ?? 3000}`;
let failed = 0;

function pass(msg: string) {
  console.log(`✅ ${msg}`);
}
function fail(msg: string, hint: string) {
  failed++;
  console.log(`❌ ${msg}\n   → ${hint}`);
}

async function main() {
  const major = Number(process.versions.node.split('.')[0]);
  if (major === 24) pass(`Node ${process.versions.node}`);
  else fail(`Node ${process.versions.node} (lab นี้ทดสอบกับ Node 24)`, 'เปิดโปรเจกต์ใน devcontainer หรือ Codespaces');

  const db = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await db.connect();
    pass('ต่อ Postgres ได้');
    const { rows } = await db.query<{ orders: string; items: string; u123: string }>(
      `SELECT (SELECT count(*) FROM orders) AS orders,
              (SELECT count(*) FROM order_items) AS items,
              (SELECT count(*) FROM orders WHERE user_id = 123) AS u123`,
    );
    const r = rows[0];
    if (Number(r.orders) === 1_000_000 && Number(r.items) === 3_000_000 && Number(r.u123) === 12)
      pass('ข้อมูล seed ครบ (orders 1,000,000 · order_items 3,000,000)');
    else fail(`ข้อมูล seed ไม่ครบ (orders ${r.orders}, order_items ${r.items})`, 'รัน pnpm seed --force');

    const idx = await db.query(
      `SELECT indexname FROM pg_indexes WHERE tablename = 'orders' AND indexname <> 'orders_pkey'`,
    );
    if (idx.rowCount === 0) pass('ตาราง orders ยังไม่มี index (พร้อมสำหรับ lab A)');
    else console.log(`ℹ️  ตาราง orders มี index แล้ว: ${idx.rows.map((x) => x.indexname).join(', ')} (ทำ lab A ไปแล้ว?)`);
  } catch (err) {
    fail(`ต่อ Postgres ไม่ได้: ${(err as Error).message}`, 'เช็คว่า container postgres ทำงานอยู่ (Rebuild Container)');
  } finally {
    await db.end().catch(() => {});
  }

  const redis = new Redis(process.env.REDIS_URL ?? '', { lazyConnect: true, maxRetriesPerRequest: 1 });
  try {
    await redis.connect();
    await redis.ping();
    pass('ต่อ Redis ได้');
  } catch (err) {
    fail(`ต่อ Redis ไม่ได้: ${(err as Error).message}`, 'เช็คว่า container redis ทำงานอยู่ (Rebuild Container)');
  } finally {
    redis.disconnect();
  }

  try {
    const res = await fetch(`${API}/health`);
    if (res.ok && res.headers.get('x-sql-count') !== null) pass(`API ตอบที่ ${API}`);
    else fail(`API ตอบ ${res.status}`, 'ดู error ใน terminal ที่รัน pnpm start:dev');
  } catch {
    fail(`API ยังไม่ทำงานที่ ${API}`, 'เปิด terminal อีกอันแล้วรัน pnpm start:dev แล้วรัน pnpm check ใหม่');
  }

  console.log(failed === 0 ? '\nพร้อมเรียนแล้ว 🎉' : `\nยังมี ${failed} ข้อที่ต้องแก้`);
  process.exitCode = failed === 0 ? 0 : 1;
}

await main();
