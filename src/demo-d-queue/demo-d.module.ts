import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { CheckoutController } from './checkout.controller.js';
import { EMAIL_QUEUE } from './email.js';
import { bullRoot } from './queue-connection.js';

// ฝั่ง API: ส่งงานเข้าคิวอย่างเดียว · คนทำงานคือ worker ที่รันแยก (pnpm worker)
@Module({
  imports: [bullRoot, BullModule.registerQueue({ name: EMAIL_QUEUE })],
  controllers: [CheckoutController],
})
export class DemoDModule {}
