# Backend Scaling Lab

Lab ประกอบคอร์ส **Backend Scaling Concepts** · ร้านค้าจำลองที่ช้าอยู่หลายจุด คุณจะได้เจออาการเอง วัดเอง แก้เอง แล้ววัดซ้ำว่าดีขึ้นจริง

ร้านนี้มีข้อมูลขนาดพอให้เห็นปัญหาจริง: user 100,000 คน · ออเดอร์ 1,000,000 ใบ · รายการสินค้าในออเดอร์ 3,000,000 รายการ

## สิ่งที่จะได้ทำ

| | หัวข้อในสไลด์ | โจทย์ |
|---|---|---|
| Lab A | Database indexing | [labs/a-index.md](labs/a-index.md) |
| Lab B | N+1 problem | [labs/b-n-plus-1.md](labs/b-n-plus-1.md) |
| Lab C | Caching (Redis) | [labs/c-cache.md](labs/c-cache.md) |
| Lab E | Rate limiting | [labs/e-rate-limit.md](labs/e-rate-limit.md) |

## ติดตั้ง (~10 นาที)

เลือกทางใดทางหนึ่ง ทั้งสามทางได้ environment เดียวกัน: Node 24 · PostgreSQL 17 · Redis 7 · ข้อมูลร้านค้าพร้อมใช้

### ทางที่ 1: GitHub Codespaces (แนะนำ ไม่ต้องติดตั้งอะไรในเครื่อง)

1. เปิด **https://codespaces.new/earth824/dnc03-backend-scaling-lab** แล้วกด **Create codespace**
2. รอจน terminal ขึ้นว่า `เสร็จใน ... วินาที` · ครั้งแรกใช้เวลาประมาณ 3–5 นาที ระบบติดตั้ง package และสร้างข้อมูลให้

บัญชี GitHub ฟรีใช้ Codespaces ได้ประมาณ 60 ชั่วโมงต่อเดือน พอสำหรับคอร์สนี้

### ทางที่ 2: clone มารันในเครื่องด้วย Dev Containers

ต้องมี [Docker Desktop](https://www.docker.com/products/docker-desktop/) และ VS Code พร้อมส่วนขยาย **Dev Containers**

```bash
git clone https://github.com/earth824/dnc03-backend-scaling-lab.git
code dnc03-backend-scaling-lab
```

VS Code จะถามว่า **Reopen in Container** ให้กดตกลง (หรือกด `F1` → `Dev Containers: Reopen in Container`) แล้วรอจน terminal ขึ้นว่า `เสร็จใน ... วินาที`

### ทางที่ 3: ไม่ใช้ Docker

ต้องติดตั้ง Node 24, pnpm, PostgreSQL 17 และ Redis 7 เอง

```bash
git clone https://github.com/earth824/dnc03-backend-scaling-lab.git
cd dnc03-backend-scaling-lab
cp .env.example .env        # แล้วแก้ DATABASE_URL และ REDIS_URL ให้ตรงกับเครื่อง
pnpm install
pnpm db:setup               # สร้างตารางและข้อมูลร้านค้า (~30 วินาที)
```

### เช็คว่าพร้อม

เปิด terminal แรก รัน API:

```bash
pnpm start:dev
```

เปิด terminal ที่สอง (กด `+` ที่แถบ terminal) แล้วรัน:

```bash
pnpm check
```

ต้องขึ้น ✅ ทุกข้อ และจบด้วย `พร้อมเรียนแล้ว 🎉` · ถ้ามี ❌ ให้ทำตามคำแนะนำที่พิมพ์ออกมา หรือส่งภาพหน้าจอให้ผู้สอน

ใช้ Codespaces: เช็คผ่านแล้วไปที่ [github.com/codespaces](https://github.com/codespaces) แล้วกด **Stop** · ช่วงที่หยุดไว้ไม่นับชั่วโมง

## ทำ lab

ทุก lab ใช้ขั้นตอนเดียวกัน: **เจออาการ → วัด → แก้ → วัดซ้ำ** · จดตัวเลขก่อนแก้ไว้ทุกครั้ง จะได้เทียบได้ว่าดีขึ้นจริง

1. รัน `pnpm start:dev` ค้างไว้ใน terminal หนึ่ง (แก้โค้ดแล้ว server reload เอง)
2. เปิดไฟล์โจทย์ เช่น [labs/a-index.md](labs/a-index.md) แล้วทำตามทีละขั้น
3. จุดที่ต้องแก้มี `TODO lab-a` (หรือ b, c, e) กำกับไว้ · ไฟล์อื่นไม่ต้องแก้

### เครื่องมือวัดผล

| คำสั่ง / สิ่งที่ดู | ใช้ทำอะไร |
|---|---|
| header `x-response-time` | ทุก response บอกเวลาที่ server ใช้ |
| header `x-sql-count` | ทุก response บอกจำนวน SQL ที่ request นั้นยิงไปที่ DB |
| `pnpm hit /orders` | ยิง endpoint 20 ครั้ง สรุปเวลาและจำนวน SQL · `-n 50` เปลี่ยนจำนวนครั้ง · `-c 50` ยิงพร้อมกัน |
| `pnpm explain a` | รัน `EXPLAIN ANALYZE` ของ query ใน lab A แล้วสรุป 3 จุดตามสไลด์ · ใส่ SQL เองได้: `pnpm explain "SELECT ..."` |
| `pnpm flood` | จำลองบอทยิง login รัวๆ 100 ครั้ง (lab E) |
| `LOG_SQL=1 pnpm start:dev` | พิมพ์ SQL ทุกคำสั่งที่ Prisma ยิงออกไปใน terminal |

ดู header เองด้วย curl ก็ได้:

```bash
curl -i localhost:3000/orders | head -12
```

> ใช้ Git Bash บน Windows? พิมพ์ path โดยไม่มี `/` นำหน้า เช่น `pnpm hit orders` เพราะ Git Bash แปลง `/orders` เป็น path ของ Windows

### ทำไม่ทัน อยากไปต่อ

```bash
pnpm solution a     # หรือ b, c, e
```

คำสั่งนี้ดึงเฉลยของ lab นั้นมาวางทับไฟล์ของคุณ (โค้ดที่คุณแก้ใน lab นั้นจะหายไป) · คุณยังอยู่บน branch `main` และทำ lab ถัดไปต่อได้เลย

### ดูเฉลย

เฉลยอยู่ที่ branch `solution`:

- คำอธิบายว่าแก้ตรงไหน ทำไม และตัวเลขที่ควรได้: [solutions/](https://github.com/earth824/dnc03-backend-scaling-lab/tree/solution/solutions)
- ดูเฉพาะโค้ดที่เปลี่ยน: [compare main...solution](https://github.com/earth824/dnc03-backend-scaling-lab/compare/main...solution)

ลองทำเองก่อนเปิดเฉลย ได้ผลมากกว่าอ่านเฉลยเยอะ

## โครงสร้าง repo

```
labs/               โจทย์ lab
prisma/             schema และ migration
scripts/            seed, check, explain, hit, flood, solution
src/
  common/           ตัววัดผล: header x-response-time และ x-sql-count
  lab-a-index/      GET /users/:id/orders
  lab-b-n-plus-1/   GET /orders
  lab-c-cache/      GET /products/top10 · PATCH /products/:id
  lab-e-rate-limit/ POST /auth/login
```

Stack: NestJS 12 · Prisma 7 · PostgreSQL 17 · Redis 7 · Node 24 · pnpm

## เรียนจบแล้ว

ใช้ Codespaces: ลบ codespace ที่ [github.com/codespaces](https://github.com/codespaces) (เมนู `...` → **Delete**) · codespace ที่หยุดไว้ยังกินพื้นที่ในโควตาฟรีทุกชั่วโมงจนกว่าจะลบ
