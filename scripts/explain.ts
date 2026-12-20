// รัน EXPLAIN ANALYZE แล้วสรุป 3 จุดที่ต้องดู
//   pnpm explain a                 query ของ lab A (ประวัติออเดอร์ของ user 123)
//   pnpm explain a-search          query ของโจทย์เสริม lab A (ค้นอีเมลไม่สนตัวพิมพ์)
//   pnpm explain "SELECT ..."      query ที่เขียนเอง
import 'dotenv/config';
import { Client } from 'pg';

const PRESETS: Record<string, string> = {
  a: 'SELECT * FROM orders WHERE user_id = 123 ORDER BY created_at DESC',
  'a-search': "SELECT * FROM users WHERE email ILIKE 'USER500@example.com'",
};

const arg = process.argv.slice(2).join(' ').trim();
if (!arg) {
  console.log('วิธีใช้: pnpm explain a  ·  pnpm explain a-search  ·  pnpm explain "SELECT ..."');
  process.exit(1);
}
const sql = PRESETS[arg] ?? arg;

const db = new Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query(sql); // รันหนึ่งรอบก่อน ให้ข้อมูลอยู่ใน memory เหมือนตอนระบบทำงานจริง
  const { rows } = await db.query<{ 'QUERY PLAN': string }>(`EXPLAIN ANALYZE ${sql}`);
  const plan = rows.map((r) => r['QUERY PLAN']);

  console.log(`\n${sql}\n`);
  console.log(plan.join('\n'));

  // จุดที่ 1: อ่านทั้งตาราง (Seq Scan) หรือกระโดดตาม index
  const seq = plan.filter((l) => /Seq Scan on/.test(l));
  const idx = plan.filter((l) => /Index (Only )?Scan|Bitmap Index Scan/.test(l));
  // จุดที่ 2: แถวที่อ่านแล้วทิ้ง · ถ้ามี worker หลายตัว ตัวเลขในแต่ละบรรทัดเป็นของ worker หนึ่งตัว ต้องคูณ loops
  let removed = 0;
  let approx = false;
  plan.forEach((line, i) => {
    const m = line.match(/Rows Removed by Filter: (\d+)/);
    if (!m) return;
    const parent = plan.slice(0, i).reverse().find((l) => /loops=\d+/.test(l)) ?? '';
    const loops = Number(parent.match(/loops=(\d+)/)?.[1] ?? 1);
    removed += Number(m[1]) * loops;
    if (loops > 1) approx = true; // EXPLAIN แสดงค่าเฉลี่ยต่อ worker ผลคูณจึงคลาดได้เล็กน้อย
  });
  // จุดที่ 3: เวลาที่ DB ใช้จริง
  const time = plan.find((l) => l.startsWith('Execution Time'))?.replace('Execution Time: ', '') ?? '?';

  console.log('\n── สรุป 3 จุด ──');
  if (seq.length) console.log(`1. วิธีอ่าน:   ❌ Seq Scan อ่านทั้งตาราง${seq.some((l) => l.includes('Parallel')) ? ' (Parallel = แบ่ง worker ช่วยกันอ่าน แต่ก็ยังอ่านทั้งตาราง)' : ''}`);
  else if (idx.length) console.log(`1. วิธีอ่าน:   ✅ ใช้ index (${idx[0].trim().split('  ')[0].replace('->', '').trim()})`);
  else console.log('1. วิธีอ่าน:   ดูใน plan ด้านบน');
  console.log(`2. อ่านแล้วทิ้ง: ${removed ? `${approx ? 'ประมาณ ' : ''}${removed.toLocaleString()} แถว` : '0 แถว ✅'}`);
  console.log(`3. เวลาที่ DB ใช้: ${time}`);
} finally {
  await db.end();
}
