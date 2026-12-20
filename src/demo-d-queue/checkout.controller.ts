import { InjectQueue } from '@nestjs/bullmq';
import { Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post } from '@nestjs/common';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service.js';
import { EMAIL_QUEUE, sendConfirmationEmail } from './email.js';

// Demo D (ผู้สอนรัน): กดสั่งซื้อแล้วรอนาน → ย้ายงานช้าไปทำในคิว
@Controller('checkout')
export class CheckoutController {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(EMAIL_QUEUE) private readonly emailQueue: Queue,
  ) {}

  // ❌ ทำทุกอย่างใน request: ผู้ใช้ต้องรออีเมลส่งเสร็จ (~3 วินาที)
  @Post('sync')
  async checkoutSync() {
    const order = await this.createOrder();
    await sendConfirmationEmail(this.prisma, order.id);
    return { orderId: order.id, status: 'completed' };
  }

  // ✅ ส่วนที่ต้องเสร็จทันทีทำใน request ที่เหลือส่งเข้าคิว แล้วตอบ 202
  @Post('queued')
  @HttpCode(HttpStatus.ACCEPTED)
  async checkoutQueued() {
    const order = await this.createOrder();
    await this.emailQueue.add(
      'send-email',
      { orderId: order.id },
      // ล้มแล้วลองใหม่สูงสุด 3 ครั้ง รอ 1s, 2s, 4s (backoff)
      { attempts: 3, backoff: { type: 'exponential', delay: 1000 } },
    );
    return { orderId: order.id, status: 'processing' };
  }

  // ลูกค้าคนนี้ได้อีเมลกี่ฉบับ
  @Get(':orderId/emails')
  async emails(@Param('orderId', ParseIntPipe) orderId: number) {
    const [order, sent] = await Promise.all([
      this.prisma.order.findUnique({ where: { id: orderId }, select: { emailSent: true } }),
      this.prisma.sentEmail.count({ where: { orderId } }),
    ]);
    return { orderId, emailSent: order?.emailSent ?? null, emailsDelivered: sent };
  }

  private async createOrder() {
    return this.prisma.order.create({
      data: {
        userId: 1,
        status: 'paid',
        total: 590,
        shippingAddress: 'บ้านเลขที่ 1 ถนนสุขุมวิท กรุงเทพมหานคร 10110',
        emailSent: false,
        items: { create: [{ productId: 1, quantity: 1, price: 590 }] },
      },
    });
  }
}
