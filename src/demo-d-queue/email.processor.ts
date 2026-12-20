import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { EMAIL_QUEUE, sendConfirmationEmail } from './email.js';

// ตัวเลือกของ demo (ตั้งเป็น env ตอนรัน pnpm worker):
//   SAFE_EMAIL=1          เช็ค emailSent ก่อนส่ง (สไลด์ "จุดพลาดบ่อย: job ถูกรันซ้ำ")
//   CRASH_AT=after-send   worker ล้มหลังส่งอีเมล แต่ก่อน mark ว่าส่งแล้ว
//   CRASH_AT=after-mark   worker ล้มหลัง mark แล้ว แต่ก่อนบอกคิวว่าเสร็จ
// ล้มแค่ครั้งแรกของแต่ละ job · lock สั้นลงเหลือ 5 วินาที (ค่าจริงของ BullMQ คือ 30 วินาที)
// คิวจึงส่ง job ให้ worker ตัวอื่นทำใหม่ได้เร็วพอให้ดูใน demo
@Processor(EMAIL_QUEUE, { lockDuration: 5000, stalledInterval: 5000 })
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger('EmailWorker');
  private readonly safe = process.env.SAFE_EMAIL === '1';
  private readonly crashAt = process.env.CRASH_AT;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {
    super();
  }

  async process(job: Job<{ orderId: number }>) {
    const { orderId } = job.data;
    this.logger.log(`หยิบ job ${job.id} (order ${orderId}) · โหมด ${this.safe ? 'เช็คก่อนส่ง' : 'ไม่เช็ค'}`);

    if (this.safe) {
      const order = await this.prisma.order.findUnique({ where: { id: orderId } });
      if (order?.emailSent) {
        this.logger.log(`order ${orderId} ส่งอีเมลไปแล้ว ข้าม`);
        return;
      }
    }

    await sendConfirmationEmail(this.prisma, orderId);
    this.logger.log(`ส่งอีเมลของ order ${orderId} แล้ว`);
    await this.maybeCrash('after-send', job);

    await this.prisma.order.update({ where: { id: orderId }, data: { emailSent: true } });
    await this.maybeCrash('after-mark', job);
  }

  private async maybeCrash(point: string, job: Job) {
    if (this.crashAt !== point) return;
    // SET NX: ล้มได้ครั้งเดียวต่อ job แม้จะมี worker หลายตัว
    const first = await this.redis.set(`demo:crashed:${job.id}`, '1', 'EX', 600, 'NX');
    if (!first) return;
    this.logger.error(`💥 worker ล้ม (${point}) ก่อนบอกคิวว่า job ${job.id} เสร็จ`);
    process.exit(1);
  }
}
