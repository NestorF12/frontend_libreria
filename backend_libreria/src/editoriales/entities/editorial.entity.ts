import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Libro } from '../../libros/entities/libro.entity';

@Entity('editoriales')
export class Editorial {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 120, unique: true })
  nombre: string;

  @Column({ type: 'varchar', length: 80 })
  ciudad: string;

  @Column({ type: 'varchar', length: 80 })
  pais: string;

  @Column({ type: 'varchar', length: 200 })
  direccion: string;

  @Column({ type: 'varchar', length: 30 })
  telefono: string;

  @Column({ type: 'varchar', length: 120 })
  correo: string;

  @ManyToMany(() => Libro, (libro) => libro.editoriales)
  libros: Libro[];
}