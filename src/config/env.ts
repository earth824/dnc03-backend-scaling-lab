import z from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  PORT: z.coerce.number().int().positive().default(3000),
  // 1 = พิมพ์ SQL ทุกคำสั่งที่ Prisma ยิงออกไป
  LOG_SQL: z.enum(['0', '1']).default('0'),
});

export type Env = z.infer<typeof envSchema>;
