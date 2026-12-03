import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.enableCors();

  const config = new DocumentBuilder()
    .setTitle('API Rest Librería - SIS257')
    .setDescription(
      'API Rest para la gestión completa de la librería, autores, categorías, editoriales, opiniones y ventas.',
    )
    .setVersion('1.0')
    .addTag('libros')
    .addTag('autores')
    .addTag('categorias')
    .addTag('editoriales')
    .addTag('opiniones')
    .addTag('usuarios')
    .addTag('ventas')
    .addTag('detalle-ventas')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' })
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`Librería corriendo en puerto ${port} (/api)`);
}
bootstrap();