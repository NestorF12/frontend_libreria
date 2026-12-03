import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Libro } from './entities/libro.entity';
import { Editorial } from '../editoriales/entities/editorial.entity';
import { LibrosService } from './libros.service';
import { LibrosController } from './libros.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Libro, Editorial])],
  controllers: [LibrosController],
  providers: [LibrosService],
  exports: [TypeOrmModule, LibrosService],
})
export class LibrosModule {}