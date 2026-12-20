import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { Env } from '../config/env.js';

// BullMQ เก็บคิวไว้ใน Redis ตัวเดียวกับที่ใช้ทำ cache ใน lab C
export const bullRoot = BullModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService<Env, true>) => {
    const url = new URL(config.get('REDIS_URL', { infer: true }));
    return { connection: { host: url.hostname, port: Number(url.port || 6379) } };
  },
});
