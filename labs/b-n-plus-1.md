# Lab B · หน้ารายการออเดอร์ยิง SQL 51 ครั้ง (~12 นาที)

**เป้าหมาย:** หา N+1 จากจำนวน SQL ต่อ request แล้วแก้ให้ได้ผลลัพธ์เหมือนเดิมแต่ยิง SQL น้อยลง

## 1. เจออาการ

API: `GET /orders` (ออเดอร์ล่าสุด 50 ใบ พร้อมชื่อลูกค้า) → [orders.service.ts](../src/lab-b-n-plus-1/orders.service.ts)

```bash
curl -i localhost:3000/orders | head -12
```

ดู header `x-sql-count` · แล้วลองเปิด log ดูว่า SQL หน้าตาเป็นอย่างไร (หยุด server เดิมก่อน):

```bash
LOG_SQL=1 pnpm start:dev
```

เรียก `/orders` อีกครั้ง แล้วดูใน terminal ว่า query ไหนซ้ำกันหลายรอบ

## 2. วัดก่อนแก้

```bash
pnpm hit /orders
```

จดไว้: SQL ต่อ request · ค่ากลางของเวลา

## 3. แก้

TODO อยู่ใน `latest()` ของ [orders.service.ts](../src/lab-b-n-plus-1/orders.service.ts)

ผลลัพธ์ JSON ต้องหน้าตาเหมือนเดิมทุก field (frontend ไม่ต้องแก้)

## 4. วัดซ้ำ

```bash
pnpm hit /orders
```

## ถือว่าเสร็จเมื่อ

- [ ] `x-sql-count` ลดจาก 51 เหลือ 2
- [ ] JSON ที่ได้มี field เหมือนเดิม: `id, status, total, createdAt, user: { name, email }`
- [ ] อธิบายได้ว่า SQL 2 ตัวที่เหลือคืออะไร (ดูจาก `LOG_SQL=1`)

<details>
<summary>คำใบ้ 1</summary>

ใน loop มี `await` ที่ถาม DB ทีละออเดอร์ · Prisma ดึงข้อมูลที่ relation กันมาพร้อมกันได้ด้วย `include` หรือ `select` ซ้อนเข้าไป

</details>

<details>
<summary>คำใบ้ 2: ทำไมได้ 2 ไม่ใช่ 1</summary>

Prisma 7 ค่าเริ่มต้นดึง relation แยกเป็น query ที่สอง แบบ `WHERE id IN (...)` ไม่ได้ JOIN · ยิง 2 ครั้งไม่ว่าจะมีกี่ออเดอร์ ไม่ใช่ 1 + N อีกต่อไป

</details>

## โจทย์เสริม (เสร็จเร็ว)

1. แก้อีกแบบโดยไม่ใช้ `include`: ดึง `userId` ทั้งหมดออกมาก่อน แล้วถาม `user.findMany({ where: { id: { in: ids } } })` ครั้งเดียว แล้วจับคู่เองด้วย `Map` (สไลด์ "วิธีแก้ 3 แบบ")
2. เปลี่ยน `take: 50` เป็น 500 ทั้งแบบก่อนแก้และหลังแก้ แล้วเทียบเวลา · N+1 แย่ลงเร็วแค่ไหนเมื่อ N โตขึ้น

## ทำไม่ทัน

```bash
pnpm solution b
```
