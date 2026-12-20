// ยิง request ไปที่ API แล้วสรุปเวลาและจำนวน SQL
//   pnpm hit /orders                  ยิง 20 ครั้งทีละครั้ง
//   pnpm hit /orders -n 50            ยิง 50 ครั้ง
//   pnpm hit /products/top10 -c 50    ยิงพร้อมกัน 50 request (ใช้ดู cache stampede)
const API = `http://localhost:${process.env.PORT ?? 3000}`;

const args = process.argv.slice(2);
const opt = (flag: string, def: number) => {
  const i = args.indexOf(flag);
  return i >= 0 ? Number(args[i + 1]) : def;
};
// path คือ argument ตัวแรกที่ไม่ใช่ flag และไม่ใช่ค่าของ flag · รับทั้ง /orders และ orders
const raw = args.find((a, i) => !a.startsWith('-') && !['-n', '-c'].includes(args[i - 1]));
const path = raw ? '/' + raw.replace(/^\/+/, '') : undefined;
if (!path) {
  console.log('วิธีใช้: pnpm hit /orders  [-n จำนวนครั้ง]  [-c ยิงพร้อมกันกี่ request]');
  process.exit(1);
}
const concurrent = opt('-c', 0);
const total = concurrent || opt('-n', 20);

type Result = { status: number; ms: number; sql: number; server: string };

async function once(): Promise<Result> {
  const t = performance.now();
  const res = await fetch(API + path);
  await res.arrayBuffer();
  return {
    status: res.status,
    ms: performance.now() - t,
    sql: Number(res.headers.get('x-sql-count') ?? NaN),
    server: res.headers.get('x-response-time') ?? '?',
  };
}

let results: Result[];
try {
  if (concurrent) {
    results = await Promise.all(Array.from({ length: concurrent }, once));
  } else {
    results = [];
    for (let i = 0; i < total; i++) results.push(await once());
  }
} catch {
  console.log(`ต่อ API ที่ ${API} ไม่ได้ · เปิดอีก terminal แล้วรัน pnpm start:dev ก่อน`);
  process.exit(1);
}

const ms = results.map((r) => r.ms).sort((a, b) => a - b);
const pct = (p: number) => ms[Math.min(ms.length - 1, Math.floor((p / 100) * ms.length))];
const sqlTotal = results.reduce((s, r) => s + (Number.isNaN(r.sql) ? 0 : r.sql), 0);
const statuses = Object.entries(
  results.reduce<Record<number, number>>((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {}),
)
  .map(([s, n]) => `${s} × ${n}`)
  .join(', ');

console.log(`\nGET ${path} · ${total} request${concurrent ? ` (ยิงพร้อมกัน)` : ''}`);
console.log(`status:        ${statuses}`);
console.log(`เวลา (ms):     เร็วสุด ${ms[0].toFixed(1)} · ค่ากลาง ${pct(50).toFixed(1)} · ช้าสุด ${ms[ms.length - 1].toFixed(1)}`);
console.log(`SQL ต่อ request: ${results[0].sql}${concurrent ? ` · รวมทั้งหมด ${sqlTotal} ครั้ง` : ''}`);
