import type { Categoria } from './categoria'
import type { Autor } from './autor'
import type { Editorial } from './editorial'

export type { Editorial }

export interface Libro {
  id?: number
  titulo: string
  isbn?: string
  portada?: string | null
  precio: number
  stock: number
  categoriaId: number
  categoria?: Categoria
  autorId: number
  autor?: Autor
  editoriales?: Editorial[]
  editorialIds?: number[]
  createdAt?: string
  updatedAt?: string
}
