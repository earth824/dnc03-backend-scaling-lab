import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { HealthController } from './health.controller.js';
import { LabAModule } from './lab-a-index/lab-a.module.js';
import { LabBModule } from './lab-b-n-plus-1/lab-b.module.js';
import { LabCModule } from './lab-c-cache/lab-c.module.js';
import { LabEModule } from './lab-e-rate-limit/lab-e.module.js';
import { DemoDModule } from './demo-d-queue/demo-d.module.js';
import { DemoFModule } from './demo-f-scaling/demo-f.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    PrismaModule,
    RedisModule,
    LabAModule,
    LabBModule,
    LabCModule,
    LabEModule,
    DemoDModule,
    DemoFModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
