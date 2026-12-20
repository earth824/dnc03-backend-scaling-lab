import { NestFactory } from '@nestjs/core';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { requestMetrics } from './common/request-metrics.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(requestMetrics);
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableShutdownHooks();

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`API พร้อมที่ http://localhost:${port}`);
}
await bootstrap();
