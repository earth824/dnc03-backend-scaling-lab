# Lab A · หน้าประวัติออเดอร์ช้า (~15 นาที)

**เป้าหมาย:** ทำให้หน้าประวัติออเดอร์ของ user เร็วขึ้นด้วย index แล้วพิสูจน์ด้วย `EXPLAIN ANALYZE` ว่า DB อ่านข้อมูลน้อยลงจริง

## 1. เจออาการ

API: `GET /users/:id/orders` → [order-history.controller.ts](../src/lab-a-index/order-history.controller.ts)

```bash
curl -i localhost:3000/users/123/orders
```

user 123 มีแค่ 12 ออเดอร์ แต่ตาราง `orders` มี 1,000,000 แถว

## 2. วัดก่อนแก้

```bash
pnpm explain a
pnpm hit /users/123/orders
```

จดไว้: วิธีอ่าน · จำนวนแถวที่อ่านแล้วทิ้ง · เวลาที่ DB ใช้ · ค่ากลางของเวลาจาก `pnpm hit`

> plan อาจขึ้นว่า **Parallel Seq Scan** คือ Postgres แบ่ง worker หลายตัวช่วยกันอ่าน แต่ก็ยังอ่านทั้งตารางอยู่ดี

## 3. แก้

TODO อยู่ใน [prisma/schema.prisma](../prisma/schema.prisma) ที่ model `Order` · โค้ดใน controller ไม่ต้องแก้

แก้ schema แล้วสร้าง migration:

```bash
pnpm prisma migrate dev --name lab-a-index
```

## 4. วัดซ้ำ

```bash
pnpm explain a
pnpm hit /users/123/orders
```

## ถือว่าเสร็จเมื่อ

- [ ] `pnpm explain a` ขึ้นว่า ✅ ใช้ index และไม่มี Seq Scan
- [ ] จำนวนแถวที่อ่านแล้วทิ้งเป็น 0
- [ ] เวลาที่ DB ใช้ลดจากหลักสิบ ms เหลือต่ำกว่า 1 ms
- [ ] มีไฟล์ migration ใหม่ใน `prisma/migrations/`

<details>
<summary>คำใบ้ 1: index ควรมีคอลัมน์อะไร</summary>

ดู SQL ที่ endpoint ยิง: `WHERE user_id = ... ORDER BY created_at DESC` · index ที่ดีเริ่มจากคอลัมน์ใน `WHERE` แล้วตามด้วยคอลัมน์ใน `ORDER BY`

</details>

<details>
<summary>คำใบ้ 2: เขียน index ใน Prisma</summary>

```prisma
@@index([คอลัมน์แรก, คอลัมน์ที่สอง(sort: Desc)], map: "idx_orders_user_created")
```

ใช้ชื่อ field ใน Prisma (camelCase) ไม่ใช่ชื่อคอลัมน์ใน DB

</details>

<details>
<summary>คำใบ้ 3: plan ขึ้นว่า Bitmap Index Scan ไม่ใช่ Index Scan แบบในสไลด์</summary>

ถูกแล้ว · ทั้งสองแบบคือการใช้ index · Postgres เลือก Bitmap เมื่อคิดว่าถูกกว่าสำหรับจำนวนแถวน้อยๆ แบบนี้ สิ่งที่ต้องดูคือไม่มี Seq Scan และไม่มีแถวที่อ่านแล้วทิ้ง

</details>

## โจทย์เสริม (เสร็จเร็ว)

`GET /users/search?email=USER500@example.com` ค้นอีเมลแบบไม่สนตัวพิมพ์เล็กใหญ่ ตาราง `users` มี unique index บน `email` อยู่แล้ว แต่ endpoint นี้ยังอ่านทั้งตาราง

```bash
pnpm explain a-search
```

1. ทำไม index ที่มีอยู่ถึงไม่ถูกใช้ (ย้อนดูสไลด์ "สร้าง index แล้วแต่ไม่ถูกใช้")
2. เสนอวิธีแก้อย่างน้อย 2 แบบ แล้วบอกข้อดีข้อเสียของแต่ละแบบ

## ทำไม่ทัน

```bash
pnpm solution a
```

คำสั่งนี้ลบ index และ migration ที่คุณสร้างเองใน lab นี้ แล้ววาง schema กับ migration ของเฉลยแทน ไม่ต้อง seed ใหม่
