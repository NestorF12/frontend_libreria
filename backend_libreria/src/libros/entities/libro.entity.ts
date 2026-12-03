import {
  Column,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Autor } from '../../autores/entities/autor.entity';
import { Categoria } from '../../categorias/entities/categoria.entity';
import { Editorial } from '../../editoriales/entities/editorial.entity';
import { Opinion } from '../../opiniones/entities/opinion.entity';

@Entity('libros')
export class Libro {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 150 })
  titulo: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  isbn: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  portada: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  precio: number;

  @Column({ type: 'int' })
  stock: number;

  @ApiProperty({ description: 'ID del autor asociado', example: 1 })
  @Column({ nullable: true })
  autorId: number;

  @ManyToOne(() => Autor, (autor) => autor.libros, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'autorId' })
  autor: Autor;

  @ManyToMany(() => Editorial, (editorial) => editorial.libros, {
    eager: true,
  })
  @JoinTable({
    name: 'libro_editoriales',
    joinColumn: { name: 'libro_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'editorial_id', referencedColumnName: 'id' },
  })
  editoriales: Editorial[];

  @OneToMany(() => Opinion, (opinion) => opinion.libro)
  opiniones: Opinion[];

  @Column({ nullable: true })
  categoriaId: number;

  @ManyToOne(() => Categoria, (categoria) => categoria.libros, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'categoriaId' })
  categoria: Categoria;
}