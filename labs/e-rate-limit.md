# Lab E · มีคนยิง login รัวจนระบบล่ม (~8 นาที)

**เป้าหมาย:** จำกัดจำนวนครั้งที่เรียก login ได้ต่อ IP แล้วเห็นว่า request ส่วนเกินถูกปฏิเสธก่อนถึงโค้ดที่กิน CPU

## 1. เจออาการ

API: `POST /auth/login` → [auth.controller.ts](../src/lab-e-rate-limit/auth.controller.ts) · การเช็ครหัสผ่านด้วย argon2 ตั้งใจให้ช้าและกิน CPU

```bash
pnpm flood
```

บอทเดารหัสผ่าน 100 ครั้ง server เช็คให้ครบทุกครั้ง (401 × 100)

## 2. แก้ (2 ข้อ)

package `@nestjs/throttler` ติดตั้งไว้แล้ว · ดูวิธีใช้ใน [เอกสาร NestJS: Rate limiting](https://docs.nestjs.com/security/rate-limiting)

1. TODO ใน [lab-e.module.ts](../src/lab-e-rate-limit/lab-e.module.ts): ลงทะเบียน `ThrottlerModule`
2. TODO ใน [auth.controller.ts](../src/lab-e-rate-limit/auth.controller.ts): จำกัด login ไว้ที่ 5 ครั้งต่อนาทีต่อ IP

ให้ limit มีผลเฉพาะ login ไม่ใช่ทุก endpoint ในแอป

## 3. วัดซ้ำ

```bash
pnpm flood
```

## ถือว่าเสร็จเมื่อ

- [ ] ได้ 401 × 5 และ 429 × 95
- [ ] response 429 มี header `Retry-After`
- [ ] endpoint อื่น เช่น `pnpm hit /orders` ยังได้ 200 ทุกครั้ง

<details>
<summary>คำใบ้ 1: ttl หน่วยอะไร</summary>

`@nestjs/throttler` เวอร์ชันปัจจุบันใช้ ttl เป็น **มิลลิวินาที** · 1 นาที = `60_000`

</details>

<details>
<summary>คำใบ้ 2: ใส่แล้วทุก endpoint โดน limit</summary>

ถ้าลงทะเบียน `ThrottlerGuard` เป็น `APP_GUARD` guard จะทำงานกับทุก route · ถ้าต้องการเฉพาะ login ให้ใช้ `@UseGuards(ThrottlerGuard)` บน controller นี้แทน

</details>

## โจทย์เสริม (เสร็จเร็ว)

ตัวนับของ throttler ค่าเริ่มต้นเก็บใน memory ของ process · ถ้า scale API เป็น 3 instance หลัง load balancer ผู้โจมตีจะยิงได้กี่ครั้งต่อนาที และต้องเก็บตัวนับไว้ที่ไหนแทน (โยงไปหัวข้อ F)

## ทำไม่ทัน

```bash
pnpm solution e
```
