import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  // หน้ารายการออเดอร์ล่าสุด 50 ใบ พร้อมชื่อลูกค้า
  // TODO lab-b: request เดียวยิง SQL 51 ครั้ง (ดู header x-sql-count)
  //             แก้ให้ได้ผลลัพธ์หน้าตาเหมือนเดิม แต่ยิง SQL น้อยลง
  async latest() {
    const orders = await this.prisma.order.findMany({
      orderBy: { id: 'desc' },
      take: 50,
    });

    const result = [];
    for (const order of orders) {
      const user = await this.prisma.user.findUnique({
        where: { id: order.userId },
        select: { name: true, email: true },
      });
      result.push({
        id: order.id,
        status: order.status,
        total: order.total,
        createdAt: order.createdAt,
        user,
      });
    }
    return result;
  }
}
