import { setTimeout as sleep } from 'node:timers/promises';
import type { PrismaService } from '../prisma/prisma.service.js';

export const EMAIL_QUEUE = 'email';

// แกล้งเป็นการส่งอีเมลยืนยันออเดอร์ผ่านผู้ให้บริการภายนอก: ช้า 3 วินาที
// เก็บแถวใน sent_emails ทุกครั้งที่ "ส่ง" จะได้นับว่าลูกค้าได้อีเมลกี่ฉบับ
export async function sendConfirmationEmail(prisma: PrismaService, orderId: number) {
  await sleep(3000);
  await prisma.sentEmail.create({ data: { orderId } });
}
