# Demo D · Message queue (ผู้สอนรัน ~13 นาที)

ใช้ต่อจากสไลด์หัวข้อ D · รันใน Codespaces หรือ devcontainer เดียวกับ lab ได้เลย

ต้องเปิด terminal 4 อัน: **API** · **worker 1** · **worker 2** · **คำสั่ง**

## 1. ปัญหา: กดสั่งซื้อแล้วรอนาน (2 นาที)

terminal API: `pnpm start:dev`

terminal คำสั่ง:

```bash
time curl -s -X POST localhost:3000/checkout/sync; echo
```

ใช้เวลา ~3 วินาที เพราะ request รออีเมลส่งเสร็จ · ชี้โค้ด `checkoutSync()` ใน [checkout.controller.ts](../src/demo-d-queue/checkout.controller.ts)

## 2. ย้ายไปทำในคิว (3 นาที)

```bash
time curl -s -X POST localhost:3000/checkout/queued; echo
```

ตอบ `202` ทันทีพร้อม `orderId` · ยังไม่มี worker งานจึงค้างในคิว:

```bash
curl -s localhost:3000/checkout/<orderId>/emails; echo     # emailsDelivered: 0
```

terminal worker 1: `pnpm worker` → รอ 3 วินาที แล้วเช็คใหม่ ได้ `emailsDelivered: 1`

ชี้โค้ด `checkoutQueued()` (ตรงกับสไลด์ "ใช้เมื่อไร") และ `attempts: 3` + `backoff` (สไลด์ "วงจรชีวิตของ job")

## 3. job ถูกรันซ้ำ (6 นาที)

ใน demo นี้ lock สั้นลงเหลือ 5 วินาที (ของจริง ~30 วินาที) ให้เห็นผลเร็ว · หยุด worker เดิมก่อนทุกขั้น (Ctrl+C)

**3.1 ไม่เช็ค · ล้มหลัง mark แต่ก่อนบอกคิว** (สไลด์ "สาเหตุ: ทำไม job ถึงถูกรันซ้ำ")

```bash
# worker 1
CRASH_AT=after-mark pnpm worker
# worker 2
pnpm worker
# คำสั่ง
curl -s -X POST localhost:3000/checkout/queued; echo
```

worker 1 ส่งอีเมลแล้วล้ม · ประมาณ 5–10 วินาทีต่อมา worker 2 หยิบ job เดิมไปทำใหม่ · เช็ค `/checkout/<orderId>/emails` ได้ `emailsDelivered: 2`

**3.2 เช็คก่อนส่ง · ล้มจุดเดิม**

```bash
# worker 1
SAFE_EMAIL=1 CRASH_AT=after-mark pnpm worker
# worker 2
SAFE_EMAIL=1 pnpm worker
```

ส่ง order ใหม่ · worker 2 log ว่า `ส่งอีเมลไปแล้ว ข้าม` · ได้ `emailsDelivered: 1`

**3.3 เช็คก่อนส่ง · แต่ล้มก่อน mark** (การ์ด ⚠️ ในสไลด์)

```bash
# worker 1
SAFE_EMAIL=1 CRASH_AT=after-send pnpm worker
# worker 2
SAFE_EMAIL=1 pnpm worker
```

ได้ `emailsDelivered: 2` อีก · เช็คแล้วค่อยทำยังมีช่องว่าง ของจริงต้องใช้ idempotency key กับผู้ให้บริการอีเมล หรือจองสิทธิ์ทำงานแบบ atomic

## 4. คิวค้าง = worker ไม่พอ (2 นาที)

หยุด worker ทั้งหมด แล้วส่ง 10 ออเดอร์:

```bash
for i in $(seq 10); do curl -s -X POST localhost:3000/checkout/queued > /dev/null; done
```

เปิด worker 1 ตัว: เคลียร์ทีละ job ~3 วินาที · เปิดเพิ่มอีกตัว: เร็วขึ้นเท่าตัว
