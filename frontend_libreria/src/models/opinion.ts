import type { Libro } from './libro'
import type { Editorial } from './editorial'

export interface UsuarioResumen {
  id: number
  nombre?: string
  apellido?: string
  correo?: string
  email?: string
}

export interface Opinion {
  id: number
  usuarioId: number
  usuario?: UsuarioResumen
  libroId: number
  libro?: Libro
  editorialId: number
  editorial?: Editorial
  comentario: string
  calificacion?: number | null
  createdAt?: string
  updatedAt?: string
}
