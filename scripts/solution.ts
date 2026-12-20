// ทำ lab ไม่ทัน อยากไปต่อ: ดึงเฉลยของ lab นั้นมาวางทับ (ยังอยู่บน branch main)
//   pnpm solution a | b | c | e
// ไฟล์ของ lab นั้นจะถูกแทนด้วยเฉลย · โค้ดที่คุณแก้ไว้ใน lab นั้นจะหายไป
import 'dotenv/config';
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { Client } from 'pg';

const FILES: Record<string, string[]> = {
  a: ['prisma/schema.prisma', 'prisma/migrations'],
  b: ['src/lab-b-n-plus-1'],
  c: ['src/lab-c-cache'],
  e: ['src/lab-e-rate-limit'],
};

const lab = process.argv[2]?.toLowerCase();
if (!lab || !FILES[lab]) {
  console.log('วิธีใช้: pnpm solution a | b | c | e');
  process.exit(1);
}

const sh = (cmd: string) => execSync(cmd, { stdio: 'pipe', encoding: 'utf8' }).trim();

// หา branch เฉลย: ใช้ของบน GitHub ก่อน ถ้าไม่มีค่อยใช้ branch ในเครื่อง
let ref = 'origin/solution';
try {
  sh('git fetch origin solution');
} catch {
  try {
    sh('git rev-parse --verify solution');
    ref = 'solution';
  } catch {
    console.log('หา branch solution ไม่เจอ · ลอง git fetch origin แล้วรันใหม่');
    process.exit(1);
  }
}

if (lab === 'a') await prepareLabA();

sh(`git checkout ${ref} -- ${FILES[lab].join(' ')}`);
console.log(`✅ ดึงเฉลย lab ${lab.toUpperCase()} จาก ${ref} แล้ว: ${FILES[lab].join(', ')}`);

if (lab === 'a') {
  console.log('กำลัง migrate ให้ DB มี index ตามเฉลย ...');
  execSync('pnpm prisma migrate deploy', { stdio: 'inherit' });
  execSync('pnpm prisma generate', { stdio: 'inherit' });
}
console.log('ถ้ารัน pnpm start:dev อยู่ server จะ reload เอง · ถ้าไม่ได้รัน ให้รัน pnpm start:dev');

// lab A เปลี่ยน schema และ DB · ถ้าผู้เรียนสร้าง migration ของตัวเองไปแล้ว ต้องถอยออกก่อน
// ไม่อย่างนั้น Prisma จะเห็นว่า DB ไม่ตรงกับไฟล์ migration (drift) แล้วขอล้าง DB ซึ่งต้อง seed ใหม่
async function prepareLabA() {
  const tracked = new Set(
    sh('git ls-files prisma/migrations')
      .split('\n')
      .map((p) => p.split('/')[2])
      .filter(Boolean),
  );
  const own = existsSync('prisma/migrations')
    ? readdirSync('prisma/migrations', { withFileTypes: true })
        .filter((d) => d.isDirectory() && !tracked.has(d.name))
        .map((d) => d.name)
    : [];

  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    // ลบ index บน orders ที่ผู้เรียนสร้างเอง (เหลือไว้แค่ primary key)
    const { rows } = await db.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE tablename = 'orders' AND indexname <> 'orders_pkey'`,
    );
    for (const { indexname } of rows) {
      await db.query(`DROP INDEX IF EXISTS "${indexname}"`);
      console.log(`ลบ index ที่สร้างเองออก: ${indexname}`);
    }
    // ลบประวัติ migration ที่ผู้เรียนสร้างเอง ทั้งในตาราง _prisma_migrations และในโฟลเดอร์
    for (const name of own) {
      await db.query('DELETE FROM _prisma_migrations WHERE migration_name = $1', [name]);
      rmSync(`prisma/migrations/${name}`, { recursive: true, force: true });
      console.log(`ลบ migration ที่สร้างเองออก: ${name}`);
    }
  } finally {
    await db.end();
  }
}
