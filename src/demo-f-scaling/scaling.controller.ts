import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { pbkdf2Sync, randomUUID } from 'node:crypto';
import { hostname } from 'node:os';
import type { Request, Response } from 'express';
import z from 'zod';
import { RedisService } from '../redis/redis.service.js';

// Demo F (ผู้สอนรัน ดู demo/scaling.md): API หลายตัวหลัง load balancer
//   SESSION_STORE=memory  เก็บ session ใน memory ของแต่ละ instance (ค่าเริ่มต้น) → login แล้วหลุด
//   SESSION_STORE=redis   เก็บ session ใน Redis ที่ทุก instance ใช้ร่วมกัน
const sessions = new Map<string, { userId: number }>();
const useRedis = () => process.env.SESSION_STORE === 'redis';
const TTL_SECONDS = 3600;

const loginSchema = z.object({ userId: z.number().int().positive() });
type LoginDto = z.infer<typeof loginSchema>;

@Controller()
export class ScalingController {
  constructor(private readonly redis: RedisService) {}

  // instance ไหนตอบ request นี้
  @Get('whoami')
  whoami() {
    return { instance: hostname(), pid: process.pid };
  }

  // งานที่กิน CPU ของ API อย่างเดียว (~50ms) · เพิ่ม instance แล้วรับโหลดได้มากขึ้น
  @Get('cpu')
  cpu() {
    pbkdf2Sync('password', 'salt', 60_000, 32, 'sha256');
    return { instance: hostname() };
  }

  @Post('session/login')
  @HttpCode(HttpStatus.OK)
  async login(@Body({ schema: loginSchema }) dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const sid = randomUUID();
    if (useRedis()) {
      await this.redis.set(`sess:${sid}`, JSON.stringify({ userId: dto.userId }), 'EX', TTL_SECONDS);
    } else {
      sessions.set(sid, { userId: dto.userId });
    }
    res.setHeader('Set-Cookie', `sid=${sid}; HttpOnly; Path=/; Max-Age=${TTL_SECONDS}`);
    return { instance: hostname(), store: useRedis() ? 'redis' : 'memory', message: 'login แล้ว' };
  }

  @Get('session/me')
  async me(@Req() req: Request) {
    const sid = /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
    const session = sid
      ? useRedis()
        ? JSON.parse((await this.redis.get(`sess:${sid}`)) ?? 'null')
        : sessions.get(sid)
      : null;
    if (!session) throw new UnauthorizedException(`instance ${hostname()} ไม่รู้จัก session นี้ (ต้อง login ใหม่)`);
    return { instance: hostname(), userId: session.userId };
  }
}
