import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { seedPermissions } from './seeders/permission.seeder';
import { seedSuperAdmin } from './seeders/superadmin.seeder';
import { seedAloriiCatalog } from './seeders/alorii-catalog.seeder';
import { DataSource } from 'typeorm';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { cors: true });
  
  app.enableCors({
    origin: [
      process.env.ADMIN_FRONTEND_URL || 'http://localhost:3002',
      process.env.SHOP_FRONTEND_URL || 'http://localhost:3003',
    ],
    credentials: true,
  });
  
  
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe());
   // Serve static files for uploads
  app.useStaticAssets(join(__dirname, '..', process.env.UPLOAD_PATH || 'uploads'), {
    prefix: '/uploads/',
  });
  const config = new DocumentBuilder()
    .setTitle('Marvel')
    .setDescription('Marvel Mock API')
    .setVersion('1.0')
    .addTag('marvel')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
  
    // Run seeders on startup
  const dataSource = app.get(DataSource);
  console.log('🌱 Running database seeders...');
  await seedPermissions(dataSource);
  await seedSuperAdmin(dataSource);
  await seedAloriiCatalog(dataSource);
  console.log('🌱 Database seeding completed');

  const PORT = process.env.PORT || 5000;
  await app.listen(PORT);
  console.log(`Application is running on: ${await app.getUrl()}/api`);
}
bootstrap();
