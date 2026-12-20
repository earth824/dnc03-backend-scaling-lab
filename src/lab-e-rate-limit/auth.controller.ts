import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import z from 'zod';
import { PrismaService } from '../prisma/prisma.service.js';

const loginSchema = z.object({
  email: z.string().trim().min(1).pipe(z.email()),
  password: z.string().min(1),
});
type LoginDto = z.infer<typeof loginSchema>;

// TODO lab-e (2): จำกัด endpoint นี้ไว้ที่ 5 ครั้งต่อนาที ต่อ IP
//                 เกินแล้วต้องได้ 429 Too Many Requests
@Controller('auth')
export class AuthController {
  constructor(private readonly prisma: PrismaService) {}

  // รหัสผ่านของ user ทุกคนใน seed คือ password123
  // การเช็ครหัสผ่านด้วย argon2 ตั้งใจให้ช้าและกิน CPU (กันคนเดารหัสจากฐานข้อมูลที่หลุด)
  // ถ้ามีคนยิงเดารหัสรัวๆ CPU ของ server จะหมดไปกับงานนี้
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body({ schema: loginSchema }) dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const ok = user ? await argon2.verify(user.passwordHash, dto.password) : false;
    if (!user || !ok) throw new UnauthorizedException('อีเมลหรือรหัสผ่านไม่ถูกต้อง');

    return { message: 'เข้าสู่ระบบสำเร็จ', userId: user.id };
  }
}
