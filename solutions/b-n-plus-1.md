# เฉลย Lab B · N+1

## แก้ตรงไหน

[src/lab-b-n-plus-1/orders.service.ts](../src/lab-b-n-plus-1/orders.service.ts): เลิกวน `await` ทีละออเดอร์ ให้ Prisma ดึง user มาพร้อมกัน

```ts
return this.prisma.order.findMany({
  orderBy: { id: 'desc' },
  take: 50,
  select: {
    id: true, status: true, total: true, createdAt: true,
    user: { select: { name: true, email: true } },
  },
});
```

ใช้ `include: { user: true }` ก็ได้ แต่จะได้ทุก field ของ user รวม `passwordHash` ด้วย · `select` เลือกเฉพาะ field ที่หน้าเว็บใช้ ปลอดภัยกว่าและส่งข้อมูลน้อยกว่า

## ตัวเลข

| | ก่อน | หลัง |
|---|---|---|
| `x-sql-count` | 51 | 2 |

SQL 2 ตัวที่เหลือ (ดูด้วย `LOG_SQL=1 pnpm start:dev`):

1. `SELECT ... FROM orders ORDER BY id DESC LIMIT 50`
2. `SELECT ... FROM users WHERE id IN ($1, $2, ...)` ครั้งเดียวสำหรับทุกออเดอร์

## ทำไมไม่ได้ 1 query

Prisma 7 ค่าเริ่มต้นดึง relation แยกเป็น query ที่สอง (relation load strategy แบบ `query`) · ถ้าเปิด preview feature `relationJoins` แล้วใส่ `relationLoadStrategy: 'join'` จะได้ JOIN query เดียว · ไม่ได้เร็วกว่าเสมอไป (สไลด์ "JOIN ใหญ่ไม่ได้เร็วกว่าเสมอ")

## โจทย์เสริม: แก้แบบไม่ใช้ include

```ts
const orders = await this.prisma.order.findMany({ orderBy: { id: 'desc' }, take: 50 });
const users = await this.prisma.user.findMany({
  where: { id: { in: [...new Set(orders.map((o) => o.userId))] } },
  select: { id: true, name: true, email: true },
});
const byId = new Map(users.map((u) => [u.id, u]));
return orders.map((o) => ({
  id: o.id, status: o.status, total: o.total, createdAt: o.createdAt,
  user: { name: byId.get(o.userId)!.name, email: byId.get(o.userId)!.email },
}));
```

วิธีนี้คือสิ่งที่ Prisma ทำให้เบื้องหลังเมื่อใช้ `include` · เขียนเองเมื่อข้อมูลมาจากคนละแหล่ง เช่น user อยู่อีก service หนึ่ง (แนวคิดเดียวกับ DataLoader ใน GraphQL)

**เมื่อ N โตขึ้น:** แบบก่อนแก้ใช้เวลาโตตาม N เพราะไป-กลับ DB 1 + N รอบ · แบบหลังแก้ยังเป็น 2 รอบเสมอ
