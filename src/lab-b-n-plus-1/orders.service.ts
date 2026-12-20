import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  // หน้ารายการออเดอร์ล่าสุด 50 ใบ พร้อมชื่อลูกค้า
  // เฉลย lab-b: ให้ Prisma ดึง user มาพร้อมกันด้วย select ซ้อน (ใช้ include ก็ได้)
  // Prisma 7 ยิง 2 query: ออเดอร์ 50 ใบ แล้ว users WHERE id IN (...) อีกครั้งเดียว
  // ได้ 2 query เสมอ ไม่ว่าจะมีกี่ออเดอร์
  latest() {
    return this.prisma.order.findMany({
      orderBy: { id: 'desc' },
      take: 50,
      select: {
        id: true,
        status: true,
        total: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
    });
  }
}
