import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller.js';

// เฉลย lab-e (1): ลงทะเบียน ThrottlerModule ในโมดูลนี้เท่านั้น
// ไม่ได้ตั้ง ThrottlerGuard เป็น APP_GUARD จึงไม่มีผลกับ endpoint อื่นในแอป
// ค่าตรงนี้เป็นค่าตั้งต้นของ throttler ชื่อ default · ค่าจริงของ login กำหนดด้วย @Throttle ใน controller
@Module({
  imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }])],
  controllers: [AuthController],
})
export class LabEModule {}
