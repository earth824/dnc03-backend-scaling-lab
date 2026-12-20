# Backend Scaling Lab

Lab ประกอบคอร์ส **Backend Scaling Concepts** · ร้านค้าจำลองที่มีปัญหาเตรียมไว้ให้เจอเอง วัดเอง แล้วแก้เอง

**ผู้เรียน: เริ่มที่ [labs/README.md](labs/README.md)**

## มีอะไรบ้าง

| | หัวข้อ | ใครรัน | ไฟล์ |
|---|---|---|---|
| Lab A | Database indexing | ผู้เรียน | [labs/a-index.md](labs/a-index.md) |
| Lab B | N+1 problem | ผู้เรียน | [labs/b-n-plus-1.md](labs/b-n-plus-1.md) |
| Lab C | Caching (Redis) | ผู้เรียน | [labs/c-cache.md](labs/c-cache.md) |
| Lab E | Rate limiting | ผู้เรียน | [labs/e-rate-limit.md](labs/e-rate-limit.md) |
| Demo D | Message queue (BullMQ) | ผู้สอน | [demo/queue.md](demo/queue.md) |
| Demo F | Horizontal scaling | ผู้สอน | [demo/scaling.md](demo/scaling.md) |

เฉลยอยู่ที่ branch `solution` (โค้ด + คำอธิบายใน `solutions/`)

## Stack

NestJS 12 · Prisma 7 · PostgreSQL 17 · Redis 7 · Node 24 · pnpm

เปิดด้วย GitHub Codespaces หรือ VS Code Dev Containers แล้ว Postgres, Redis และข้อมูล seed จะพร้อมเอง (ดู [.devcontainer/](.devcontainer/))

## โครงสร้าง

```
labs/               โจทย์ lab (ผู้เรียนอ่านที่นี่)
demo/               ขั้นตอน demo ของผู้สอน + docker compose ของ demo F
prisma/             schema และ migration
scripts/            seed, check, explain, hit, flood, solution
src/
  common/           ตัววัดผล: header x-response-time และ x-sql-count
  lab-a-index/      GET /users/:id/orders
  lab-b-n-plus-1/   GET /orders
  lab-c-cache/      GET /products/top10 · PATCH /products/:id
  lab-e-rate-limit/ POST /auth/login
  demo-d-queue/     POST /checkout/sync · /checkout/queued + worker
  demo-f-scaling/   GET /whoami · /cpu · /session/*
```

## สำหรับผู้ดูแล repo

- แก้ `main` แล้วต้อง merge `main` เข้า `solution` ด้วยทุกครั้ง ไม่อย่างนั้น `pnpm solution` จะดึงไฟล์เฉลยเวอร์ชันเก่ามาวางทับโค้ดใหม่ · เช็คได้ด้วย `git merge-base --is-ancestor main solution && echo ตามทัน`
- รันนอก devcontainer: เตรียม Postgres 17 และ Redis 7 เอง คัดลอก `.env.example` เป็น `.env` แล้วแก้ URL ให้ตรง จากนั้น `pnpm install && pnpm db:setup`
