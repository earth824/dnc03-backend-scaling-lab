# เฉลย Lab A · Index

## แก้ตรงไหน

[prisma/schema.prisma](../prisma/schema.prisma) ใน model `Order`:

```prisma
@@index([userId, createdAt(sort: Desc)], map: "idx_orders_user_created")
```

แล้ว `pnpm prisma migrate dev --name lab-a-index` ได้ migration:

```sql
CREATE INDEX "idx_orders_user_created" ON "orders"("user_id", "created_at" DESC);
```

## ทำไมเป็น index นี้

query คือ `WHERE user_id = 123 ORDER BY created_at DESC`

- **`user_id` ก่อน**: DB กระโดดไปที่แถวของ user 123 ได้ทันที ไม่ต้องอ่านทั้งตาราง
- **ตามด้วย `created_at DESC`**: ภายในกลุ่มของ user เดียวกัน index เรียงวันที่ไว้แล้ว
- **ถ้าสลับลำดับเป็น `(created_at, user_id)`**: index จะเรียงตามวันที่ก่อน แถวของ user 123 กระจายอยู่ทั่ว index จึงช่วยได้น้อยมาก

`@@index([userId])` คอลัมน์เดียวก็เร็วขึ้นมากแล้ว แต่ DB ต้องเรียงผลเองอีกรอบ index สองคอลัมน์จึงตอบได้ครบทั้ง WHERE และ ORDER BY

## ตัวเลข

| | ก่อน | หลัง |
|---|---|---|
| วิธีอ่าน | Parallel Seq Scan (อ่านทั้งตาราง) | Bitmap Index Scan บน `idx_orders_user_created` |
| อ่านแล้วทิ้ง | ~1,000,000 แถว | 0 แถว |
| เวลาที่ DB ใช้ | ~40–50 ms | ~0.1–0.2 ms |

**ทำไมเป็น Bitmap Index Scan ไม่ใช่ Index Scan แบบในสไลด์:** แถวของ user 123 มีแค่ 12 แถว Postgres ประเมินว่าอ่านผ่าน bitmap แล้วเรียง 12 แถวเองถูกกว่า ทั้งสองแบบใช้ index เหมือนกัน · ถ้า user มีออเดอร์มากๆ หรือมี `LIMIT` น้อยๆ Postgres มักเลือก Index Scan ที่ไม่ต้องเรียงเอง

**ทำไม DB เร็วขึ้นหลายร้อยเท่า แต่ `pnpm hit` เร็วขึ้นไม่เท่า:** เวลาของ request รวมงานส่วนอื่นด้วย เช่น Nest, Prisma, network และแปลงเป็น JSON ซึ่งไม่ได้เร็วขึ้นตาม · แต่เมื่อมี request พร้อมกันมากๆ ความต่างจะชัดขึ้นมาก เพราะ Seq Scan ใช้ CPU ของ DB เต็มจนทุก request ต้องรอกัน ลองเทียบด้วย `pnpm hit /users/123/orders -c 50` ทั้งก่อนและหลังมี index

## ราคาที่จ่าย

- ทุกครั้งที่ INSERT ออเดอร์ DB ต้องอัปเดต index นี้ด้วย (สไลด์ "index ไม่ใช่ของฟรี")
- index กินพื้นที่ดิสก์และ memory · ดูขนาดได้ด้วย SQL `SELECT pg_size_pretty(pg_relation_size('idx_orders_user_created'));`

## โจทย์เสริม: ค้นอีเมลไม่สนตัวพิมพ์

`mode: 'insensitive'` ทำให้ Prisma สร้าง `WHERE email ILIKE $1` · unique index บน `email` เก็บค่าตามตัวพิมพ์จริง จึงใช้กับ ILIKE ไม่ได้ DB ต้องอ่านทั้งตาราง users

วิธีแก้:

1. **เก็บอีเมลเป็นตัวพิมพ์เล็กเสมอ** ตอน register แล้วค้นด้วย `email: input.toLowerCase()` ตรงๆ ใช้ index เดิมได้ทันที · เป็นวิธีที่ง่ายและพบบ่อยที่สุด
2. **expression index** `CREATE INDEX ON users (lower(email))` แล้วค้นด้วย `WHERE lower(email) = lower($1)` · Prisma schema เขียน expression index ไม่ได้ ต้องเขียน SQL เองใน migration (`--create-only` แล้วแก้ไฟล์) และใช้ `$queryRaw`
3. **ใช้ชนิดข้อมูล `citext`** (case-insensitive text) ของ Postgres · ต้องเปิด extension
