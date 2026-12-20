// จำลองบอทเดารหัสผ่าน: ยิง POST /auth/login รัวๆ
//   pnpm flood           ยิง 100 ครั้ง ทีละ 10 request พร้อมกัน
//   pnpm flood -n 300    ยิง 300 ครั้ง
const API = `http://localhost:${process.env.PORT ?? 3000}`;
const args = process.argv.slice(2);
const i = args.indexOf('-n');
const total = i >= 0 ? Number(args[i + 1]) : 100;
const PARALLEL = 10;

const counts: Record<number, number> = {};
let retryAfter: string | null = null;
let sent = 0;
const started = performance.now();

async function worker() {
  while (sent < total) {
    const n = sent++;
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'user1@example.com', password: `guess-${n}` }),
    });
    await res.arrayBuffer();
    counts[res.status] = (counts[res.status] ?? 0) + 1;
    if (res.status === 429 && !retryAfter) retryAfter = res.headers.get('retry-after');
  }
}

try {
  await Promise.all(Array.from({ length: PARALLEL }, worker));
} catch {
  console.log(`ต่อ API ที่ ${API} ไม่ได้ · เปิดอีก terminal แล้วรัน pnpm start:dev ก่อน`);
  process.exit(1);
}

const sec = (performance.now() - started) / 1000;
console.log(`\nยิง POST /auth/login ${total} ครั้ง ใน ${sec.toFixed(1)} วินาที`);
for (const [status, n] of Object.entries(counts)) {
  const label =
    status === '401' ? 'server เช็ครหัสผ่านให้ (เปลือง CPU)' : status === '429' ? 'ถูกปฏิเสธก่อนถึงโค้ด login' : '';
  console.log(`  ${status} × ${n}  ${label}`);
}
if (retryAfter) console.log(`Retry-After: ${retryAfter} วินาที`);
