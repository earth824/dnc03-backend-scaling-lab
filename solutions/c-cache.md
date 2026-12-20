# เฉลย Lab C · Cache

## แก้ตรงไหน

[src/lab-c-cache/products.service.ts](../src/lab-c-cache/products.service.ts)

**(1) cache-aside ใน `getTop10()`**

```ts
const hit = await this.redis.get(TOP10_KEY);
if (hit) return { source: 'cache', items: JSON.parse(hit) };

const items = await this.queryTop10();
await this.redis.set(TOP10_KEY, JSON.stringify(items), 'EX', TTL_SECONDS);
return { source: 'db', items };
```

**(2) ลบ cache หลังแก้ราคาใน `updatePrice()`**

```ts
const updated = await this.prisma.product.update({ where: { id }, data: { price } });
await this.redis.del(TOP10_KEY);
return updated;
```

ลบ**หลัง**แก้ DB สำเร็จ · ถ้าลบก่อน อาจมี request อื่นเข้ามาเติม cache ด้วยราคาเก่าในช่วงที่ DB ยังไม่ได้แก้

## ตัวเลข

| | DB (miss) | cache (hit) |
|---|---|---|
| เวลา | ~250 ms | ไม่กี่ ms |
| `x-sql-count` | 2 | 0 |

## ทำไมลบ ไม่อัปเดตค่าใน cache

ราคาสินค้าหนึ่งชิ้นอาจทำให้ข้อมูลใน cache หลาย key เปลี่ยน · การลบง่ายและถูกต้องกว่า ให้ request ถัดไปคำนวณใหม่เอง · ข้อเสียคือ request ถัดไปช้าหนึ่งครั้ง

## ข้อควรรู้

- **TTL ยังจำเป็น** แม้จะลบ cache ตอนแก้ข้อมูลแล้ว · ยอดขายเปลี่ยนทุกครั้งที่มีออเดอร์ใหม่ แต่เราไม่ได้ลบ cache ตอนสร้างออเดอร์ TTL คือเพดานว่าข้อมูลจะเก่าได้นานสุดเท่าไร
- **Redis ล่ม:** ตอนนี้ `redis.get` จะ throw แล้วหน้าเว็บพัง · ของจริงควรครอบด้วย try/catch แล้วไปถาม DB แทน (cache ควรเป็นตัวเร่ง ไม่ใช่จุดที่ทำให้ระบบล่ม)
- **ของจริงมีตัวช่วย:** `@nestjs/cache-manager` ทำ cache-aside ให้ด้วย decorator บรรทัดเดียว ข้างในทำงานแบบเดียวกับที่เราเขียน

## โจทย์เสริม: stampede

ถ้า `รวมทั้งหมด` เกิน 2 ครั้ง แปลว่าหลาย request เจอ cache ว่างพร้อมกัน แล้วไปรวมยอดขาย 3 ล้านแถวพร้อมกัน · วิธีกัน (สไลด์ "ลบ cache ไม่ทัน และ stampede"):

- **lock:** request แรกจองสิทธิ์ด้วย `SET lock:top10 1 NX EX 10` · ตัวที่จองได้ไปถาม DB ตัวอื่นรอสั้นๆ แล้วอ่าน cache ใหม่
- **jitter:** ถ้ามีหลาย key ใส่ TTL แบบสุ่มเพิ่มเล็กน้อย เช่น `3600 + Math.floor(Math.random() * 300)` key จะได้ไม่หมดอายุพร้อมกัน
