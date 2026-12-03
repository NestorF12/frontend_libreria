import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Libro } from '../../libros/entities/libro.entity';
import { Editorial } from '../../editoriales/entities/editorial.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';

@Entity('opiniones')
export class Opinion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  comentario: string;

  @Column({ type: 'int', nullable: true })
  calificacion?: number;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fechaCreacion: Date;

  @ManyToOne(() => Usuario, {
    nullable: false,
    onDelete: 'CASCADE',
    eager: true,
  })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario;

  @ManyToOne(() => Libro, (libro) => libro.opiniones, {
    nullable: false,
    onDelete: 'CASCADE',
    eager: true,
  })
  @JoinColumn({ name: 'libro_id' })
  libro: Libro;

  @ManyToOne(() => Editorial, {
    nullable: false,
    onDelete: 'RESTRICT',
    eager: true,
  })
  @JoinColumn({ name: 'editorial_id' })
  editorial: Editorial;
}