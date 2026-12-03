import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsuariosModule } from './usuarios/usuarios.module';
import { DetalleVentasModule } from './detalle_ventas/detalle_ventas.module';
import { AutoresModule } from './autores/autores.module';
import { VentasModule } from './ventas/ventas.module';
import { CategoriasModule } from './categorias/categorias.module';
import { LibrosModule } from './libros/libros.module';
import { AuthModule } from './auth/auth.module';
import { OpinionesModule } from './opiniones/opiniones.module';
import { EditorialesModule } from './editoriales/editoriales.module';

@Module({
  imports: [
    // 1. Cargamos las variables de entorno de forma global
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // 2. Configuramos TypeORM leyendo variables después de cargar ConfigModule
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const useSsl =
          process.env.DB_SSL === 'true' || Boolean(process.env.DATABASE_URL);

        const baseConfig = {
          type: 'postgres' as const,
          autoLoadEntities: true,
          synchronize: process.env.DB_SYNC
            ? process.env.DB_SYNC === 'true'
            : true,
          ssl: useSsl ? { rejectUnauthorized: false } : false,
        };

        if (process.env.DATABASE_URL) {
          return {
            ...baseConfig,
            url: process.env.DATABASE_URL,
          };
        }

        return {
          ...baseConfig,
          host: process.env.DB_HOST,
          port: Number.parseInt(process.env.DB_PORT ?? '5432', 10),
          username: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME,
        };
      },
    }),

    // 3. Todos los módulos de tu librería intactos
    UsuariosModule,
    LibrosModule,
    CategoriasModule,
    VentasModule,
    AutoresModule,
    DetalleVentasModule,
    AuthModule,
    OpinionesModule,
    EditorialesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}