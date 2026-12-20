import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

const TOP10_KEY = 'products:top10';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  // หน้าสินค้าขายดี 10 อันดับ
  // TODO lab-c (1): ทุก request ต้องรวมยอดขายจาก order_items 3 ล้านแถวใหม่ทุกครั้ง
  //                 ทำ cache-aside ด้วย this.redis และ key TOP10_KEY
  //                 · เจอใน cache → ตอบเลย พร้อม source: 'cache'
  //                 · ไม่เจอ → ถาม DB แล้วเก็บผลไว้ใน cache พร้อม TTL
  async getTop10() {
    const items = await this.queryTop10();
    return { source: 'db', items };
  }

  // แก้ราคาสินค้า
  // TODO lab-c (2): หลังทำข้อ (1) แล้ว แก้ราคาสินค้าที่อยู่ใน top10 แล้วเรียก top10 ซ้ำ
  //                 ราคาที่เห็นยังเป็นราคาเก่า แก้ให้เห็นราคาใหม่ทันที
  async updatePrice(id: number, price: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException(`ไม่พบสินค้า id ${id}`);

    return this.prisma.product.update({ where: { id }, data: { price } });
  }

  // query ที่หนัก: รวมยอดขายจาก order_items ทั้งตาราง แล้วดึงชื่อและราคาสินค้า
  private async queryTop10() {
    const sales = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 10,
    });

    const products = await this.prisma.product.findMany({
      where: { id: { in: sales.map((s) => s.productId) } },
    });
    const byId = new Map(products.map((p) => [p.id, p]));

    return sales.map((s, i) => {
      const p = byId.get(s.productId)!;
      return { rank: i + 1, id: p.id, name: p.name, price: p.price, sold: s._sum.quantity };
    });
  }
}
