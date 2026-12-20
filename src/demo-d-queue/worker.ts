// worker ของ demo D: รันแยกจาก API ด้วย pnpm worker (เปิดได้หลายตัว)
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { envSchema } from '../config/env.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RedisModule } from '../redis/redis.module.js';
import { EMAIL_QUEUE } from './email.js';
import { EmailProcessor } from './email.processor.js';
import { bullRoot } from './queue-connection.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    PrismaModule,
    RedisModule,
    bullRoot,
    BullModule.registerQueue({ name: EMAIL_QUEUE }),
  ],
  providers: [EmailProcessor],
})
class WorkerModule {}

const app = await NestFactory.createApplicationContext(WorkerModule);
app.enableShutdownHooks();
console.log(`worker พร้อม (pid ${process.pid}) รอ job จากคิว email`);
