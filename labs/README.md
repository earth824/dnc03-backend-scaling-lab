# เริ่มที่นี่

Lab ทั้ง 4 ข้อใช้ร้านค้าจำลองเดียวกัน มีข้อมูลจริงขนาดพอให้เห็นปัญหา: user 100,000 คน · ออเดอร์ 1,000,000 ใบ · รายการสินค้าในออเดอร์ 3,000,000 รายการ

| Lab | หัวข้อในสไลด์ | เวลา | โจทย์ |
|---|---|---|---|
| A | Database indexing | ~15 นาที | [a-index.md](a-index.md) |
| B | N+1 problem | ~12 นาที | [b-n-plus-1.md](b-n-plus-1.md) |
| C | Caching | ~15 นาที | [c-cache.md](c-cache.md) |
| E | Rate limiting | ~8 นาที | [e-rate-limit.md](e-rate-limit.md) |

## ทำก่อนวันเรียน (10 นาที)

1. เปิดลิงก์ **https://codespaces.new/earth824/dnc03-backend-scaling-lab** แล้วกด **Create codespace** (หรือเปิด repo บน GitHub → ปุ่ม **Code** → แท็บ **Codespaces** → **Create codespace on main**)
2. รอจน terminal ขึ้นว่า `เสร็จใน ... วินาที` (ครั้งแรกใช้เวลาประมาณ 3–5 นาที ระบบติดตั้ง package และสร้างข้อมูลให้)
3. เปิด terminal แรก รัน API:

   ```bash
   pnpm start:dev
   ```

4. เปิด terminal ที่สอง (กด `+` ที่แถบ terminal) แล้วเช็ค:

   ```bash
   pnpm check
   ```

   ต้องขึ้น ✅ ทุกข้อ และจบด้วย `พร้อมเรียนแล้ว 🎉` ถ้ามี ❌ ให้ทำตามคำแนะนำที่พิมพ์ออกมา หรือส่งภาพหน้าจอให้ผู้สอน

5. กลับไปที่ github.com/codespaces แล้ว **Stop** codespace (เวลาที่หยุดไว้ไม่นับโควตาชั่วโมง)

> **ไม่อยากใช้ Codespaces?** ติดตั้ง Docker Desktop กับ VS Code (ส่วนขยาย Dev Containers) แล้ว clone repo → เปิดใน VS Code → กด **Reopen in Container** ได้ environment ชุดเดียวกัน

## เครื่องมือวัดผล

ทุก lab ใช้ขั้นตอนเดียวกัน: **เจออาการ → วัด → แก้ → วัดซ้ำ** จดตัวเลขก่อนแก้ไว้ทุกครั้ง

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

## ทำไม่ทัน อยากไปต่อ

```bash
pnpm solution a     # หรือ b, c, e
```

คำสั่งนี้ดึงเฉลยของ lab นั้นมาวางทับไฟล์ของคุณ (โค้ดที่คุณแก้ใน lab นั้นจะหายไป) คุณยังอยู่บน branch `main` และทำ lab ต่อไปได้เลย

เฉลยทั้งหมดพร้อมคำอธิบายอยู่ที่ branch [`solution`](https://github.com/earth824/dnc03-backend-scaling-lab/tree/solution/solutions) ในโฟลเดอร์ `solutions/` · ดูเฉพาะสิ่งที่เปลี่ยนได้ที่หน้า [compare main...solution](https://github.com/earth824/dnc03-backend-scaling-lab/compare/main...solution)

## เรียนจบแล้ว

ลบ codespace ที่ github.com/codespaces (เมนู `...` → **Delete**) · codespace ที่หยุดไว้ยังกินพื้นที่โควตาฟรี 15 GB-month ทุกชั่วโมงจนกว่าจะลบ
