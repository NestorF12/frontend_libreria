import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Opinion } from './entities/opinion.entity';
import { Libro } from '../libros/entities/libro.entity';
import { Editorial } from '../editoriales/entities/editorial.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Venta } from '../ventas/entities/venta.entity';
import { DetalleVenta } from '../detalle_ventas/entities/detalle_venta.entity';
import { OpinionesService } from './opiniones.service';
import { OpinionesController } from './opiniones.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Opinion,
      Libro,
      Editorial,
      Usuario,
      Venta,
      DetalleVenta,
    ]),
  ],
  controllers: [OpinionesController],
  providers: [OpinionesService],
  exports: [TypeOrmModule, OpinionesService],
})
export class OpinionesModule {}