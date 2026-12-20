import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

const TOP10_KEY = 'products:top10';
const TTL_SECONDS = 3600;

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  // เฉลย lab-c (1): cache-aside
  async getTop10() {
    const hit = await this.redis.get(TOP10_KEY);
    if (hit) return { source: 'cache', items: JSON.parse(hit) };

    const items = await this.queryTop10();
    await this.redis.set(TOP10_KEY, JSON.stringify(items), 'EX', TTL_SECONDS);
    return { source: 'db', items };
  }

  // เฉลย lab-c (2): แก้ DB สำเร็จแล้วลบ cache ทิ้ง request ถัดไปจะไปเอาข้อมูลใหม่จาก DB เอง
  async updatePrice(id: number, price: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException(`ไม่พบสินค้า id ${id}`);

    const updated = await this.prisma.product.update({ where: { id }, data: { price } });
    await this.redis.del(TOP10_KEY);
    return updated;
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
