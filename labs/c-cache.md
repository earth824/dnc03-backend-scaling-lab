# Lab C · หน้าสินค้าขายดี 10 อันดับช้าทุกครั้ง (~15 นาที)

**เป้าหมาย:** ทำ cache-aside ด้วย Redis ให้หน้าที่ query หนักตอบเร็วขึ้น แล้วจัดการไม่ให้ cache ค้างข้อมูลเก่า

## 1. เจออาการ

API: `GET /products/top10` → [products.service.ts](../src/lab-c-cache/products.service.ts)

```bash
curl -i localhost:3000/products/top10 | head -12
```

ทุก request ต้องรวมยอดขายจาก `order_items` 3,000,000 แถวใหม่ ทั้งที่ผลแทบไม่เปลี่ยน · ดู field `source` ใน JSON: ตอนนี้เป็น `db` ทุกครั้ง

## 2. วัดก่อนแก้

```bash
pnpm hit /products/top10
```

จดไว้: ค่ากลางของเวลา · SQL ต่อ request

## 3. แก้ (2 ข้อ)

TODO อยู่ใน [products.service.ts](../src/lab-c-cache/products.service.ts) · `this.redis` เป็น client ของ [ioredis](https://github.com/redis/ioredis) ใช้ `get`, `set`, `del` ได้เลย

**(1) cache-aside ใน `getTop10()`**

- เจอใน cache → ตอบเลย พร้อม `source: 'cache'`
- ไม่เจอ → ถาม DB แล้วเก็บผลลง cache พร้อม TTL (ตั้ง 3600 วินาทีตามสไลด์)
- Redis เก็บได้แต่ string: ใช้ `JSON.stringify` ตอนเก็บ และ `JSON.parse` ตอนอ่าน

วัดซ้ำ:

```bash
pnpm hit /products/top10
```

**(2) ข้อมูลเก่าค้าง**

ดูว่าอันดับ 1 คือสินค้า id อะไร แล้วแก้ราคา:

```bash
curl -s localhost:3000/products/top10 | head -c 300; echo
curl -s -X PATCH localhost:3000/products/<id> -H 'content-type: application/json' -d '{"price": 99}'
curl -s localhost:3000/products/top10 | head -c 300; echo
```

ราคายังเป็นราคาเก่า · แก้ `updatePrice()` ให้หลังแก้ราคาแล้วเห็นราคาใหม่ทันที

## ถือว่าเสร็จเมื่อ

- [ ] request แรกได้ `source: "db"` request ถัดไปได้ `source: "cache"`
- [ ] request ที่ได้จาก cache ใช้เวลาไม่กี่ ms และ `x-sql-count: 0`
- [ ] แก้ราคาแล้วเรียก top10 เห็นราคาใหม่ทันที

<details>
<summary>คำใบ้ 1: หน้าตา cache-aside</summary>

ย้อนดูสไลด์ "กลไก: cache-aside" · ลำดับคือ `get` → ถ้ามีค่า `return` → ถ้าไม่มี query DB → `set` พร้อม `'EX', 3600` → `return`

</details>

<details>
<summary>คำใบ้ 2: ข้อมูลเก่าค้าง</summary>

ทางที่ง่ายที่สุดคือลบ key ของ top10 ทิ้งหลังแก้ราคาสำเร็จ request ถัดไปจะ miss แล้วไปเอาข้อมูลใหม่จาก DB เอง

</details>

## โจทย์เสริม (เสร็จเร็ว)

**Cache stampede:** ทำให้ cache ว่าง แล้วยิงพร้อมกัน 50 request (ข้อ (2) ต้องเสร็จแล้ว การแก้ราคาจึงลบ cache ให้)

```bash
curl -s -X PATCH localhost:3000/products/1 -H 'content-type: application/json' -d '{"price": 100}'
pnpm hit /products/top10 -c 50
```

ดูบรรทัด `รวมทั้งหมด ... ครั้ง` · ถ้าเกิน 2 แปลว่าหลาย request เจอ cache ว่างพร้อมกันแล้วไปถาม DB ซ้ำกัน · ลองคิดวิธีกัน (สไลด์ "ลบ cache ไม่ทัน และ stampede")

## ทำไม่ทัน

```bash
pnpm solution c
```
