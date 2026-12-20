# เฉลย Lab E · Rate limit

## แก้ตรงไหน

**(1)** [src/lab-e-rate-limit/lab-e.module.ts](../src/lab-e-rate-limit/lab-e.module.ts)

```ts
imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }])],
```

**(2)** [src/lab-e-rate-limit/auth.controller.ts](../src/lab-e-rate-limit/auth.controller.ts)

```ts
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  login() { ... }
}
```

## ทำไมไม่ใช้ APP_GUARD

ตัวอย่างในเอกสาร NestJS ตั้ง `ThrottlerGuard` เป็น `APP_GUARD` ซึ่งทำให้ทุก endpoint ในแอปโดน limit ตามค่าใน `forRoot` · lab นี้ต้องการจำกัดแค่ login จึงใส่ guard บน controller นี้เท่านั้น · ในงานจริงมักใช้ทั้งสองแบบคู่กัน: limit หลวมๆ ทั้งแอป และ limit แน่นๆ ที่ endpoint อ่อนไหว เช่น login หรือ OTP

## ผลที่ได้

| | ก่อน | หลัง |
|---|---|---|
| `pnpm flood` (100 ครั้ง) | 401 × 100 | 401 × 5 · 429 × 95 |

request ที่ 6 เป็นต้นไปได้ 429 จาก guard ซึ่งทำงาน**ก่อน** handler · server จึงไม่ต้องเสีย CPU ไปกับ argon2 สำหรับ request เหล่านั้น · `pnpm flood` จึงจบเร็วขึ้นมาก

## ข้อควรรู้

- **ttl เป็นมิลลิวินาที** ในเวอร์ชันปัจจุบัน · บทความเก่าที่เขียนเป็น `ttl: 60` (วินาที) ใช้กับเวอร์ชันนี้ไม่ได้
- **IP หลัง load balancer หรือ proxy:** ถ้าไม่ตั้ง `trust proxy` ทุก request จะดูเหมือนมาจาก IP ของ load balancer แล้วทุกคนจะใช้ limit ร่วมกัน

## โจทย์เสริม: หลาย instance

ตัวนับเก็บใน memory ของแต่ละ process · 3 instance หลัง load balancer ผู้โจมตีจึงยิงได้ประมาณ 5 × 3 = 15 ครั้งต่อนาที · แก้โดยเก็บตัวนับไว้ใน Redis ที่ทุก instance ใช้ร่วมกัน (throttler รองรับ storage แบบ Redis ผ่าน package เสริม) · เป็นปัญหาเดียวกับ session ในหัวข้อ F
