import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

// Lab A: โค้ดในไฟล์นี้ไม่ต้องแก้ · ปัญหาอยู่ที่ตาราง orders ไม่มี index (ดู prisma/schema.prisma)
@Controller('users')
export class OrderHistoryController {
  constructor(private readonly prisma: PrismaService) {}

  // หน้าประวัติออเดอร์ของ user
  // SQL ที่ได้: SELECT ... FROM orders WHERE user_id = $1 ORDER BY created_at DESC
  @Get(':id/orders')
  history(@Param('id', ParseIntPipe) id: number) {
    return this.prisma.order.findMany({
      where: { userId: id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, status: true, total: true, createdAt: true },
    });
  }

  // โจทย์เสริม lab A: ค้น user ด้วยอีเมลแบบไม่สนตัวพิมพ์เล็กใหญ่
  // ตาราง users มี unique index บน email อยู่แล้ว แต่ endpoint นี้ยังช้า ทำไม?
  @Get('search')
  search(@Query('email') email = '') {
    return this.prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true, email: true, name: true },
    });
  }
}
